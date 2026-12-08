//! SQLite local (SPEC §6.1, §5 "local-first"). Documentos JSON por coleção: perfis, projetos,
//! briefings, pesquisas, roteiros, ideias salvas, resumos de transcrição.

use rusqlite::{params, Connection};
use std::sync::Mutex;
use tauri::{Manager, State};

pub struct Db(pub Mutex<Connection>);

const MIGRATIONS: &[&str] = &[
    "CREATE TABLE docs (
        collection TEXT NOT NULL,
        id         TEXT NOT NULL,
        json       TEXT NOT NULL,
        updated_at INTEGER NOT NULL DEFAULT (strftime('%s','now')),
        PRIMARY KEY (collection, id)
    );
    CREATE INDEX docs_by_collection ON docs (collection, updated_at DESC);",
];

pub fn open(app: &tauri::AppHandle) -> Result<Db, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let conn = Connection::open(dir.join("libretto.db")).map_err(|e| e.to_string())?;
    conn.pragma_update(None, "journal_mode", "WAL").map_err(|e| e.to_string())?;
    migrate(&conn)?;
    Ok(Db(Mutex::new(conn)))
}

fn migrate(conn: &Connection) -> Result<(), String> {
    let current: usize = conn
        .pragma_query_value(None, "user_version", |r| r.get(0))
        .map_err(|e| e.to_string())?;
    for (i, sql) in MIGRATIONS.iter().enumerate().skip(current) {
        // Tudo ou nada: uma queda no meio não deixa o banco impossível de migrar.
        let batch = format!("BEGIN; {sql}
PRAGMA user_version = {}; COMMIT;", i + 1);
        conn.execute_batch(&batch).map_err(|e| {
            let _ = conn.execute_batch("ROLLBACK;");
            format!("migração {}: {e}", i + 1)
        })?;
    }
    Ok(())
}

fn lock<'a>(db: &'a State<Db>) -> Result<std::sync::MutexGuard<'a, Connection>, String> {
    db.0.lock().map_err(|_| "banco ocupado".to_string())
}

#[tauri::command(async)]
pub fn db_put(db: State<Db>, collection: String, id: String, json: String) -> Result<(), String> {
    serde_json::from_str::<serde_json::Value>(&json).map_err(|e| format!("JSON inválido: {e}"))?;
    lock(&db)?
        .execute(
            "INSERT INTO docs (collection, id, json, updated_at) VALUES (?1, ?2, ?3, strftime('%s','now'))
             ON CONFLICT(collection, id) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at",
            params![collection, id, json],
        )
        .map(|_| ())
        .map_err(|e| e.to_string())
}

#[tauri::command(async)]
pub fn db_get(db: State<Db>, collection: String, id: String) -> Result<Option<String>, String> {
    let conn = lock(&db)?;
    let mut stmt = conn
        .prepare("SELECT json FROM docs WHERE collection = ?1 AND id = ?2")
        .map_err(|e| e.to_string())?;
    let mut rows = stmt.query(params![collection, id]).map_err(|e| e.to_string())?;
    match rows.next().map_err(|e| e.to_string())? {
        Some(r) => Ok(Some(r.get(0).map_err(|e| e.to_string())?)),
        None => Ok(None),
    }
}

#[tauri::command(async)]
pub fn db_list(db: State<Db>, collection: String) -> Result<Vec<String>, String> {
    let conn = lock(&db)?;
    let mut stmt = conn
        .prepare("SELECT json FROM docs WHERE collection = ?1 ORDER BY updated_at DESC")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map(params![collection], |r| r.get::<_, String>(0))
        .map_err(|e| e.to_string())?;
    rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
}

#[tauri::command(async)]
pub fn db_delete(db: State<Db>, collection: String, id: String) -> Result<(), String> {
    lock(&db)?
        .execute("DELETE FROM docs WHERE collection = ?1 AND id = ?2", params![collection, id])
        .map(|_| ())
        .map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn migrates_and_stores() {
        let conn = Connection::open_in_memory().unwrap();
        migrate(&conn).unwrap();
        migrate(&conn).unwrap(); // idempotente
        conn.execute("INSERT INTO docs (collection,id,json) VALUES ('p','1','{}')", []).unwrap();
        let n: i64 = conn.query_row("SELECT count(*) FROM docs", [], |r| r.get(0)).unwrap();
        assert_eq!(n, 1);
    }
}
