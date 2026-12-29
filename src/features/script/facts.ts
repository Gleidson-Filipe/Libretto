/**
 * Conferência dos fatos depois da passada de fala, que vem depois do checador. Só há chamada à IA quando um
 * parágrafo que mudou traz número, estudo ou citação de fonte (pedido do usuário, 2026-12-28: sem gasto à toa).
 */
import type { Draft } from "./repair";
import { sameContent } from "./speech";
import { stripCues } from "./spoken";

type Par = { text: string; source?: string };

/** Sinais de afirmação que depende de fonte. Em idioma sem lista, valem o número e a fonte do parágrafo. */
const CLAIM: Record<string, RegExp> = {
  en: /\b(?:stud(?:y|ies)|research(?:ers?)?|surveys?|experiments?|scientists?|psychologists?|economists?|professors?|universit(?:y|ies)|percent|according to|statistics?|evidence)\b/i,
  pt: /(?<!\p{L})(?:estudos?|pesquisas?|pesquisador(?:a|es|as)?|levantamentos?|experimentos?|cientistas?|psic[óo]log[oa]s?|economistas?|professor(?:a|es|as)?|universidades?|por cento|segundo [oa]s?|estatísticas?|evidências?)(?!\p{L})/iu,
};

const factual = (p: Par, language: string) => !!p.source || /\d/.test(p.text) || !!CLAIM[language]?.test(p.text);

/** Parágrafos com fato que a fala mudou, pelo id ("2.1"). */
export function changedFacts(before: Draft, after: Draft, language: string): string[] {
  return after.sections.flatMap((s, i) =>
    s.paragraphs.flatMap((p, j) => {
      const old = before.sections[i]?.paragraphs[j];
      return old && old.text !== p.text && (factual(old, language) || factual(p, language)) ? [`${i + 1}.${j + 1}`] : [];
    }),
  );
}

/** Devolve o texto de antes nos parágrafos pedidos, ou a correção, quando houver uma que sirva. */
export function restore(before: Draft, after: Draft, fixes: Map<string, string>): Draft {
  return {
    sections: after.sections.map((s, i) => ({
      ...s,
      paragraphs: s.paragraphs.map((p, j) => {
        const fix = fixes.get(`${i + 1}.${j + 1}`);
        const old = before.sections[i]?.paragraphs[j];
        if (fix === undefined || !old) return p;
        return { ...p, text: sameContent(old.text, fix) ? fix : old.text };
      }),
    })),
  };
}

export type FactsCall = (system: string, prompt: string) => Promise<{ issues?: { id: string; problem?: string; text?: string }[] }>;

export async function keepFacts(before: Draft, after: Draft, language: string, call: FactsCall): Promise<Draft> {
  const ids = changedFacts(before, after, language);
  if (!ids.length) return after;
  const flat = after.sections.flatMap((s, i) => s.paragraphs.map((p, j) => ({ id: `${i + 1}.${j + 1}`, text: p.text, old: before.sections[i]?.paragraphs[j]?.text ?? "" })));
  const pairs = ids.map((id) => {
    const at = flat.findIndex((p) => p.id === id);
    return `[${id}]\nConferido: ${flat[at].old}\nFalado: ${flat[at].text}\n(vem depois de: ${flat[at - 1]?.text ?? "nada, é o começo"})\n(vem antes de: ${flat[at + 1]?.text ?? "nada, é o fim"})`;
  });
  const { issues } = await call(
    "Você confere se os fatos de um roteiro sobreviveram quando ele foi passado para a fala. Responda somente com JSON válido.",
    `Em cada parágrafo, “Conferido” já foi checado contra a pesquisa e “Falado” é a versão nova.\n\n${pairs.join("\n\n")}\n\n` +
      "Aponte só o parágrafo em que a versão falada: diz mais do que a conferida (a ressalva sumiu, “pode” virou “faz”, um grupo estudado virou todo mundo); traz afirmação nova sobre o mundo; troca quem disse, estudou ou viveu aquilo; ou deixa o fato solto, sem ligação com o que o roteiro está contando ali. " +
      "Está certo, e não se aponta: tirar autor, ano ou revista, arredondar o jeito de falar, hesitar, repetir palavra, reagir ao dado, usar situação hipotética declarada, concluir algo como opinião (“I think”, “eu acho”), tirar a frase de ressalva, quando o resultado continua dito do tamanho certo (quem foi estudado, “goes along with”). Na maioria das vezes não há nada a apontar.\n" +
      `Em "text", o parágrafo falado inteiro, no idioma do roteiro, com o fato no lugar, corrigido dentro da própria frase e sem frase nova de ressalva, e todo o resto igual, inclusive as hesitações e os números. JSON: {"issues":[{"id":"1.1","problem":"","text":""}]}`,
  );
  const wanted = new Set(ids);
  const fixes = new Map((issues ?? []).map((i) => [String(i.id).replace(/[[\]]/g, ""), typeof i.text === "string" ? stripCues(i.text) : ""] as const).filter(([id]) => wanted.has(id)));
  return fixes.size ? restore(before, after, fixes) : after;
}
