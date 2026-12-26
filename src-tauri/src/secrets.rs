//! Chaves no cofre do SO (Windows Credential Manager). A chave nunca volta para a interface:
//! só dá para gravar, apagar e saber se existe. Quem usa a chave é o código Rust.

use keyring::Entry;

const SERVICE: &str = "app.libretto.desktop";

/// Só estes nomes existem no cofre (uma chave por serviço).
const ALLOWED: &[&str] = &["openrouter", "tavily", "exa", "firecrawl", "serper", "openalex", "core","pubmed", "youtube", "youtube-api", "google-refresh", "monid", "gemini"];

fn entry(name: &str) -> Result<Entry, String> {
    // "fonte-…": chave de um conector criado em "Adicionar fonte".
    let custom = name.starts_with("fonte-") && name.len() <= 64 && name[6..].chars().all(|c| c.is_ascii_alphanumeric() || c == '-');
    if !ALLOWED.contains(&name) && !custom {
        return Err(format!("serviço sem cofre: {name}"));
    }
    Entry::new(SERVICE, name).map_err(|e| e.to_string())
}

pub fn get(name: &str) -> Option<String> {
    entry(name).ok()?.get_password().ok().filter(|k| !k.is_empty())
}

#[tauri::command]
pub fn secret_set(name: String, value: String) -> Result<(), String> {
    if value.trim().is_empty() {
        return Err("a chave está vazia".into());
    }
    entry(&name)?.set_password(value.trim()).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn secret_has(name: String) -> bool {
    get(&name).is_some()
}

#[tauri::command]
pub fn secret_delete(name: String) -> Result<(), String> {
    match entry(&name)?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => Err(e.to_string()),
    }
}
