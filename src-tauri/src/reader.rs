//! Leitura de páginas pelo Firecrawl Local (binário `firecrawl-local`, instalado com
//! `cargo install firecrawl-local`). O app sobe `firecrawl-local serve` só quando precisa ler uma
//! página e o encerra ao fechar. Sem o binário, a pesquisa segue só com os resumos das fontes.

use std::{path::PathBuf, sync::Mutex, time::Duration};

const PORT: u16 = 3002;
static SERVER: Mutex<Option<u32>> = Mutex::new(None);

fn base() -> String {
    format!("http://127.0.0.1:{PORT}")
}

fn binary() -> Option<PathBuf> {
    let inside = crate::proc::bundled("firecrawl-local");
    if inside.is_absolute() {
        return Some(inside);
    }
    let name = if cfg!(windows) { "firecrawl-local.exe" } else { "firecrawl-local" };
    let home = std::env::var_os("USERPROFILE").or_else(|| std::env::var_os("HOME"))?;
    let cargo = PathBuf::from(home).join(".cargo").join("bin").join(name);
    if cargo.exists() {
        return Some(cargo);
    }
    std::env::var_os("PATH").and_then(|p| std::env::split_paths(&p).map(|d| d.join(name)).find(|f| f.exists()))
}

fn http(secs: u64) -> Result<reqwest::Client, String> {
    reqwest::Client::builder().timeout(Duration::from_secs(secs)).build().map_err(|e| e.to_string())
}

async fn healthy() -> bool {
    match http(2) {
        Ok(c) => c.get(format!("{}/health", base())).send().await.map(|r| r.status().is_success()).unwrap_or(false),
        Err(_) => false,
    }
}

/// Garante o servidor local de pé. Erro quando o Firecrawl Local não está instalado.
async fn ensure() -> Result<(), String> {
    if healthy().await {
        return Ok(());
    }
    let bin = binary().ok_or("Firecrawl Local não instalado (cargo install firecrawl-local)")?;
    {
        let mut slot = SERVER.lock().map_err(|e| e.to_string())?;
        if slot.is_none() {
            let mut cmd = std::process::Command::new(bin);
            cmd.args(["serve", "--port", &PORT.to_string(), "--host", "127.0.0.1"])
                .stdin(std::process::Stdio::null())
                .stdout(std::process::Stdio::null())
                .stderr(std::process::Stdio::null());
            #[cfg(windows)]
            std::os::windows::process::CommandExt::creation_flags(&mut cmd, 0x0800_0000);
            let child = cmd.spawn().map_err(|e| format!("Firecrawl Local não abriu: {e}"))?;
            *slot = Some(child.id());
        }
    }
    for _ in 0..40 {
        if healthy().await {
            return Ok(());
        }
        tokio::time::sleep(Duration::from_millis(250)).await;
    }
    Err("Firecrawl Local não respondeu".into())
}

/// Encerra o servidor que o app abriu (chamado ao fechar o app).
pub fn stop() {
    if let Ok(mut slot) = SERVER.lock() {
        if let Some(pid) = slot.take() {
            crate::proc::kill_tree(pid);
        }
    }
}

/// Markdown da página, sem menus nem rodapés.
pub async fn read(url: &str) -> Result<String, String> {
    ensure().await?;
    let resp = http(30)?
        .post(format!("{}/v2/scrape", base()))
        .json(&serde_json::json!({"url": url, "formats": ["markdown"], "onlyMainContent": true, "timeout": 20000}))
        .send()
        .await
        .map_err(|e| e.to_string())?;
    let v: serde_json::Value = resp.json().await.map_err(|e| e.to_string())?;
    v["data"]["markdown"].as_str().map(String::from).ok_or_else(|| "página sem texto".into())
}

/// Texto corrido do markdown: tira imagens, linhas só de link, títulos marcados e tabelas.
pub fn excerpt(md: &str, max: usize) -> String {
    let mut out = String::new();
    for line in md.lines() {
        let l = line.trim();
        if l.is_empty() || l.starts_with("![") || l.starts_with('|') || l.starts_with("[!") || (l.starts_with('[') && l.ends_with(')')) {
            continue;
        }
        let l = l.trim_start_matches(['#', '>', '*', '-', ' ']);
        if l.chars().count() < 40 {
            continue;
        }
        if !out.is_empty() {
            out.push(' ');
        }
        out.push_str(l);
        if out.chars().count() >= max {
            break;
        }
    }
    let cut: String = out.chars().take(max).collect();
    if cut.len() < out.len() { format!("{}…", cut.trim_end()) } else { cut }
}

pub fn available() -> bool {
    binary().is_some()
}

/// Se o Firecrawl Local está instalado (Ajustes › Fontes mostra a leitura local sem chave).
#[tauri::command]
pub fn reader_status() -> bool {
    available()
}

/// Lê uma página pela interface (ex.: abrir uma fonte da pesquisa por inteiro).
#[tauri::command]
pub async fn page_read(url: String) -> Result<String, String> {
    read(&url).await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn excerpt_keeps_prose() {
        let md = "# Título\n![img](a.png)\n[Menu](/x)\nEste é um parágrafo longo o bastante para entrar no resumo da página.\n| a | b |";
        assert_eq!(excerpt(md, 500), "Este é um parágrafo longo o bastante para entrar no resumo da página.");
    }
}
