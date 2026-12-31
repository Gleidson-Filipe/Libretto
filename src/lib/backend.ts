/**
 * Ponte com o núcleo Rust (comandos Tauri). No navegador (`npm run dev`, só para revisar a
 * interface) o banco cai para o localStorage e a IA, a coleta e a pesquisa respondem com erro claro.
 */
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { inTauri } from "./window";

/** Abre o vídeo do YouTube no navegador padrão. */
export function openVideo(id: string) {
  if (inTauri) void invoke("open_video", { id });
  else window.open(`https://www.youtube.com/watch?v=${encodeURIComponent(id)}`, "_blank");
}

/** Abre um link da web no navegador padrão. */
export function openLink(url: string) {
  if (!/^https?:\/\//i.test(url)) return;
  if (inTauri) void invoke("open_link", { url });
  else window.open(url, "_blank", "noopener");
}

/* ───── Banco: documentos JSON por coleção ───── */

const lsKey = (collection: string, id: string) => `libretto.db.${collection}.${id}`;

export const db = {
  async put<T>(collection: string, id: string, value: T): Promise<void> {
    const json = JSON.stringify(value);
    if (inTauri) return invoke("db_put", { collection, id, json });
    localStorage.setItem(lsKey(collection, id), json);
  },
  async get<T>(collection: string, id: string): Promise<T | null> {
    const json = inTauri ? await invoke<string | null>("db_get", { collection, id }) : localStorage.getItem(lsKey(collection, id));
    return json ? (JSON.parse(json) as T) : null;
  },
  async list<T>(collection: string): Promise<T[]> {
    if (inTauri) return (await invoke<string[]>("db_list", { collection })).map((j) => JSON.parse(j) as T);
    const prefix = `libretto.db.${collection}.`;
    return Object.keys(localStorage)
      .filter((k) => k.startsWith(prefix))
      .map((k) => JSON.parse(localStorage.getItem(k)!) as T);
  },
  async delete(collection: string, id: string): Promise<void> {
    if (inTauri) return invoke("db_delete", { collection, id });
    localStorage.removeItem(lsKey(collection, id));
  },
};

/* ───── Cofre: a chave nunca volta para a interface ───── */

export const secrets = {
  set: (name: string, value: string) => (inTauri ? invoke<void>("secret_set", { name, value }) : Promise.reject(new Error("As chaves só ficam no cofre do Windows, dentro do app."))),
  has: (name: string) => (inTauri ? invoke<boolean>("secret_has", { name }) : Promise.resolve(false)),
  remove: (name: string) => (inTauri ? invoke<void>("secret_delete", { name }) : Promise.resolve()),
};

/* ───── IA ───── */

export type ProviderId = "claude" | "antigravity" | "openrouter";
/** ready: dá para usar agora. problem: por que ainda não dá (falta entrar, conta sem verificar). */
export type ProviderStatus = { id: ProviderId; installed: boolean; ready: boolean; version: string | null; problem: string | null };

export const aiStatus = (): Promise<ProviderStatus[]> =>
  inTauri ? invoke("ai_status") : Promise.resolve([]);

/** link: página aberta no navegador, para copiar se ela travar. */
export type ConnectStep = { text: string; link: string | null };

/**
 * Conecta uma IA sem terminal: instala o que faltar e abre a entrada no navegador, com cada passo em `onStep`.
 * Termina quando a IA está pronta. "switch" troca de conta; "console" usa a conta de API da Anthropic.
 */
export async function connectAi(provider: ProviderId, how: "" | "switch" | "console", onStep: (step: ConnectStep) => void): Promise<void> {
  if (!inTauri) throw new Error("só funciona dentro do app");
  const off = await listen<ConnectStep>("ai-step", (e) => onStep(e.payload));
  try {
    await invoke("ai_connect", { provider, how });
  } finally {
    off();
  }
}
export const cancelConnectAi = () => void (inTauri && invoke("ai_connect_cancel"));

export type AiHandle = { done: Promise<string>; cancel: () => void };

/**
 * Pede texto a um provedor, em streaming. `onChunk` recebe cada pedaço; `done` resolve com o texto
 * inteiro (ou rejeita com a mensagem de erro). `cancel()` encerra o pedido.
 */
export function aiComplete(
  opts: { provider: ProviderId; model?: string; system?: string; prompt: string; /** PNG em base64. */ images?: string[] },
  onChunk?: (text: string, full: string) => void,
): AiHandle {
  const id = crypto.randomUUID();
  let cancelled = false;
  const unlisten: Array<() => void> = [];
  const cleanup = () => unlisten.forEach((u) => u());

  const done = new Promise<string>(async (resolve, reject) => {
    if (!inTauri) {
      reject(new Error("A IA só roda dentro do app (Tauri)."));
      return;
    }
    let full = "";
    unlisten.push(
      await listen<{ id: string; text: string }>("ai-chunk", (e) => {
        if (e.payload.id !== id) return;
        full += e.payload.text;
        onChunk?.(e.payload.text, full);
      }),
      await listen<{ id: string }>("ai-done", (e) => {
        if (e.payload.id !== id) return;
        cleanup();
        resolve(full);
      }),
      await listen<{ id: string; message: string }>("ai-error", (e) => {
        if (e.payload.id !== id) return;
        cleanup();
        reject(new Error(e.payload.message));
      }),
    );
    if (cancelled) {
      cleanup();
      reject(new Error("cancelado"));
      return;
    }
    try {
      await invoke("ai_start", { req: { id, ...opts } });
    } catch (e) {
      cleanup();
      reject(new Error(String(e)));
    }
  });

  return {
    done,
    cancel: () => {
      cancelled = true;
      if (inTauri) void invoke("ai_cancel", { id });
      cleanup();
    },
  };
}

/* ───── YouTube (yt-dlp) ───── */

export type VideoHit = { id: string; title: string; channel: string; channelId: string; views: number; durationSecs: number; thumbnail: string };
export type VideoDetails = { id: string; title: string; channel: string; views: number; likes: number; commentCount: number; uploadDate: string; description: string };
export type YtComment = { author: string; text: string; likes: number };

const needsApp = <T>(): Promise<T> => Promise.reject(new Error("A coleta do YouTube só roda dentro do app (Tauri)."));

export type ApiVideo = {
  id: string; title: string; channel: string; channelId: string; views: number; likes: number; comments: number;
  durationSecs: number; /** AAAA-MM-DD */ published: string; thumbnail: string; categoryId: string;
};
export type ApiChannel = { id: string; subscribers: number; views: number; videos: number; uploads: string };

/** YouTube Data API (números em lote, mediana do canal; busca só de reserva) e Monid (reserva paga). */
export const ytApi = {
  ready: (): Promise<boolean> => (inTauri ? invoke("yt_api_ready") : Promise.resolve(false)),
  videos: (ids: string[]): Promise<ApiVideo[]> => (inTauri ? invoke("yt_videos", { ids }) : needsApp()),
  channels: (ids: string[]): Promise<ApiChannel[]> => (inTauri ? invoke("yt_channels", { ids }) : needsApp()),
  uploadViews: (uploads: string, limit = 15): Promise<number[]> => (inTauri ? invoke("yt_upload_views", { uploads, limit }) : needsApp()),
  search: (query: string, limit: number, opts: { after?: string; before?: string; region?: string; lang?: string }): Promise<string[]> =>
    inTauri ? invoke("yt_api_search", { query, limit, ...opts }) : needsApp(),
  monidSearch: (query: string): Promise<string[]> => (inTauri ? invoke("monid_youtube_search", { query }) : needsApp()),
};

export const youtube = {
  /** Busca pelo yt-dlp (sem cota). `days`: só vídeos da última semana, mês ou ano; `region`/`lang`: YouTube de outro país. */
  search: (query: string, limit = 20, opts: { days?: number; region?: string; lang?: string } = {}): Promise<VideoHit[]> =>
    inTauri ? invoke("youtube_search", { query, limit, ...opts }) : needsApp(),
  channelVideos: (channelId: string, limit = 15): Promise<VideoHit[]> => (inTauri ? invoke("youtube_channel_videos", { channelId, limit }) : needsApp()),
  details: (id: string): Promise<VideoDetails> => (inTauri ? invoke("youtube_details", { id }) : needsApp()),
  comments: (id: string, limit = 60): Promise<YtComment[]> => (inTauri ? invoke("youtube_comments", { id, limit }) : needsApp()),
  /** O que é falado no vídeo, para medir e estudar; não gravar (SPEC §4.5). `off`: fontes desligadas em Ajustes. */
  transcript: (id: string, off: string[] = []): Promise<{ text: string; secs: number }> => (inTauri ? invoke("youtube_transcript", { id, off }) : needsApp()),
  outlierMultiplier: (views: number, channelViews: number[]): Promise<number | null> =>
    inTauri ? invoke("outlier_multiplier", { input: { views, channel_views: channelViews } }) : needsApp(),
};

/* ───── Pesquisa ───── */

export type Finding = { source: string; title: string; snippet: string; url: string };
export type SearchResult = { findings: Finding[]; errors: { source: string; message: string }[] };

/** Conector criado em "Adicionar fonte" (só GET em JSON; ver research.rs). */
export type Connector = {
  id: string;
  name: string;
  purpose: string;
  url: string;
  results: string;
  title: string;
  snippet?: string;
  link: string;
  key_header?: string;
  needs_key: boolean;
};

export const research = {
  /** `cloud: false`: o Firecrawl só lê as páginas aqui, sem gastar crédito numa busca dele. */
  search: (query: string, sources: string[], lang?: string, custom?: Connector[], cloud?: boolean): Promise<SearchResult> =>
    inTauri ? invoke("research_search", { query, sources, lang, custom, cloud }) : needsApp(),
  testConnector: (connector: Connector, query: string): Promise<Finding[]> =>
    inTauri ? invoke("connector_test", { connector, query }) : needsApp(),};

/** Foto da tela, em pixels do monitor, para o conta-gotas. `x` e `y`: onde o canto da janela cai nela. */
export type ScreenShot = { w: number; h: number; x: number; y: number; px: Uint8Array };
export const screenShot = async (): Promise<ScreenShot> => {
  const buf = await invoke<ArrayBuffer>("screen_shot");
  const [w, h, x, y] = new Int32Array(buf, 0, 4);
  return { w, h, x, y, px: new Uint8Array(buf, 16) };
};
