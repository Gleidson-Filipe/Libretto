//! Fontes de pesquisa (SPEC §6.3): cada fonte é um conector independente. Aqui estão as de
//! P0 que não exigem chave (Wikipedia, Europe PMC, Crossref) e Tavily, que usa a chave do cofre.
//! As demais entram pela tela "Adicionar fonte". Se uma fonte falhar, as outras seguem.

use serde::{Deserialize, Serialize};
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

/// Texto de um estudo para a IA ler: revista e ano + o resumo do artigo. Só com o título, os achados repetiam o título
/// (usuário, 2026-12-29). Resumo comprido perde o meio: o que o estudo encontrou vem no fim.
fn study(head: &str, summary: &str) -> String {
    let marked = summary.replace("</h4>", ": ").replace("</jats:title>", ": ").replace("</AbstractText>", " ");
    let words = strip_tags(&marked).split_whitespace().collect::<Vec<_>>().join(" ");
    if words.is_empty() {
        return format!("{head} · (sem resumo)");
    }
    let n = words.chars().count();
    if n <= 1500 {
        return format!("{head} · {words}");
    }
    let start: String = words.chars().take(500).collect();
    let end: String = words.chars().skip(n - 1000).collect();
    format!("{head} · {start} … {end}")
}

/// O OpenAlex entrega o resumo como índice (palavra → posições).
fn from_index(index: &serde_json::Value) -> String {
    let mut words: Vec<(u64, &str)> = index
        .as_object()
        .map(|o| o.iter().flat_map(|(w, at)| at.as_array().into_iter().flatten().filter_map(move |p| Some((p.as_u64()?, w.as_str())))).collect())
        .unwrap_or_default();
    words.sort_unstable();
    words.into_iter().map(|(_, w)| w).collect::<Vec<_>>().join(" ")
}

/// Resumos do PubMed (XML do efetch), por PMID.
fn pubmed_abstracts(xml: &str) -> std::collections::HashMap<String, String> {
    let between = |s: &str, a: &str, b: &str| -> Option<String> {
        let from = s.find(a)? + a.len();
        Some(s[from..from + s[from..].find(b)?].to_string())
    };
    xml.split("<PubmedArticle>")
        .skip(1)
        .filter_map(|art| {
            let id = between(art, "<PMID", "</PMID>")?;
            Some((id.split('>').nth(1)?.to_string(), between(art, "<Abstract>", "</Abstract>")?))
        })
        .collect()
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
        .query(&[("query", q), ("format", "json"), ("pageSize", "5"), ("resultType", "core")])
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
                        snippet: study(
                            &format!("{} · {}", r["journalInfo"]["journal"]["title"].as_str().unwrap_or_default(), r["pubYear"].as_str().unwrap_or_default()),
                            r["abstractText"].as_str().unwrap_or_default(),
                        ),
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
        .query(&[("query", q), ("rows", "5"), ("select", "title,DOI,author,issued,container-title,abstract")])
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
                        snippet: study(
                            &format!("{} · {}", r["container-title"][0].as_str().unwrap_or_default(), r["issued"]["date-parts"][0][0].as_u64().map(|y| y.to_string()).unwrap_or_default()),
                            r["abstract"].as_str().unwrap_or_default(),
                        ),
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

/// Conector montado pelo agente em "Adicionar fonte" (SPEC §6.3). Só GET em JSON.
/// `url` aceita {q}, {lang} e {key}; os campos são caminhos com ponto ("data.items", "author.0.name").
#[derive(Deserialize, Clone, Debug)]
pub struct Connector {
    pub id: String,
    pub name: String,
    pub url: String,
    pub results: String,
    pub title: String,
    #[serde(default)]
    pub snippet: Option<String>,
    /// Campo com o link, ou modelo com {campo} (ex.: "https://site/{id}").
    pub link: String,
    /// Cabeçalho onde vai a chave (ex.: "Authorization: Bearer {key}" ou "x-api-key: {key}").
    #[serde(default)]
    pub key_header: Option<String>,
    #[serde(default)]
    pub needs_key: bool,
}

fn pick<'a>(v: &'a serde_json::Value, path: &str) -> &'a serde_json::Value {
    if path.is_empty() {
        return v;
    }
    path.split('.').fold(v, |cur, k| match k.parse::<usize>() {
        Ok(i) if cur.is_array() => &cur[i],
        _ => &cur[k],
    })
}

fn as_text(v: &serde_json::Value) -> String {
    match v {
        serde_json::Value::String(s) => strip_tags(s),
        serde_json::Value::Null => String::new(),
        serde_json::Value::Array(a) => a.iter().map(as_text).filter(|s| !s.is_empty()).collect::<Vec<_>>().join(", "),
        other => other.to_string(),
    }
}

