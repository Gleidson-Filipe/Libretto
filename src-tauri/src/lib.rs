mod ai;
mod browser;
mod connect;
mod db;
mod gemini;
mod google;
mod proc;
mod reader;
mod research;
mod screen;
mod secrets;
mod usage;
mod ytapi;
mod youtube;

use tauri::Manager;

/// O app terminou de montar: mostra a janela principal e fecha a de abertura.
#[tauri::command]
fn finish_loading(app: tauri::AppHandle) {
  show_main(&app);
}

fn show_main(app: &tauri::AppHandle) {
  if let Some(main) = app.get_webview_window("main") {
    if !main.is_visible().unwrap_or(false) {
      let _ = main.show();
      let _ = main.set_focus();
    }
  }
  if let Some(splash) = app.get_webview_window("splashscreen") {
    let _ = splash.close();
  }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  // Cor do WebView2 antes da página carregar (sem isso ele pinta preto). Vale só para este processo.
  #[cfg(windows)]
  unsafe {
    std::env::set_var("WEBVIEW2_DEFAULT_BACKGROUND_COLOR", "FF242523");
  }
  tauri::Builder::default()
    .manage(ai::Running::default())
    // A janela de abertura nasce escondida e só aparece com a página já desenhada (sem o quadro preto).
    .on_page_load(|webview, payload| {
      if webview.label() == "splashscreen" && matches!(payload.event(), tauri::webview::PageLoadEvent::Finished) {
        let _ = webview.window().show();
      }
    })
    // O navegador interno (fora da tela) não pode manter o app aberto depois que a janela principal fecha.
    .on_window_event(|window, event| {
      if window.label() == "main" && matches!(event, tauri::WindowEvent::Destroyed) {
        browser::close_all(window.app_handle());
      }
    })
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      // A janela principal nasce aqui (create: false no tauri.conf) para o "Colar" do app ler a
      // área de transferência sem o aviso de permissão do navegador.
      let config = app.config().app.windows.iter().find(|w| w.label == "main").cloned();
      if let Some(config) = config {
        tauri::WebviewWindowBuilder::from_config(app.handle(), &config)?.enable_clipboard_access().build()?;
      }
      // Cor de fundo da janela e do webview (o backgroundColor do tauri.conf sozinho não cobre o webview).
      for label in ["main", "splashscreen"] {
        if let Some(w) = app.get_webview_window(label) {
          let _ = w.set_background_color(Some(tauri::window::Color(0x24, 0x25, 0x23, 0xff)));
        }
      }
      // Reserva: se o app não avisar que montou em 20 s, mostra a janela principal assim mesmo.
      let handle = app.handle().clone();
      std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_secs(20));
        show_main(&handle);
      });
      let db = db::open(app.handle())?;
      app.manage(db);
      if let Ok(dir) = app.path().app_local_data_dir() {
        usage::init(app.handle(), dir.clone());
        youtube::keep_updated(dir);
      }
      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      finish_loading,
      screen::screen_shot,
      google::open_video,
      google::open_link,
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
      connect::ai_connect,
      connect::ai_connect_cancel,
      youtube::youtube_search,
      ytapi::yt_api_ready,
      ytapi::yt_videos,
      ytapi::yt_channels,
      ytapi::yt_upload_views,
      ytapi::yt_api_search,
      ytapi::monid_youtube_search,
      youtube::youtube_channel_videos,
      youtube::youtube_details,
      youtube::youtube_comments,
      youtube::youtube_transcript,
      youtube::outlier_multiplier,
      research::research_search,
      research::connector_test,
      research::source_check,
      research::connector_detect,
      research::connector_docs,
      research::connector_try,
      usage::source_usage,
      google::google_connect,
      google::google_connected,      reader::page_read,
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
