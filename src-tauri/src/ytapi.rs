//! YouTube Data API (chave em Ajustes › Fontes) e Monid, usados pelos Outliers.
//!
//! Divisão do trabalho (SPEC §4.14, filtros dos Outliers): a **busca** fica com o yt-dlp, que não
//! gasta cota; a API só completa os números em lote (videos.list e channels.list: 1 unidade a cada
//! 50 itens, da cota geral de 10 mil por dia) e mede a mediana do canal (playlistItems + videos.list).
//! A busca da API (search.list, cota própria de 100 por dia) e a do Monid (pago por chamada) só
//! entram quando o yt-dlp falha.
use serde::Serialize;
use std::time::Duration;

use crate::secrets;

const API: &str = "https://www.googleapis.com/youtube/v3";

fn client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder().timeout(Duration::from_secs(20)).build().map_err(|e| e.to_string())
}

fn key() -> Result<String, String> {
    secrets::get("youtube-api").ok_or_else(|| "falta a chave da YouTube Data API".into())
}

async fn get(path: &str, query: &[(&str, String)]) -> Result<serde_json::Value, String> {
    let key = key()?;
    let resp = client()?
        .get(format!("{API}/{path}"))
        .query(query)
        .query(&[("key", key)])
        .send()
        .await
        .map_err(|e| e.to_string())?;
    let status = resp.status();
    let v: serde_json::Value = resp.json().await.map_err(|e| e.to_string())?;
    if !status.is_success() {
        let msg = v["error"]["message"].as_str().unwrap_or("erro da API do YouTube");
        return Err(if status.as_u16() == 403 && msg.to_lowercase().contains("quota") { "a cota da API do YouTube acabou hoje".into() } else { msg.to_string() });
    }
    Ok(v)
}

/// Comentários mais relevantes pela API oficial (commentThreads, 1 unidade da cota geral por página).
/// `None` quando não há chave; aí o yt-dlp lê os comentários.
pub async fn comments(id: &str, limit: u32) -> Option<Result<Vec<crate::youtube::Comment>, String>> {
    key().ok()?;
    let q = [
        ("part", "snippet".to_string()),
        ("videoId", id.to_string()),
        ("order", "relevance".into()),
        ("textFormat", "plainText".into()),
        ("maxResults", limit.clamp(1, 100).to_string()),
    ];
    Some(get("commentThreads", &q).await.map(|v| {
        v["items"]
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(|it| {
                let s = &it["snippet"]["topLevelComment"]["snippet"];
                Some(crate::youtube::Comment {
                    author: s["authorDisplayName"].as_str().unwrap_or_default().into(),
                    text: s["textDisplay"].as_str()?.into(),
                    likes: n(&s["likeCount"]),
                })
            })
            .collect()
    }))
}

fn n(v: &serde_json::Value) -> u64 {
    v.as_u64().or_else(|| v.as_str().and_then(|s| s.parse().ok())).unwrap_or(0)
}