fn fill_link(tpl: &str, item: &serde_json::Value) -> String {
    if !tpl.contains('{') {
        return as_text(pick(item, tpl));
    }
    let mut out = String::new();
    let mut rest = tpl;
    while let Some(s) = rest.find('{') {
        out.push_str(&rest[..s]);
        match rest[s..].find('}') {
            Some(e) => {
                out.push_str(&as_text(pick(item, &rest[s + 1..s + e])));
                rest = &rest[s + e + 1..];
            }
            None => {
                out.push_str(&rest[s..]);
                rest = "";
            }
        }
    }
    out.push_str(rest);
    out
}

fn enc(s: &str) -> String {
    s.bytes()
        .map(|b| match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => (b as char).to_string(),
            _ => format!("%{b:02X}"),
        })
        .collect()
}

pub async fn run_connector(c: &Connector, q: &str, lang: &str) -> Result<Vec<Finding>, String> {
    let key = if c.needs_key { Some(secrets::get(&format!("fonte-{}", c.id)).ok_or("falta a chave desta fonte")?) } else { None };
    run_connector_with(c, q, lang, key).await
}

async fn run_connector_with(c: &Connector, q: &str, lang: &str, key: Option<String>) -> Result<Vec<Finding>, String> {
    let key = key.unwrap_or_default();
    let url = c.url.replace("{q}", &enc(q)).replace("{lang}", lang).replace("{key}", &enc(&key));
    if !url.starts_with("https://") && !url.starts_with("http://") {
        return Err("endereço inválido".into());
    }
    let mut req = client()?.get(url).header("Accept", "application/json");
    if let Some(h) = c.key_header.as_deref().filter(|h| h.contains(':')) {
        let (name, value) = h.split_once(':').unwrap();
        req = req.header(name.trim(), value.trim().replace("{key}", &key));
    }
    let resp = req.send().await.map_err(|e| e.to_string())?;
    let status = resp.status();
    let body = resp.text().await.map_err(|e| e.to_string())?;
    let head: String = body.chars().take(600).collect();
    if !status.is_success() {
        return Err(format!("a fonte respondeu {status}: {head}"));
    }
    let v: serde_json::Value = serde_json::from_str(&body).map_err(|_| format!("resposta não é JSON: {head}"))?;
    let items = pick(&v, &c.results).as_array().ok_or_else(|| format!("não achei a lista de resultados em \"{}\": {head}", c.results))?;
    Ok(items
        .iter()
        .take(5)
        .filter_map(|it| {
            let title = as_text(pick(it, &c.title));
            if title.is_empty() {
                return None;
            }
            Some(Finding {
                source: c.name.clone(),
                title,
                snippet: c.snippet.as_deref().map(|p| as_text(pick(it, p))).unwrap_or_default().chars().take(400).collect(),
                url: fill_link(&c.link, it),
            })
        })
        .collect())
}

/* ───── Reconhecimento automático (sem IA) ─────
   O criador cola a URL de uma busca qualquer (com a palavra buscada e, se houver, a chave).
   O algoritmo acha o parâmetro da busca e o da chave, chama a API, acha a lista de resultados
   no JSON e os campos de título, resumo e link pelos nomes mais comuns. */

const QUERY_PARAMS: &[&str] = &["q", "query", "search", "term", "keyword", "keywords", "text", "s", "qterm", "srsearch", "busca", "searchterm", "search_query"];
const KEY_PARAMS: &[&str] = &["key", "api_key", "apikey", "api-key", "token", "access_token", "access_key", "apiKey", "appid", "app_key", "auth"];
const TITLE_FIELDS: &[&str] = &["title", "name", "headline", "display_name", "webTitle", "titulo", "label", "heading", "story_title"];
const SNIPPET_FIELDS: &[&str] = &["description", "snippet", "abstract", "summary", "content", "text", "excerpt", "body", "introducao", "subtitle", "sectionName", "author"];
const LINK_FIELDS: &[&str] = &["url", "link", "href", "webUrl", "html_url", "permalink", "doi", "id", "uri"];

fn split_url(url: &str) -> (String, Vec<(String, String)>) {
    let (base, qs) = url.split_once('?').unwrap_or((url, ""));
    let pairs = qs
        .split('&')
        .filter(|p| !p.is_empty())
        .map(|p| {
            let (k, v) = p.split_once('=').unwrap_or((p, ""));
            (k.to_string(), v.to_string())
        })
        .collect();
    (base.to_string(), pairs)
}

/// A maior lista de objetos do JSON e o caminho até ela.
fn find_list(v: &serde_json::Value, path: &str, best: &mut Option<(String, usize)>) {
    match v {
        serde_json::Value::Array(a) => {
            let objs = a.iter().filter(|x| x.is_object()).count();
            if objs > 0 && best.as_ref().map_or(true, |(_, n)| objs > *n) {
                *best = Some((path.to_string(), objs));
            }
        }
        serde_json::Value::Object(o) => {
            for (k, child) in o {
                let p = if path.is_empty() { k.clone() } else { format!("{path}.{k}") };
                find_list(child, &p, best);
            }
        }
        _ => {}
    }
}

