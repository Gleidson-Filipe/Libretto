//! Provedores de IA (SPEC §4.13, §6.2): Claude Code CLI, Gemini CLI e OpenRouter.
//! Cada pedido tem um id; o texto chega por eventos `ai-chunk` e termina em `ai-done`
//! (ou `ai-error`). Qualquer pedido pode ser cancelado com `ai_cancel`, que encerra a árvore
//! de processos inteira. Todo pedido tem timeout de inatividade.

use futures_util::StreamExt;
use serde::{Deserialize, Serialize};
use std::{
    collections::HashMap,
    path::PathBuf,
    process::Stdio,
    sync::{
        atomic::{AtomicU32, Ordering},
        Arc, Mutex,
    },
    time::Duration,
};
use tauri::{async_runtime::JoinHandle, AppHandle, Emitter, Manager, State};
use tokio::{
    io::{AsyncBufReadExt, AsyncReadExt, AsyncWriteExt, BufReader},
    process::{Child, Command},
};

use crate::{
    proc::{drain_tail, kill_tree, lossy_line, quiet},
    secrets,
};

/// Sem nenhum dado por tanto tempo, o pedido é encerrado.
const IDLE: Duration = Duration::from_secs(180);

struct Entry {
    handle: JoinHandle<()>,
    pid: Arc<AtomicU32>,
}

#[derive(Default)]
pub struct Running(Mutex<HashMap<String, Entry>>);

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiRequest {
    pub id: String,
    /// "claude" | "gemini" | "openrouter"
    pub provider: String,
    pub model: Option<String>,
    pub system: Option<String>,
    pub prompt: String,
}

#[derive(Serialize, Clone)]
struct Chunk {
    id: String,
    text: String,
}

#[derive(Serialize, Clone)]
struct Done {
    id: String,
}

#[derive(Serialize, Clone)]
struct Failure {
    id: String,
    message: String,
}

fn cli_name(provider: &str) -> &'static str {
    // No Windows as CLIs instaladas pelo npm são .cmd.
    match (provider, cfg!(windows)) {
        ("claude", true) => "claude.cmd",
        ("claude", false) => "claude",
        ("gemini", true) => "gemini.cmd",
        _ => "gemini",
    }
}

/// Modelo vindo da interface: só caracteres de nome de modelo e nunca começando com '-'.
fn valid_model(m: &str) -> bool {
    !m.is_empty()
        && m.len() <= 100
        && !m.starts_with('-')
        && m.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '/' | ':' | '@' | '-'))
}

fn model_of(req: &AiRequest) -> Result<Option<&str>, String> {
    match req.model.as_deref().filter(|m| !m.is_empty()) {
        Some(m) if valid_model(m) => Ok(Some(m)),
        Some(_) => Err("nome de modelo inválido".into()),
        None => Ok(None),
    }
}

/// Pasta neutra: as CLIs não carregam CLAUDE.md/GEMINI.md de nenhum projeto.
fn neutral_dir() -> PathBuf {
    let dir = std::env::temp_dir().join("libretto-ai");
    let _ = std::fs::create_dir_all(&dir);
    dir
}

#[derive(Serialize)]
pub struct ProviderStatus {
    id: &'static str,
    installed: bool,
    version: Option<String>,
    /// Só OpenRouter: existe chave no cofre?
    has_key: bool,
}

#[tauri::command]
pub async fn ai_status() -> Vec<ProviderStatus> {
    let mut out = Vec::new();
    for id in ["claude", "gemini"] {
        let mut cmd = Command::new(cli_name(id));
        cmd.arg("--version")
            .current_dir(neutral_dir())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .stdin(Stdio::null())
            .kill_on_drop(true);
        quiet(&mut cmd);
        let version = match tokio::time::timeout(Duration::from_secs(15), cmd.output()).await {
            Ok(Ok(o)) if o.status.success() => Some(String::from_utf8_lossy(&o.stdout).trim().to_string()),
            _ => None,
        };
        out.push(ProviderStatus { id: if id == "claude" { "claude" } else { "gemini" }, installed: version.is_some(), version, has_key: false });
    }
    out.push(ProviderStatus { id: "openrouter", installed: true, version: None, has_key: secrets::get("openrouter").is_some() });
    out
}

