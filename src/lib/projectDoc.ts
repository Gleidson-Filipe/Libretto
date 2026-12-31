/**
 * Documento de cada projeto no SQLite (coleção "projects"). Cada etapa grava só a sua parte
 * com `patchProject`, e lê o que as etapas anteriores deixaram com `loadProject`.
 */
import { deckIdOf, deleteDeck, loadDeck } from "./presentations";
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

/** Excluídos nesta sessão: uma etapa ainda aberta ou uma escrita em andamento não os traz de volta. */
const deleted = new Set<string>();
const listeners = new Set<() => void>();

/** Avisa quando um projeto é excluído (lista e contagens de Projetos). */
export function onProjectDeleted(fn: () => void): () => void {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

export async function deleteProject(id: string): Promise<void> {
  deleted.add(id);
  try {
    await db.delete(COLLECTION, id);
    // A apresentação só se abre pelo projeto: vai junto.
    const deck = await loadDeck(deckIdOf(id));
    if (deck) await deleteDeck(deck);
  } catch (e) {
    deleted.delete(id);
    throw e;
  }
  listeners.forEach((l) => l());
}

/** Mescla `patch` no documento (cria se não existir) e grava; projeto excluído não é gravado. */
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
  if (!deleted.has(id)) await db.put(COLLECTION, id, next);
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

/** Ordem das etapas: só se avança para uma etapa já alcançada; voltar é sempre livre. */
export const stageOrder: Record<ProjectDoc["stage"], number> = { Briefing: 0, Pesquisa: 1, Roteiro: 2, "Tópicos": 2 };

/** Grava a etapa alcançada ("Seguir para…"); nunca recua. */
export async function reachStage(id: string, stage: ProjectDoc["stage"]) {
  const current = await loadProject(id);
  if (!current || stageOrder[current.stage] < stageOrder[stage]) await patchProject(id, { stage });
}
