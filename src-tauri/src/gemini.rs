//! API do Gemini, só para ouvir vídeos do YouTube quando o navegador interno não consegue a transcrição
//! (SPEC §4.5). Não escreve nem pesquisa nada. O plano grátis aceita até 8 h de vídeo por dia; a conta do
//! dia fica em `usage.rs`.

use std::time::Duration;

use crate::{
    secrets,
    youtube::{Transcript, tidy},
};

const API: &str = "https://generativelanguage.googleapis.com/v1beta";
/// Tem plano grátis e aceita só o áudio do vídeo.
const MODEL: &str = "gemini-3.5-flash-lite";
/// Tokens por segundo de vídeo só com áudio, para saber a duração ouvida. A documentação fala em 32, mas a API
/// cobrou 25 em três vídeos de 3 a 16 min (2026-12-26), e os conta como "video".
const AUDIO_PER_SEC: f64 = 25.0;
/// Segundos por pedido e o máximo de pedidos por vídeo (3 h).
const PART: u64 = 600;
const MAX_PARTS: u64 = 18;
const PROMPT: &str = "Transcribe everything that is said in this video, verbatim, in the original language. Keep every hesitation, filler word, repetition, false start and self-correction exactly as spoken (um, uh, you know, é…, tipo). Do not clean up, summarize or translate. Output only the spoken words as plain text: no timestamps, speaker names or notes.";

fn client(secs: u64) -> Result<reqwest::Client, String> {
    reqwest::Client::builder().timeout(Duration::from_secs(secs)).build().map_err(|e| e.to_string())
}

async fn json(resp: reqwest::Response) -> Result<serde_json::Value, String> {
    let status = resp.status().as_u16();
    let v: serde_json::Value = resp.json().await.unwrap_or_default();
    if status < 400 {
        return Ok(v);
    }
    let message = v["error"]["message"].as_str().unwrap_or_default();
    Err(match status {
        429 => "a cota grátis do Gemini acabou por agora".into(),
        401 | 403 => "o Gemini recusou a chave".into(),
        400 if message.to_lowercase().contains("api key") => "o Gemini recusou a chave".into(),
        _ if message.is_empty() => format!("o Gemini respondeu com o erro {status}"),
        _ => message.chars().take(160).collect(),
    })
}

/// Confere a chave sem gastar cota: pede só os dados do modelo.
pub async fn check() -> Result<(), String> {
    let key = secrets::get("gemini").ok_or("falta a chave do Gemini")?;
    let resp = client(20)?.get(format!("{API}/models/{MODEL}")).header("x-goog-api-key", key).send().await.map_err(|e| e.without_url().to_string())?;
    json(resp).await.map(|_| ())
}

/// Texto do último `model_output` e segundos de áudio ouvidos.
fn parse(v: &serde_json::Value) -> (String, f64) {
    let steps = v["steps"].as_array().cloned().unwrap_or_default();
    let text = steps
        .iter()
        .filter(|s| s["type"] == "model_output")
        .flat_map(|s| s["content"].as_array().cloned().unwrap_or_default())
        .filter_map(|c| c["text"].as_str().map(String::from))
        .collect::<Vec<_>>()
        .join(" ");
    let audio = v["usage"]["input_tokens_by_modality"].as_array().into_iter().flatten().filter(|m| m["modality"] == "video" || m["modality"] == "audio").filter_map(|m| m["tokens"].as_f64()).sum::<f64>();
    (text, audio / AUDIO_PER_SEC)
}

/// Um pedaço do vídeo a partir de `from`: o que é falado e quantos segundos havia.
async fn part(key: &str, id: &str, from: u64) -> Result<(String, f64), String> {
    let body = serde_json::json!({
        "model": MODEL,
        "store": false,
        "input": [
            {"type": "video", "uri": format!("https://www.youtube.com/watch?v={id}"), "processing": {
                "type": "static", "content_layers": ["audio"], "start_offset": format!("{from}s"), "end_offset": format!("{}s", from + PART)
            }},
            {"type": "text", "text": PROMPT}
        ]
    });
    let resp = client(120)?.post(format!("{API}/interactions")).header("x-goog-api-key", key).json(&body).send().await.map_err(|e| e.without_url().to_string())?;
    let v = json(resp).await?;
    let (text, secs) = parse(&v);
    crate::usage::spend_amount("gemini", secs / 60.0);
    match v["status"].as_str() {
        Some("completed") => Ok((text, secs)),
        other => Err(format!("o Gemini não terminou ({})", other.unwrap_or("sem resposta"))),
    }
}

/// Por partes: num vídeo de 52 min pedido inteiro, o modelo pulou dois terços da fala e respondeu "completed".
pub async fn transcript(id: &str) -> Result<Transcript, String> {
    let key = secrets::get("gemini").ok_or("falta a chave do Gemini")?;
    let (mut text, mut total) = (String::new(), 0.0);
    for n in 0..MAX_PARTS {
        if crate::usage::spent_out("gemini") {
            return Err("as 8 h de vídeo grátis de hoje acabaram".into());
        }
        let (more, secs) = part(&key, id, n * PART).await?;
        #[cfg(test)]
        println!("parte {n}: {secs:.0} s, {} palavras", more.split_whitespace().count());
        text.push_str(&more);
        text.push(' ');
        total += secs;
        if secs < PART as f64 - 5.0 {
            break;
        }
    }
    Ok(Transcript { text: tidy(&text), secs: total as u64 })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_answer() {
        let v = serde_json::json!({"status": "completed", "steps": [{"type": "thought"}, {"type": "model_output", "content": [{"type": "text", "text": "so um"}]}], "usage": {"input_tokens_by_modality": [{"modality": "text", "tokens": 70}, {"modality": "video", "tokens": 2500}]}});
        assert_eq!(parse(&v), ("so um".to_string(), 100.0));
    }

    /// Usa a rede, a chave do cofre e a cota: `LIBRETTO_IDS=id,id cargo test --lib live_gemini -- --ignored --nocapture`.
    #[tokio::test]
    #[ignore]
    async fn live_gemini() {
        println!("@@ chave: {:?}", check().await);
        let ids = std::env::var("LIBRETTO_IDS").unwrap_or_else(|_| "wUrtcsDTDek".into());
        let runs = futures_util::future::join_all(ids.split(',').map(|id| async move {
            let start = std::time::Instant::now();
            (id, transcript(id).await, start.elapsed().as_secs())
        }))
        .await;
        for (id, t, took) in runs {
            println!("@@{}", serde_json::json!({"id": id, "levou": took, "ok": t.as_ref().ok(), "erro": t.as_ref().err()}));
        }
    }
}
