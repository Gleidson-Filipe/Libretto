//! Navegador interno (SPEC §4.5): abre o vídeo no YouTube sem mostrar nada na tela e lê o painel
//! "Mostrar transcrição". É um script fixo, sem IA. Só roda quando falta a transcrição de um vídeo, lê um
//! por vez e fecha no fim.
//!
//! O motor é o Edge instalado, no modo sem janela dele (`--headless=new`), controlado pela porta local de
//! depuração. Sem Edge, uma janela do WebView2 fora da tela, que o YouTube barra mais vezes. O perfil é do
//! Libretto, separado e sem conta. Nada disfarça o navegador nem tenta passar pelo "confirme que não é um
//! robô": se ele aparecer, a leitura para por algumas horas e quem chamou usa as reservas.

use serde::Deserialize;
use futures_util::{SinkExt, StreamExt};
use std::{
    path::{Path, PathBuf},
    process::Stdio,
    sync::{
        Mutex,
        atomic::{AtomicBool, AtomicU32, Ordering::Relaxed},
    },
    time::{Duration, Instant},
};
use tauri::{AppHandle, Manager, PhysicalPosition, Url, WebviewUrl, WebviewWindow, WebviewWindowBuilder};
use tokio::{
    net::TcpStream,
    process::{Child, Command},
    sync::{Semaphore, oneshot},
};
use tokio_tungstenite::{MaybeTlsStream, WebSocketStream, tungstenite::Message};

use crate::youtube::{Transcript, tidy};

const PREFIX: &str = "navegador-";
/// Um vídeo por vez, para não provocar o bloqueio nem pesar na máquina.
static ONE: Semaphore = Semaphore::const_new(1);
static COUNT: AtomicU32 = AtomicU32::new(0);
static CLOSING: AtomicBool = AtomicBool::new(false);
/// Quando o YouTube pediu a confirmação pela última vez.
static BLOCKED: Mutex<Option<Instant>> = Mutex::new(None);
const PAUSE: Duration = Duration::from_secs(3 * 3600);
/// Tempo máximo de um vídeo.
const LIMIT: Duration = Duration::from_secs(40);

/// Pid do Edge aberto agora (0 = nenhum).
static EDGE: AtomicU32 = AtomicU32::new(0);

/// A janela principal fechou: o navegador escondido não pode manter o app vivo nem sobrar aberto.
pub fn close_all(app: &AppHandle) {
    CLOSING.store(true, Relaxed);
    crate::proc::kill_tree(EDGE.swap(0, Relaxed));
    for (label, w) in app.webview_windows() {
        if label.starts_with(PREFIX) {
            let _ = w.destroy();
        }
    }
}

#[derive(Deserialize, Default, Debug)]
#[serde(default)]
struct Page {
    /// "espera", "lendo", "sem-legenda", "bloqueio" ou "erro".
    state: String,
    reason: String,
    segments: Vec<(String, String)>,
}

/// Roda a cada meio segundo. Cada passo só acontece uma vez (guardado em `window.__lt`).
const SCRIPT: &str = r#"(() => { try {
  const out = (state, extra) => JSON.stringify({ state, ...extra });
  if (location.protocol === 'about:') return out('espera');
  const player = window.ytInitialPlayerResponse;
  if (location.hostname !== 'www.youtube.com' || location.pathname !== '/watch') return out(document.readyState === 'complete' ? 'erro' : 'espera', { reason: 'o YouTube abriu outra página' });
  if (!player || player.videoDetails && player.videoDetails.videoId !== '__ID__') return out('espera');
  document.querySelectorAll('video').forEach((v) => { v.muted = true; if (!v.paused) v.pause(); });
  const play = player.playabilityStatus || {};
  if (play.status && play.status !== 'OK') {
    const reason = String(play.reason || (play.messages || [])[0] || play.status);
    return out(play.status === 'LOGIN_REQUIRED' && /\bbot\b|rob[oôó]/i.test(reason) ? 'bloqueio' : 'erro', { reason });
  }
  const tracks = player.captions && player.captions.playerCaptionsTracklistRenderer && player.captions.playerCaptionsTracklistRenderer.captionTracks;
  if (!tracks || !tracks.length) return out('sem-legenda');
  const step = (window.__lt ||= { tick: 0, asked: -99 });
  step.tick++;
  const found = [...document.querySelectorAll('transcript-segment-view-model, ytd-transcript-segment-renderer')];
  if (found.length) {
    return out('lendo', { segments: found.map((s) => {
      const lines = s.innerText.split('\n').map((l) => l.trim()).filter(Boolean);
      const time = (lines.find((l) => /^\d+(:\d\d){1,2}$/.test(l)) || '');
      const label = [...s.querySelectorAll('[class*="A11y" i]')].map((e) => e.textContent.trim());
      return [time, lines.filter((l) => l !== time && !label.includes(l)).join(' ')];
    }) });
  }
  const expand = document.querySelector('#description-inline-expander #expand');
  if (expand && !step.open) { step.open = true; expand.click(); }
  const button = document.querySelector('ytd-video-description-transcript-section-renderer button');
  if (button && step.tick - step.asked > 12) { step.asked = step.tick; button.click(); }
  return out('espera');
} catch (e) { return JSON.stringify({ state: 'espera', reason: String(e) }); } })()"#;