#[tauri::command]
pub fn ai_start(app: AppHandle, running: State<'_, Running>, req: AiRequest) -> Result<(), String> {
    let id = req.id.clone();
    let pid = Arc::new(AtomicU32::new(0));
    let pid_task = pid.clone();
    let (go, wait) = tokio::sync::oneshot::channel::<()>();
    let app2 = app.clone();

    // A tarefa só começa depois de entrar no mapa: assim cancelar sempre a encontra.
    let handle = tauri::async_runtime::spawn(async move {
        let _ = wait.await;
        let result = match req.provider.as_str() {
            "claude" => run_claude(&app2, &req, &pid_task).await,
            "gemini" => run_gemini(&app2, &req, &pid_task).await,
            "openrouter" => run_openrouter(&app2, &req).await,
            other => Err(format!("provedor desconhecido: {other}")),
        };
        // Se foi cancelado, `ai_cancel` já tirou a entrada e avisou a interface.
        let still_ours = app2.try_state::<Running>().and_then(|s| s.0.lock().ok().map(|mut m| m.remove(&req.id).is_some())).unwrap_or(false);
        if still_ours {
            match result {
                Ok(()) => {
                    let _ = app2.emit_to("main", "ai-done", Done { id: req.id.clone() });
                }
                Err(message) => {
                    let _ = app2.emit_to("main", "ai-error", Failure { id: req.id.clone(), message });
                }
            }
        }
    });
    running.0.lock().map_err(|_| "ocupado")?.insert(id, Entry { handle, pid });
    let _ = go.send(());
    Ok(())
}

#[tauri::command]
pub fn ai_cancel(app: AppHandle, running: State<'_, Running>, id: String) {
    let entry = running.0.lock().ok().and_then(|mut m| m.remove(&id));
    if let Some(e) = entry {
        kill_tree(e.pid.load(Ordering::SeqCst)); // com o processo vivo, para pegar os filhos
        e.handle.abort();
        let _ = app.emit_to("main", "ai-error", Failure { id, message: "cancelado".into() });
    }
}

fn emit_chunk(app: &AppHandle, id: &str, text: &str) {
    if !text.is_empty() {
        let _ = app.emit_to("main", "ai-chunk", Chunk { id: id.to_string(), text: text.to_string() });
    }
}

/// Texto do delta numa linha do `stream-json` do Claude Code.
fn claude_delta(line: &str) -> Option<String> {
    let v: serde_json::Value = serde_json::from_str(line).ok()?;
    if v["type"] != "stream_event" || v["event"]["type"] != "content_block_delta" {
        return None;
    }
    v["event"]["delta"]["text"].as_str().map(str::to_string)
}

/// Mensagem de erro de uma linha `result` do Claude Code.
fn claude_error(line: &str) -> Option<String> {
    let v: serde_json::Value = serde_json::from_str(line).ok()?;
    if v["type"] == "result" && v["is_error"] == true {
        return Some(v["result"].as_str().unwrap_or("o Claude Code devolveu um erro").to_string());
    }
    None
}

async fn read_line<R: tokio::io::AsyncBufRead + Unpin>(r: &mut R, buf: &mut Vec<u8>) -> Result<Option<String>, String> {
    buf.clear();
    let n = tokio::time::timeout(IDLE, r.read_until(b'\n', buf))
        .await
        .map_err(|_| "a IA ficou parada por tempo demais (3 min sem resposta)".to_string())?
        .map_err(|e| e.to_string())?;
    Ok((n > 0).then(|| lossy_line(buf)))
}

async fn finish(mut child: Child, stderr_task: tokio::task::JoinHandle<String>, pid: &AtomicU32) -> Result<(bool, String), String> {
    let status = child.wait().await.map_err(|e| e.to_string())?;
    pid.store(0, Ordering::SeqCst);
    let stderr = stderr_task.await.unwrap_or_default();
    Ok((status.success(), stderr))
}

async fn run_claude(app: &AppHandle, req: &AiRequest, pid: &AtomicU32) -> Result<(), String> {
    let model = model_of(req)?;
    let mut cmd = Command::new(cli_name("claude"));
    // Chamada enxuta: sem ferramentas, sem MCPs, sem configuração do usuário, sem sessão salva.
    cmd.args(["-p", "--output-format", "stream-json", "--verbose", "--include-partial-messages"])
        .args(["--tools", "", "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence"]);
    if let Some(m) = model {
        cmd.arg(format!("--model={m}"));
    }
    // O system prompt vai por arquivo: argumentos longos ou com quebra de linha falham em .cmd.
    let sys_file = req.system.as_deref().filter(|s| !s.is_empty()).map(|s| {
        let p = neutral_dir().join(format!("sys-{}.txt", req.id.chars().filter(|c| c.is_ascii_alphanumeric()).collect::<String>()));
        std::fs::write(&p, s).map(|_| p)
    });
    let sys_file = match sys_file {
        Some(Ok(p)) => {
            cmd.arg("--system-prompt-file").arg(&p);
            Some(p)
        }
        Some(Err(e)) => return Err(format!("não consegui preparar o pedido: {e}")),
        None => None,
    };
    cmd.current_dir(neutral_dir()).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped()).kill_on_drop(true);
    quiet(&mut cmd);

    let result = async {
        let mut child = cmd.spawn().map_err(|e| format!("não achei o Claude Code CLI ({e}). Instale e entre com `claude`."))?;
        pid.store(child.id().unwrap_or(0), Ordering::SeqCst);
        let mut stdin = child.stdin.take().ok_or("sem stdin")?;
        stdin.write_all(req.prompt.as_bytes()).await.map_err(|e| e.to_string())?;
        drop(stdin);
        let stderr_task = tokio::spawn(drain_tail(child.stderr.take().ok_or("sem stderr")?, 4000));

        let mut out = BufReader::new(child.stdout.take().ok_or("sem stdout")?);
        let mut buf = Vec::new();
        let mut error = None;
        loop {
            match read_line(&mut out, &mut buf).await {
                Ok(Some(line)) => {
                    if let Some(t) = claude_delta(&line) {
                        emit_chunk(app, &req.id, &t);
                    } else if let Some(e) = claude_error(&line) {
                        error = Some(e);
                    }
                }
                Ok(None) => break,
                Err(e) => {
                    kill_tree(pid.load(Ordering::SeqCst));
                    return Err(e);
                }
            }
        }
        let (ok, stderr) = finish(child, stderr_task, pid).await?;
        match (error, ok) {
            (Some(e), _) => Err(e),
            (None, true) => Ok(()),
            (None, false) => Err(if stderr.is_empty() { "o Claude Code encerrou com erro".into() } else { stderr }),
        }
    }
    .await;
    if let Some(p) = sys_file {
        let _ = std::fs::remove_file(p);
    }
    result
}

