//! Coleta do YouTube (SPEC §6.3) via yt-dlp: busca, detalhes do vídeo (data, estatísticas)
//! e comentários. Os dados voltam como JSON para a interface. O multiplicador de outlier é
//! calculado aqui (views ÷ mediana do canal) quando a mediana é informada.

use serde::{Deserialize, Serialize};
use std::{process::Stdio, time::Duration};
use tokio::{io::AsyncBufReadExt, io::BufReader, process::Command, sync::Semaphore};

use crate::proc::{drain_tail, kill_tree, lossy_line, quiet};

/// No máximo 3 yt-dlp ao mesmo tempo (a interface pode pedir vários detalhes de uma vez).
static SLOTS: Semaphore = Semaphore::const_new(3);

#[derive(Serialize, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct VideoHit {
    pub id: String,
    pub title: String,
    pub channel: String,
    pub channel_id: String,
    pub views: u64,
    pub duration_secs: u64,
    pub thumbnail: String,
}

#[derive(Serialize, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct VideoDetails {
    pub id: String,
    pub title: String,
    pub channel: String,
    pub views: u64,
    pub likes: u64,
    pub comment_count: u64,
    /// AAAAMMDD
    pub upload_date: String,
    pub description: String,
}

#[derive(Serialize, Debug, PartialEq)]
pub struct Comment {
    pub author: String,
    pub text: String,
    pub likes: u64,
}

/// Cópia do yt-dlp na pasta de dados do app (onde ele pode se atualizar sozinho; a pasta do
/// programa instalado pode não aceitar escrita). Definida no início do app.
static LIVE: std::sync::OnceLock<std::path::PathBuf> = std::sync::OnceLock::new();

fn ytdlp_path() -> std::path::PathBuf {
    LIVE.get().filter(|p| p.exists()).cloned().unwrap_or_else(|| crate::proc::bundled("yt-dlp"))
}

/// O YouTube muda com frequência: no início do app, copia o yt-dlp embutido para a pasta de
/// dados (na primeira vez) e roda `yt-dlp -U` no máximo uma vez por dia, em segundo plano.
pub fn keep_updated(data_dir: std::path::PathBuf) {
    let bin = data_dir.join("bin");
    let exe = bin.join(if cfg!(windows) { "yt-dlp.exe" } else { "yt-dlp" });
    let stamp = bin.join("yt-dlp.checked");
    tauri::async_runtime::spawn(async move {
        let bundled = crate::proc::bundled("yt-dlp");
        if !exe.exists() && bundled.is_absolute() {
            if std::fs::create_dir_all(&bin).and_then(|_| std::fs::copy(&bundled, &exe)).is_err() {
                return;
            }
        }
        if !exe.exists() {
            return;
        }
        let _ = LIVE.set(exe.clone());
        let fresh = std::fs::metadata(&stamp).and_then(|m| m.modified()).ok().and_then(|t| t.elapsed().ok()).is_some_and(|d| d.as_secs() < 86_400);
        if fresh {
            return;
        }
        let mut cmd = Command::new(&exe);
        cmd.arg("-U").stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null()).kill_on_drop(true);
        quiet(&mut cmd);
        if let Ok(Ok(st)) = tokio::time::timeout(std::time::Duration::from_secs(120), cmd.status()).await {
            if st.success() {
                let _ = std::fs::write(&stamp, b"");
            }
        }
    });
}

fn ytdlp() -> Command {
    let mut cmd = Command::new(ytdlp_path());
    // Saída sempre em UTF-8, sem ler configuração do usuário, e nunca uma playlist inteira.
    cmd.args(["--ignore-config", "--no-playlist", "--encoding", "utf-8"]);
    cmd.stdin(Stdio::null()).kill_on_drop(true);
    quiet(&mut cmd);
    cmd
}

/// Id de vídeo do YouTube: 11 caracteres de [A-Za-z0-9_-].
fn valid_video_id(id: &str) -> bool {
    id.len() == 11 && id.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
}

