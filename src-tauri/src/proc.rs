//! Subprocessos: janela de console oculta, encerramento da árvore inteira e leitura limitada do stderr.
//! No Windows as CLIs do npm são `.cmd`: matar só o `cmd.exe` deixa o `node` filho vivo, por isso
//! o cancelamento e o timeout usam `taskkill /T` no pid raiz.

use tokio::{io::AsyncReadExt, process::Command};

pub fn quiet(cmd: &mut Command) {
    #[cfg(windows)]
    cmd.creation_flags(0x0800_0000);
    #[cfg(not(windows))]
    let _ = cmd;
}

/// Programa embutido no app (Tauri externalBin fica ao lado do executável); se não estiver lá,
/// devolve só o nome, para achar o instalado no PATH.
pub fn bundled(name: &str) -> std::path::PathBuf {
    let file = if cfg!(windows) { format!("{name}.exe") } else { name.to_string() };
    std::env::current_exe()
        .ok()
        .and_then(|e| e.parent().map(|d| d.join(&file)))
        .filter(|p| p.exists())
        .unwrap_or_else(|| file.into())
}

/// Encerra o processo e todos os filhos. Chame com o processo ainda vivo.
pub fn kill_tree(pid: u32) {
    if pid == 0 {
        return;
    }
    #[cfg(windows)]
    {
        let mut cmd = std::process::Command::new("taskkill");
        cmd.args(["/T", "/F", "/PID", &pid.to_string()]);
        std::os::windows::process::CommandExt::creation_flags(&mut cmd, 0x0800_0000);
        let _ = cmd.stdout(std::process::Stdio::null()).stderr(std::process::Stdio::null()).status();
    }
    #[cfg(not(windows))]
    {
        let _ = std::process::Command::new("kill").args(["-9", &pid.to_string()]).status();
    }
}

/// Lê o stderr até o fim guardando só os últimos `cap` bytes (evita encher o pipe e travar o processo).
pub async fn drain_tail<R: tokio::io::AsyncRead + Unpin>(mut r: R, cap: usize) -> String {
    let mut tail: Vec<u8> = Vec::new();
    let mut buf = [0u8; 4096];
    loop {
        match r.read(&mut buf).await {
            Ok(0) | Err(_) => break,
            Ok(n) => {
                tail.extend_from_slice(&buf[..n]);
                if tail.len() > cap {
                    let cut = tail.len() - cap;
                    tail.drain(..cut);
                }
            }
        }
    }
    String::from_utf8_lossy(&tail).trim().to_string()
}

/// Converte bytes de uma linha em texto, sem falhar com bytes inválidos.
pub fn lossy_line(bytes: &[u8]) -> String {
    String::from_utf8_lossy(bytes).trim_end_matches(['\r', '\n']).to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lossy_line_handles_invalid_utf8() {
        assert_eq!(lossy_line(b"ol\xe1\r\n"), "ol\u{fffd}");
    }

    #[tokio::test]
    async fn drain_keeps_tail() {
        let data = vec![b'a'; 10_000];
        let out = drain_tail(&data[..], 100).await;
        assert_eq!(out.len(), 100);
    }
}
