/**
 * Escrita do roteiro em segundo plano: continua quando o criador sai da etapa (SPEC §4.10) e grava
 * o resultado no projeto. Um trabalho por projeto; some se o app fechar.
 */
import { useSyncExternalStore } from "react";
import { listProjects, loadProject, patchProject, type ProjectDoc } from "../../lib/projectDoc";
import { writeScript, type Took, type WriteStage } from "./api";
import type { Saved } from "./Editor";
import type { Setup } from "./Script";
import { writingOf, type WritingMode } from "./mode";

/** `stageAt`: quando a etapa atual começou; `usual`: quanto cada etapa costuma levar, em segundos (a barra de progresso). */
export type Job = { stage: WriteStage; startedAt: number; stageAt: number; usual: Usual; state: "escrevendo" | "pronto" | "falhou"; error?: string };

export type Usual = Required<Took>;
/** Medido num Long-form falado de 13 min (2026-12-28); vale até este computador ter os próprios tempos. */
const USUAL: Usual = { estudo: 15, forma: 119, rascunho: 102, revisao: 62, acabamento: 16, fala: 59 };

/** Os tempos do último roteiro do mesmo tipo e modo, já que a IA e o computador mudam de pessoa para pessoa. */
async function usualTimes(project: ProjectDoc, writing: WritingMode): Promise<Usual> {
  const took = (p: ProjectDoc) => (p.script as Saved | undefined)?.doc.took;
  const last = (await listProjects().catch(() => []))
    .filter((p) => p.kind === project.kind && writingOf(p) === writing && took(p)?.rascunho)
    .sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const usual = { ...USUAL, ...(last && took(last)) };
  // O estudo dos vídeos costuma já estar pronto (0 s), mas às vezes roda aqui.
  return { ...usual, estudo: Math.max(usual.estudo, USUAL.estudo), fala: writing === "falado" ? Math.max(usual.fala, 1) : 0 };
}

type Store = { jobs: Map<string, Job>; cancels: Map<string, () => void>; listeners: Set<() => void> };
/** Na janela, e não no módulo: quando o Vite recarrega o código em desenvolvimento, a escrita em curso continua na tela. */
const { jobs, cancels, listeners } = ((globalThis as { librettoJobs?: Store }).librettoJobs ??= { jobs: new Map(), cancels: new Map(), listeners: new Set() });
const set = (id: string, job: Job | null) => {
  if (job) jobs.set(id, job);
  else jobs.delete(id);
  listeners.forEach((l) => l());
};

export function useJob(id: string): Job | undefined {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => jobs.get(id),
  );
}

export function startWriting(project: ProjectDoc, setup: Setup) {
  const { id } = project;
  const writing = setup.writing ?? writingOf(project);
  cancels.get(id)?.();
  const task = writeScript(project, setup, (stage) => {
    const job = jobs.get(id);
    if (cancels.get(id) === task.cancel && job) set(id, { ...job, stage, stageAt: Date.now() });
  });
  cancels.set(id, task.cancel);
  const now = Date.now();
  set(id, { stage: "estudo", startedAt: now, stageAt: now, usual: { ...USUAL, fala: writing === "falado" ? USUAL.fala : 0 }, state: "escrevendo" });
  void usualTimes(project, writing).then((usual) => {
    const job = jobs.get(id);
    if (cancels.get(id) === task.cancel && job) set(id, { ...job, usual });
  });
  // Cancelado ou trocado por outro pedido: o fim deste não vale mais.
  const ours = () => cancels.get(id) === task.cancel;
  task.done
    .then(async (script) => {
      // Projeto excluído durante a escrita: gravar o traria de volta.
      const now = ours() ? await loadProject(id) : undefined;
      if (!now || !ours()) return;
      // "Escrever de novo": o roteiro que já existia fica ao lado, até o criador escolher.
      const old = now.script as Saved | undefined;
      const other = old?.doc.real ? { doc: old.doc, comments: old.comments, setup: old.setup, old: true } : undefined;
      const next: Saved = { doc: { ...script, ignored: [], real: true }, comments: [], setup, other };
      await patchProject(id, { script: next });
      if (ours()) set(id, { ...jobs.get(id)!, state: "pronto" });
    })
    .catch((e) => {
      if (ours()) set(id, { ...jobs.get(id)!, state: "falhou", error: e instanceof Error ? e.message : String(e) });
    });
}

const ORDER: WriteStage[] = ["estudo", "forma", "rascunho", "revisao", "acabamento", "fala"];

/**
 * Quanto já andou (0 a 1). Cada etapa ocupa o tempo que costuma levar; se demorar mais, a barra desacelera e espera:
 * só passa para o trecho seguinte quando a etapa termina de verdade.
 */
export function progressOf({ stage, stageAt, usual }: Pick<Job, "stage" | "stageAt" | "usual">, now = Date.now()): number {
  const total = ORDER.reduce((n, s) => n + usual[s], 0);
  const before = ORDER.slice(0, ORDER.indexOf(stage)).reduce((n, s) => n + usual[s], 0);
  const x = Math.max(0, now - stageAt) / 1000 / Math.max(usual[stage], 1);
  const share = x < 0.8 ? x : 1 - 0.2 * Math.exp(-(x - 0.8) / 0.2);
  return (before + share * usual[stage]) / total;
}

/** Cancela (se ainda escreve) e esquece o trabalho. */
export function clearJob(id: string) {
  const cancel = cancels.get(id);
  cancels.delete(id);
  if (jobs.get(id)?.state === "escrevendo") cancel?.();
  set(id, null);
}