/// Id de canal (UC + 22) ou @handle.
fn valid_channel(id: &str) -> bool {
    let body_ok = |s: &str| s.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '-' | '.'));
    if let Some(h) = id.strip_prefix('@') {
        return !h.is_empty() && h.len() <= 60 && body_ok(h);
    }
    id.len() == 24 && id.starts_with("UC") && body_ok(id)
}

fn clean_query(q: &str) -> Result<String, String> {
    let q = q.replace(['\n', '\r'], " ");
    let q = q.trim();
    if q.is_empty() || q.chars().count() > 200 {
        return Err("a busca precisa ter de 1 a 200 caracteres".into());
    }
    Ok(q.to_string())
}

async fn run_lines(mut cmd: Command, secs: u64) -> Result<Vec<String>, String> {
    let _slot = SLOTS.acquire().await.map_err(|e| e.to_string())?;
    cmd.stdout(Stdio::piped()).stderr(Stdio::piped());
    let mut child = cmd
        .spawn()
        .map_err(|e| format!("não achei o yt-dlp ({e}). Instale o yt-dlp ou ponha na pasta do app."))?;
    let pid = child.id().unwrap_or(0);
    let stdout = child.stdout.take().ok_or("sem stdout")?;
    let stderr_task = tokio::spawn(drain_tail(child.stderr.take().ok_or("sem stderr")?, 2000));
    let read = async {
        let mut reader = BufReader::new(stdout);
        let mut buf = Vec::new();
        let mut out = Vec::new();
        loop {
            buf.clear();
            if reader.read_until(b'\n', &mut buf).await.map_err(|e| e.to_string())? == 0 {
                break;
            }
            let line = lossy_line(&buf);
            if !line.is_empty() {
                out.push(line);
            }
        }
        Ok::<_, String>(out)
    };
    let lines = match tokio::time::timeout(Duration::from_secs(secs), read).await {
        Ok(r) => r?,
        Err(_) => {
            kill_tree(pid);
            return Err("o YouTube demorou demais para responder".into());
        }
    };
    let status = child.wait().await.map_err(|e| e.to_string())?;
    let stderr = stderr_task.await.unwrap_or_default();
    if !status.success() && lines.is_empty() {
        let last = stderr.lines().last().unwrap_or("").trim();
        return Err(if last.is_empty() {
            "o yt-dlp não conseguiu ler o YouTube. Tente atualizar com `yt-dlp -U`.".into()
        } else {
            format!("o yt-dlp não conseguiu ler o YouTube: {last}")
        });
    }
    Ok(lines)
}

fn num(v: &serde_json::Value) -> u64 {
    v.as_u64().or_else(|| v.as_f64().map(|f| f as u64)).unwrap_or(0)
}

fn parse_hit(line: &str) -> Option<VideoHit> {
    let v: serde_json::Value = serde_json::from_str(line).ok()?;
    Some(VideoHit {
        id: v["id"].as_str()?.to_string(),
        title: v["title"].as_str()?.to_string(),
        channel: v["channel"].as_str().or(v["uploader"].as_str()).unwrap_or_default().to_string(),
        channel_id: v["channel_id"].as_str().unwrap_or_default().to_string(),
        views: num(&v["view_count"]),
        duration_secs: num(&v["duration"]),
        thumbnail: v["thumbnails"].as_array().and_then(|t| t.last()).and_then(|t| t["url"].as_str()).unwrap_or_default().to_string(),
    })
}

fn parse_details(json: &str) -> Option<VideoDetails> {
    let v: serde_json::Value = serde_json::from_str(json).ok()?;
    Some(VideoDetails {
        id: v["id"].as_str()?.to_string(),
        title: v["title"].as_str().unwrap_or_default().to_string(),
        channel: v["channel"].as_str().unwrap_or_default().to_string(),
        views: num(&v["view_count"]),
        likes: num(&v["like_count"]),
        comment_count: num(&v["comment_count"]),
        upload_date: v["upload_date"].as_str().unwrap_or_default().to_string(),
        description: v["description"].as_str().unwrap_or_default().chars().take(2000).collect(),
    })
}

