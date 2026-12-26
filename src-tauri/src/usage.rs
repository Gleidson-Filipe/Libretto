//! Créditos das fontes com cota (Ajustes › Fontes de pesquisa). O app conta cada chamada que gasta
//! e, quando a API informa o saldo, usa o saldo real. A cada gasto emite "source-usage", e a tela
//! atualiza na hora.
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::{Mutex, OnceLock};
use std::time::Duration;
use tauri::{AppHandle, Emitter};

use crate::secrets;

static FILE: OnceLock<PathBuf> = OnceLock::new();
static APP: OnceLock<AppHandle> = OnceLock::new();
static LOCK: Mutex<()> = Mutex::new(());

pub fn init(app: &AppHandle, dir: PathBuf) {
    let _ = std::fs::create_dir_all(&dir);
    let _ = FILE.set(dir.join("uso-fontes.json"));
    let _ = APP.set(app.clone());
}

#[derive(Clone, Copy, PartialEq)]
enum Period {
    Day,
    Month,
    Once,
}

struct Plan {
    limit: f64,
    unit: &'static str,
    period: Period,
    /// Quanto uma busca gasta, na unidade do limite.
    cost: f64,
}

/// Cotas grátis de cada fonte (conferidas em 2026-12-14).
fn plan(id: &str) -> Option<Plan> {
    Some(match id {
        // Desde 1/6/2026 a busca (search.list) tem cota própria: 100 chamadas por dia, renovada à
        // meia-noite do Pacífico. O app só usa a busca.
        "youtube-api" => Plan { limit: 100.0, unit: "buscas", period: Period::Day, cost: 1.0 },
        "tavily" => Plan { limit: 1_000.0, unit: "créditos", period: Period::Month, cost: 1.0 },
        "exa" => Plan { limit: 10.0, unit: "US$", period: Period::Month, cost: 0.007 },
        "firecrawl" => Plan { limit: 1_000.0, unit: "créditos", period: Period::Month, cost: 1.0 },
        "serper" => Plan { limit: 2_500.0, unit: "buscas", period: Period::Once, cost: 1.0 },
        "openalex" => Plan { limit: 1.0, unit: "US$", period: Period::Day, cost: 0.001 },
        // Monid: carteira paga por chamada (US$ 0,00015 por busca no litescrape); o limite é o
        // gasto do mês + o saldo que a carteira informa.
        "monid" => Plan { limit: 5.0, unit: "US$", period: Period::Month, cost: 0.00015 },
        // Plano grátis: até 8 h de vídeo do YouTube por dia. Conta os minutos que a API diz ter ouvido.
        "gemini" => Plan { limit: 480.0, unit: "min de vídeo", period: Period::Day, cost: 0.0 },
        _ => return None,
    })
}
const PAID: [&str; 8] = ["youtube-api", "tavily", "exa", "firecrawl", "serper", "openalex", "monid", "gemini"];

/// Data de hoje em UTC (ano, mês, dia), sem dependências.
fn today(offset_hours: i64) -> (i64, u32, u32) {
    let secs = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs() as i64).unwrap_or(0);
    let days = (secs + offset_hours * 3_600).div_euclid(86_400);
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = (doy - (153 * mp + 2) / 5 + 1) as u32;
    let m = if mp < 10 { mp + 3 } else { mp - 9 } as u32;
    (yoe + era * 400 + i64::from(m <= 2), m, d)
}

fn period_key(id: &str, p: Period) -> String {
    // As cotas do Google renovam à meia-noite do Pacífico (UTC−8); as outras, em UTC.
    let (y, m, d) = today(if matches!(id, "youtube-api" | "gemini") { -8 } else { 0 });
    match p {
        Period::Day => format!("{y}-{m:02}-{d:02}"),
        Period::Month => format!("{y}-{m:02}"),
        Period::Once => "sempre".into(),
    }
}

#[derive(Serialize, Deserialize, Default, Clone)]
struct Entry {
    used: f64,
    period: String,
}

fn load() -> HashMap<String, Entry> {
    FILE.get().and_then(|f| std::fs::read_to_string(f).ok()).and_then(|s| serde_json::from_str(&s).ok()).unwrap_or_default()
}

fn counted(id: &str, p: &Plan) -> f64 {
    load().get(id).filter(|e| e.period == period_key(id, p.period)).map_or(0.0, |e| e.used)
}

/// A cota do período já foi toda usada, pela contagem do app.
pub fn spent_out(id: &str) -> bool {
    plan(id).is_some_and(|p| counted(id, &p) >= p.limit)
}

/// Uma chamada que gasta cota foi feita, com o custo padrão da fonte.
pub fn spend(id: &str) {
    if let Some(p) = plan(id) {
        spend_amount(id, p.cost);
    }
}

