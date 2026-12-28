/**
 * Passada de fala do modo Falado: o roteiro pronto recebe de volta o que a fala espontânea tem
 * (skills/fala.md). Roda por último, depois do anti-IA, para nenhum revisor limpar de novo.
 */
import { CUT, fluency, fluencyAlerts, fluencyGap } from "./fluency";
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

/** Abaixo disto o trecho continua com cara de texto lido (o alvo da skill é de 3 a 5 marcas). */
const FLAT = 3;
/** Abaixo disto, ninguém está falando: é um narrador anônimo. */
const NOBODY = 1.2;
/** Partes que vão ao mesmo tempo para a IA. */
const PART = 700;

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

/** Acima disto, retocar não basta: o texto é um artigo com marcas de fala por cima e precisa ser recontado. */
const ESSAY = 2;
/** A passada de fala vem depois do checador; depois dela, `facts.ts` só confere parágrafo com fato. */
const SAME_CLAIMS =
  'Nenhuma afirmação nova sobre o mundo (o que costuma acontecer, com quantos, por quê), nem como reforço de fala; e a ressalva que limita um estudo (quem foi estudado, "at most", "seems", "tends to") fica onde está. ';
/** Uma segunda volta só quando a primeira deixou muita coisa fora. */
const FAR = 0.6;

/**
 * Ajuste fino, olhando o roteiro inteiro: as partes são faladas em paralelo, e cada uma repete os mesmos tiques sem
 * saber das outras. O script diz o que sobra e o que falta por tipo (`fluency.ts`); sem nada fora da faixa, não chama a IA.
 */
async function polish(draft: Draft, language: string, call: SpeechCall, fixed: Set<string>, again = true): Promise<Draft> {
  const whole = (d: Draft) => d.sections.flatMap((s) => s.paragraphs.map((p) => p.text)).join("\n");
  const alerts = fluencyAlerts(whole(draft), language);
  if (!alerts.length || !fluencyGap(fluency(whole(draft), language))) return draft;
  const own = new Map<string, string>(draft.sections.flatMap((s, i) => s.paragraphs.map((p, j) => [`${i + 1}.${j + 1}`, p.text] as const)));
  const { changes } = await call(
    `Roteiro já falado:\n${asText(draft)}\n\nUm script comparou este roteiro com pessoas falando em vídeos. O que está fora:\n- ${alerts.join("\n- ")}\n\n` +
      "Corrija isso nos parágrafos em que couber melhor, espalhado de forma desigual pelo roteiro inteiro, com jeitos de falar diferentes entre si (seção \"Repertório\"). Confira também a seção \"Conversa, e não artigo\": metáfora que volta em vários blocos, fecho de efeito. " +
      "Mantenha as ideias, a ordem, os números (só o ano de um estudo pode sair) e o que já soa bem; não troque um tique por outro. " +
      SAME_CLAIMS +
      (fixed.size ? `Não mexa em: ${[...fixed].join(", ")}. ` : "") +
      `Devolva inteiro cada parágrafo que mudar, pelo id. JSON: {"changes":[{"id":"1.1","text":"parágrafo inteiro"}]}`,
  );
  const good = (changes ?? []).flatMap((c) => {
    const id = String(c.id).replace(/[[\]]/g, "");
    const before = own.get(id);
    const text = clean(c.text);
    return before && !fixed.has(id) && sameContent(before, text) ? [{ id, text }] : [];
  });
  const next = applyRepair(draft, { changes: good });
  const gap = (d: Draft) => fluencyGap(fluency(whole(d), language));
  if (gap(next) >= gap(draft)) return draft;
  return again && gap(next) > FAR ? polish(next, language, call, fixed, false).catch(() => next) : next;
}