fn parse_comments(json: &str) -> Vec<Comment> {
    let Ok(v) = serde_json::from_str::<serde_json::Value>(json) else { return vec![] };
    v["comments"]
        .as_array()
        .map(|list| {
            list.iter()
                .filter_map(|c| {
                    Some(Comment {
                        author: c["author"].as_str().unwrap_or_default().to_string(),
                        text: c["text"].as_str()?.to_string(),
                        likes: num(&c["like_count"]),
                    })
                })
                .collect()
        })
        .unwrap_or_default()
}

fn url_encode(s: &str) -> String {
    s.bytes()
        .map(|b| match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => (b as char).to_string(),
            b' ' => "+".into(),
            _ => format!("%{b:02X}"),
        })
        .collect()
}

fn base64(bytes: &[u8]) -> String {
    const T: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::new();
    for c in bytes.chunks(3) {
        let n = (u32::from(c[0]) << 16) | (u32::from(*c.get(1).unwrap_or(&0)) << 8) | u32::from(*c.get(2).unwrap_or(&0));
        for i in 0..4 {
            out.push(if i <= c.len() { T[(n >> (18 - 6 * i) & 63) as usize] as char } else { '=' });
        }
    }
    out
}

/// Filtro `sp` da busca do YouTube: só vídeos e, se pedido, o período de envio (semana, mês, ano).
fn search_filter(days: Option<u32>) -> String {
    let date = match days {
        Some(d) if d <= 7 => Some(3u8),
        Some(d) if d <= 31 => Some(4),
        Some(d) if d <= 366 => Some(5),
        _ => None,
    };
    let bytes = match date {
        Some(d) => vec![0x12, 0x04, 0x08, d, 0x10, 0x01],
        None => vec![0x12, 0x02, 0x10, 0x01],
    };
    url_encode(&base64(&bytes))
}

/// Busca pela página de resultados do YouTube (sem cota). `days`: só vídeos enviados na última
/// semana, mês ou ano (a busca sem filtro traz quase só vídeos antigos, que o período descartava).
/// `region`/`lang`: país e idioma da página (gl/hl), para buscar o YouTube de outro país.
#[tauri::command]
pub async fn youtube_search(query: String, limit: Option<u32>, days: Option<u32>, region: Option<String>, lang: Option<String>) -> Result<Vec<VideoHit>, String> {
    let n = limit.unwrap_or(20).clamp(1, 50);
    let query = clean_query(&query)?;
    let mut url = format!("https://www.youtube.com/results?search_query={}&sp={}", url_encode(&query), search_filter(days));
    if let Some(r) = region.filter(|r| r.len() == 2 && r.chars().all(|c| c.is_ascii_alphabetic())) {
        url.push_str(&format!("&gl={}", r.to_uppercase()));
    }
    if let Some(l) = lang.filter(|l| (2..=5).contains(&l.len()) && l.chars().all(|c| c.is_ascii_alphabetic() || c == '-')) {
        url.push_str(&format!("&hl={l}"));
    }
    let mut cmd = ytdlp();
    cmd.args(["--flat-playlist", "--dump-json", "--no-warnings", "--skip-download", "--playlist-end"]);
    cmd.arg(n.to_string());
    cmd.arg("--").arg(url);
    Ok(run_lines(cmd, 90).await?.iter().filter_map(|l| parse_hit(l)).collect())
}

/// Últimos vídeos de um canal, para calcular a mediana de views.
#[tauri::command]
pub async fn youtube_channel_videos(channel_id: String, limit: Option<u32>) -> Result<Vec<VideoHit>, String> {
    let n = limit.unwrap_or(15).clamp(1, 50);
    if !valid_channel(&channel_id) {
        return Err("canal inválido".into());
    }
    let url = match channel_id.strip_prefix('@') {
        Some(handle) => format!("https://www.youtube.com/@{handle}/videos"),
        None => format!("https://www.youtube.com/channel/{channel_id}/videos"),
    };
    let mut cmd = ytdlp();
    cmd.args(["--flat-playlist", "--dump-json", "--no-warnings", "--skip-download", "--playlist-end"]);
    cmd.arg(n.to_string());
    cmd.arg("--").arg(url);
    Ok(run_lines(cmd, 90).await?.iter().filter_map(|l| parse_hit(l)).collect())
}

