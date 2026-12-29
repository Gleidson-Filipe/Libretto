//! Consumo oficial da YouTube Data API (o projeto Google Cloud inteiro, inclusive fora do app).
//! A chave de API só busca; ler a cota pede a permissão da conta Google. Ao colar a chave do
//! YouTube, o app abre a janela de permissão do Google uma vez (OAuth de app desktop, com retorno
//! em 127.0.0.1) e guarda o token de renovação no cofre. Depois, lê o Cloud Monitoring sozinho.
//!
//! O id do cliente OAuth (tipo "App para computador", no projeto do autor) entra na compilação por
//! `LIBRETTO_GOOGLE_CLIENT_ID` e `LIBRETTO_GOOGLE_CLIENT_SECRET` (`src-tauri/.cargo/config.toml`,
//! fora do git). Sem eles, a linha do YouTube segue com a contagem do app.
use std::io::{Read, Write};
use std::time::Duration;

use crate::secrets;

const CLIENT_ID: Option<&str> = option_env!("LIBRETTO_GOOGLE_CLIENT_ID");
const CLIENT_SECRET: Option<&str> = option_env!("LIBRETTO_GOOGLE_CLIENT_SECRET");
const SCOPE: &str = "https://www.googleapis.com/auth/cloud-platform.read-only";
const REFRESH: &str = "google-refresh";

fn client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder().timeout(Duration::from_secs(15)).build().map_err(|e| e.to_string())
}

fn enc(s: &str) -> String {
    s.bytes()
        .map(|b| match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => (b as char).to_string(),
            _ => format!("%{b:02X}"),
        })
        .collect()
}

/// Abre um vídeo do YouTube no navegador padrão (só links do YouTube).
#[tauri::command]
pub fn open_video(id: String) -> Result<(), String> {
    if id.is_empty() || !id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_') {
        return Err("id de vídeo inválido".into());
    }
    open_browser(&format!("https://www.youtube.com/watch?v={id}"));
    Ok(())
}

/// Abre um link da web no navegador padrão (só http e https).
#[tauri::command]
pub fn open_link(url: String) -> Result<(), String> {
    let url = reqwest::Url::parse(&url).map_err(|_| "link inválido".to_string())?;
    if !matches!(url.scheme(), "http" | "https") {
        return Err("só links da web".into());
    }
    open_browser(url.as_str());
    Ok(())
}

pub(crate) fn open_browser(url: &str) {
    #[cfg(windows)]
    let _ = std::process::Command::new("rundll32").args(["url.dll,FileProtocolHandler", url]).spawn();
    #[cfg(not(windows))]
    let _ = std::process::Command::new("xdg-open").arg(url).spawn();
}

/// Já existe a permissão (token de renovação no cofre).
#[tauri::command]
pub fn google_connected() -> bool {
    secrets::get(REFRESH).is_some()
}

/// Abre a janela de permissão do Google e espera a volta (até 3 min).
#[tauri::command]
pub async fn google_connect() -> Result<(), String> {
    let (Some(id), Some(secret)) = (CLIENT_ID, CLIENT_SECRET) else {
        return Err("este app foi compilado sem o cliente Google".into());
    };
    let listener = std::net::TcpListener::bind("127.0.0.1:0").map_err(|e| e.to_string())?;
    let port = listener.local_addr().map_err(|e| e.to_string())?.port();
    let redirect = format!("http://127.0.0.1:{port}");
    let state = format!("{:x}", std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0));
    open_browser(&format!(
        "https://accounts.google.com/o/oauth2/v2/auth?client_id={}&redirect_uri={}&response_type=code&scope={}&access_type=offline&prompt=consent&state={state}",
        enc(id),
        enc(&redirect),
        enc(SCOPE)
    ));

    // Espera o Google devolver o navegador para 127.0.0.1 com o código.
    let expected = state.clone();
    let code = tokio::task::spawn_blocking(move || -> Result<String, String> {
        listener.set_nonblocking(false).ok();
        let deadline = std::time::Instant::now() + Duration::from_secs(180);
        loop {
            if std::time::Instant::now() > deadline {
                return Err("a permissão não foi dada a tempo".into());
            }
            let (mut s, _) = listener.accept().map_err(|e| e.to_string())?;
            let mut buf = [0u8; 4096];
            let n = s.read(&mut buf).unwrap_or(0);
            let req = String::from_utf8_lossy(&buf[..n]);
            let line = req.lines().next().unwrap_or("");
            let path = line.split_whitespace().nth(1).unwrap_or("");
            let query = path.split_once('?').map(|(_, q)| q).unwrap_or("");
            let get = |k: &str| query.split('&').find_map(|p| p.strip_prefix(&format!("{k}="))).map(String::from);
            if get("state").as_deref() != Some(expected.as_str()) {
                continue; // favicon ou outra chamada
            }
            let ok = get("code");
            let body = if ok.is_some() { "Pronto. Pode fechar esta aba e voltar ao Libretto." } else { "A permissão foi recusada. Pode fechar esta aba." };
            let _ = write!(s, "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nConnection: close\r\n\r\n<html><body style=\"font-family:sans-serif;padding:40px\">{body}</body></html>");
            return ok.ok_or_else(|| "a permissão foi recusada".to_string());
        }
    })
    .await
    .map_err(|e| e.to_string())??;

    let code = code.replace("%2F", "/");
    let v: serde_json::Value = client()?
        .post("https://oauth2.googleapis.com/token")
        .form(&[("code", code.as_str()), ("client_id", id), ("client_secret", secret), ("redirect_uri", &redirect), ("grant_type", "authorization_code")])
        .send()
        .await
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;
    let refresh = v["refresh_token"].as_str().ok_or("o Google não devolveu a permissão")?;
    secrets::secret_set(REFRESH.into(), refresh.into())
}

