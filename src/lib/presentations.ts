/**
 * Apresentações: documentos próprios no SQLite (coleção "presentations"), separados do projeto.
 * Nascem dentro do projeto: dos tópicos do Guia ou de um roteiro Long-form (SPEC §4.11).
 * Ficam fora do ProjectDoc porque a apresentação grava ao mesmo tempo que as telas do projeto.
 */
import { db } from "./backend";
import type { Deck } from "../features/presentation/deck";

const DECKS = "presentations";
const MEDIA = "media";
const watchers = new Set<() => void>();

/** Cada projeto tem no máximo uma apresentação. */
export const deckIdOf = (projectId: string) => `p-${projectId}`;

export const loadDeck = (id: string) => db.get<Deck>(DECKS, id);
export const listDecks = () => db.list<Deck>(DECKS);

export async function saveDeck(deck: Deck, isNew: boolean) {
  await db.put(DECKS, deck.id, deck);
  if (isNew) watchers.forEach((fn) => fn());
}

export async function deleteDeck(deck: Deck) {
  await db.delete(DECKS, deck.id);
  const media = new Set([...deck.chapters.flatMap((c) => c.cards.map((k) => k.media)), ...deck.bgs.map((b) => b.media)]);
  // Arquivo que está entre os fundos guardados continua servindo às outras.
  for (const s of await listSavedBgs()) media.delete(s.media);
  for (const id of media) if (id) await db.delete(MEDIA, id);
}

/** Avisa quando uma apresentação nasce. */
export function onDecksChanged(fn: () => void): () => void {
  watchers.add(fn);
  return () => void watchers.delete(fn);
}

/* Fundos que o criador trouxe (shader, vídeo, imagem): ficam para qualquer apresentação. */

export type SavedBg = { id: string; name: string; code?: string; media?: string; mkind?: "image" | "video"; fav?: boolean; at: number };
const SHADERS = "shaders";
export const listSavedBgs = () => db.list<SavedBg>(SHADERS);
export const putSavedBg = (s: SavedBg) => db.put(SHADERS, s.id, s);
export const dropSavedBg = (id: string) => db.delete(SHADERS, id);

/* Imagens, GIFs e vídeos: um documento por arquivo, para não regravar tudo a cada ajuste. */

export async function saveMedia(url: string): Promise<string> {
  const id = crypto.randomUUID();
  await db.put(MEDIA, id, { url });
  return id;
}

/** Cartão levado a outra apresentação: o arquivo vai junto, em cópia própria. */
export async function copyMedia(id: string): Promise<string | undefined> {
  const m = await db.get<{ url: string }>(MEDIA, id);
  return m ? saveMedia(m.url) : undefined;
}

const cache = new Map<string, Promise<string | null>>();

/** Endereço local do arquivo (blob: a política de segurança não toca vídeo por `data:`). */
export function mediaUrl(id: string): Promise<string | null> {
  let found = cache.get(id);
  if (!found) {
    found = db.get<{ url: string }>(MEDIA, id).then((m) => {
      if (!m) return null;
      const [head, body] = m.url.split(",", 2);
      const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
      return URL.createObjectURL(new Blob([bytes], { type: head.slice(5).split(";")[0] }));
    });
    cache.set(id, found);
  }
  return found;
}