/// Primeiro campo (até um nível de profundidade) cujo nome está na lista e que tem texto.
fn find_field(item: &serde_json::Value, names: &[&str], want_link: bool) -> Option<String> {
    let ok = |v: &serde_json::Value| {
        let t = as_text(v);
        !t.is_empty() && (!want_link || t.starts_with("http") || t.starts_with("10."))
    };
    let obj = item.as_object()?;
    for n in names {
        if let Some(v) = obj.get(*n) {
            if ok(v) {
                return Some((*n).to_string());
            }
            if let Some(first) = v.as_array().and_then(|a| a.first()) {
                if ok(first) {
                    return Some(format!("{n}.0"));
                }
            }
        }
    }
    for (k, v) in obj {
        if let Some(inner) = v.as_object() {
            for n in names {
                if inner.get(*n).map_or(false, ok) {
                    return Some(format!("{k}.{n}"));
                }
            }
        }
    }
    None
}

fn host_name(base: &str) -> String {
    let host = base.trim_start_matches("https://").trim_start_matches("http://").split('/').next().unwrap_or("");
    let parts: Vec<&str> = host.split('.').filter(|p| !["www", "api", "com", "org", "net", "io", "br", "gov", "dev", "co"].contains(p)).collect();
    let name = parts.first().copied().unwrap_or(host);
    let mut c = name.chars();
    c.next().map(|f| f.to_uppercase().collect::<String>() + c.as_str()).unwrap_or_default()
}

#[derive(Serialize)]
pub struct Detected {
    connector: serde_json::Value,
    /// Chave achada na URL: o app grava no cofre e ela não fica no conector.
    key: Option<String>,
    sample: Vec<Finding>,
}

#[tauri::command]
pub async fn connector_detect(url: String, key: Option<String>) -> Result<Detected, String> {
    let url = url.trim().to_string();
    if !url.starts_with("https://") && !url.starts_with("http://") {
        return Err("cole a URL completa de uma busca, começando com https://".into());
    }
    let (base, pairs) = split_url(&url);
    let qp = pairs
        .iter()
        .find(|(k, _)| QUERY_PARAMS.iter().any(|q| q.eq_ignore_ascii_case(k)))
        .map(|(k, _)| k.clone());
    let kp = pairs.iter().find(|(k, _)| KEY_PARAMS.iter().any(|q| q.eq_ignore_ascii_case(k))).cloned();
    let found_key = kp.as_ref().map(|(_, v)| v.clone()).filter(|v| !v.is_empty()).or(key.filter(|k| !k.trim().is_empty()));

    // Modelo: a busca vira {q} e a chave vira {key}. Sem parâmetro de busca, a palavra pode estar no caminho.
    let mut tpl_pairs = Vec::new();
    for (k, v) in &pairs {
        if Some(k) == qp.as_ref() {
            tpl_pairs.push(format!("{k}={{q}}"));
        } else if kp.as_ref().map_or(false, |(kk, _)| kk == k) {
            tpl_pairs.push(format!("{k}={{key}}"));
        } else {
            tpl_pairs.push(format!("{k}={v}"));
        }
    }
    let mut tpl_base = base.clone();
    if qp.is_none() {
        let last = base.rsplit('/').next().unwrap_or("").to_string();
        if last.is_empty() || last.contains('.') {
            return Err("não achei a palavra buscada na URL. Use uma URL de busca com q=, query= ou search=".into());
        }
        tpl_base = format!("{}{{q}}", &base[..base.len() - last.len()]);
    }
    let template = if tpl_pairs.is_empty() { tpl_base } else { format!("{tpl_base}?{}", tpl_pairs.join("&")) };

    // Chave sem lugar na URL: tenta os cabeçalhos mais comuns.
    let header_options: Vec<Option<&str>> = if found_key.is_some() && kp.is_none() {
        vec![Some("Authorization: Bearer {key}"), Some("x-api-key: {key}"), Some("X-Api-Key: {key}")]
    } else {
        vec![None]
    };
    let mut last_err = String::from("a API não respondeu");
    for header in header_options {
        let mut req = client()?.get(&url).header("Accept", "application/json");
        if let (Some(h), Some(k)) = (header, &found_key) {
            let (n, v) = h.split_once(':').unwrap();
            req = req.header(n.trim(), v.trim().replace("{key}", k));
        }
        let v = match read_json(req.send().await.map_err(|e| e.to_string())?).await {
            Ok(v) => v,
            Err(e) => {
                last_err = e;
                continue;
            }
        };
        let mut best = None;
        find_list(&v, "", &mut best);
        let (results, _) = best.ok_or("a resposta não tem uma lista de resultados")?;
        let items = pick(&v, &results);
        let first = items.as_array().and_then(|a| a.iter().find(|x| x.is_object())).ok_or("a lista de resultados veio vazia; teste com outra palavra")?;
        let title = find_field(first, TITLE_FIELDS, false).ok_or("não reconheci o campo de título nos resultados")?;
        let snippet = find_field(first, SNIPPET_FIELDS, false).filter(|s| *s != title);
        let link = find_field(first, LINK_FIELDS, true).map(|l| if l.ends_with("doi") { format!("https://doi.org/{{{l}}}") } else { l }).unwrap_or_default();
        let name = host_name(&base);
        let id = name.to_lowercase().chars().filter(|c| c.is_ascii_alphanumeric()).collect::<String>();
        let connector = serde_json::json!({
            "id": if id.is_empty() { "fonte".to_string() } else { id },
            "name": name,
            "purpose": "busca adicionada por você",
            "url": template,
            "results": results,
            "title": title,
            "snippet": snippet,
            "link": link,
            "key_header": header,
            "needs_key": found_key.is_some(),
        });
        let c: Connector = serde_json::from_value(connector.clone()).map_err(|e| e.to_string())?;
        let sample = map_items(items, &c.name, &c.title, c.snippet.as_deref().unwrap_or(""), &c.link);
        return Ok(Detected { connector, key: found_key, sample });
    }
    Err(last_err)
}