fn edge_path() -> Option<PathBuf> {
    ["ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"]
        .iter()
        .filter_map(std::env::var_os)
        .map(|d| Path::new(&d).join(r"Microsoft\Edge\Application\msedge.exe"))
        .find(|p| p.exists())
}

/// O Edge sem janela e a conexão com a aba dele.
struct Edge {
    child: Child,
    socket: WebSocketStream<MaybeTlsStream<TcpStream>>,
    sent: u64,
}

impl Edge {
    async fn start(exe: &Path, profile: &Path) -> Result<Edge, String> {
        std::fs::create_dir_all(profile).map_err(|e| e.to_string())?;
        // O Edge escreve aqui a porta que escolheu; o arquivo da vez anterior enganaria.
        let port_file = profile.join("DevToolsActivePort");
        let _ = std::fs::remove_file(&port_file);
        let mut child = Command::new(exe)
            .args(["--headless=new", "--remote-debugging-port=0", "--no-first-run", "--no-default-browser-check", "--disable-sync", "--mute-audio", "--window-size=1300,900"])
            .arg(format!("--user-data-dir={}", profile.display()))
            .arg("about:blank")
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .kill_on_drop(true)
            .spawn()
            .map_err(|e| e.to_string())?;
        EDGE.store(child.id().unwrap_or(0), Relaxed);
        match tokio::time::timeout(Duration::from_secs(12), Self::connect(&port_file)).await {
            Ok(Some(socket)) => Ok(Edge { child, socket, sent: 0 }),
            _ => {
                Self::stop(&mut child).await;
                Err("o Edge não abriu".into())
            }
        }
    }

    async fn connect(port_file: &Path) -> Option<WebSocketStream<MaybeTlsStream<TcpStream>>> {
        // Sem proxy: a conversa é só com esta máquina.
        let http = reqwest::Client::builder().no_proxy().timeout(Duration::from_secs(3)).build().ok()?;
        loop {
            tokio::time::sleep(Duration::from_millis(150)).await;
            let Some(port) = std::fs::read_to_string(port_file).ok().and_then(|t| t.lines().next()?.parse::<u16>().ok()) else { continue };
            let Ok(resp) = http.get(format!("http://127.0.0.1:{port}/json")).send().await else { continue };
            let Ok(tabs) = resp.json::<serde_json::Value>().await else { continue };
            let Some(url) = tabs.as_array().and_then(|l| l.iter().find(|t| t["type"] == "page")?["webSocketDebuggerUrl"].as_str().map(String::from)) else { continue };
            if let Ok((socket, _)) = tokio_tungstenite::connect_async(url).await {
                return Some(socket);
            }
        }
    }

    async fn call(&mut self, method: &str, params: serde_json::Value) -> Option<serde_json::Value> {
        self.sent += 1;
        let id = self.sent;
        let ask = serde_json::json!({"id": id, "method": method, "params": params}).to_string();
        self.socket.send(Message::text(ask)).await.ok()?;
        tokio::time::timeout(Duration::from_secs(10), async {
            while let Some(Ok(m)) = self.socket.next().await {
                let Ok(v) = serde_json::from_str::<serde_json::Value>(m.to_text().unwrap_or_default()) else { continue };
                if v["id"] == id {
                    return Some(v["result"].clone());
                }
            }
            None
        })
        .await
        .ok()?
    }

    async fn stop(child: &mut Child) {
        if let Some(pid) = child.id() {
            let _ = tokio::task::spawn_blocking(move || crate::proc::kill_tree(pid)).await;
        }
        let _ = child.wait().await;
        EDGE.store(0, Relaxed);
    }

    async fn close(mut self) {
        // Pede para fechar com calma (o perfil fica íntegro); se demorar, encerra.
        let _ = self.call("Browser.close", serde_json::json!({})).await;
        if tokio::time::timeout(Duration::from_secs(4), self.child.wait()).await.is_err() {
            Self::stop(&mut self.child).await;
        }
        EDGE.store(0, Relaxed);
    }
}

