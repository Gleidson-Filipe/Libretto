/**
 * Escrita do roteiro em segundo plano: continua quando o criador sai da etapa (SPEC §4.10) e grava
 * o resultado no projeto. Um trabalho por projeto; some se o app fechar.
 */
import { useSyncExternalStore } from "react";
import { loadProject, patchProject, type ProjectDoc } from "../../lib/projectDoc";
import { writeScript, type WriteStage } from "./api";
import type { Saved } from "./Editor";
import type { Setup } from "./Script";

export type Job = { stage: WriteStage; startedAt: number; state: "escrevendo" | "pronto" | "falhou"; error?: string };

const jobs = new Map<string, Job>();
const cancels = new Map<string, () => void>();
const listeners = new Set<() => void>();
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
  cancels.get(id)?.();
  const task = writeScript(project, setup, (stage) => {
    const job = jobs.get(id);
    if (cancels.get(id) === task.cancel && job) set(id, { ...job, stage });
  });
  cancels.set(id, task.cancel);
  set(id, { stage: "estudo", startedAt: Date.now(), state: "escrevendo" });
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

/** Cancela (se ainda escreve) e esquece o trabalho. */
export function clearJob(id: string) {
  const cancel = cancels.get(id);
  cancels.delete(id);
  if (jobs.get(id)?.state === "escrevendo") cancel?.();
  set(id, null);
}