#[tauri::command]
pub async fn youtube_details(id: String) -> Result<VideoDetails, String> {
    if !valid_video_id(&id) {
        return Err("id de vídeo inválido".into());
    }
    let mut cmd = ytdlp();
    cmd.args(["--dump-json", "--no-warnings", "--skip-download", "--"]);
    cmd.arg(format!("https://www.youtube.com/watch?v={id}"));
    let lines = run_lines(cmd, 90).await?;
    lines.iter().find_map(|l| parse_details(l)).ok_or_else(|| "vídeo não encontrado".into())
}

/// Comentários mais curtidos (raio-x dos comentários, SPEC §4.3).
#[tauri::command]
pub async fn youtube_comments(id: String, limit: Option<u32>) -> Result<Vec<Comment>, String> {
    let n = limit.unwrap_or(60).clamp(1, 300);
    if !valid_video_id(&id) {
        return Err("id de vídeo inválido".into());
    }
    // Com a chave, a API oficial: o yt-dlp esbarra no "confirme que não é um robô" do YouTube.
    // Se a API falhar (cota, comentários desativados), tenta o yt-dlp.
    let api_err = match crate::ytapi::comments(&id, n).await {
        Some(Ok(list)) => return Ok(list),
        Some(Err(e)) => Some(e),
        None => None,
    };
    let mut cmd = ytdlp();
    cmd.args(["--dump-single-json", "--no-warnings", "--skip-download", "--write-comments"]);
    cmd.args(["--extractor-args", &format!("youtube:comment_sort=top;max_comments={n},all,0,0")]);
    cmd.arg("--").arg(format!("https://www.youtube.com/watch?v={id}"));
    let with_api = |e: String| match &api_err {
        Some(a) => format!("API do YouTube: {a}; yt-dlp: {e}"),
        None => e,
    };
    let lines = run_lines(cmd, 180).await.map_err(with_api)?;
    let json = lines.join("\n");
    // Sem a chave "comments" o yt-dlp não leu os comentários: é erro, não lista vazia.
    let has_key = serde_json::from_str::<serde_json::Value>(&json).is_ok_and(|v| v.get("comments").is_some_and(|c| c.is_array()));
    if !has_key {
        return Err(with_api(format!("o yt-dlp não trouxe os comentários do vídeo {id}")));
    }
    Ok(parse_comments(&json))
}

/// Fala de um vídeo, só para medir e estudar (SPEC §4.5): vive na memória e não é gravada.
#[derive(Serialize, Debug, PartialEq)]
pub struct Transcript {
    pub text: String,
    /// Fim da última legenda, em segundos (0 quando a fonte não informa).
    pub secs: u64,
}

/// O YouTube pediu "confirme que não é um robô" nesta sessão: parar de insistir com o yt-dlp.
static BLOCKED: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
/// Uma legenda por vez pelo yt-dlp, para não provocar o bloqueio.
static CAPTIONS: Semaphore = Semaphore::const_new(1);

/// Legenda no idioma falado: a automática primeiro (a editada por gente costuma vir limpa das hesitações).
fn caption_url(info: &serde_json::Value) -> Option<String> {
    let lang = info["language"].as_str().unwrap_or_default();
    let json3 = |tracks: &serde_json::Value| tracks.as_array()?.iter().find(|t| t["ext"] == "json3")?["url"].as_str().map(String::from);
    let auto = info["automatic_captions"].as_object();
    let own = info["subtitles"].as_object();
    let by = |m: Option<&serde_json::Map<String, serde_json::Value>>, ok: &dyn Fn(&str) -> bool| m?.iter().find(|(k, _)| ok(k)).and_then(|(_, t)| json3(t));
    by(auto, &|k| k.ends_with("-orig"))
        .or_else(|| by(auto, &|k| !lang.is_empty() && k == lang))
        .or_else(|| by(own, &|k| !lang.is_empty() && k.starts_with(lang)))
        .or_else(|| by(own, &|k| lang.is_empty() && k != "live_chat"))
}

