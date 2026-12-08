//! Fontes de pesquisa (SPEC §6.3): cada fonte é um conector independente. Aqui estão as de
//! P0 que não exigem chave (Wikipedia, Europe PMC, Crossref) e Tavily, que usa a chave do cofre.
//! As demais entram pela tela "Adicionar fonte". Se uma fonte falhar, as outras seguem.

use serde::Serialize;
use std::time::Duration;

use crate::secrets;

#[derive(Serialize, Debug, PartialEq)]
pub struct Finding {
    pub source: String,
    pub title: String,
    pub snippet: String,
    pub url: String,
}

fn client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .timeout(Duration::from_secs(20))
        .user_agent("Libretto/0.1 (pesquisa para roteiros)")
        .build()
        .map_err(|e| e.to_string())
}

fn strip_tags(s: &str) -> String {
    let mut out = String::new();
    let mut in_tag = false;
    for c in s.chars() {
        match c {
            '<' => in_tag = true,
            '>' => in_tag = false,
            _ if !in_tag => out.push(c),
            _ => {}
        }
    }
    out.replace("&quot;", "\"").replace("&amp;", "&").replace("&#39;", "'").trim().to_string()
}

async fn wikipedia(q: &str, lang: &str) -> Result<Vec<Finding>, String> {
    let url = format!("https://{lang}.wikipedia.org/w/api.php");
    let v: serde_json::Value = client()?
        .get(url)
        .query(&[("action", "query"), ("list", "search"), ("srsearch", q), ("srlimit", "5"), ("format", "json")])
        .send()
        .await
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;
    Ok(v["query"]["search"]
        .as_array()
        .map(|a| {
            a.iter()
                .filter_map(|r| {
                    let title = r["title"].as_str()?;
                    Some(Finding {
                        source: "Wikipedia".into(),
                        title: title.into(),
                        snippet: strip_tags(r["snippet"].as_str().unwrap_or_default()),
                        url: format!("https://{lang}.wikipedia.org/wiki/{}", title.replace(' ', "_")),
                    })
                })
                .collect()
        })
        .unwrap_or_default())
}

async fn europe_pmc(q: &str) -> Result<Vec<Finding>, String> {
    let v: serde_json::Value = client()?
        .get("https://www.ebi.ac.uk/europepmc/webservices/rest/search")
        .query(&[("query", q), ("format", "json"), ("pageSize", "5"), ("resultType", "lite")])
        .send()
        .await
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;
    Ok(v["resultList"]["result"]
        .as_array()
        .map(|a| {
            a.iter()
                .filter_map(|r| {
                    let title = r["title"].as_str()?;
                    let id = r["id"].as_str().unwrap_or_default();
                    let src = r["source"].as_str().unwrap_or("MED");
                    Some(Finding {
                        source: "Europe PMC".into(),
                        title: strip_tags(title),
                        snippet: format!("{} · {} · {}", r["authorString"].as_str().unwrap_or_default(), r["journalTitle"].as_str().unwrap_or_default(), r["pubYear"].as_str().unwrap_or_default()),
                        url: format!("https://europepmc.org/article/{src}/{id}"),
                    })
                })
                .collect()
        })
        .unwrap_or_default())
}

async fn crossref(q: &str) -> Result<Vec<Finding>, String> {
    let v: serde_json::Value = client()?
        .get("https://api.crossref.org/works")
        .query(&[("query", q), ("rows", "5"), ("select", "title,DOI,author,issued,container-title")])
        .send()
        .await
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;
    Ok(v["message"]["items"]
        .as_array()
        .map(|a| {
            a.iter()
                .filter_map(|r| {
                    let title = r["title"][0].as_str()?;
                    let doi = r["DOI"].as_str()?;
                    Some(Finding {
                        source: "Crossref".into(),
                        title: title.into(),
                        snippet: format!("{} · {}", r["container-title"][0].as_str().unwrap_or_default(), r["issued"]["date-parts"][0][0].as_u64().map(|y| y.to_string()).unwrap_or_default()),
                        url: format!("https://doi.org/{doi}"),
                    })
                })
                .collect()
        })
        .unwrap_or_default())
}

async fn tavily(q: &str) -> Result<Vec<Finding>, String> {
    let key = secrets::get("tavily").ok_or("falta a chave do Tavily")?;
    let v: serde_json::Value = client()?
        .post("https://api.tavily.com/search")
        .bearer_auth(key)
        .json(&serde_json::json!({"query": q, "max_results": 5}))
        .send()
        .await
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;
    Ok(v["results"]
        .as_array()
        .map(|a| {
            a.iter()
                .filter_map(|r| {
                    Some(Finding {
                        source: "Tavily".into(),
                        title: r["title"].as_str()?.into(),
                        snippet: r["content"].as_str().unwrap_or_default().chars().take(400).collect(),
                        url: r["url"].as_str()?.into(),
                    })
                })
                .collect()
        })
        .unwrap_or_default())
}

#[derive(Serialize)]
pub struct SourceError {
    source: String,
    message: String,
}

#[derive(Serialize)]
pub struct SearchResult {
    findings: Vec<Finding>,
    /// Fontes que falharam: o app avisa e segue com o resto (SPEC §5).
    errors: Vec<SourceError>,
}

/// `sources`: ids entre "wikipedia", "europepmc", "crossref", "tavily". `lang`: idioma do canal.
#[tauri::command]
pub async fn research_search(query: String, sources: Vec<String>, lang: Option<String>) -> SearchResult {
    let lang = lang.unwrap_or_else(|| "pt".into());
    let tasks = sources.into_iter().map(|s| {
        let q = query.clone();
        let l = lang.clone();
        async move {
            let r = match s.as_str() {
                "wikipedia" => wikipedia(&q, &l).await,
                "europepmc" => europe_pmc(&q).await,
                "crossref" => crossref(&q).await,
                "tavily" => tavily(&q).await,
                other => Err(format!("fonte sem conector ainda: {other}")),
            };
            (s, r)
        }
    });
    let mut findings = Vec::new();
    let mut errors = Vec::new();
    for (source, r) in futures_util::future::join_all(tasks).await {
        match r {
            Ok(mut f) => findings.append(&mut f),
            Err(message) => errors.push(SourceError { source, message }),
        }
    }
    SearchResult { findings, errors }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn strips_html() {
        assert_eq!(strip_tags(r#"a <span class="x">b</span> &amp; c"#), "a b & c");
    }
}
