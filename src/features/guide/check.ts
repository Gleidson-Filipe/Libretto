/** Conferência dos tópicos por algoritmo, antes do revisor: aponta onde olhar. Quem decide e corrige é o revisor. */
import { briefingForAi, visionSummary } from "../briefing/api";
import type { Topic } from "./data";

/** O criador contou algo dele no briefing (opinião, experiência, resposta ou nota)? */
export function hasOwnStory(briefing: unknown): boolean {
  const notes = Object.values((briefingForAi(briefing).notes ?? {}) as Record<string, { text?: string }[]>).flat();
  return !!visionSummary(briefing).text || notes.some((n) => n.text?.trim());
}

const plain = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}\s:]/gu, "").trim();

/** Jeito de artigo científico: ninguém fala isso de improviso. */
const PAPER = /\b[grdnp]\s?[=<>]\s?-?\.?\d|meta-?an[aá]l|effect size|tamanho de efeito|confidence interval|intervalo de confian|publication bias|vi[eé]s de publica|statistically|estatisticamente|small-to-medium|\d+ (?:participants|participantes|studies|estudos|trials)\b/i;
const COMMENTS = /\b(?:comments?|commenters?|coment[aá]rios?|comentou|reference videos?|v[ií]deos? de refer[eê]ncia)\b/i;

export function topicIssues(topics: Topic[], briefing: unknown): string[] {
  const out: string[] = [];
  const all = topics.flatMap((t, ti) => t.items.map((i) => ({ ...i, at: ti + 1 })));
  const quote = (t: string) => `“${t.length > 90 ? `${t.slice(0, 90)}…` : t}”`;

  for (const i of all) {
    if (PAPER.test(i.text)) out.push(`Tópico ${i.at}: linguagem de artigo em ${quote(i.text)}. Fica só o resultado, dito como numa conversa.`);
    if (COMMENTS.test(i.text)) out.push(`Tópico ${i.at}: parece citar comentário ou vídeo de referência em ${quote(i.text)}.`);
    if (i.text.split(/[.!?…]\s+(?=\p{Lu})/u).length > 1) out.push(`Tópico ${i.at}: mais de uma frase em ${quote(i.text)}. Parece resumo para ler, e não pista.`);
  }
  if (!hasOwnStory(briefing) && all.some((i) => i.kind === "voce")) out.push("Há item “voce”, e o criador não contou nada dele no briefing.");

  const facts = all.filter((i) => i.kind === "dado");
  if (facts.length * 3 > all.length) out.push("Os achados carregam o vídeo: há estudo demais para a quantidade de ideias, situações e exemplos.");
  topics.forEach((t, i) => {
    if (t.items.some((x, k) => x.kind === "dado" && t.items[k + 1]?.kind === "dado")) out.push(`Tópico ${i + 1}: achados em fila, um atrás do outro.`);
  });

  const labels = new Map<string, Set<number>>();
  for (const i of all) {
    const label = /^([^:]{2,24}):/.exec(plain(i.text))?.[1];
    if (label) labels.set(label, (labels.get(label) ?? new Set()).add(i.at));
  }
  for (const [label, where] of labels) if (where.size > 1) out.push(`A etiqueta “${label}:” volta em vários tópicos: forma de formulário.`);
  if (topics.filter((t) => /^\p{L}+ (?:\d+|one|two|three|um|dois|tr[eê]s)\b/iu.test(t.title)).length > 1) out.push("Títulos numerados em série.");
  return out;
}

/** Última rede, sem IA: item “voce” que o briefing não sustenta e pista vazia saem. */
export function cleanTopics(topics: Topic[], briefing: unknown): Topic[] {
  const own = hasOwnStory(briefing);
  return topics.map((t) => ({ ...t, items: t.items.filter((i) => i.text?.trim() && (own || i.kind !== "voce")) })).filter((t) => t.items.length || t.title.trim());
}