/// Texto do formato json3 das legendas do YouTube.
fn parse_json3(v: &serde_json::Value) -> Transcript {
    let mut text = String::new();
    let mut end = 0;
    for e in v["events"].as_array().into_iter().flatten() {
        let Some(segs) = e["segs"].as_array() else { continue };
        end = end.max(num(&e["tStartMs"]) + num(&e["dDurationMs"]));
        segs.iter().filter_map(|s| s["utf8"].as_str()).for_each(|s| text.push_str(s));
        text.push(' ');
    }
    Transcript { text: tidy(&text), secs: end / 1000 }
}

/// Junta os espaços e tira as marcas de som das legendas ("[Music]", ">>").
pub fn tidy(text: &str) -> String {
    let mut out = String::new();
    let mut depth = 0u32;
    for c in text.chars() {
        match c {
            '[' => depth += 1,
            ']' => depth = depth.saturating_sub(1),
            '♪' | '>' => {}
            _ if depth == 0 => out.push(c),
            _ => {}
        }
    }
    out.split_whitespace().collect::<Vec<_>>().join(" ")
}

async fn ytdlp_transcript(id: &str) -> Result<Transcript, String> {
    use std::sync::atomic::Ordering::Relaxed;
    let _one = CAPTIONS.acquire().await.map_err(|e| e.to_string())?;
    if BLOCKED.load(Relaxed) {
        return Err("o YouTube pediu para confirmar que não é um robô".into());
    }
    let mut cmd = ytdlp();
    cmd.args(["--dump-json", "--no-warnings", "--skip-download", "--"]);
    cmd.arg(format!("https://www.youtube.com/watch?v={id}"));
    let lines = run_lines(cmd, 60).await.inspect_err(|e| {
        if e.contains("not a bot") {
            BLOCKED.store(true, Relaxed);
        }
    })?;
    let info: serde_json::Value = lines.iter().find_map(|l| serde_json::from_str(l).ok()).ok_or("vídeo não encontrado")?;
    let url = caption_url(&info).ok_or("o vídeo não tem legenda")?;
    let client = reqwest::Client::builder().timeout(Duration::from_secs(20)).build().map_err(|e| e.to_string())?;
    let resp = client.get(url).send().await.and_then(|r| r.error_for_status()).map_err(|e| e.without_url().to_string())?;
    let v: serde_json::Value = resp.json().await.map_err(|e| e.without_url().to_string())?;
    Ok(parse_json3(&v))
}

/// O que é falado no vídeo. Uma leitura de cada vez, e a seguinte só roda se a anterior falhar:
/// navegador interno (sem chave nem cota) → Gemini (ouve o vídeo; chave grátis) → Monid (grátis) → yt-dlp.
/// `off`: fontes desligadas em Ajustes, que nunca são usadas.
#[tauri::command]
pub async fn youtube_transcript(app: tauri::AppHandle, id: String, off: Option<Vec<String>>) -> Result<Transcript, String> {
    if !valid_video_id(&id) {
        return Err("id de vídeo inválido".into());
    }
    let mut failed = Vec::new();
    let off = off.unwrap_or_default();
    for name in ["navegador", "Gemini", "Monid", "yt-dlp"] {
        if off.iter().any(|o| o.eq_ignore_ascii_case(name)) {
            continue;
        }
        let r = match name {
            "navegador" => crate::browser::transcript(&app, &id).await,
            "Gemini" => crate::gemini::transcript(&id).await,
            "Monid" => crate::ytapi::monid_transcript(&id).await,
            _ => ytdlp_transcript(&id).await,
        };
        match r {
            Ok(t) if t.text.split_whitespace().count() >= 80 => return Ok(t),
            Ok(_) => failed.push(format!("{name}: a transcrição veio vazia")),
            Err(e) => failed.push(format!("{name}: {e}")),
        }
    }
    Err(failed.join("; "))
}

