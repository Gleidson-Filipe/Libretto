//! Conectar uma IA sem terminal (primeira abertura e Ajustes › Inteligência artificial).
//! Claude Code e Antigravity: instala com o instalador oficial, abre a entrada no navegador e espera.
//! OpenRouter: autorização no navegador (PKCE); a chave volta sozinha e vai para o cofre.
//! A entrada acontece sempre na página de cada empresa: o Libretto nunca vê a senha nem guarda a conta.

use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use sha2::{Digest, Sha256};
use std::{
    path::PathBuf,
    process::Stdio,
    sync::atomic::{AtomicU64, Ordering},
    time::{Duration, Instant},
};
use tauri::{AppHandle, Emitter, Manager};
use tokio::{
    io::{AsyncReadExt, AsyncWriteExt},
    net::TcpListener,
    process::Command,
};

use crate::{
    ai::{agy_cli, agy_error, claude_cli, claude_problem, neutral_dir, probe},
    google::open_browser,
    proc::{kill_tree, quiet},
    secrets,
};

/// Quanto tempo a pessoa tem para terminar cada passo no navegador.
const WAIT: Duration = Duration::from_secs(600);

/// Muda a cada conexão nova ou cancelamento: a espera antiga percebe e para.
static TURN: AtomicU64 = AtomicU64::new(0);

/// Passo mostrado no cartão. `link`: página que a pessoa pode copiar e abrir em outro navegador.
type Step<'a> = &'a (dyn Fn(&str, Option<&str>) + Send + Sync);

fn check(turn: u64) -> Result<(), String> {
    if TURN.load(Ordering::SeqCst) == turn { Ok(()) } else { Err("cancelado".into()) }
}

/// Cancelado ou fora do tempo: o motivo para parar de esperar.
fn overdue(turn: u64, start: Instant) -> Option<String> {
    check(turn).err().or_else(|| (start.elapsed() > WAIT).then(|| "o tempo acabou; tente de novo".to_string()))
}

/// Roda até o fim, sem janela, e encerra se for cancelado ou passar do tempo.
async fn run(mut cmd: Command, turn: u64) -> Result<bool, String> {
    cmd.current_dir(neutral_dir()).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null()).kill_on_drop(true);
    quiet(&mut cmd);
    let mut child = cmd.spawn().map_err(|e| e.to_string())?;
    let start = Instant::now();
    loop {
        if let Some(status) = child.try_wait().map_err(|e| e.to_string())? {
            return Ok(status.success());
        }
        if let Some(why) = overdue(turn, start) {
            kill_tree(child.id().unwrap_or(0));
            return Err(why);
        }
        tokio::time::sleep(Duration::from_millis(500)).await;
    }
}

async fn installed(cli: fn() -> PathBuf) -> bool {
    matches!(probe(cli(), &["--version"]).await, Some((true, ..)))
}

/// Instalador oficial de cada empresa (ele confere a assinatura do arquivo baixado).
async fn install(turn: u64, name: &str, url: &str, args: &[&str], cli: fn() -> PathBuf) -> Result<(), String> {
    let fail = |_| format!("não consegui baixar o {name}; confira a internet e tente de novo");
    let script = reqwest::get(url).await.and_then(|r| r.error_for_status()).map_err(fail)?.text().await.map_err(fail)?;
    let file = neutral_dir().join(format!("instalar-{turn}.ps1"));
    std::fs::write(&file, script).map_err(|e| e.to_string())?;
    let mut cmd = Command::new("powershell");
    cmd.args(["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File"]).arg(&file).args(args);
    let done = run(cmd, turn).await;
    let _ = std::fs::remove_file(&file);
    done?;
    if installed(cli).await { Ok(()) } else { Err(format!("a instalação do {name} não terminou; tente de novo")) }
}

/* ───── Claude Code ───── */

async fn claude_ready() -> bool {
    let (_, out, _) = probe(claude_cli(), &["auth", "status"]).await.unwrap_or_default();
    !out.is_empty() && claude_problem(&out).is_none()
}

