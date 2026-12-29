/**
 * Passada de fala do modo Falado: o roteiro pronto recebe de volta o que a fala espontânea tem
 * (skills/fala.md). Roda por último, depois do anti-IA, para nenhum revisor limpar de novo.
 */
import { CUT, speechFlaws } from "./fluency";
import { crutchDraw, speechDraw } from "./chance";
import { RHYTHM } from "./rhythm";
import { applyRepair, type Draft, type Repair } from "./repair";
import { stripCues } from "./spoken";
import { fewerStumbles } from "./stumbles";

const words = (t: string) => t.split(/\s+/).filter(Boolean).length;

const MARKS: Record<string, RegExp> = {
  en: /\b(?:u+m+|u+h+|h+m+|er+m?|i mean|you know|i guess|i don't know|kinda|kind of|sort of|okay|anyway|honestly|well,|like,|so,|look,|right\?|or rather|wait)(?![\w'])/gi,
  pt: /(?<![\p{L}])(?:hu+m+|ah+n+|é…|é\.\.\.|quer dizer|ou melhor|tipo|né|sabe\?|sei lá|olha,|bom,|então,|enfim|peraí|pera|acho que|meio que)(?![\p{L}])/giu,
};
/** Pausa com reticências e palavra repetida no arranque ("it's, it's"). */
const PAUSE = /…|\.\.\./g;
const REPEAT = /(?<![\p{L}'’])([\p{L}'’]+)(?:,|…|\.\.\.)\s+\1(?![\p{L}'’])/giu;

/** Marcas de fala a cada 100 palavras; nulo em idioma sem lista. */
export function speechRate(text: string, language: string): number | null {
  const marks = MARKS[language];
  if (!marks) return null;
  const n = [marks, PAUSE, REPEAT, CUT].reduce((sum, re) => sum + (text.match(re)?.length ?? 0), 0);
  return (n / Math.max(words(text), 1)) * 100;
}

/** Abaixo disto, as marcas caem em intervalos parecidos demais. */
export const EVEN = 0.7;
/**
 * Quão irregular é a distância entre as marcas de fala (desvio ÷ média dos intervalos, em palavras). Perto de 1, elas
 * caem ao acaso; perto de 0, de tanto em tanto, como colocadas de propósito. Quatro vídeos reais do grupo do usuário,
 * com esta mesma conta, deram de 0,93 a 1,13 (2026-12-26). Nulo sem lista no idioma ou com poucas marcas para medir.
 */
export function speechSpacing(text: string, language: string): number | null {
  const marks = MARKS[language];
  if (!marks) return null;
  const at = [...new Set([marks, PAUSE, REPEAT, CUT].flatMap((re) => [...text.matchAll(re)].map((m) => words(text.slice(0, m.index)))))].sort((a, b) => a - b);
  const gaps = at.slice(1).map((n, i) => n - at[i]);
  if (gaps.length < 12) return null;
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  return Math.sqrt(gaps.reduce((a, b) => a + (b - mean) ** 2, 0) / gaps.length) / mean;
}

const SELF: Record<string, RegExp> = {
  en: /(?<![\w'’])(?:I|I['’]\w+|me|my|myself)(?![\w'’])/g,
  pt: /(?<!\p{L})(?:eu|me|mim|meu|minha|acho|digo|diria|confesso|penso|duvido)(?!\p{L})/giu,
};

/** Primeira pessoa a cada 100 palavras. */
export function selfRate(text: string, language: string): number | null {
  const self = SELF[language];
  return self ? ((text.match(self)?.length ?? 0) / Math.max(words(text), 1)) * 100 : null;
}

/** Roteiro maior que isto vai em pedaços; até aqui a IA vê e conta tudo de uma vez, sem repetir a mesma receita em cada parte. */
const PART = 3500;

const figures = (t: string): string[] => t.match(/\d+(?:[.,]\d+)*/g) ?? [];
/** Nenhum número novo e nenhum perdido; só o ano de um estudo pode sair, quando ele deixa de ser citado pelo nome. */
function sameFigures(before: string, text: string) {
  const left = figures(text);
  const gone = figures(before).filter((n) => {
    const i = left.indexOf(n);
    if (i >= 0) left.splice(i, 1);
    return i < 0;
  });
  return !left.length && gone.every((n) => /^(?:19|20)\d\d$/.test(n));
}

export type SpeechCall = (prompt: string) => Promise<Repair>;

const clean = (text: unknown) => stripCues(typeof text === "string" ? text : "").replace(/\n\s*\n/g, " ");
/** Fala não mexe em número, nem corta ou incha o parágrafo: se mexeu, vale o original. */
export const sameContent = (before: string, text: string) => !!text && sameFigures(before, text) && words(text) > words(before) * 0.5 && words(text) < words(before) * 1.8 + 12;
const asText = (d: Draft) => d.sections.map((s, i) => `## ${s.title}\n` + s.paragraphs.map((p, j) => `[${i + 1}.${j + 1}] ${p.text}`).join("\n")).join("\n\n");

/** A passada de fala vem depois do checador; depois dela, `facts.ts` só confere parágrafo com fato. */
const SAME_CLAIMS =
  'Nenhuma afirmação nova sobre o mundo (o que costuma acontecer, com quantos, por quê), nem como reforço de fala; e a ressalva que limita um estudo (quem foi estudado, "at most", "seems", "tends to") fica, em poucas palavras dentro da frase; toda frase que só limita, explica ou desculpa a anterior sai. ';
/** Tirar enfeite não é resumir: cada passada encurtava um pouco, e um roteiro de 9:28 virou 7:52 (usuário, 2026-12-28). */
const KEEP_CONTENT =
  "Isto não é um resumo: cada raciocínio, exemplo, passo e opinião continua lá, contado com a mesma calma. Quando sair um enfeite, a frase que fica conta aquela parte por inteiro, sem apertar. ";
/** O que o script tira sozinho não vira pedido à IA. */
function calm(d: Draft): Draft {
  const texts = fewerStumbles(d.sections.flatMap((s) => s.paragraphs.map((p) => p.text)));
  let at = 0;
  return { sections: d.sections.map((s) => ({ ...s, paragraphs: s.paragraphs.map((p) => ({ ...p, text: texts[at++] })) })) };
}

/**
 * Leitura final do texto inteiro: tira os defeitos que o script achou e os moldes, o mesmo jeito de fazer a mesma coisa
 * várias vezes. Os moldes mudam a cada roteiro (o usuário achava um novo em cada um), então quem procura é a IA.
 */
export async function clearFlaws(loose: Draft, language: string, call: SpeechCall, fixed: Set<string>, crutch = ""): Promise<Draft> {
  const draft = calm(loose);
  const whole = (d: Draft) => d.sections.flatMap((s) => s.paragraphs.map((p) => p.text)).join("\n");
  const flaws = speechFlaws(whole(draft), language);
  const own = new Map<string, string>(draft.sections.flatMap((s, i) => s.paragraphs.map((p, j) => [`${i + 1}.${j + 1}`, p.text] as const)));
  const { changes } = await call(
    `Roteiro já falado:\n${asText(draft)}\n\n${flaws.length ? `Defeitos que se ouvem:\n- ${flaws.join("\n- ")}\n\n` : ""}` +
      `Leia tudo de uma vez, como quem ouve o vídeo, e ache os moldes: a mesma coisa feita sempre do mesmo jeito. Olhe como cada estudo é apresentado, como cada conceito ganha nome (explica e carimba o termo no fim, toda vez), como ele dá razão a quem erra, como suaviza o que disse, como abre e fecha os parágrafos, e quando diz algo e em seguida diz o mesmo com outras palavras. Anote cada molde com os trechos em "patterns". ` +
      `Depois desfaça: um dos trechos fica, e cada um dos outros vira uma coisa diferente, que nasça do que ele conta. Só sai de vez o que é repetição imediata ou carimbo; o resto é dito de outro jeito, do mesmo tamanho. ${KEEP_CONTENT}Não troque um molde por outro, e deixe todo o resto como está, com as pausas e os tropeços. ${crutch ? `A muleta desta pessoa (${crutch}) pode aparecer mais que as outras, sem carregar o texto. ` : ""}` +
      SAME_CLAIMS +
      (fixed.size ? `Não mexa em: ${[...fixed].join(", ")}. ` : "") +
      `Devolva inteiro cada parágrafo que mudar, pelo id. JSON: {"patterns":[{"what":"","quotes":["",""]}],"changes":[{"id":"1.1","text":"parágrafo inteiro"}]}`,
  );
  const good = (changes ?? []).flatMap((c) => {
    const id = String(c.id).replace(/[[\]]/g, "");
    const before = own.get(id);
    const text = clean(c.text);
    // Encolheu demais nesta leitura: perdeu conteúdo, e vale o parágrafo de antes.
    return before && !fixed.has(id) && sameContent(before, text) && words(text) >= words(before) * 0.75 ? [{ id, text }] : [];
  });
  const next = calm(applyRepair(draft, { changes: good }));
  return speechFlaws(whole(next), language).length <= flaws.length ? next : draft;
}

/**
 * O roteiro contado em voz alta, no jeito deste vídeo (`manner`, criado no plano). Uma vez só: refazer até caber numa
 * faixa apagava a voz e igualava os roteiros. `fixed`: parágrafos que a IA lê e não pode mudar.
 */
export async function speakLikeAPerson(draft: Draft, language: string, opinion: string, call: SpeechCall, fixed: Set<string> = new Set(), manner = ""): Promise<Draft> {
  const all = draft.sections.flatMap((s, i) => s.paragraphs.map((p, j) => ({ id: `${i + 1}.${j + 1}`, text: p.text })));
  const total = all.reduce((n, p) => n + words(p.text), 0);
  const count = Math.max(1, Math.ceil(total / PART));
  const parts: (typeof all)[] = Array.from({ length: count }, () => []);
  let seen = 0;
  for (const p of all) {
    parts[Math.min(count - 1, Math.floor((seen / Math.max(total, 1)) * count))].push(p);
    seen += words(p.text);
  }
  const script = asText(draft);
  const drawn = speechDraw(draft, fixed);
  const crutch = crutchDraw(language);
  const speak = async (part: typeof all) => {
    const mine = part.filter((p) => !fixed.has(p.id));
    if (!mine.length) return [];
    const own = new Map(mine.map((p) => [p.id, p.text]));
    const luck = mine.flatMap((p) => (drawn.has(p.id) ? [`[${p.id}] ${drawn.get(p.id)!.join("; ")}`] : [])).join("\n");
    const { changes } = await call(
      `Opinião do criador (é ele quem fala, em primeira pessoa): ${opinion || "não informada; use a primeira pessoa só para reagir e raciocinar"}\n` +
        `Como ele está falando neste vídeo: ${manner || "decida pelo assunto e pela opinião dele, e mantenha do começo ao fim"}\n` +
        `Muleta dessa pessoa: ${crutch}.\n\n` +
        `Roteiro inteiro:\n${script}\n\n` +
        `Passe para a fala os parágrafos de [${mine[0].id}] a [${mine[mine.length - 1].id}], pelo id. Leia cada um, guarde a ideia e conte de novo como essa pessoa contaria a um amigo, sem o texto na frente, no idioma do roteiro. Pôr marcas em cima da frase escrita não serve: mude a construção da frase. ` +
        `As mesmas ideias e números ficam, na mesma ordem; o jeito de dizer é livre, e mais comum do que o do roteiro. Antes de tudo, tire o que é de escritor (tirada no fim do parágrafo, pergunta com resposta pronta, frase seca em série, objeto de cena enfeitado, comentário espirituoso, lista de opções para servir a todo mundo): o trecho fica com tudo o que ele quer contar, em frases emendadas. ${KEEP_CONTENT}${SAME_CLAIMS}Siga, nesta ordem, as seções "Gente conta; a IA se apresenta", "Conversa, e não artigo" e "O acaso". ${RHYTHM}\n\n` +
        `Impulsos sorteados para esta vez (o acaso da fala: outro dia seriam outros, em outros lugares):\n${luck || "(nada: esta parte corre limpa)"}\n` +
        `São impulsos, e não ordens: deixe cada um acontecer do jeito que sairia dessa pessoa, no ponto em que ela está formulando a ideia, e com palavras diferentes a cada vez. Recuar, largar ou trocar de palavra mexe só no jeito de dizer: o que ela afirma continua verdadeiro e igual, sem dizer uma coisa e desmentir na frase seguinte. Reação é o que ela sente ao falar, nunca um episódio da vida dela que o roteiro não tem. O natural ganha sempre: se um deles soar encaixado, mude o jeito, leve para a frase vizinha ou esqueça. Onde não saiu nada, a fala só corre; não distribua recursos para igualar os trechos. JSON: {"changes":[{"id":"1.1","text":"parágrafo inteiro"}]}`,
    );
    return (changes ?? []).flatMap((c) => {
      const id = String(c.id).replace(/[[\]]/g, "");
      const before = own.get(id);
      const text = clean(c.text);
      return before && sameContent(before, text) ? [{ id, text }] : [];
    });
  };
  const told = applyRepair(draft, { changes: (await Promise.all(parts.map(speak))).flat() });
  // Tirar defeito é um extra: se a IA falhar aqui, a passada de fala não se perde.
  return clearFlaws(told, language, call, fixed, crutch).catch(() => calm(told));
}