/// Multiplicador de outlier: views ÷ mediana de views do canal (SPEC §4.3).
pub fn median(mut values: Vec<u64>) -> Option<f64> {
    if values.is_empty() {
        return None;
    }
    values.sort_unstable();
    let mid = values.len() / 2;
    Some(if values.len() % 2 == 0 { (values[mid - 1] + values[mid]) as f64 / 2.0 } else { values[mid] as f64 })
}

#[derive(Deserialize)]
pub struct OutlierInput {
    pub views: u64,
    pub channel_views: Vec<u64>,
}

#[tauri::command]
pub fn outlier_multiplier(input: OutlierInput) -> Option<f64> {
    let m = median(input.channel_views)?;
    (m > 0.0).then(|| (input.views as f64 / m * 10.0).round() / 10.0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_ids() {
        assert!(valid_video_id("yTLQn9K_kH0"));
        assert!(!valid_video_id("yTLQn9K_kH0&list=PL1"));
        assert!(!valid_video_id("--exec"));
        assert!(valid_channel("UCqUotVdtX2F2smM9dDOUUYw"));
        assert!(valid_channel("@mente.em-foco"));
        assert!(!valid_channel("UC/../x"));
        assert!(!valid_channel("@a/b"));
    }

    #[test]
    fn builds_search_filter() {
        assert_eq!(base64(&[0x12, 0x04, 0x08, 0x05, 0x10, 0x01]), "EgQIBRAB");
        assert_eq!(search_filter(None), "EgIQAQ%3D%3D");
    }

    #[test]
    fn cleans_queries() {
        assert_eq!(clean_query("  a\nb ").unwrap(), "a b");
        assert!(clean_query("   ").is_err());
        assert!(clean_query(&"x".repeat(201)).is_err());
    }

    #[test]
    fn median_works() {
        assert_eq!(median(vec![]), None);
        assert_eq!(median(vec![5, 1, 3]), Some(3.0));
        assert_eq!(median(vec![1, 2, 3, 4]), Some(2.5));
    }

    #[test]
    fn multiplier_rounds_to_one_decimal() {
        let m = outlier_multiplier(OutlierInput { views: 48_000, channel_views: vec![1000, 1000, 1000] });
        assert_eq!(m, Some(48.0));
        assert_eq!(outlier_multiplier(OutlierInput { views: 10, channel_views: vec![0] }), None);
    }

    #[test]
    fn parses_flat_hit() {
        let hit = parse_hit(r#"{"id":"abc","title":"T","channel":"C","channel_id":"UC1","view_count":10,"duration":60,"thumbnails":[{"url":"u"}]}"#).unwrap();
        assert_eq!(hit.views, 10);
        assert_eq!(hit.thumbnail, "u");
    }

    #[test]
    fn reads_captions() {
        let v = serde_json::json!({"events": [{"tStartMs": 0, "dDurationMs": 2000, "segs": [{"utf8": "so um"}, {"utf8": " [Music]"}]}, {"tStartMs": 2000}, {"tStartMs": 2500, "dDurationMs": 1500, "segs": [{"utf8": "\nI mean"}]}]});
        assert_eq!(parse_json3(&v), Transcript { text: "so um I mean".into(), secs: 4 });
        let t = |u: &str| serde_json::json!([{"ext": "vtt", "url": "x"}, {"ext": "json3", "url": u}]);
        let info = serde_json::json!({"language": "en", "automatic_captions": {"en": t("a"), "en-orig": t("b")}, "subtitles": {"en-US": t("c")}});
        assert_eq!(caption_url(&info), Some("b".into()));
        let info = serde_json::json!({"language": "en", "automatic_captions": {}, "subtitles": {"en-US": t("c")}});
        assert_eq!(caption_url(&info), Some("c".into()));
    }

    #[test]
    fn parses_comments() {
        let c = parse_comments(r#"{"comments":[{"author":"a","text":"oi","like_count":3},{"author":"b"}]}"#);
        assert_eq!(c, vec![Comment { author: "a".into(), text: "oi".into(), likes: 3 }]);
    }
}
