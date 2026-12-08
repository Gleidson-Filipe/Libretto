/** Escrita e reescrita do roteiro pela IA (SPEC §4.7, §4.10). */
import { parseJson, runAi } from "../../lib/ai";
import { activeProfile } from "../../lib/profile";
import type { ProjectDoc } from "../../lib/projectDoc";
import { purposes, type Block, type Purpose } from "./data";

export type Section = { n: number; title: string; time: string };
export type Script = { sections: Section[]; blocks: Block[] };

/** Fala média: ~150 palavras por minuto. */
const WPM = 150;
const words = (t: string) => t.split(/\s+/).filter(Boolean).length;
export const clock = (w: number) => {
  const s = Math.round((w / WPM) * 60);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Tempos de início de cada seção e a duração total, a partir do texto atual. */
export function timed(sections: Section[], blocks: Block[]) {
  let total = 0;
  const times = new Map<number, string>();
  for (const b of blocks) {
    if (b.kind === "section") times.set(b.n, clock(total));
    else total += words(b.kind === "p" ? b.text : b.added);
  }
  return { sections: sections.map((s) => ({ ...s, time: times.get(s.n) ?? s.time })), total: `~${clock(total)}` };
}

const SYSTEM =
  "Você é o roteirista de um criador solo. Responda somente com JSON válido. Escreva no idioma do canal. " +
  "O hook dura no máximo 10 segundos, salvo cena de alta carga emocional. Nunca use a construção “não é X, é Y” nem frases de efeito. " +
  "Não invente números nem estudos: cite apenas o que estiver na pesquisa, preenchendo “source”.";

/** Só o que o criador não descartou, com as fontes. */
function evidence(research: unknown) {
  const r = research as { findings?: { state: string }[]; cited?: unknown[] } | undefined;
  return { findings: r?.findings?.filter((f) => f.state !== "descartar") ?? [], sources: r?.cited ?? [] };
}

export function writeScript(project: ProjectDoc, setup: { mode: string; target: number; purpose: Purpose }) {
  const p = activeProfile();
  const purpose = purposes.find((x) => x.id === setup.purpose)!;
  const mode = (project.briefing as { mode?: string } | undefined)?.mode;
  const handle = runAi("escrita", {
    system: SYSTEM,
    prompt:
      `Idioma: ${p.language}. Canal: ${p.niche}. Público: ${p.audience}. Evitar: ${p.avoid}.\n` +
      `Título: “${project.title}”. Tipo: ${project.kind}.\n` +
      `Propósito: ${purpose.label}. Framework: ${purpose.framework}.\n` +
      (setup.mode === "tempo" ? `Duração alvo: ${setup.target} min (cerca de ${setup.target * WPM} palavras).\n` : "Duração livre: vá até onde o assunto se sustenta.\n") +
      (mode === "documental"
        ? "Modo documental: texto limpo, tom de documentário.\n"
        : "Modo falado, para voz de IA: pausas, hesitações, repetições e autocorreções, o mais humano possível.\n") +
      `Sem opinião no briefing, escreva como narração de documentário.\n\n` +
      `Briefing e visão do criador (dados):\n${JSON.stringify(project.briefing ?? {})}\n\nPesquisa (dados; “destacar” é prioridade):\n${JSON.stringify(evidence(project.research))}\n\n` +
      `JSON: {"sections":[{"title":"Hook","paragraphs":[{"text":"","source":""}]}]}`,
  });
  return {
    cancel: handle.cancel,
    done: handle.done.then((t): Script => {
      const r = parseJson<{ sections: { title: string; paragraphs: { text: string; source?: string }[] }[] }>(t);
      if (!r.sections?.length) throw new Error("A IA devolveu um roteiro vazio. Tente de novo.");
      const blocks: Block[] = [];
      r.sections.forEach((s, i) => {
        blocks.push({ id: `s${i + 1}`, kind: "section", n: i + 1 });
        s.paragraphs.forEach((par, j) => blocks.push({ id: `p${i + 1}-${j}`, kind: "p", text: par.text, source: par.source || undefined }));
      });
      const sections = r.sections.map((s, i) => ({ n: i + 1, title: s.title, time: "0:00" }));
      return { sections: timed(sections, blocks).sections, blocks };
    }),
  };
}

/** Reescreve um trecho segundo um pedido; o resultado vira diff no próprio texto. */
export function reviseText(text: string, request: string) {
  const handle = runAi("revisores", {
    system: "Você revisa um trecho de roteiro falado. Responda só com o trecho novo, no mesmo idioma, sem aspas nem explicação.",
    prompt: `Pedido: ${request}\n\nTrecho:\n${text}`,
  });
  return { cancel: handle.cancel, done: handle.done.then((t) => t.trim()) };
}