enum Engine {
    Edge(Box<Edge>),
    Window(WebviewWindow),
}

impl Engine {
    async fn look(&mut self, script: &str) -> Option<Page> {
        let text = match self {
            Engine::Edge(e) => e.call("Runtime.evaluate", serde_json::json!({"expression": script, "returnByValue": true})).await?["result"]["value"].as_str()?.to_string(),
            Engine::Window(w) => look(w, script).await?,
        };
        serde_json::from_str(&text).ok()
    }

    async fn close(self) {
        match self {
            Engine::Edge(e) => e.close().await,
            Engine::Window(w) => {
                let _ = w.destroy();
            }
        }
    }
}

async fn start(app: &AppHandle, id: &str) -> Result<Engine, String> {
    let url = format!("https://www.youtube.com/watch?v={id}");
    if let Some(exe) = edge_path() {
        let profile = app.path().app_local_data_dir().map_err(|e| e.to_string())?.join("navegador-edge");
        match Edge::start(&exe, &profile).await {
            Ok(mut e) => {
                e.call("Page.navigate", serde_json::json!({"url": url})).await;
                return Ok(Engine::Edge(Box::new(e)));
            }
            Err(e) => log::warn!("navegador interno: {e}; usando o WebView2"),
        }
    }
    open(app, &url).map(Engine::Window)
}

async fn look(window: &WebviewWindow, script: &str) -> Option<String> {
    let (tx, rx) = oneshot::channel();
    let tx = Mutex::new(Some(tx));
    window
        .eval_with_callback(script, move |r| {
            if let Some(tx) = tx.lock().ok().and_then(|mut t| t.take()) {
                let _ = tx.send(r);
            }
        })
        .ok()?;
    let raw = tokio::time::timeout(Duration::from_secs(5), rx).await.ok()?.ok()?;
    // O resultado é um texto JSON dentro de um texto JSON.
    serde_json::from_str(&raw).ok()
}

/// "1:02:03" em segundos.
fn clock(t: &str) -> u64 {
    t.split(':').fold(0, |sum, n| sum * 60 + n.parse::<u64>().unwrap_or(0))
}

fn joined(segments: &[(String, String)]) -> Transcript {
    let text = segments.iter().map(|(_, t)| t.as_str()).collect::<Vec<_>>().join(" ");
    Transcript { text: tidy(&text), secs: segments.last().map_or(0, |(t, _)| clock(t)) }
}

fn open(app: &AppHandle, url: &str) -> Result<WebviewWindow, String> {
    let dir = app.path().app_local_data_dir().map_err(|e| e.to_string())?.join("navegador");
    let url = Url::parse(url).map_err(|e| e.to_string())?;
    let label = format!("{PREFIX}{}", COUNT.fetch_add(1, Relaxed));
    // Fora da tela em vez de oculta: o YouTube só monta o painel numa página que está sendo desenhada.
    // Nasce oculta e só é mostrada já do lado de fora: a posição do construtor não é respeitada.
    let window = WebviewWindowBuilder::new(app, label, WebviewUrl::External(url))
        .title("Libretto")
        .inner_size(1280.0, 900.0)
        .visible(false)
        .decorations(false)
        .shadow(false)
        .resizable(false)
        .skip_taskbar(true)
        .focused(false)
        .focusable(false)
        .data_directory(dir)
        // As três primeiras são as do Tauri; o resto: sem som e desenhando mesmo sem ninguém vendo.
        .additional_browser_args("--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,CalculateNativeWinOcclusion --mute-audio")
        .on_navigation(|u| u.scheme() == "about" || u.host_str().is_some_and(|h| ["youtube.com", "google.com"].iter().any(|d| h == *d || h.ends_with(&format!(".{d}")))))
        .on_new_window(|_, _| tauri::webview::NewWindowResponse::Deny)
        .on_download(|_, _| false)
        .build()
        .map_err(|e| e.to_string())?;
    let shown = window.set_position(PhysicalPosition::new(-20_000, -20_000)).and_then(|_| window.outer_position()).and_then(|p| if p.x < -10_000 { window.show() } else { Ok(()) });
    if let Err(e) = shown {
        let _ = window.destroy();
        return Err(e.to_string());
    }
    Ok(window)
}