/// `how`: "switch" entra com outra conta; "console" usa a conta de API da Anthropic.
/// A conta atual só é trocada quando a nova entrada termina.
async fn claude(turn: u64, how: &str, step: Step<'_>) -> Result<(), String> {
    if !installed(claude_cli).await {
        step("Instalando o Claude Code. Pode levar alguns minutos", None);
        install(turn, "Claude Code", "https://claude.ai/install.ps1", &[], claude_cli).await?;
    }
    check(turn)?;
    if how.is_empty() && claude_ready().await {
        return Ok(());
    }
    step("Entre com a sua conta na página da Anthropic que abriu no navegador", None);
    let mut cmd = Command::new(claude_cli());
    cmd.args(["auth", "login"]);
    if how == "console" {
        cmd.arg("--console");
    }
    if run(cmd, turn).await? && claude_ready().await { Ok(()) } else { Err("a entrada no Claude não terminou; tente de novo".into()) }
}

/* ───── Antigravity ───── */

/// Link de verificação que o Google devolve; só abre endereço de conta do Google.
fn verify_link(text: &str) -> Option<&str> {
    text.split_whitespace().find(|w| w.starts_with("https://accounts.google.com/"))
}

/// Conta em uso no `agy`. Ele não a informa por comando, só no registro da última execução.
fn agy_account() -> Option<String> {
    let log = PathBuf::from(std::env::var_os("USERPROFILE")?).join(".gemini").join("antigravity-cli").join("cli.log");
    account_in(&String::from_utf8_lossy(&std::fs::read(log).ok()?))
}

fn account_in(log: &str) -> Option<String> {
    let email = log.rsplit_once("applyAuthResult: email=")?.1.split([',', ' ', '\r', '\n']).next()?;
    let valid = email.contains('@') && email.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '@' | '.' | '_' | '-' | '+'));
    valid.then(|| email.to_string())
}

/// O link vem com `authuser` vazio, e o Google lista todas as contas do navegador; a verificação só
/// vale para a conta em uso, então o link já vai com ela.
fn for_account(link: &str, account: Option<&str>) -> String {
    let (Some(account), Ok(mut url)) = (account, reqwest::Url::parse(link)) else { return link.into() };
    let rest: Vec<(String, String)> = url.query_pairs().filter(|(k, _)| k != "authuser").map(|(k, v)| (k.into_owned(), v.into_owned())).collect();
    url.query_pairs_mut().clear().extend_pairs(rest).append_pair("authuser", account);
    url.into()
}

async fn antigravity(turn: u64, how: &str, step: Step<'_>) -> Result<(), String> {
    if !installed(agy_cli).await {
        step("Instalando o Antigravity. Pode levar alguns minutos", None);
        install(turn, "Antigravity", "https://antigravity.google/cli/install.ps1", &["--skip-path"], agy_cli).await?;
    }
    check(turn)?;
    // Conta já liberada: nada a fazer. Fora isso, a pessoa sempre escolhe a conta, e a que estava
    // guardada no `agy` (talvez recusada pelo Google) nunca é reaproveitada.
    if how != "switch" && matches!(probe(agy_cli(), &["models"]).await, Some((true, ..))) {
        return Ok(());
    }
    check(turn)?;
    let _ = probe(agy_cli(), &["logout"]).await;
    step("Escolha a conta que você quer usar na página do Google que abriu no navegador", None);
    let mut cmd = Command::new(agy_cli());
    cmd.arg("login");
    let entered = run(cmd, turn).await?;
    // Conta sem verificar também sai com erro: quem decide é o passo seguinte.
    if !entered && !matches!(probe(agy_cli(), &["login", "--status"]).await, Some((true, ..))) {
        let (_, out, err) = probe(agy_cli(), &["models"]).await.unwrap_or_default();
        if verify_link(&format!("{err}\n{out}")).is_none() {
            return Err("a entrada no Google não terminou; tente de novo".into());
        }
    }
    step("Conferindo a conta", None);
    let start = Instant::now();
    let mut opened = false;
    loop {
        check(turn)?;
        let Some((ok, out, err)) = probe(agy_cli(), &["models"]).await else {
            return Err("o Antigravity não respondeu".into());
        };
        if ok {
            return Ok(());
        }
        let text = format!("{err}\n{out}");
        if !opened {
            check(turn)?;
            // Sem link não há o que a pessoa resolver no navegador.
            let link = verify_link(&text).ok_or_else(|| agy_error(&text))?;
            let account = agy_account();
            let link = for_account(link, account.as_deref());
            open_browser(&link);
            opened = true;
            let who = account.map(|a| format!("a conta {a}")).unwrap_or_else(|| "a conta".into());
            step(&format!("O Google quer confirmar {who}. Termine na página que abriu, nessa mesma conta. Se ela travar, copie o link e abra em outro navegador ou numa janela anônima"), Some(&link));
        }
        if start.elapsed() > WAIT {
            return Err("o Google ainda não liberou a conta; tente de novo ou use outra conta".into());
        }
        tokio::time::sleep(Duration::from_secs(5)).await;
    }
}

