/** Banco de ideias (SPEC §4.3): o que sobra do mapa, da dobra e dos candidatos. Coleção "ideas" no SQLite. */
import { useEffect, useState } from "react";
import { db } from "./backend";
import type { SavedIdea } from "../features/discover/supportData";

const COLLECTION = "ideas";

export type StoredIdea = SavedIdea & { profileId?: string; createdAt: number };

export async function saveIdea(idea: Omit<StoredIdea, "createdAt">) {
  await db.put(COLLECTION, idea.id, { ...idea, createdAt: Date.now() });
  window.dispatchEvent(new Event("libretto-ideas"));
}

export async function deleteIdea(id: string) {
  await db.delete(COLLECTION, id);
  window.dispatchEvent(new Event("libretto-ideas"));
}

/** "Desfazer" depois de apagar: volta com a mesma data, no mesmo lugar da lista. */
export async function restoreIdea(idea: StoredIdea) {
  await db.put(COLLECTION, idea.id, idea);
  window.dispatchEvent(new Event("libretto-ideas"));
}

/** Ideias gravadas, mais novas primeiro; `null` enquanto carrega. */
export function useIdeas(): StoredIdea[] | null {
  const [ideas, setIdeas] = useState<StoredIdea[] | null>(null);
  useEffect(() => {
    const load = () => void db.list<StoredIdea>(COLLECTION).then((l) => setIdeas(l.sort((a, b) => b.createdAt - a.createdAt))).catch(() => setIdeas([]));
    load();
    window.addEventListener("libretto-ideas", load);
    return () => window.removeEventListener("libretto-ideas", load);
  }, []);
  return ideas;
}