async fn read(engine: &mut Engine, id: &str) -> Result<Transcript, String> {
    let script = SCRIPT.replace("__ID__", id);
    let start = Instant::now();
    let mut last = 0;
    let mut same = 0;
    while start.elapsed() < LIMIT {
        tokio::time::sleep(Duration::from_millis(500)).await;
        let Some(page) = engine.look(&script).await else { continue };
        match page.state.as_str() {
            "bloqueio" => {
                *BLOCKED.lock().map_err(|e| e.to_string())? = Some(Instant::now());
                return Err("o YouTube pediu para confirmar que não é um robô".into());
            }
            "sem-legenda" => return Err("o vídeo não tem legenda".into()),
            "erro" => return Err(page.reason),
            // Só vale quando a lista parou de crescer, para nunca devolver um pedaço.
            "lendo" => {
                same = if page.segments.len() == last { same + 1 } else { 0 };
                last = page.segments.len();
                if same >= 3 {
                    return Ok(joined(&page.segments));
                }
            }
            _ => {}
        }
    }
    Err("a transcrição não abriu a tempo".into())
}

/// Lê a transcrição de um vídeo (id já validado por quem chama).
pub async fn transcript(app: &AppHandle, id: &str) -> Result<Transcript, String> {
    let _one = ONE.acquire().await.map_err(|e| e.to_string())?;
    if CLOSING.load(Relaxed) {
        return Err("o app está fechando".into());
    }
    if BLOCKED.lock().ok().and_then(|b| *b).is_some_and(|t| t.elapsed() < PAUSE) {
        return Err("em pausa: o YouTube pediu para confirmar que não é um robô".into());
    }
    let mut engine = start(app, id).await?;
    let result = read(&mut engine, id).await;
    engine.close().await;
    result
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn joins_panel_lines() {
        let s = [("0:00".to_string(), "so um".to_string()), ("1:02:03".to_string(), "[music] I mean".to_string())];
        assert_eq!(joined(&s), Transcript { text: "so um I mean".into(), secs: 3723 });
        assert_eq!(joined(&[]), Transcript { text: String::new(), secs: 0 });
    }

    /// O Edge abre, responde e fecha sem deixar processo. Não acessa a rede.
    #[cfg(windows)]
    #[tokio::test]
    #[ignore]
    async fn edge_opens_and_closes() {
        let dir = std::env::temp_dir().join("libretto-teste-edge");
        for _ in 0..2 {
            let mut e = Edge::start(&edge_path().expect("sem Edge nesta máquina"), &dir).await.unwrap();
            let r = e.call("Runtime.evaluate", serde_json::json!({"expression": "6*7", "returnByValue": true})).await.unwrap();
            assert_eq!(r["result"]["value"], 42);
            tokio::time::sleep(Duration::from_secs(2)).await;
            e.close().await;
            assert_eq!(EDGE.load(Relaxed), 0);
        }
    }

    /// A janela fica fora da tela, sem foco, e a página continua sendo desenhada. Não acessa a rede.
    #[cfg(windows)]
    #[test]
    #[ignore]
    fn window_stays_out_of_sight() {
        let mut context = tauri::generate_context!();
        context.config_mut().app.windows.clear();
        let app = tauri::Builder::default().any_thread().build(context).unwrap();
        let handle = app.handle().clone();
        tauri::async_runtime::spawn(async move {
            let w = open(&handle, "about:blank").unwrap();
            for _ in 0..3 {
                tokio::time::sleep(Duration::from_secs(1)).await;
                let page = look(&w, "JSON.stringify({state: document.visibilityState})").await;
                println!("@@ {:?} visivel={:?} foco={:?} pagina={page:?}", w.outer_position(), w.is_visible(), w.is_focused());
            }
            handle.exit(0);
        });
        app.run(|_, _| {});
    }

    /// Abre o YouTube de verdade: `LIBRETTO_IDS=id,id cargo test --lib live_browser -- --ignored --nocapture`.
    #[cfg(windows)]
    #[test]
    #[ignore]
    fn live_browser() {
        let ids = std::env::var("LIBRETTO_IDS").unwrap_or_else(|_| "wUrtcsDTDek".into());
        let mut context = tauri::generate_context!();
        context.config_mut().app.windows.clear();
        let app = tauri::Builder::default().any_thread().build(context).unwrap();
        let handle = app.handle().clone();
        tauri::async_runtime::spawn(async move {
            for id in ids.split(',') {
                let start = Instant::now();
                let r = transcript(&handle, id).await;
                let ok = r.as_ref().ok().map(|t| (t.secs, t.text.split_whitespace().count(), t.text.chars().take(160).collect::<String>()));
                println!("@@ {id} {:.1}s {ok:?} {:?}", start.elapsed().as_secs_f32(), r.as_ref().err());
            }
            handle.exit(0);
        });
        app.run(|_, event| {
            // Entre um vídeo e outro não há janela aberta: isso não encerra o teste.
            if let tauri::RunEvent::ExitRequested { api, code: None, .. } = event {
                api.prevent_exit();
            }
        });
    }
}