/* ───── OpenRouter ───── */

/// Par do PKCE: o segredo fica aqui, só o resumo dele vai na página de autorização.
fn pkce() -> Result<(String, String), String> {
    let mut raw = [0u8; 32];
    getrandom::fill(&mut raw).map_err(|e| e.to_string())?;
    let verifier = URL_SAFE_NO_PAD.encode(raw);
    let challenge = challenge_of(&verifier);
    Ok((verifier, challenge))
}

fn challenge_of(verifier: &str) -> String {
    URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes()))
}

/// Código na primeira linha do pedido que o navegador faz ao voltar. `None`: outra chamada (favicon etc.).
fn code_in(request: &str) -> Option<Result<String, String>> {
    let path = request.lines().next()?.strip_prefix("GET ")?.split_whitespace().next()?;
    let url = reqwest::Url::parse("http://localhost").ok()?.join(path).ok()?;
    if url.path() != "/callback" {
        return None;
    }
    let code = url.query_pairs().find(|(k, v)| k == "code" && !v.is_empty()).map(|(_, v)| v.into_owned());
    Some(code.ok_or_else(|| "a autorização foi recusada".into()))
}

async fn wait_code(listener: TcpListener, turn: u64) -> Result<String, String> {
    let start = Instant::now();
    loop {
        if let Some(why) = overdue(turn, start) {
            return Err(why);
        }
        let Ok(accepted) = tokio::time::timeout(Duration::from_millis(500), listener.accept()).await else { continue };
        let (mut socket, _) = accepted.map_err(|e| e.to_string())?;
        let mut buf = [0u8; 4096];
        // O navegador às vezes abre uma conexão vazia de reserva: não espera por ela.
        let n = match tokio::time::timeout(Duration::from_secs(2), socket.read(&mut buf)).await {
            Ok(Ok(n)) => n,
            _ => continue,
        };
        let Some(code) = code_in(&String::from_utf8_lossy(&buf[..n])) else {
            let _ = socket.write_all(b"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n").await;
            continue;
        };
        let text = if code.is_ok() { "Pronto. Pode fechar esta aba e voltar ao Libretto." } else { "A autorização foi recusada. Pode fechar esta aba." };
        let page = format!("HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nConnection: close\r\n\r\n<html><body style=\"font-family:sans-serif;padding:40px\">{text}</body></html>");
        let _ = socket.write_all(page.as_bytes()).await;
        let _ = socket.shutdown().await;
        return code;
    }
}

async fn openrouter(turn: u64, step: Step<'_>) -> Result<(), String> {
    let (verifier, challenge) = pkce()?;
    let listener = TcpListener::bind("127.0.0.1:0").await.map_err(|e| e.to_string())?;
    let port = listener.local_addr().map_err(|e| e.to_string())?.port();
    let link = format!(
        "https://openrouter.ai/auth?callback_url=http%3A%2F%2Flocalhost%3A{port}%2Fcallback&code_challenge={challenge}&code_challenge_method=S256"
    );
    step("Entre no OpenRouter e autorize na página que abriu no navegador", Some(&link));
    open_browser(&link);
    let code = wait_code(listener, turn).await?;
    step("Guardando a chave no cofre do Windows", None);
    let answer: serde_json::Value = reqwest::Client::new()
        .post("https://openrouter.ai/api/v1/auth/keys")
        .timeout(Duration::from_secs(30))
        .json(&serde_json::json!({ "code": code, "code_verifier": verifier, "code_challenge_method": "S256" }))
        .send()
        .await
        .map_err(|_| "sem conexão com o OpenRouter; tente de novo")?
        .json()
        .await
        .map_err(|_| "o OpenRouter respondeu algo inesperado; tente de novo")?;
    let key = answer["key"].as_str().filter(|k| !k.is_empty()).ok_or("o OpenRouter não devolveu a chave; tente de novo")?;
    check(turn)?;
    secrets::secret_set("openrouter".into(), key.into())
}