async fn access_token() -> Option<String> {
    let refresh = secrets::get(REFRESH)?;
    let v: serde_json::Value = client()
        .ok()?
        .post("https://oauth2.googleapis.com/token")
        .form(&[("refresh_token", refresh.as_str()), ("client_id", CLIENT_ID?), ("client_secret", CLIENT_SECRET?), ("grant_type", "refresh_token")])
        .send()
        .await
        .ok()?
        .json()
        .await
        .ok()?;
    v["access_token"].as_str().map(String::from)
}

/// Número do projeto dono da chave de API (API Keys API: lookupKey).
async fn project_of_key(token: &str, key: &str) -> Option<String> {
    let v: serde_json::Value = client().ok()?.get("https://apikeys.googleapis.com/v2/keys:lookupKey").query(&[("keyString", key)]).bearer_auth(token).send().await.ok()?.json().await.ok()?;
    // "parent": "projects/123456/locations/global"
    v["parent"].as_str()?.split('/').nth(1).map(String::from)
}

/// Meia-noite de hoje no Pacífico (quando a cota do YouTube renova), em RFC 3339 UTC.
fn pacific_midnight_utc() -> (String, String) {
    let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs() as i64).unwrap_or(0);
    let start = (now - 8 * 3_600).div_euclid(86_400) * 86_400 + 8 * 3_600;
    (rfc3339(start), rfc3339(now))
}

fn rfc3339(secs: i64) -> String {
    let days = secs.div_euclid(86_400);
    let rem = secs.rem_euclid(86_400);
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = yoe + era * 400 + i64::from(m <= 2);
    format!("{y:04}-{m:02}-{d:02}T{:02}:{:02}:{:02}Z", rem / 3_600, rem % 3_600 / 60, rem % 60)
}

/// Uso oficial da busca do YouTube hoje no projeto da chave: (usado, limite).
/// Lê `serviceruntime.googleapis.com/quota/rate/net_usage` do Cloud Monitoring.
pub async fn youtube_quota(key: &str) -> Option<(f64, f64)> {
    let token = access_token().await?;
    let project = project_of_key(&token, key).await?;
    let (start, end) = pacific_midnight_utc();
    let v: serde_json::Value = client()
        .ok()?
        .get(format!("https://monitoring.googleapis.com/v3/projects/{project}/timeSeries"))
        .bearer_auth(&token)
        .query(&[
            ("filter", "metric.type=\"serviceruntime.googleapis.com/quota/rate/net_usage\" AND resource.type=\"consumer_quota\" AND resource.label.service=\"youtube.googleapis.com\""),
            ("interval.startTime", start.as_str()),
            ("interval.endTime", end.as_str()),
            ("aggregation.alignmentPeriod", "86400s"),
            ("aggregation.perSeriesAligner", "ALIGN_SUM"),
        ])
        .send()
        .await
        .ok()?
        .json()
        .await
        .ok()?;
    let series = v["timeSeries"].as_array();
    let sum = |want_search: bool| -> Option<f64> {
        let mut total = None;
        for s in series? {
            let metric = s["metric"]["labels"]["quota_metric"].as_str().unwrap_or("");
            if metric.contains("search") != want_search {
                continue;
            }
            let pts: f64 = s["points"].as_array()?.iter().filter_map(|p| p["value"]["int64Value"].as_str().and_then(|x| x.parse::<f64>().ok()).or(p["value"]["doubleValue"].as_f64())).sum();
            *total.get_or_insert(0.0) += pts;
        }
        total
    };
    // Cota própria da busca (100 por dia); sem ela na série, a cota geral de 10 mil unidades.
    match sum(true) {
        Some(u) => Some((u, 100.0)),
        None if v.get("timeSeries").is_none() => Some((0.0, 100.0)), // nenhum uso hoje
        None => sum(false).map(|u| (u, 10_000.0)),
    }
}
