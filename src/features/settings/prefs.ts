/* Preferências de aparência: quem grava avisa, e o App aplica no app inteiro. */
import "./prefs.css";

export const PREFS_EVENT = "libretto:prefs";

export type ThemeMode = "claro" | "escuro" | "sistema";

export function readPref<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writePref<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event(PREFS_EVENT));
}

export function applyReadingPrefs() {
  const root = document.documentElement;
  root.dataset.textSize = readPref("libretto.textSize", "medio");
  root.dataset.editorFont = readPref("libretto.editorFont", "geist");
}