/* ───── Comandos ───── */

/// Termina quando a IA está pronta para usar. Cada passo sai no evento `ai-step`.
#[tauri::command]
pub async fn ai_connect(app: AppHandle, provider: String, how: Option<String>) -> Result<(), String> {
    let turn = TURN.fetch_add(1, Ordering::SeqCst) + 1;
    let how = how.unwrap_or_default();
    let step = |text: &str, link: Option<&str>| {
        let _ = app.emit_to("main", "ai-step", serde_json::json!({ "text": text, "link": link }));
    };
    match provider.as_str() {
        "claude" => claude(turn, &how, &step).await?,
        "antigravity" => antigravity(turn, &how, &step).await?,
        "openrouter" => openrouter(turn, &step).await?,
        other => return Err(format!("provedor desconhecido: {other}")),
    }
    // A pessoa está no navegador: chama o Libretto de volta.
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.set_focus();
    }
    Ok(())
}

#[tauri::command]
pub fn ai_connect_cancel() {
    TURN.fetch_add(1, Ordering::SeqCst);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_only_google_account_links() {
        assert_eq!(verify_link("Verify:\nhttps://accounts.google.com/v3/signin?a=1&b=2\n"), Some("https://accounts.google.com/v3/signin?a=1&b=2"));
        assert_eq!(verify_link("https://accounts.google.com.golpe.com/x https://exemplo.com"), None);
    }

    #[test]
    fn verification_link_goes_to_the_account_in_use() {
        let log = "x applyAuthResult: email=velha@gmail.com, authMethod=consumer\ny applyAuthResult: email=nova@gmail.com, authMethod=consumer\n";
        assert_eq!(account_in(log).as_deref(), Some("nova@gmail.com"));
        assert_eq!(account_in("applyAuthResult: email=, authMethod=consumer"), None);
        let link = "https://accounts.google.com/v3/signin/continue?plt=a_b-c&continue=https://developers.google.com/x&authuser";
        assert_eq!(
            for_account(link, Some("nova@gmail.com")),
            "https://accounts.google.com/v3/signin/continue?plt=a_b-c&continue=https%3A%2F%2Fdevelopers.google.com%2Fx&authuser=nova%40gmail.com"
        );
        assert_eq!(for_account(link, None), link);
    }

    #[test]
    fn pkce_follows_rfc_7636() {
        // Exemplo do apêndice B da RFC 7636.
        assert_eq!(challenge_of("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"), "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
        let (a, b) = (pkce().unwrap(), pkce().unwrap());
        assert_eq!(a.0.len(), 43);
        assert_ne!(a.0, b.0);
    }

    #[test]
    fn reads_the_code_from_the_callback() {
        assert_eq!(code_in("GET /callback?code=a%2Fb HTTP/1.1\r\nHost: x"), Some(Ok("a/b".into())));
        assert!(code_in("GET /callback?error=denied HTTP/1.1").unwrap().is_err());
        assert_eq!(code_in("GET /favicon.ico HTTP/1.1"), None);
        assert_eq!(code_in(""), None);
    }

    #[tokio::test]
    async fn callback_ignores_other_calls_and_returns_the_code() {
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let at = format!("http://127.0.0.1:{}", listener.local_addr().unwrap().port());
        let turn = TURN.load(Ordering::SeqCst);
        let wait = tokio::spawn(wait_code(listener, turn));
        assert_eq!(reqwest::get(format!("{at}/favicon.ico")).await.unwrap().status(), 404);
        let page = reqwest::get(format!("{at}/callback?code=xyz")).await.unwrap().text().await.unwrap();
        assert!(page.contains("voltar ao Libretto"));
        assert_eq!(wait.await.unwrap(), Ok("xyz".into()));
    }
}
