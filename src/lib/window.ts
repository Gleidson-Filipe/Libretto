import { getCurrentWindow } from "@tauri-apps/api/window";

/** Verdadeiro quando o app roda dentro da janela do Tauri. */
export const inTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export const appWindow = {
  minimize: () => inTauri && getCurrentWindow().minimize(),
  toggleMaximize: () => inTauri && getCurrentWindow().toggleMaximize(),
  setFullscreen: (on: boolean) => inTauri && getCurrentWindow().setFullscreen(on),
  close: () => inTauri && getCurrentWindow().close(),
};

/** A apresentação está aberta por cima do app: os atalhos das telas de baixo não valem. */
export const covered = () => !!document.querySelector(".app[inert]");