/// Duração ISO 8601 da API ("PT1H2M3S") em segundos.
fn iso_secs(s: &str) -> u64 {
    let mut total = 0u64;
    let mut cur = 0u64;
    let mut in_time = false;
    for c in s.chars() {
        match c {
            '0'..='9' => cur = cur * 10 + u64::from(c as u8 - b'0'),
            'T' => in_time = true,
            'D' => { total += cur * 86_400; cur = 0 }
            'H' if in_time => { total += cur * 3_600; cur = 0 }
            'M' if in_time => { total += cur * 60; cur = 0 }
            'S' if in_time => { total += cur; cur = 0 }
            _ => cur = 0,
        }
    }
    total
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ApiVideo {
    id: String,
    title: String,
    channel: String,
    channel_id: String,
    views: u64,
    likes: u64,
    comments: u64,
    duration_secs: u64,
    /// AAAA-MM-DD
    published: String,
    thumbnail: String,
    /// Categoria do YouTube ("10" = Música).
    category_id: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ApiChannel {
    id: String,
    subscribers: u64,
    views: u64,
    videos: u64,
    uploads: String,
}

fn valid_id(id: &str, len: usize) -> bool {
    id.len() == len && id.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
}

/// A chave da API está no cofre?
#[tauri::command]
pub fn yt_api_ready() -> bool {
    secrets::get("youtube-api").is_some()
}

/// Números, duração e data de até centenas de vídeos, 50 por chamada.
#[tauri::command]
pub async fn yt_videos(ids: Vec<String>) -> Result<Vec<ApiVideo>, String> {
    let ids: Vec<String> = ids.into_iter().filter(|i| valid_id(i, 11)).collect();
    let mut out = Vec::new();
    for chunk in ids.chunks(50) {
        let v = get("videos", &[("part", "snippet,statistics,contentDetails".into()), ("id", chunk.join(",")), ("maxResults", "50".into())]).await?;
        for it in v["items"].as_array().into_iter().flatten() {
            let sn = &it["snippet"];
            let st = &it["statistics"];
            let th = &sn["thumbnails"];
            out.push(ApiVideo {
                id: it["id"].as_str().unwrap_or_default().into(),
                title: sn["title"].as_str().unwrap_or_default().into(),
                channel: sn["channelTitle"].as_str().unwrap_or_default().into(),
                channel_id: sn["channelId"].as_str().unwrap_or_default().into(),
                views: n(&st["viewCount"]),
                likes: n(&st["likeCount"]),
                comments: n(&st["commentCount"]),
                duration_secs: iso_secs(it["contentDetails"]["duration"].as_str().unwrap_or_default()),
                published: sn["publishedAt"].as_str().unwrap_or_default().chars().take(10).collect(),
                thumbnail: [&th["medium"], &th["high"], &th["default"]].iter().find_map(|t| t["url"].as_str()).unwrap_or_default().into(),
                category_id: sn["categoryId"].as_str().unwrap_or_default().into(),
            });
        }
    }
    Ok(out)
}

/// Inscritos, views totais e playlist de envios dos canais, 50 por chamada.
#[tauri::command]
pub async fn yt_channels(ids: Vec<String>) -> Result<Vec<ApiChannel>, String> {
    let ids: Vec<String> = ids.into_iter().filter(|i| valid_id(i, 24) && i.starts_with("UC")).collect();
    let mut out = Vec::new();
    for chunk in ids.chunks(50) {
        let v = get("channels", &[("part", "statistics,contentDetails".into()), ("id", chunk.join(",")), ("maxResults", "50".into())]).await?;
        for it in v["items"].as_array().into_iter().flatten() {
            let st = &it["statistics"];
            out.push(ApiChannel {
                id: it["id"].as_str().unwrap_or_default().into(),
                subscribers: if st["hiddenSubscriberCount"].as_bool() == Some(true) { 0 } else { n(&st["subscriberCount"]) },
                views: n(&st["viewCount"]),
                videos: n(&st["videoCount"]),
                uploads: it["contentDetails"]["relatedPlaylists"]["uploads"].as_str().unwrap_or_default().into(),
            });
        }
    }
    Ok(out)
}

/// Views dos últimos envios de um canal (para a mediana): 2 unidades.
#[tauri::command]
pub async fn yt_upload_views(uploads: String, limit: Option<u32>) -> Result<Vec<u64>, String> {
    if !uploads.starts_with("UU") || !valid_id(&uploads, 24) {
        return Err("playlist inválida".into());
    }
    let max = limit.unwrap_or(15).clamp(3, 50).to_string();
    let pl = get("playlistItems", &[("part", "contentDetails".into()), ("playlistId", uploads), ("maxResults", max)]).await?;
    let ids: Vec<String> = pl["items"].as_array().into_iter().flatten().filter_map(|i| i["contentDetails"]["videoId"].as_str().map(String::from)).collect();
    if ids.is_empty() {
        return Ok(vec![]);
    }
    let v = get("videos", &[("part", "statistics".into()), ("id", ids.join(","))]).await?;
    Ok(v["items"].as_array().into_iter().flatten().map(|i| n(&i["statistics"]["viewCount"])).collect())
}

/// Busca da API: gasta 1 das 100 buscas do dia. Devolve só os ids. Aceita o período exato
/// (`after`/`before`, AAAA-MM-DD), o que a busca da página do YouTube não aceita.
#[tauri::command]
pub async fn yt_api_search(query: String, limit: Option<u32>, after: Option<String>, before: Option<String>, region: Option<String>, lang: Option<String>) -> Result<Vec<String>, String> {
    let mut q = vec![
        ("part", "id".to_string()),
        ("type", "video".into()),
        ("q", query.chars().take(200).collect()),
        ("maxResults", limit.unwrap_or(25).clamp(1, 50).to_string()),
    ];
    if let Some(a) = after.filter(|a| a.len() == 10) {
        q.push(("publishedAfter", format!("{a}T00:00:00Z")));
    }
    if let Some(b) = before.filter(|b| b.len() == 10) {
        q.push(("publishedBefore", format!("{b}T23:59:59Z")));
    }
    if let Some(r) = region.filter(|r| r.len() == 2) {
        q.push(("regionCode", r.to_uppercase()));
    }
    if let Some(l) = lang.filter(|l| (2..=5).contains(&l.len())) {
        q.push(("relevanceLanguage", l));
    }
    let v = get("search", &q).await?;
    crate::usage::spend("youtube-api");
    Ok(v["items"].as_array().into_iter().flatten().filter_map(|i| i["id"]["videoId"].as_str().map(String::from)).collect())
}

/* ───── Monid (pago por chamada; saldo em /v1/wallet/balance) ───── */

pub const MONID: &str = "https://api.monid.ai";

/// Roda um endpoint do catálogo do Monid. Provedores assíncronos devolvem `runId`: espera o fim.
pub async fn monid_run(provider: &str, endpoint: &str, input: serde_json::Value) -> Result<serde_json::Value, String> {
    let key = secrets::get("monid").ok_or("falta a chave do Monid")?;
    let c = reqwest::Client::builder().timeout(Duration::from_secs(60)).build().map_err(|e| e.to_string())?;
    let resp = c
        .post(format!("{MONID}/v1/run"))
        .bearer_auth(&key)
        .json(&serde_json::json!({"provider": provider, "endpoint": endpoint, "input": input}))
        .send()
        .await
        .map_err(|e| e.to_string())?;
    let status = resp.status().as_u16();
    let mut v: serde_json::Value = resp.json().await.map_err(|e| e.to_string())?;
    if status == 402 {
        return Err("o saldo do Monid acabou".into());
    }
    if status >= 400 {
        return Err(v["error"]["message"].as_str().or(v["message"].as_str()).unwrap_or("erro do Monid").to_string());
    }
    if status == 202 {
        let id = v["runId"].as_str().ok_or("o Monid não devolveu o andamento")?.to_string();
        for _ in 0..30 {
            tokio::time::sleep(Duration::from_secs(2)).await;
            v = c.get(format!("{MONID}/v1/runs/{id}")).bearer_auth(&key).send().await.map_err(|e| e.to_string())?.json().await.map_err(|e| e.to_string())?;
            let state = v["status"].as_str().unwrap_or_default().to_lowercase();
            if state.contains("fail") || state.contains("error") {
                return Err("o Monid não conseguiu completar a busca".into());
            }
            if state.contains("succe") || state.contains("complete") || state == "done" {
                break;
            }
        }
    }
    if !endpoint.starts_with("/free/") {
        crate::usage::spend("monid");
    }
    Ok(v)
}

/// Todos os objetos do JSON, em qualquer nível.
pub fn objects(v: &serde_json::Value, out: &mut Vec<serde_json::Value>) {
    match v {
        serde_json::Value::Object(o) => {
            out.push(v.clone());
            o.values().for_each(|c| objects(c, out));
        }
        serde_json::Value::Array(a) => a.iter().for_each(|c| objects(c, out)),
        _ => {}
    }
}

/// Busca de vídeos pelo Monid (última reserva). Devolve os ids; os números vêm da API ou do yt-dlp.
#[tauri::command]
pub async fn monid_youtube_search(query: String) -> Result<Vec<String>, String> {
    let v = monid_run("litescrape", "/youtube/search", serde_json::json!({"query": query.chars().take(200).collect::<String>()})).await?;
    let mut all = Vec::new();
    objects(&v, &mut all);
    let mut ids: Vec<String> = Vec::new();
    for o in all {
        let id = ["video_id", "videoId", "id"].iter().find_map(|k| o[*k].as_str()).unwrap_or_default();
        if valid_id(id, 11) && !ids.iter().any(|i| i == id) {
            ids.push(id.to_string());
        }
    }
    Ok(ids)
}

/// Legendas de vídeos públicos, sem custo: 50 por hora e 200 por dia em cada conta do Monid.
const FREE_TRANSCRIPT: (&str, &str) = ("sft", "/free/youtube/transcript");

/// O texto da transcrição: inteiro (`text`) ou, se faltar, juntando os trechos com tempo.
fn transcript_of(v: &serde_json::Value) -> crate::youtube::Transcript {
    let mut all = Vec::new();
    objects(v, &mut all);
    let pieces: Vec<&serde_json::Value> = all.iter().filter(|o| o["text"].is_string() && o["startMs"].is_number()).collect();
    let whole = all.iter().filter(|o| !o["startMs"].is_number()).filter_map(|o| o["text"].as_str()).max_by_key(|t| t.len());
    let text = whole.map(String::from).unwrap_or_else(|| pieces.iter().filter_map(|o| o["text"].as_str()).collect::<Vec<_>>().join(" "));
    let secs = pieces.iter().map(|o| (o["startMs"].as_f64().unwrap_or(0.0) + o["durationMs"].as_f64().unwrap_or(0.0)) as u64 / 1000).max().unwrap_or(0);
    crate::youtube::Transcript { text: crate::youtube::tidy(&text), secs }
}

/// Transcrição pelo endpoint gratuito do Monid. O preço é conferido antes: se deixar de ser grátis, não roda.
pub async fn monid_transcript(id: &str) -> Result<crate::youtube::Transcript, String> {
    let (provider, endpoint) = FREE_TRANSCRIPT;
    let key = secrets::get("monid").ok_or("falta a chave do Monid")?;
    let info: serde_json::Value = client()?
        .post(format!("{MONID}/v1/inspect"))
        .bearer_auth(&key)
        .json(&serde_json::json!({"provider": provider, "endpoint": endpoint}))
        .send()
        .await
        .and_then(|r| r.error_for_status())
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;
    if info["price"]["amount"]["value"].as_f64() != Some(0.0) {
        return Err("a transcrição gratuita passou a ser paga".into());
    }
    Ok(transcript_of(&monid_run(provider, endpoint, serde_json::json!({"body": {"video": id}})).await?))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn joins_transcript_pieces() {
        let v = serde_json::json!({"output": {"title": "t", "transcript": [{"text": "so um", "startMs": 500, "durationMs": 900}, {"text": "I mean it", "startMs": 9000, "durationMs": 400}]}});
        assert_eq!(transcript_of(&v), crate::youtube::Transcript { text: "so um I mean it".into(), secs: 9 });
    }

    /// Usa a rede e a chave do cofre: `LIBRETTO_IDS=id,id cargo test --lib live_transcript -- --ignored --nocapture`.
    #[tokio::test]
    #[ignore]
    async fn live_transcript() {
        let ids = std::env::var("LIBRETTO_IDS").unwrap_or_else(|_| "wUrtcsDTDek".into());
        let runs = futures_util::future::join_all(ids.split(',').map(|id| async move { (id, monid_transcript(id).await) })).await;
        for (id, t) in runs {
            println!("@@{}", serde_json::json!({"id": id, "ok": t.as_ref().ok(), "erro": t.as_ref().err()}));
        }
    }

    #[test]
    fn parses_iso_durations() {
        assert_eq!(iso_secs("PT1H2M3S"), 3723);
        assert_eq!(iso_secs("PT45S"), 45);
        assert_eq!(iso_secs("P1DT1M"), 86_460);
        assert_eq!(iso_secs(""), 0);
    }

    #[test]
    fn finds_nested_ids() {
        let v = serde_json::json!({"data": {"videos_results": [{"video_id": "yTLQn9K_kH0", "title": "a"}, {"id": "x"}]}});
        let mut all = Vec::new();
        objects(&v, &mut all);
        assert!(all.iter().any(|o| o["video_id"] == "yTLQn9K_kH0"));
    }
}