async fn run_gemini(app: &AppHandle, req: &AiRequest, pid: &AtomicU32) -> Result<(), String> {
    let model = model_of(req)?;
    let mut cmd = Command::new(cli_name("gemini"));
    cmd.args(["-p", "Siga as instruções recebidas na entrada.", "-o", "text"]);
    if let Some(m) = model {
        cmd.arg(format!("--model={m}"));
    }
    cmd.current_dir(neutral_dir()).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped()).kill_on_drop(true);
    quiet(&mut cmd);
    let mut child = cmd.spawn().map_err(|e| format!("não achei o Gemini CLI ({e}). Instale e entre com `gemini`."))?;
    pid.store(child.id().unwrap_or(0), Ordering::SeqCst);
    let mut stdin = child.stdin.take().ok_or("sem stdin")?;
    let full = match req.system.as_deref().filter(|s| !s.is_empty()) {
        Some(s) => format!("{s}\n\n{}", req.prompt),
        None => req.prompt.clone(),
    };
    stdin.write_all(full.as_bytes()).await.map_err(|e| e.to_string())?;
    drop(stdin);
    let stderr_task = tokio::spawn(drain_tail(child.stderr.take().ok_or("sem stderr")?, 4000));

    let mut out = child.stdout.take().ok_or("sem stdout")?;
    let mut buf = vec![0u8; 4096];
    let mut pending: Vec<u8> = Vec::new();
    loop {
        let n = match tokio::time::timeout(IDLE, out.read(&mut buf)).await {
            Ok(r) => r.map_err(|e| e.to_string())?,
            Err(_) => {
                kill_tree(pid.load(Ordering::SeqCst));
                return Err("o Gemini ficou parado por tempo demais (3 min sem resposta)".into());
            }
        };
        if n == 0 {
            break;
        }
        pending.extend_from_slice(&buf[..n]);
        emit_valid_utf8(app, &req.id, &mut pending, false);
    }
    emit_valid_utf8(app, &req.id, &mut pending, true);
    let (ok, stderr) = finish(child, stderr_task, pid).await?;
    if ok {
        Ok(())
    } else {
        Err(if stderr.is_empty() { "o Gemini CLI encerrou com erro".into() } else { stderr })
    }
}

/// Emite o que já é UTF-8 completo. Byte inválido no meio vira U+FFFD; byte cortado no fim espera o próximo bloco.
fn emit_valid_utf8(app: &AppHandle, id: &str, pending: &mut Vec<u8>, flush: bool) {
    let (text, rest) = split_utf8(pending, flush);
    *pending = rest;
    emit_chunk(app, id, &text);
}

fn split_utf8(bytes: &[u8], flush: bool) -> (String, Vec<u8>) {
    let mut out = String::new();
    let mut rest = bytes;
    loop {
        match std::str::from_utf8(rest) {
            Ok(s) => {
                out.push_str(s);
                return (out, Vec::new());
            }
            Err(e) => {
                let valid = e.valid_up_to();
                out.push_str(std::str::from_utf8(&rest[..valid]).unwrap_or_default());
                match e.error_len() {
                    Some(len) => {
                        out.push('\u{fffd}');
                        rest = &rest[valid + len..];
                    }
                    None if flush => {
                        out.push('\u{fffd}');
                        return (out, Vec::new());
                    }
                    None => return (out, rest[valid..].to_vec()),
                }
            }
        }
    }
}

