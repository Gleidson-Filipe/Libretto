/**
 * Passada de fala do modo Falado: o roteiro pronto recebe de volta o que a fala espontânea tem
 * (skills/fala.md). Roda por último, depois do anti-IA, para nenhum revisor limpar de novo.
 */
import { rhythm, rhythmScore, RHYTHM_TARGET } from "./rhythm";
import { applyRepair, type Draft, type Repair } from "./repair";
import { stripCues } from "./spoken";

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
  const n = [marks, PAUSE, REPEAT].reduce((sum, re) => sum + (text.match(re)?.length ?? 0), 0);
  return (n / Math.max(words(text), 1)) * 100;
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

/** Abaixo disto o trecho continua com cara de texto lido (o alvo da skill é de 4 a 6 marcas). */
const FLAT = 3;
/** Abaixo disto, ninguém está falando: é um narrador anônimo. */
const NOBODY = 1.2;
/** Partes que vão ao mesmo tempo para a IA. */
const PART = 700;

const figures = (t: string) => (t.match(/\d+(?:[.,]\d+)*/g) ?? []).sort().join(" ");

export type SpeechCall = (prompt: string) => Promise<Repair>;

/** `fixed`: parágrafos que a IA lê e não pode mudar. */
export async function speakLikeAPerson(draft: Draft, language: string, opinion: string, call: SpeechCall, fixed: Set<string> = new Set()): Promise<Draft> {
  const all = draft.sections.flatMap((s, i) => s.paragraphs.map((p, j) => ({ id: `${i + 1}.${j + 1}`, text: p.text })));
  const total = all.reduce((n, p) => n + words(p.text), 0);
  const count = Math.min(5, Math.max(1, Math.round(total / PART)));
  const parts: (typeof all)[] = Array.from({ length: count }, () => []);
  let seen = 0;
  for (const p of all) {
    parts[Math.min(count - 1, Math.floor((seen / Math.max(total, 1)) * count))].push(p);
    seen += words(p.text);
  }
  const script = draft.sections.map((s, i) => `## ${s.title}\n` + s.paragraphs.map((p, j) => `[${i + 1}.${j + 1}] ${p.text}`).join("\n")).join("\n\n");

  const speak = async (part: typeof all) => {
    const mine = part.filter((p) => !fixed.has(p.id));
    if (!mine.length) return [];
    const base =
      `Opinião do criador (é ele quem fala, em primeira pessoa): ${opinion || "não informada; use a primeira pessoa só para reagir e raciocinar"}\n\n` +
      `Roteiro inteiro, para você saber onde está:\n${script}\n\n` +
      `Passe para a fala os parágrafos de [${mine[0].id}] a [${mine[mine.length - 1].id}], pelo id. Reescreva cada um como essa pessoa diria de improviso, no idioma do roteiro, com o mesmo conteúdo. ` +
      "Alvo: de 4 a 6 marcas de fala e pelo menos 2 usos da primeira pessoa (I/me/my, eu/me/meu) a cada 100 palavras, distribuídos de forma desigual. " +
      `${RHYTHM_TARGET} Emende as frases curtas que estão em fila; pode juntar, partir e mudar a pontuação à vontade. ` +
      `Parágrafo que já soa falado pode ficar de fora. JSON: {"changes":[{"id":"1.1","text":"parágrafo inteiro"}]}`;
    const ask = async (prompt: string) => {
      const own = new Map(mine.map((p) => [p.id, p.text]));
      return ((await call(prompt)).changes ?? []).flatMap((c) => {
        const id = String(c.id).replace(/[[\]]/g, "");
        const before = own.get(id);
        const text = stripCues(typeof c.text === "string" ? c.text : "").replace(/\n\s*\n/g, " ");
        // Fala não mexe em número, nem corta ou incha o parágrafo: se mexeu, vale o original.
        return before && text && figures(before) === figures(text) && words(text) > words(before) * 0.6 && words(text) < words(before) * 1.8 + 12 ? [{ id, text }] : [];
      });
    };
    const spoken = (changes: { id: string; text: string }[]) => mine.map((p) => changes.find((c) => c.id === p.id)?.text ?? p.text).join(" ");
    const first = await ask(base);
    const measure = (changes: typeof first) => ({ pace: rhythm(spoken(changes)), beat: rhythmScore(spoken(changes)), rate: speechRate(spoken(changes), language) ?? FLAT, self: selfRate(spoken(changes), language) ?? NOBODY });
    const human = (m: ReturnType<typeof measure>) => Math.min(m.rate / FLAT, 1) + Math.min(m.self / NOBODY, 1) + m.beat;
    const got = measure(first);
    if (human(got) >= 2.95) return first;
    const again = await ask(`${base}\n\nSua versão anterior ficou lida demais: ${got.rate.toFixed(1)} marcas de fala e ${got.self.toFixed(1)} usos da primeira pessoa a cada 100 palavras; frases de ${got.pace.mean.toFixed(1)} palavras em média, ${Math.round(got.pace.long)}% acima de 20 e ${Math.round(got.pace.inRow)}% em fila do mesmo tamanho. Solte mais e ponha a pessoa falando.`).catch(() => first);
    return human(measure(again)) > human(got) ? again : first;
  };

  const changes = (await Promise.all(parts.map(speak))).flat();
  return applyRepair(draft, { changes });
}
