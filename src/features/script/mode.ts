/** Modo de escrita do roteiro: escolhido em "Antes de escrever" (usuário, 2026-12-30) e gravado em `script.setup.writing`. */
import type { ProjectDoc } from "../../lib/projectDoc";

export type WritingMode = "documental" | "falado";

export const writingModes: { id: WritingMode; label: string; sub: string }[] = [
  { id: "documental", label: "Documental", sub: "texto limpo, tom de documentário" },
  { id: "falado", label: "Falado", sub: "voz de IA: pausas e hesitações" },
];

/** Projetos anteriores guardavam a escolha no briefing. */
export function writingOf(project: Pick<ProjectDoc, "script" | "briefing"> | null | undefined): WritingMode {
  const mode =
    (project?.script as { setup?: { writing?: string } } | undefined)?.setup?.writing ?? (project?.briefing as { mode?: string } | undefined)?.mode;
  return mode === "documental" ? "documental" : "falado";
}