/// Testa um conector antes de gravar.
#[tauri::command]
pub async fn connector_test(connector: Connector, query: String) -> Result<Vec<Finding>, String> {
    run_connector(&connector, &query, "pt").await
}

/* ───── "Adicionar fonte" pelo nome, link e chave ─────
   O app junta o texto da documentação; a IA (na interface) monta o conector uma vez;
   `connector_try` testa com a chave digitada, antes de ela ir para o cofre. */

/// Texto de uma página: pelo Firecrawl Local, se houver; senão, o HTML sem as tags.
async fn page_text(url: &str) -> Result<String, String> {
    if crate::reader::available() {
        if let Ok(md) = crate::reader::read(url).await {
            return Ok(md);
        }
    }
    let html = client()?.get(url).send().await.map_err(|e| e.to_string())?.text().await.map_err(|e| e.to_string())?;
    Ok(strip_tags(&html))
}

/// Documentação da API. Com link, lê a página; só com o nome, acha as páginas pelas buscas web ligadas.
#[tauri::command]
pub async fn connector_docs(name: String, link: Option<String>) -> Result<String, String> {
    let mut urls: Vec<String> = Vec::new();
    if let Some(l) = link.map(|l| l.trim().to_string()).filter(|l| !l.is_empty()) {
        if !l.starts_with("http") {
            return Err("o link precisa começar com https://".into());
        }
        urls.push(l);
    } else {
        let q = format!("{} API search endpoint documentation", name.trim());
        for id in ["serper", "tavily", "exa"] {
            if let Ok(found) = run_source(id, &q, "en", None).await {
                urls.extend(found.into_iter().map(|f| f.url).filter(|u| u.starts_with("http")).take(2));
                if !urls.is_empty() {
                    break;
                }
            }
        }
        if urls.is_empty() {
            return Err("não achei a documentação; cole o link da página da API".into());
        }
    }
    let mut out = String::new();
    for u in &urls {
        if let Ok(t) = page_text(u).await {
            out.push_str(&format!("\n\n=== {u} ===\n"));
            out.extend(t.chars().take(30_000));
        }
    }
    if out.trim().is_empty() {
        return Err("não consegui ler a documentação; tente outro link".into());
    }
    Ok(out)
}

