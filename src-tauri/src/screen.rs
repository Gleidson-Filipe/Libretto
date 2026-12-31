//! Foto da tela para o conta-gotas da apresentação: a cor sob o mouse sai dela, e não da tela ao vivo,
//! que muda com a prévia. Fica só na memória; nada é gravado nem enviado.

/// Largura, altura e pixels em BGRA, de cima para baixo.
struct Shot {
  x: i32,
  y: i32,
  w: i32,
  h: i32,
  pixels: Vec<u8>,
}

#[cfg(windows)]
fn grab() -> Result<Shot, String> {
  use windows::Win32::Graphics::Gdi::*;
  use windows::Win32::UI::WindowsAndMessaging::*;
  unsafe {
    let (x, y) = (GetSystemMetrics(SM_XVIRTUALSCREEN), GetSystemMetrics(SM_YVIRTUALSCREEN));
    let (w, h) = (GetSystemMetrics(SM_CXVIRTUALSCREEN), GetSystemMetrics(SM_CYVIRTUALSCREEN));
    if w <= 0 || h <= 0 {
      return Err("Não deu para ler a tela.".into());
    }
    let screen = GetDC(None);
    let memory = CreateCompatibleDC(Some(screen));
    let bitmap = CreateCompatibleBitmap(screen, w, h);
    let before = SelectObject(memory, bitmap.into());
    let copied = BitBlt(memory, 0, 0, w, h, Some(screen), x, y, SRCCOPY);
    SelectObject(memory, before);
    let mut info = BITMAPINFO {
      bmiHeader: BITMAPINFOHEADER {
        biSize: size_of::<BITMAPINFOHEADER>() as u32,
        biWidth: w,
        biHeight: -h,
        biPlanes: 1,
        biBitCount: 32,
        biCompression: BI_RGB.0,
        ..Default::default()
      },
      ..Default::default()
    };
    let mut pixels = vec![0u8; w as usize * h as usize * 4];
    let lines = GetDIBits(memory, bitmap, 0, h as u32, Some(pixels.as_mut_ptr().cast()), &mut info, DIB_RGB_COLORS);
    let _ = DeleteObject(bitmap.into());
    let _ = DeleteDC(memory);
    ReleaseDC(None, screen);
    if copied.is_err() || lines != h {
      return Err("Não deu para ler a tela.".into());
    }
    Ok(Shot { x, y, w, h, pixels })
  }
}

#[cfg(not(windows))]
fn grab() -> Result<Shot, String> {
  Err("Só no Windows.".into())
}

/// Quatro números de 32 bits (largura, altura e onde o canto da janela cai na foto) e depois os pixels.
#[tauri::command]
pub async fn screen_shot(window: tauri::WebviewWindow) -> Result<tauri::ipc::Response, String> {
  let at = window.inner_position().map_err(|e| e.to_string())?;
  let shot = tauri::async_runtime::spawn_blocking(grab).await.map_err(|e| e.to_string())??;
  let mut out = Vec::with_capacity(16 + shot.pixels.len());
  for n in [shot.w, shot.h, at.x - shot.x, at.y - shot.y] {
    out.extend_from_slice(&n.to_le_bytes());
  }
  out.extend_from_slice(&shot.pixels);
  Ok(tauri::ipc::Response::new(out))
}

#[cfg(all(test, windows))]
mod tests {
  #[test]
  fn foto_da_tela_inteira() {
    let s = super::grab().expect("foto");
    assert_eq!(s.pixels.len(), s.w as usize * s.h as usize * 4);
    assert!(s.pixels.chunks(4).any(|p| p[..3] != s.pixels[..3]), "foto de uma cor só");
  }
}
