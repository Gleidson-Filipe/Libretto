import { getCurrentWindow } from "@tauri-apps/api/window";
import { WebviewWindow } from "@tauri-apps/api/webviewWindow";

/** Verdadeiro quando o app roda dentro da janela do Tauri. */
export const inTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export const appWindow = {
  minimize: () => inTauri && getCurrentWindow().minimize(),
  toggleMaximize: () => inTauri && getCurrentWindow().toggleMaximize(),
  close: () => inTauri && getCurrentWindow().close(),
};

/**
 * "Gerar apresentação": abre a janela independente da apresentação (SPEC §4.11).
 * No Tauri é uma janela própria, sem moldura do Windows; no navegador, uma aba.
 */
export async function openPresentation(theme: "light" | "dark") {
  const query = `?janela=apresentacao&tema=${theme === "dark" ? "escuro" : "claro"}`;
  if (!inTauri) {
    window.open(`/${query}`, "_blank");
    return;
  }
  const existing = await WebviewWindow.getByLabel("apresentacao");
  if (existing) {
    await existing.setFocus();
    return;
  }
  new WebviewWindow("apresentacao", {
    url: `index.html${query}`,
    title: "Libretto · apresentação",
    width: 1440,
    height: 900,
    decorations: false,
    maximized: true,
  });
}