/// Testa um conector com a chave digitada (ainda fora do cofre).
#[tauri::command]
pub async fn connector_try(connector: Connector, key: Option<String>, query: String) -> Result<Vec<Finding>, String> {
    let key = key.filter(|k| !k.trim().is_empty()).map(|k| k.trim().to_string());
    if connector.needs_key && key.is_none() {
        return Err("esta API pede chave; cole a chave".into());
    }
    run_connector_with(&connector, &query, "pt", key).await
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

/* ───── Conectores fixos das demais fontes da tabela de Ajustes (sem IA) ───── */

async fn read_json(resp: reqwest::Response) -> Result<serde_json::Value, String> {
    let status = resp.status();
    if status.as_u16() == 401 || status.as_u16() == 403 {
        return Err("a chave foi recusada".into());
    }
    if status.as_u16() == 402 {
        return Err("os créditos acabaram".into());
    }
    if status.as_u16() == 429 {
        return Err("cota esgotada ou muitas chamadas seguidas".into());
    }
    if !status.is_success() {
        return Err(format!("a fonte respondeu {status}"));
    }
    let body = resp.text().await.map_err(|e| e.to_string())?;
    serde_json::from_str(&body).map_err(|e| {
        // O GDELT responde 200 com texto puro quando recebe chamadas demais.
        if body.starts_with("Please limit") { "muitas chamadas seguidas".to_string() } else { format!("resposta inesperada: {e}") }
    })
}

/// Fontes sem chave que limitam o ritmo (GDELT: uma chamada a cada 5 s). A pesquisa roda várias buscas em paralelo, então cada uma espera a vez.
async fn pace(slot: &'static tokio::sync::Mutex<Option<std::time::Instant>>, gap: Duration) {
    let mut last = slot.lock().await;
    if let Some(t) = *last {
        let wait = gap.saturating_sub(t.elapsed());
        if !wait.is_zero() {
            tokio::time::sleep(wait).await;
        }
    }
    *last = Some(std::time::Instant::now());
}
static GDELT_SLOT: tokio::sync::Mutex<Option<std::time::Instant>> = tokio::sync::Mutex::const_new(None);

fn need_key(name: &str) -> Result<String, String> {
    secrets::get(name).ok_or_else(|| "falta a chave".to_string())
}

fn map_items(v: &serde_json::Value, source: &str, title: &str, snippet: &str, link: &str) -> Vec<Finding> {
    v.as_array()
        .map(|a| {
            a.iter()
                .take(5)
                .filter_map(|it| {
                    let t = as_text(pick(it, title));
                    if t.is_empty() {
                        return None;
                    }
                    Some(Finding {
                        source: source.into(),
                        title: t,
                        snippet: as_text(pick(it, snippet)).chars().take(400).collect(),
                        url: fill_link(link, it),
                    })
                })
                .collect()
        })
        .unwrap_or_default()
}

async fn exa(q: &str) -> Result<Vec<Finding>, String> {
    let key = need_key("exa")?;
    let v = read_json(client()?.post("https://api.exa.ai/search").header("x-api-key", key)
        .json(&serde_json::json!({"query": q, "numResults": 5, "contents": {"text": {"maxCharacters": 400}}})).send().await.map_err(|e| e.to_string())?).await?;
    // O Exa informa o custo de cada busca na resposta.
    crate::usage::spend_amount("exa", v["costDollars"]["total"].as_f64().unwrap_or(0.007));
    Ok(map_items(&v["results"], "Exa", "title", "text", "url"))
}

async fn firecrawl(q: &str) -> Result<Vec<Finding>, String> {
    let key = need_key("firecrawl")?;
    let v = read_json(client()?.post("https://api.firecrawl.dev/v2/search").bearer_auth(key)
        .json(&serde_json::json!({"query": q, "limit": 5})).send().await.map_err(|e| e.to_string())?).await?;
    Ok(map_items(&v["data"]["web"], "Firecrawl", "title", "description", "url"))
}

async fn serper(q: &str, lang: &str) -> Result<Vec<Finding>, String> {
    let key = need_key("serper")?;
    let v = read_json(client()?.post("https://google.serper.dev/search").header("X-API-KEY", key)
        .json(&serde_json::json!({"q": q, "hl": lang, "num": 5})).send().await.map_err(|e| e.to_string())?).await?;
    // O Serper informa os créditos gastos na resposta.
    crate::usage::spend_amount("serper", v["credits"].as_f64().unwrap_or(1.0));
    Ok(map_items(&v["organic"], "Serper", "title", "snippet", "link"))
}

/// Ordem de relevância (a padrão): por número de citações vinham artigos famosos de outro assunto.
async fn openalex(q: &str) -> Result<Vec<Finding>, String> {
    let mut req = client()?.get("https://api.openalex.org/works").query(&[("search", q), ("per-page", "5")]);
    if let Some(k) = secrets::get("openalex") {
        req = req.query(&[("api_key", k)]);
    }
    let v = read_json(req.send().await.map_err(|e| e.to_string())?).await?;
    let mut out = map_items(&v["results"], "OpenAlex", "display_name", "", "id");
    for f in &mut out {
        if let Some(w) = v["results"].as_array().and_then(|a| a.iter().find(|w| w["id"].as_str() == Some(f.url.as_str()))) {
            let year = w["publication_year"].as_u64().map(|y| y.to_string()).unwrap_or_default();
            f.snippet = study(&format!("{} · {year}", w["primary_location"]["source"]["display_name"].as_str().unwrap_or_default()), &from_index(&w["abstract_inverted_index"]));
            // O link do artigo, e não o da ficha dele no OpenAlex.
            if let Some(doi) = w["doi"].as_str().filter(|d| d.starts_with("https://")) {
                f.url = doi.to_string();
            }
        }
    }
    Ok(out)
}

/// CORE: artigos de acesso aberto com o texto completo. Funciona sem chave (5 buscas a cada 10 s);
/// com a chave grátis de uso pessoal, fica mais rápido.
async fn core(q: &str) -> Result<Vec<Finding>, String> {
    let mut req = client()?.get("https://api.core.ac.uk/v3/search/works").query(&[("q", q), ("limit", "5")]);
    if let Some(k) = secrets::get("core") {
        req = req.bearer_auth(k);
    }
    let v = read_json(req.send().await.map_err(|e| e.to_string())?).await?;
    let mut out = map_items(&v["results"], "CORE", "title", "", "https://core.ac.uk/works/{id}");
    for f in &mut out {
        if let Some(w) = v["results"].as_array().and_then(|a| a.iter().find(|w| f.url.ends_with(&format!("/{}", w["id"])))) {
            f.snippet = study(&w["yearPublished"].as_u64().map(|y| y.to_string()).unwrap_or_default(), w["abstract"].as_str().unwrap_or_default());
        }
    }
    Ok(out)
}

async fn pubmed(q: &str) -> Result<Vec<Finding>, String> {
    let key = secrets::get("pubmed");
    let mut req = client()?.get("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi").query(&[("db", "pubmed"), ("term", q), ("retmax", "5"), ("retmode", "json")]);
    if let Some(k) = &key {
        req = req.query(&[("api_key", k)]);
    }
    let ids = read_json(req.send().await.map_err(|e| e.to_string())?).await?;
    let list: Vec<String> = ids["esearchresult"]["idlist"].as_array().map(|a| a.iter().filter_map(|x| x.as_str().map(String::from)).collect()).unwrap_or_default();
    if list.is_empty() {
        return Ok(vec![]);
    }
    let mut req = client()?.get("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi").query(&[("db", "pubmed"), ("id", &list.join(",")), ("retmode", "json")]);
    if let Some(k) = &key {
        req = req.query(&[("api_key", k)]);
    }
    let s = read_json(req.send().await.map_err(|e| e.to_string())?).await?;
    let mut req = client()?.get("https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi").query(&[("db", "pubmed"), ("id", &list.join(",")), ("rettype", "abstract"), ("retmode", "xml")]);
    if let Some(k) = &key {
        req = req.query(&[("api_key", k)]);
    }
    // Sem os resumos, a busca ainda vale pelos títulos.
    let xml = match req.send().await {
        Ok(r) => r.text().await.unwrap_or_default(),
        Err(_) => String::new(),
    };
    let abstracts = pubmed_abstracts(&xml);
    Ok(list
        .iter()
        .filter_map(|id| {
            let it = &s["result"][id];
            Some(Finding {
                source: "PubMed".into(),
                title: it["title"].as_str()?.into(),
                snippet: study(
                    &format!("{} · {}", it["fulljournalname"].as_str().unwrap_or_default(), it["pubdate"].as_str().unwrap_or_default()),
                    abstracts.get(id).map(String::as_str).unwrap_or_default(),
                ),
                url: format!("https://pubmed.ncbi.nlm.nih.gov/{id}/"),
            })
        })
        .collect())
}

async fn gdelt(q: &str) -> Result<Vec<Finding>, String> {
    pace(&GDELT_SLOT, Duration::from_millis(5500)).await;
    let v = read_json(client()?.get("https://api.gdeltproject.org/api/v2/doc/doc").query(&[("query", q), ("mode", "artlist"), ("maxrecords", "5"), ("format", "json")])
        .send().await.map_err(|e| e.to_string())?).await?;
    Ok(map_items(&v["articles"], "GDELT", "title", "domain", "url"))
}

async fn worldbank(q: &str) -> Result<Vec<Finding>, String> {
    // A busca de documentos (search.worldbank.org) bloqueia programas pelo Cloudflare; o Data360
    // busca os indicadores (séries históricas) e responde sem chave.
    let v = read_json(client()?.post("https://data360api.worldbank.org/data360/searchv2").json(&serde_json::json!({"search": q, "top": 5}))
        .send().await.map_err(|e| e.to_string())?).await?;
    Ok(map_items(&v["value"], "World Bank", "series_description.name", "series_description.definition_long", "https://data360.worldbank.org/en/indicator/{series_description.idno}"))
}

async fn owid(q: &str) -> Result<Vec<Finding>, String> {
    let v = read_json(client()?.get("https://ourworldindata.org/api/search").query(&[("q", q)]).send().await.map_err(|e| e.to_string())?).await?;
    let top: Vec<serde_json::Value> = v["results"].as_array().map(|a| a.iter().take(5).cloned().collect()).unwrap_or_default();
    Ok(map_items(&serde_json::Value::Array(top), "Our World in Data", "title", "subtitle", "url"))
}

async fn ibge(q: &str) -> Result<Vec<Finding>, String> {
    let v = read_json(client()?.get("https://servicodados.ibge.gov.br/api/v3/noticias/").query(&[("busca", q), ("qtd", "5")])
        .send().await.map_err(|e| e.to_string())?).await?;
    Ok(map_items(&v["items"], "IBGE", "titulo", "introducao", "link"))
}

async fn youtube_api(q: &str) -> Result<Vec<Finding>, String> {
    let key = need_key("youtube-api")?;
    let v = read_json(client()?.get("https://www.googleapis.com/youtube/v3/search").query(&[("part", "snippet"), ("q", q), ("maxResults", "5"), ("type", "video"), ("key", &key)])
        .send().await.map_err(|e| e.to_string())?).await?;
    Ok(map_items(&v["items"], "YouTube Data API", "snippet.title", "snippet.channelTitle", "https://www.youtube.com/watch?v={id.videoId}"))
}

/// Monid na Pesquisa: o que as pessoas discutem no Reddit sobre o assunto (litescrape, pago por chamada).
async fn monid_reddit(q: &str) -> Result<Vec<Finding>, String> {
    let v = crate::ytapi::monid_run("litescrape", "/reddit/search", serde_json::json!({"queryParams": {"q": q}})).await?;
    let mut all = Vec::new();
    crate::ytapi::objects(&v, &mut all);
    Ok(all
        .iter()
        .filter_map(|p| {
            let title = p["title"].as_str()?.trim();
            let link = ["permalink", "url", "link"].iter().find_map(|k| p[*k].as_str())?;
            let url = if link.starts_with('/') { format!("https://www.reddit.com{link}") } else { link.to_string() };
            let sub = p["subreddit"].as_str().map(|s| format!("r/{}", s.trim_start_matches("r/"))).unwrap_or_default();
            let body = ["selftext", "body", "text", "description"].iter().find_map(|k| p[*k].as_str()).unwrap_or_default();
            let snippet: String = [sub.as_str(), body].iter().filter(|s| !s.is_empty()).cloned().collect::<Vec<_>>().join(" · ").chars().take(400).collect();
            (!title.is_empty()).then(|| Finding { source: "Reddit (Monid)".into(), title: title.into(), snippet, url })
        })
        .take(5)
        .collect())
}

/// Erro de rede (a fonte não respondeu ou caiu no meio): tenta mais uma vez e, se falhar de novo,
/// troca a mensagem técnica do reqwest por uma frase curta.
async fn run_source(id: &str, q: &str, lang: &str, custom: Option<Connector>) -> Result<Vec<Finding>, String> {
    let r = run_source_retry(id, q, lang, custom.clone()).await;
    // Exa e Serper registram o custo informado na própria resposta.
    if r.is_ok() && custom.is_none() && id != "exa" && id != "serper" && id != "monid" {
        crate::usage::spend(id);
    }
    r
}

async fn run_source_retry(id: &str, q: &str, lang: &str, custom: Option<Connector>) -> Result<Vec<Finding>, String> {
    let network = |e: &str| e.contains("error sending request") || e.contains("timed out") || e.contains("error decoding") || e.contains("connection");
    match run_source_once(id, q, lang, custom.clone()).await {
        Err(e) if network(&e) => match run_source_once(id, q, lang, custom).await {
            Err(e) if network(&e) => Err("não respondeu; tente de novo mais tarde".into()),
            other => other,
        },
        other => other,
    }
}

async fn run_source_once(id: &str, q: &str, lang: &str, custom: Option<Connector>) -> Result<Vec<Finding>, String> {
    if let Some(c) = custom {
        return run_connector(&c, q, lang).await;
    }
    match id {
        "wikipedia" => wikipedia(q, lang).await,
        "europepmc" => europe_pmc(q).await,
        "crossref" => crossref(q).await,
        "tavily" => tavily(q).await,
        "exa" => exa(q).await,
        "firecrawl" => firecrawl(q).await,
        "serper" => serper(q, lang).await,
        "openalex" => openalex(q).await,
        "core" => core(q).await,
        "pubmed" => pubmed(q).await,
        "gdelt" => match gdelt(q).await {
            Err(_) => {
                tokio::time::sleep(Duration::from_secs(6)).await;
                gdelt(q).await
            }
            ok => ok,
        },
        "worldbank" => worldbank(q).await,
        "owid" => owid(q).await,
        "ibge" => ibge(q).await,
        "youtube-api" => youtube_api(q).await,
        "monid" => monid_reddit(q).await,
        other => Err(format!("fonte sem conector: {other}")),
    }
}

/// Verificação automática: roda uma busca curta e diz se a fonte responde (com a chave do cofre).
#[tauri::command]
pub async fn source_check(id: String, custom: Option<Connector>) -> Result<usize, String> {
    if id == "firecrawl" && custom.is_none() {
        // Sem chave: testa a leitura local. Com chave: confere pelo saldo, sem gastar crédito.
        let Some(key) = secrets::get("firecrawl") else {
            let md = crate::reader::read("https://www.wikipedia.org").await?;
            return Ok(usize::from(!md.is_empty()));
        };
        read_json(client()?.get("https://api.firecrawl.dev/v2/team/credit-usage").bearer_auth(key).send().await.map_err(|e| e.to_string())?).await?;
        return Ok(1);
    }
    if id == "gemini" && custom.is_none() {
        // Só ouve vídeos: confere a chave sem gastar cota.
        return crate::gemini::check().await.map(|_| 1);
    }
    if id == "monid" && custom.is_none() {
        // Pago por chamada: confere a chave pelo saldo da carteira, sem gastar.
        let key = need_key("monid")?;
        read_json(client()?.get(format!("{}/v1/wallet/balance", crate::ytapi::MONID)).bearer_auth(key).send().await.map_err(|e| e.to_string())?).await?;
        return Ok(1);
    }
    run_source(&id, "sleep", "pt", custom).await.map(|f| f.len())
}

/// `sources`: ids da tabela de Ajustes › Fontes de pesquisa. `lang`: idioma do canal.
#[tauri::command]
pub async fn research_search(query: String, sources: Vec<String>, lang: Option<String>, custom: Option<Vec<Connector>>, cloud: Option<bool>) -> SearchResult {
    let lang = lang.unwrap_or_else(|| "pt".into());
    let custom = custom.unwrap_or_default();
    // A busca do Firecrawl gasta crédito: só entra se as outras fontes não trouxerem nada.
    let last = sources.iter().any(|s| s == "firecrawl");
    let sources: Vec<String> = sources.into_iter().filter(|s| s != "firecrawl").collect();
    let tasks = sources.into_iter().map(|s| {
        let q = query.clone();
        let l = lang.clone();
        let c = custom.iter().find(|c| c.id == s).cloned();
        async move {
            let r = run_source(&s, &q, &l, c).await;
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
    if last && cloud != Some(false) && findings.is_empty() && secrets::get("firecrawl").is_some() {
        match firecrawl(&query).await {
            Ok(mut f) => {
                crate::usage::spend("firecrawl");
                findings.append(&mut f)
            }
            Err(message) => errors.push(SourceError { source: "firecrawl".into(), message }),
        }
    }
    // A linha Firecrawl ligada em Ajustes também liga a leitura local das páginas.
    if last {
        enrich(&mut findings).await;
    }
    SearchResult { findings, errors }
}

/// Fontes que já trazem resumo próprio (artigos, dados); as outras são páginas da web.
const SUMMARIZED: [&str; 9] = ["Wikipedia", "Europe PMC", "Crossref", "OpenAlex", "CORE", "PubMed", "World Bank", "YouTube Data API", "Our World in Data"];

/// Troca o trecho curto das páginas da web pelo começo do texto real, lido pelo Firecrawl Local.
/// Até 4 páginas, em paralelo; se a leitura falhar, fica o trecho da busca.
async fn enrich(findings: &mut [Finding]) {
    if !crate::reader::available() {
        return;
    }
    let picks: Vec<usize> = findings
        .iter()
        .enumerate()
        .filter(|(_, f)| f.url.starts_with("http") && !SUMMARIZED.contains(&f.source.as_str()))
        .map(|(i, _)| i)
        .take(4)
        .collect();
    let reads = picks.iter().map(|&i| {
        let url = findings[i].url.clone();
        async move { (i, crate::reader::read(&url).await) }
    });
    for (i, r) in futures_util::future::join_all(reads).await {
        if let Ok(md) = r {
            let text = crate::reader::excerpt(&md, 1200);
            if text.chars().count() > findings[i].snippet.chars().count() {
                findings[i].snippet = text;
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn detects_list_and_fields() {
        let v = serde_json::json!({"response": {"total": 2, "results": [
            {"id": "a", "webTitle": "Sono e trabalho", "sectionName": "Saúde", "webUrl": "https://x.com/a"},
            {"id": "b", "webTitle": "Outro", "sectionName": "Vida", "webUrl": "https://x.com/b"}
        ]}});
        let mut best = None;
        find_list(&v, "", &mut best);
        assert_eq!(best.unwrap().0, "response.results");
        let first = &v["response"]["results"][0];
        assert_eq!(find_field(first, TITLE_FIELDS, false).unwrap(), "webTitle");
        assert_eq!(find_field(first, LINK_FIELDS, true).unwrap(), "webUrl");
        let (base, pairs) = split_url("https://api.x.com/search?q=sono&api-key=abc");
        assert_eq!(base, "https://api.x.com/search");
        assert_eq!(pairs.len(), 2);
        assert_eq!(host_name(&base), "X");
    }

    #[test]
    fn reads_abstracts() {
        assert_eq!(from_index(&serde_json::json!({"b": [1], "a": [0, 2]})), "a b a");
        let xml = "<PubmedArticle><PMID Version=\"1\">42</PMID><Abstract><AbstractText Label=\"R\">um</AbstractText><AbstractText>dois</AbstractText></Abstract></PubmedArticle>";
        assert_eq!(study("Rev", &pubmed_abstracts(xml)["42"]), "Rev · um dois");
        assert_eq!(study("Rev", ""), "Rev · (sem resumo)");
        assert!(study("Rev", &"palavra ".repeat(400)).chars().count() < 1520);
    }

    /// Chama as APIs de verdade: `cargo test --lib live_studies -- --ignored --nocapture`.
    #[tokio::test]
    #[ignore]
    async fn live_studies() {
        let (a, b) = ("procrastination emotion regulation", "smartphone use as avoidance coping boredom escape study");
        let c = "temptation bundling Milkman study replication results";
        let r = tokio::join!(openalex(b), openalex(c), europe_pmc(b), pubmed(a), core(a), crossref(c), openalex(a), europe_pmc("procrastination short-term mood repair emotion regulation"));
        for (p, x) in [("a1", r.0), ("a3", r.1), ("a1", r.2), ("a1", r.3), ("a1", r.4), ("a3", r.5), ("a1", r.6), ("a1", r.7)] {
            match x {
                Ok(v) => v.iter().for_each(|f| println!("ROW{}", serde_json::json!({"point": p, "source": f.source, "title": f.title, "snippet": f.snippet, "url": f.url}))),
                Err(e) => println!("ERRO {p} {e}"),
            }
        }
    }

    #[test]
    fn strips_html() {
        assert_eq!(strip_tags(r#"a <span class="x">b</span> &amp; c"#), "a b & c");
    }
}