/// Texto do delta numa linha SSE do OpenRouter (formato OpenAI).
fn sse_delta(line: &str) -> Option<Result<String, String>> {
    let data = line.strip_prefix("data:")?.trim();
    if data == "[DONE]" || data.is_empty() {
        return None;
    }
    let v: serde_json::Value = serde_json::from_str(data).ok()?;
    if let Some(msg) = v["error"]["message"].as_str() {
        return Some(Err(msg.to_string()));
    }
    v["choices"][0]["delta"]["content"].as_str().map(|s| Ok(s.to_string()))
}

async fn run_openrouter(app: &AppHandle, req: &AiRequest) -> Result<(), String> {
    let key = secrets::get("openrouter").ok_or("falta a chave do OpenRouter em Ajustes › Inteligência artificial")?;
    let model = model_of(req)?.ok_or("escolha um modelo do OpenRouter em Ajustes")?.to_string();
    let mut messages = Vec::new();
    if let Some(s) = req.system.as_deref().filter(|s| !s.is_empty()) {
        messages.push(serde_json::json!({"role": "system", "content": s}));
    }
    messages.push(serde_json::json!({"role": "user", "content": req.prompt}));
    let client = reqwest::Client::builder().connect_timeout(Duration::from_secs(20)).build().map_err(|e| e.to_string())?;
    let resp = client
        .post("https://openrouter.ai/api/v1/chat/completions")
        .bearer_auth(key)
        .header("X-Title", "Libretto")
        .json(&serde_json::json!({"model": model, "stream": true, "messages": messages}))
        .send()
        .await
        .map_err(|e| format!("sem conexão com o OpenRouter: {e}"))?;
    if !resp.status().is_success() {
        let status = resp.status();
        let body = resp.text().await.unwrap_or_default();
        return Err(format!("OpenRouter respondeu {status}: {}", body.chars().take(300).collect::<String>()));
    }
    let mut stream = resp.bytes_stream();
    // Bytes, não texto: um caractere acentuado pode vir cortado entre dois blocos de rede.
    let mut buffer: Vec<u8> = Vec::new();
    loop {
        let part = match tokio::time::timeout(IDLE, stream.next()).await {
            Ok(Some(p)) => p.map_err(|e| e.to_string())?,
            Ok(None) => break,
            Err(_) => return Err("o OpenRouter ficou parado por tempo demais (3 min sem resposta)".into()),
        };
        buffer.extend_from_slice(&part);
        while let Some(pos) = buffer.iter().position(|b| *b == b'\n') {
            let line: Vec<u8> = buffer.drain(..=pos).collect();
            match sse_delta(lossy_line(&line).trim()) {
                Some(Ok(t)) => emit_chunk(app, &req.id, &t),
                Some(Err(e)) => return Err(e),
                None => {}
            }
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_claude_delta() {
        let line = r#"{"type":"stream_event","event":{"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"oi"}}}"#;
        assert_eq!(claude_delta(line).as_deref(), Some("oi"));
        assert_eq!(claude_delta(r#"{"type":"system"}"#), None);
    }

    #[test]
    fn parses_claude_error() {
        let line = r#"{"type":"result","is_error":true,"result":"limite"}"#;
        assert_eq!(claude_error(line).as_deref(), Some("limite"));
        assert_eq!(claude_error(r#"{"type":"result","is_error":false}"#), None);
    }

    #[test]
    fn parses_sse() {
        assert_eq!(sse_delta(r#"data: {"choices":[{"delta":{"content":"a"}}]}"#), Some(Ok("a".into())));
        assert_eq!(sse_delta("data: [DONE]"), None);
        assert_eq!(sse_delta(r#"data: {"error":{"message":"ruim"}}"#), Some(Err("ruim".into())));
    }

    #[test]
    fn model_names_are_validated() {
        assert!(valid_model("claude-opus-5-5"));
        assert!(valid_model("anthropic/claude-sonnet-5-5:beta"));
        assert!(!valid_model("--dangerous"));
        assert!(!valid_model("a b"));
        assert!(!valid_model(""));
    }

    #[test]
    fn splits_utf8_across_chunks() {
        let bytes = "ação".as_bytes();
        // corta no meio do "ç" (2 bytes)
        let (text, rest) = split_utf8(&bytes[..2], false);
        assert_eq!(text, "a");
        assert_eq!(rest, vec![bytes[1]]);
        let mut joined = rest;
        joined.extend_from_slice(&bytes[2..]);
        assert_eq!(split_utf8(&joined, false).0, "ção");
        // byte inválido no meio vira U+FFFD sem travar o resto
        assert_eq!(split_utf8(b"a\xffb", false).0, "a\u{fffd}b");
        // byte cortado no fim, na hora do flush
        assert_eq!(split_utf8(&bytes[..2], true).0, "a\u{fffd}");
    }
}