/// Gasto com o valor que a própria API informou na resposta (Exa: `costDollars.total`; Serper: `credits`).
pub fn spend_amount(id: &str, amount: f64) {
    let Some(p) = plan(id) else { return };
    {
        let _guard = LOCK.lock();
        let mut all = load();
        let key = period_key(id, p.period);
        let e = all.entry(id.to_string()).or_default();
        if e.period != key {
            *e = Entry { used: 0.0, period: key };
        }
        e.used += amount;
        if let (Some(f), Ok(s)) = (FILE.get(), serde_json::to_string(&all)) {
            let _ = std::fs::write(f, s);
        }
    }
    if let Some(app) = APP.get() {
        let _ = app.emit("source-usage", id);
    }
}

#[derive(Serialize)]
pub struct Usage {
    id: String,
    used: f64,
    limit: f64,
    unit: String,
    renews: String,
    /// Saldo informado pela própria API (senão, contagem do app).
    real: bool,
}

/// Procura um número pelo nome do campo em qualquer nível do JSON.
fn num(v: &serde_json::Value, name: &str) -> Option<f64> {
    match v {
        serde_json::Value::Object(o) => o.get(name).and_then(|x| x.as_f64().or_else(|| x.as_str()?.parse().ok())).or_else(|| o.values().find_map(|c| num(c, name))),
        serde_json::Value::Array(a) => a.iter().find_map(|c| num(c, name)),
        _ => None,
    }
}

/// Saldo real (usado, limite), sem gastar crédito, para as APIs que informam.
async fn real(id: &str, key: &str) -> Option<(f64, f64)> {
    let c = reqwest::Client::builder().timeout(Duration::from_secs(8)).build().ok()?;
    let v: serde_json::Value = match id {
        "openalex" => c.get("https://api.openalex.org/rate-limit").query(&[("api_key", key)]).send().await.ok()?.json().await.ok()?,
        "firecrawl" => c.get("https://api.firecrawl.dev/v2/team/credit-usage").bearer_auth(key).send().await.ok()?.json().await.ok()?,
        "tavily" => c.get("https://api.tavily.com/usage").bearer_auth(key).send().await.ok()?.json().await.ok()?,
        "youtube-api" => return crate::google::youtube_quota(key).await,
        "serper" => c.get("https://google.serper.dev/account").header("X-API-KEY", key).send().await.ok()?.json().await.ok()?,
        "monid" => c.get(format!("{}/v1/wallet/balance", crate::ytapi::MONID)).bearer_auth(key).send().await.ok()?.json().await.ok()?,
        _ => return None,
    };
    // Campos conferidos na documentação de cada API (2026-12-14).
    match id {
        // GET /rate-limit → rate_limit.daily_budget_usd, daily_used_usd, daily_remaining_usd
        "openalex" => {
            let limit = num(&v, "daily_budget_usd").unwrap_or(1.0);
            let used = num(&v, "daily_used_usd").or_else(|| Some(limit - num(&v, "daily_remaining_usd")?))?;
            Some((used, limit))
        }
        // GET /v2/team/credit-usage → data.remainingCredits, data.planCredits
        "firecrawl" => {
            let left = num(&v, "remainingCredits")?;
            let limit = num(&v, "planCredits").filter(|l| *l > 0.0).unwrap_or(1_000.0).max(left);
            Some((limit - left, limit))
        }
        // GET /usage → account.plan_usage / plan_limit (ciclo atual); key.usage / key.limit como reserva
        "tavily" => {
            let acc = &v["account"];
            if let (Some(u), Some(l)) = (num(acc, "plan_usage"), num(acc, "plan_limit")) {
                return Some((u, l));
            }
            Some((num(&v["key"], "usage")?, num(&v["key"], "limit").unwrap_or(1_000.0)))
        }
        "serper" => {
            let left = num(&v, "balance")?;
            let limit = 2_500f64.max(left);
            Some((limit - left, limit))
        }
        // GET /v1/wallet/balance → balance.value (US$)
        "monid" => {
            let left = num(&v["balance"], "value").or_else(|| v["balance"].as_f64())?;
            let used = plan("monid").map_or(0.0, |p| counted("monid", &p));
            Some((used, used + left))
        }
        _ => None,
    }
}

/// Uso de cada fonte com chave no cofre.
#[tauri::command]
pub async fn source_usage() -> Vec<Usage> {
    let mut out = Vec::new();
    for id in PAID {
        let Some(key) = secrets::get(id) else { continue };
        let p = plan(id).unwrap();
        let renews = match p.period {
            Period::Day => "renova todo dia",
            Period::Month => "renova todo mês",
            Period::Once => "não renova",
        };
        let (used, limit, is_real) = match real(id, &key).await {
            Some((u, l)) => (u.max(0.0), l, true),
            None => (counted(id, &p), p.limit, false),
        };
        out.push(Usage { id: id.into(), used, limit, unit: p.unit.into(), renews: renews.into(), real: is_real });
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_nested_numbers() {
        let v = serde_json::json!({"success": true, "data": {"remainingCredits": 880, "planCredits": "1000"}});
        assert_eq!(num(&v, "remainingCredits"), Some(880.0));
        assert_eq!(num(&v, "planCredits"), Some(1000.0));
    }

    #[test]
    fn date_is_sane() {
        let (y, m, d) = today(0);
        assert!(y >= 2024 && (1..=12).contains(&m) && (1..=31).contains(&d));
    }
}