/** `fixed`: parágrafos que a IA lê e não pode mudar. */
export async function speakLikeAPerson(draft: Draft, language: string, opinion: string, call: SpeechCall, fixed: Set<string> = new Set()): Promise<Draft> {
  const all = draft.sections.flatMap((s, i) => s.paragraphs.map((p, j) => ({ id: `${i + 1}.${j + 1}`, text: p.text })));
  // Roteiro que já é fala: só o ajuste fino. Ter marcas não basta; sem conversa (ninguém fala, estudo atrás de estudo), reconta.
  const full = all.map((p) => p.text).join(" ");
  // Reescrever por IA apaga a voz mesmo quando se pede para mantê-la (arXiv:2604.22142): só reconta o que está longe.
  const profile = fluency(full, language);
  const spoken = profile && profile.words >= 500 ? fluencyGap(profile) <= ESSAY : (speechRate(full, language) ?? 0) >= FLAT;
  if (spoken && (selfRate(full, language) ?? 0) >= NOBODY) return polish(draft, language, call, fixed);
  const total = all.reduce((n, p) => n + words(p.text), 0);
  const count = Math.min(5, Math.max(1, Math.round(total / PART)));
  const parts: (typeof all)[] = Array.from({ length: count }, () => []);
  let seen = 0;
  for (const p of all) {
    parts[Math.min(count - 1, Math.floor((seen / Math.max(total, 1)) * count))].push(p);
    seen += words(p.text);
  }
  const script = asText(draft);

  const speak = async (part: typeof all) => {
    const mine = part.filter((p) => !fixed.has(p.id));
    if (!mine.length) return [];
    // As partes não se veem: a cota de estudos citados pelo nome é dividida aqui.
    const named = `no máximo ${Math.max(1, Math.floor(4 / count))} estudo`;
    const base =
      `Opinião do criador (é ele quem fala, em primeira pessoa): ${opinion || "não informada; use a primeira pessoa só para reagir e raciocinar"}\n\n` +
      `Roteiro inteiro, para você saber onde está:\n${script}\n\n` +
      `Passe para a fala os parágrafos de [${mine[0].id}] a [${mine[mine.length - 1].id}], pelo id. Leia cada um, guarde a ideia e conte de novo como essa pessoa contaria a um amigo, sem o texto na frente, no idioma do roteiro. Pôr marcas em cima da frase escrita não serve: mude a construção da frase. ` +
      `As mesmas ideias e números ficam, na mesma ordem; o jeito de dizer é livre. ${SAME_CLAIMS}Siga a seção "Conversa, e não artigo". Nesta parte: 2 a 4 falas encenadas, pelo menos uma delas com resposta, como diálogo; ${named} com nome de autor (nos outros, "there's a study…", sem autor, ano nem revista); no máximo um "um"/"uh" e uma reticência; a metáfora do roteiro só onde for indispensável para entender; nenhum parágrafo com fecho de efeito, salvo o último do vídeo. ` +
      "Alvo: de 3 a 5 marcas de fala e pelo menos 2 usos da primeira pessoa (I/me/my, eu/me/meu) a cada 100 palavras, distribuídos de forma desigual e de tipos variados, do Repertório, nas doses da seção Medida: palavra pequena repetida no arranque é a mais comum, e uns dois gaguejos na parte. " +
      `${RHYTHM_TARGET} Emende as frases curtas que estão em fila; pode juntar, partir e mudar a pontuação à vontade. ` +
      `Parágrafo que já soa falado pode ficar de fora. JSON: {"changes":[{"id":"1.1","text":"parágrafo inteiro"}]}`;
    const ask = async (prompt: string) => {
      const own = new Map(mine.map((p) => [p.id, p.text]));
      return ((await call(prompt)).changes ?? []).flatMap((c) => {
        const id = String(c.id).replace(/[[\]]/g, "");
        const before = own.get(id);
        const text = clean(c.text);
        return before && sameContent(before, text) ? [{ id, text }] : [];
      });
    };
    const told = (changes: { id: string; text: string }[]) => mine.map((p) => changes.find((c) => c.id === p.id)?.text ?? p.text).join(" ");
    const first = await ask(base);
    const measure = (changes: typeof first) => ({ pace: rhythm(told(changes)), beat: rhythmScore(told(changes)), rate: speechRate(told(changes), language) ?? FLAT, self: selfRate(told(changes), language) ?? NOBODY, spacing: speechSpacing(told(changes), language) ?? 1 });
    const human = (m: ReturnType<typeof measure>) => Math.min(m.rate / FLAT, 1) + Math.min(m.self / NOBODY, 1) + m.beat + Math.min(m.spacing / EVEN, 1);
    const got = measure(first);
    // Só refaz a parte que ficou longe: o ajuste fino, depois, vê o conjunto.
    if (human(got) >= 3.5) return first;
    const again = await ask(`${base}\n\nSua versão anterior ficou lida demais: ${got.rate.toFixed(1)} marcas de fala e ${got.self.toFixed(1)} usos da primeira pessoa a cada 100 palavras; frases de ${got.pace.mean.toFixed(1)} palavras em média, ${Math.round(got.pace.long)}% acima de 20 e ${Math.round(got.pace.inRow)}% em fila do mesmo tamanho.${got.spacing < EVEN ? " As marcas de fala caem de tanto em tanto, em intervalos quase iguais: junte várias num trecho e deixe outros sem nenhuma." : ""} Solte mais e ponha a pessoa falando.`).catch(() => first);
    return human(measure(again)) > human(got) ? again : first;
  };

  const changes = (await Promise.all(parts.map(speak))).flat();
  const spokenDraft = applyRepair(draft, { changes });
  // O ajuste fino é um extra: se a IA falhar aqui, a passada de fala não se perde.
  return polish(spokenDraft, language, call, fixed).catch(() => spokenDraft);
}
