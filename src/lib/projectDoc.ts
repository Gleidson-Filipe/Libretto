/**
 * Documento de cada projeto no SQLite (coleção "projects"). Cada etapa grava só a sua parte
 * com `patchProject`, e lê o que as etapas anteriores deixaram com `loadProject`.
 */
import { db } from "./backend";

export type ProjectDoc = {
  id: string;
  title: string;
  kind: "long" | "short" | "guia";
  /** Etapa em que o projeto está (Projetos mostra em "Em andamento"). */
  stage: "Briefing" | "Pesquisa" | "Roteiro" | "Tópicos";
  done?: boolean;
  createdAt: number;
  updatedAt: number;
  /** Do Descobrir: título vencedor, grupo de vídeos, comentários, ficha. Formato livre, só leitura nas etapas. */
  ficha?: unknown;
  briefing?: unknown;
  research?: unknown;
  script?: unknown;
  topics?: unknown;
};

const COLLECTION = "projects";

export const loadProject = (id: string) => db.get<ProjectDoc>(COLLECTION, id);
export const listProjects = () => db.list<ProjectDoc>(COLLECTION);
export const deleteProject = (id: string) => db.delete(COLLECTION, id);

/** Mescla `patch` no documento (cria se não existir) e grava. */
export async function patchProject(
  id: string,
  patch: Partial<Omit<ProjectDoc, "id" | "createdAt" | "updatedAt">>,
): Promise<ProjectDoc> {
  const now = Date.now();
  const current = await loadProject(id);
  const next = {
    title: "Sem título",
    kind: "long",
    stage: "Briefing",
    createdAt: now,
    ...current,
    ...patch,
    id,
    updatedAt: now,
  } as ProjectDoc;
  await db.put(COLLECTION, id, next);
  return next;
}

/** Grava com atraso (digitação): só o último valor dentro de `ms` é salvo. */
export function debounced<A extends unknown[]>(fn: (...a: A) => void, ms = 600) {
  let t: ReturnType<typeof setTimeout> | undefined;
  return (...a: A) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
}
