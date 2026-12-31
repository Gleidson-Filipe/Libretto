//! Provedores de IA (SPEC §4.13, §6.2): Claude Code CLI, Antigravity CLI (`agy`) e OpenRouter.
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
    io::{AsyncBufReadExt, AsyncWriteExt, BufReader},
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
    window: String,
}

#[derive(Default)]
pub struct Running(Mutex<HashMap<String, Entry>>);

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiRequest {
    pub id: String,
    /// "claude" | "antigravity" | "openrouter"
    pub provider: String,
    pub model: Option<String>,
    pub system: Option<String>,
    pub prompt: String,
    /// Imagens PNG em base64 que vão com o pedido. O Antigravity CLI não as recebe.
    #[serde(default)]
    pub images: Vec<String>,
    /// Janela que pediu: só ela recebe a resposta.
    #[serde(skip)]
    pub window: String,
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

/// O Claude Code pode ser .exe (instalador oficial) ou .cmd (npm). A pasta do instalador oficial entra
/// na conta mesmo fora do PATH.
pub(crate) fn claude_cli() -> PathBuf {
    if !cfg!(windows) {
        return "claude".into();
    }
    let mut dirs: Vec<PathBuf> = std::env::var_os("PATH").map(|p| std::env::split_paths(&p).collect()).unwrap_or_default();
    dirs.extend(std::env::var_os("USERPROFILE").map(|h| PathBuf::from(h).join(".local").join("bin")));
    find_claude(&dirs).unwrap_or_else(|| "claude.cmd".into())
}

fn find_claude(dirs: &[PathBuf]) -> Option<PathBuf> {
    dirs.iter().flat_map(|d| ["claude.exe", "claude.cmd"].map(|f| d.join(f))).find(|p| p.is_file())
}

/// Resposta de `claude auth status` (JSON): por que ainda não dá para usar, se for o caso.
pub(crate) fn claude_problem(status: &str) -> Option<String> {
    let v: serde_json::Value = serde_json::from_str(status).ok()?;
    (v["loggedIn"] == false).then(|| "falta entrar no Claude Code".into())
}

/// O instalador do Antigravity põe o `agy` nesta pasta; o PATH pode ainda não ter sido recarregado.
pub(crate) fn agy_cli() -> PathBuf {
    std::env::var_os("LOCALAPPDATA")
        .map(|d| PathBuf::from(d).join("agy").join("bin").join("agy.exe"))
        .filter(|p| p.exists())
        .unwrap_or_else(|| "agy".into())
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

/// Pasta neutra: as CLIs não carregam CLAUDE.md/AGENTS.md de nenhum projeto.
pub(crate) fn neutral_dir() -> PathBuf {
    let dir = std::env::temp_dir().join("libretto-ai");
    let _ = std::fs::create_dir_all(&dir);
    dir
}

#[derive(Serialize)]
pub struct ProviderStatus {
    id: &'static str,
    installed: bool,
    version: Option<String>,
    /// Por que não dá para usar ainda (falta entrar, conta sem verificar...).
    problem: Option<String>,
    /// Dá para usar agora.
    ready: bool,
}

/// Roda a CLI por pouco tempo e devolve (deu certo, stdout, stderr); `None` se não estiver instalada.
pub(crate) async fn probe(program: impl AsRef<std::ffi::OsStr>, args: &[&str]) -> Option<(bool, String, String)> {
    let mut cmd = Command::new(program);
    cmd.args(args).current_dir(neutral_dir()).stdout(Stdio::piped()).stderr(Stdio::piped()).stdin(Stdio::null()).kill_on_drop(true);
    quiet(&mut cmd);
    let o = tokio::time::timeout(Duration::from_secs(20), cmd.output()).await.ok()?.ok()?;
    let text = |b: &[u8]| String::from_utf8_lossy(b).trim().to_string();
    Some((o.status.success(), text(&o.stdout), text(&o.stderr)))
}

#[tauri::command]
pub async fn ai_status() -> Vec<ProviderStatus> {
    // `agy models` não gasta cota e só responde com a conta liberada.
    let (claude, login, agy, account) = tokio::join!(
        probe(claude_cli(), &["--version"]),
        probe(claude_cli(), &["auth", "status"]),
        probe(agy_cli(), &["--version"]),
        probe(agy_cli(), &["models"])
    );
    let version = |p: Option<(bool, String, String)>| p.filter(|(ok, ..)| *ok).map(|(_, out, _)| out);
    let (claude, agy) = (version(claude), version(agy));
    let problem = agy.is_some().then_some(()).and_then(|_| match account {
        Some((true, ..)) => None,
        Some((_, out, err)) => Some(agy_error(&format!("{err}\n{out}"))),
        None => Some("o Antigravity não respondeu".into()),
    });
    let login = login.and_then(|(_, out, _)| claude_problem(&out));
    vec![
        ProviderStatus { id: "claude", installed: claude.is_some(), ready: claude.is_some() && login.is_none(), version: claude, problem: login },
        ProviderStatus { id: "antigravity", installed: agy.is_some(), ready: agy.is_some() && problem.is_none(), version: agy, problem },
        ProviderStatus { id: "openrouter", installed: true, ready: secrets::get("openrouter").is_some(), version: None, problem: None },
    ]
}

#[tauri::command]
pub fn ai_start(app: AppHandle, window: tauri::WebviewWindow, running: State<'_, Running>, mut req: AiRequest) -> Result<(), String> {
    let id = req.id.clone();
    req.window = window.label().to_string();
    let label = req.window.clone();
    let pid = Arc::new(AtomicU32::new(0));
    let pid_task = pid.clone();
    let (go, wait) = tokio::sync::oneshot::channel::<()>();
    let app2 = app.clone();

    // A tarefa só começa depois de entrar no mapa: assim cancelar sempre a encontra.
    let handle = tauri::async_runtime::spawn(async move {
        let _ = wait.await;
        let result = match req.provider.as_str() {
            "claude" => run_claude(&app2, &req, &pid_task).await,
            "antigravity" => run_antigravity(&app2, &req, &pid_task).await,
            "openrouter" => run_openrouter(&app2, &req).await,
            other => Err(format!("provedor desconhecido: {other}")),
        };
        // Se foi cancelado, `ai_cancel` já tirou a entrada e avisou a interface.
        let still_ours = app2.try_state::<Running>().and_then(|s| s.0.lock().ok().map(|mut m| m.remove(&req.id).is_some())).unwrap_or(false);
        if still_ours {
            match result {
                Ok(()) => {
                    let _ = app2.emit_to(req.window.as_str(), "ai-done", Done { id: req.id.clone() });
                }
                Err(message) => {
                    let _ = app2.emit_to(req.window.as_str(), "ai-error", Failure { id: req.id.clone(), message });
                }
            }
        }
    });
    running.0.lock().map_err(|_| "ocupado")?.insert(id, Entry { handle, pid, window: label });
    let _ = go.send(());
    Ok(())
}

#[tauri::command]
pub fn ai_cancel(app: AppHandle, running: State<'_, Running>, id: String) {
    let entry = running.0.lock().ok().and_then(|mut m| m.remove(&id));
    if let Some(e) = entry {
        kill_tree(e.pid.load(Ordering::SeqCst)); // com o processo vivo, para pegar os filhos
        e.handle.abort();
        let _ = app.emit_to(e.window.as_str(), "ai-error", Failure { id, message: "cancelado".into() });
    }
}

fn emit_chunk(app: &AppHandle, req: &AiRequest, text: &str) {
    if !text.is_empty() {
        let _ = app.emit_to(req.window.as_str(), "ai-chunk", Chunk { id: req.id.clone(), text: text.to_string() });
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
        let text = v["result"].as_str().unwrap_or("o Claude Code devolveu um erro");
        // "Not logged in · Please run /login": quem usa o Libretto conecta por um botão.
        return Some(if text.contains("/login") { "falta entrar no Claude Code".into() } else { text.to_string() });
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

fn claude_input(req: &AiRequest) -> String {
    if req.images.is_empty() {
        return req.prompt.clone();
    }
    let mut content = vec![serde_json::json!({"type": "text", "text": req.prompt})];
    content.extend(req.images.iter().map(|d| serde_json::json!({"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": d}})));
    format!("{}\n", serde_json::json!({"type": "user", "message": {"role": "user", "content": content}}))
}

async fn run_claude(app: &AppHandle, req: &AiRequest, pid: &AtomicU32) -> Result<(), String> {
    let model = model_of(req)?;
    let mut cmd = Command::new(claude_cli());
    // Chamada enxuta: sem ferramentas, sem MCPs, sem configuração do usuário, sem sessão salva.
    cmd.args(["-p", "--output-format", "stream-json", "--verbose", "--include-partial-messages"])
        .args(["--tools", "", "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence"]);
    // Com imagem, o pedido vai como mensagem estruturada; sem, como texto puro.
    if !req.images.is_empty() {
        cmd.args(["--input-format", "stream-json"]);
    }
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
        let mut child = cmd.spawn().map_err(|e| format!("não achei o Claude Code nesta máquina ({e})"))?;
        pid.store(child.id().unwrap_or(0), Ordering::SeqCst);
        let mut stdin = child.stdin.take().ok_or("sem stdin")?;
        stdin.write_all(claude_input(req).as_bytes()).await.map_err(|e| e.to_string())?;
        drop(stdin);
        let stderr_task = tokio::spawn(drain_tail(child.stderr.take().ok_or("sem stderr")?, 4000));

        let mut out = BufReader::new(child.stdout.take().ok_or("sem stdout")?);
        let mut buf = Vec::new();
        let mut error = None;
        loop {
            match read_line(&mut out, &mut buf).await {
                Ok(Some(line)) => {
                    if let Some(t) = claude_delta(&line) {
                        emit_chunk(app, req, &t);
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

/// Pasta de um pedido ao Antigravity, com o agente do Libretto; some no fim ou se o pedido for cancelado.
struct AgyDir(PathBuf);

impl Drop for AgyDir {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

/// O `agy` é um agente de código. Este arquivo troca as instruções dele pelas nossas e tira todas as
/// ferramentas: o pedido leva texto da web, que não pode virar comando.
fn agy_dir(id: &str, system: &str) -> Result<AgyDir, String> {
    let safe: String = id.chars().filter(|c| c.is_ascii_alphanumeric()).collect();
    let dir = AgyDir(neutral_dir().join(format!("agy-{safe}")));
    let agents = dir.0.join(".agents").join("agents");
    let body = format!(
        "---\nname: libretto\ndescription: Escreve e revisa para o Libretto\ntools: []\nexcludeDefaultComponents: true\nmainAgent: true\nsubagent: false\ncommandExecutionPolicy: \"off\"\n---\n\n{system}\n"
    );
    std::fs::create_dir_all(&agents)
        .and_then(|_| std::fs::write(agents.join("libretto.md"), body))
        .map_err(|e| format!("não consegui preparar o pedido: {e}"))?;
    Ok(dir)
}

/// Troca as mensagens do `agy` por frases curtas (o frontend reconhece as de conta para usar a IA principal).
pub(crate) fn agy_error(raw: &str) -> String {
    let m = raw.to_lowercase();
    if m.contains("eligib") {
        "o Antigravity pediu para verificar a sua conta do Google".into()
    } else if m.contains("authentication required") || m.contains("not logged in") || m.contains("sign in") {
        "falta entrar no Antigravity".into()
    } else if m.contains("flags provided but not defined") {
        "o Antigravity está desatualizado; ele se atualiza sozinho, tente de novo em alguns minutos".into()
    } else if m.contains("resource_exhausted") || m.contains("quota") {
        "a cota do Antigravity acabou por enquanto".into()
    } else {
        let line = raw.lines().map(str::trim).find(|l| !l.is_empty()).unwrap_or("encerrou com erro");
        format!("o Antigravity respondeu: {}", line.chars().take(200).collect::<String>())
    }
}

#[derive(Debug, PartialEq)]
enum AgyEvent {
    Text(String),
    /// Fim do pedido: texto inteiro ou erro.
    End(Result<String, String>),
    /// O agente do Libretto não foi carregado: há ferramentas ligadas.
    Unsafe,
}

/// Uma linha do `stream-json` do `agy`.
fn agy_event(line: &str) -> Option<AgyEvent> {
    let v: serde_json::Value = serde_json::from_str(line).ok()?;
    match v["event"].as_str()? {
        "init" => {
            let acts = |t: &str| ["command", "write", "edit", "url", "browser", "file"].iter().any(|k| t.contains(k));
            v["init"]["tools"].as_array()?.iter().filter_map(|t| t.as_str()).any(acts).then_some(AgyEvent::Unsafe)
        }
        "step_update" if v["step_update"]["step_type"] == "agent_response" => {
            v["step_update"]["text_delta"].as_str().filter(|t| !t.is_empty()).map(|t| AgyEvent::Text(t.into()))
        }
        "result" => {
            let r = &v["result"];
            Some(AgyEvent::End(if r["status"] == "SUCCESS" {
                Ok(r["response"].as_str().unwrap_or_default().into())
            } else {
                Err(agy_error(r["error"].as_str().unwrap_or_default()))
            }))
        }
        _ => None,
    }
}

async fn run_antigravity(app: &AppHandle, req: &AiRequest, pid: &AtomicU32) -> Result<(), String> {
    let model = model_of(req)?;
    let system = req.system.as_deref().filter(|s| !s.is_empty()).unwrap_or("Responda ao pedido, sem comentários.");
    let dir = agy_dir(&req.id, system)?;
    let mut cmd = Command::new(agy_cli());
    // Servidor embutido: cancelar encerra tudo, sem deixar o pedido rodando num servidor compartilhado.
    cmd.args(["--agent", "libretto", "--input-format", "stream-json", "--output-format", "stream-json", "--disable-slash-commands", "--no-server"]);
    if let Some(m) = model {
        cmd.arg(format!("--model={m}"));
    }
    cmd.current_dir(&dir.0).stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped()).kill_on_drop(true);
    quiet(&mut cmd);
    let mut child = cmd.spawn().map_err(|_| "não achei o Antigravity CLI nesta máquina".to_string())?;
    pid.store(child.id().unwrap_or(0), Ordering::SeqCst);
    let stderr_task = tokio::spawn(drain_tail(child.stderr.take().ok_or("sem stderr")?, 4000));
    let mut out = BufReader::new(child.stdout.take().ok_or("sem stdout")?);
    // Se ele sair antes de ler (conta sem verificar), a escrita falha: o motivo vem no `result` ou no stderr.
    let mut stdin = child.stdin.take().ok_or("sem stdin")?;
    let message = format!("{}\n", serde_json::json!({"event": "user", "message": {"content": req.prompt}}));
    let writer = tokio::spawn(async move {
        let _ = stdin.write_all(message.as_bytes()).await;
    });

    let mut buf = Vec::new();
    let mut sent = false;
    let mut end = None;
    loop {
        match read_line(&mut out, &mut buf).await {
            Ok(Some(line)) => match agy_event(&line) {
                Some(AgyEvent::Text(t)) => {
                    sent = true;
                    emit_chunk(app, req, &t);
                }
                Some(AgyEvent::End(r)) => end = Some(r),
                Some(AgyEvent::Unsafe) => {
                    kill_tree(pid.load(Ordering::SeqCst));
                    return Err("o Antigravity abriu com ferramentas ligadas; parei por segurança".into());
                }
                None => {}
            },
            Ok(None) => break,
            Err(e) => {
                kill_tree(pid.load(Ordering::SeqCst));
                return Err(e);
            }
        }
    }
    let _ = writer.await;
    let (_, stderr) = finish(child, stderr_task, pid).await?;
    match end {
        Some(Ok(text)) if !sent && text.trim().is_empty() => Err("o Antigravity devolveu uma resposta vazia".into()),
        Some(Ok(text)) => {
            if !sent {
                emit_chunk(app, req, &text);
            }
            Ok(())
        }
        Some(Err(e)) => Err(e),
        None => Err(agy_error(&stderr)),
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
    let content = if req.images.is_empty() {
        serde_json::json!(req.prompt)
    } else {
        let mut parts = vec![serde_json::json!({"type": "text", "text": req.prompt})];
        parts.extend(req.images.iter().map(|d| serde_json::json!({"type": "image_url", "image_url": {"url": format!("data:image/png;base64,{d}")}})));
        serde_json::json!(parts)
    };
    messages.push(serde_json::json!({"role": "user", "content": content}));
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
                Some(Ok(t)) => emit_chunk(app, req, &t),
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
    fn parses_agy_events() {
        let delta = r#"{"event":"step_update","step_update":{"step_type":"agent_response","state":"ACTIVE","text_delta":"ação"}}"#;
        assert_eq!(agy_event(delta), Some(AgyEvent::Text("ação".into())));
        assert_eq!(agy_event(r#"{"event":"step_update","step_update":{"step_type":"user_input","state":"DONE"}}"#), None);
        assert_eq!(agy_event(r#"{"event":"result","result":{"status":"SUCCESS","response":"oi"}}"#), Some(AgyEvent::End(Ok("oi".into()))));
        let blocked = r#"{"event":"result","result":{"status":"ERROR","response":"","error":"Eligibility check failed: Verify your account"}}"#;
        assert_eq!(agy_event(blocked), Some(AgyEvent::End(Err("o Antigravity pediu para verificar a sua conta do Google".into()))));
        assert_eq!(agy_event(r#"{"event":"init","init":{"tools":["run_command"]}}"#), Some(AgyEvent::Unsafe));
        assert_eq!(agy_event(r#"{"event":"init","init":{"tools":[]}}"#), None);
    }

    #[test]
    fn agy_dir_is_removed() {
        let path = {
            let d = agy_dir("teste-1", "# Regra").unwrap();
            assert!(std::fs::read_to_string(d.0.join(".agents/agents/libretto.md")).unwrap().contains("tools: []"));
            d.0.clone()
        };
        assert!(!path.exists());
    }
}
