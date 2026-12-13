mod ai;
mod db;
mod proc;
mod reader;
mod research;
mod secrets;
mod youtube;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .manage(ai::Running::default())
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      let db = db::open(app.handle())?;
      app.manage(db);
      if let Ok(dir) = app.path().app_local_data_dir() {
        youtube::keep_updated(dir);
      }
      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      db::db_put,
      db::db_get,
      db::db_list,
      db::db_delete,
      secrets::secret_set,
      secrets::secret_has,
      secrets::secret_delete,
      ai::ai_status,
      ai::ai_start,
      ai::ai_cancel,
      youtube::youtube_search,
      youtube::youtube_channel_videos,
      youtube::youtube_details,
      youtube::youtube_comments,
      youtube::outlier_multiplier,
      research::research_search,
      research::connector_test,
      research::source_check,
      research::connector_detect,
      reader::page_read,
      reader::reader_status,
    ])
    .build(tauri::generate_context!())
    .expect("error while building tauri application")
    .run(|_, event| {
      if let tauri::RunEvent::Exit = event {
        reader::stop();
      }
    });
}
