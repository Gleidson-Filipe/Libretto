/**
 * Perfil da fala por tipo de marca, sem IA (pedido do usuário, 2026-12-26). Somar tudo num número só escondia o que
 * soava falso: um roteiro com "um" demais e nenhuma palavra repetida passava. As faixas vêm de cinco vídeos do grupo do
 * usuário (legenda e Gemini) medidos com esta mesma conta; os três que falam soltos ficam dentro de
 * todas as faixas, e os roteiros gerados antes, fora. O perfil descreve o texto; não diz quem o escreveu.
 */
import { sentences } from "./rhythm";

/** Palavra cortada e recomeçada ("y- you", "w- we're"); "to-do" e "e-mail" não contam. */
export const CUT = /(?<![\p{L}'’-])(\p{L}{1,3})[-–—] ?(?=\1)/giu;
/** Fala encenada entre aspas (o que alguém diz ou pensa); termo entre aspas, sem maiúscula, não conta. */
const QUOTE = /["“]\p{Lu}[^"”]*["”]/gu;
const PAUSE = /…|\.\.\./g;
/** Referência com cara de artigo: ano, revista, universidade, "Fulano e colegas", "Fulano e Beltrano found". */
const NAMED = /\b(?:19|20)\d\d\b|\band colleagues\b|\be colegas\b|\bJournal\b|\bUniversity\b|\bUniversidade\b|\bRevista\b|\p{Lu}\p{Ll}+ (?:and|e|&) \p{Lu}\p{Ll}+ (?:found|describe|show|argue|looked|encontr|descrev|mostr|defend)/u;
/**
 * Interrupção anunciada ("let me back up", "I almost forgot"). Quem fala de verdade muda de rumo sem comentar: um aviso
 * em 19 mil palavras dos vídeos medidos, contra cinco num roteiro de 2,5 mil (2026-12-26).
 */
const ANNOUNCED =
  /(?<!["“][^"”]{0,80})(?:hold on, let me|let me (?:back up|rephrase|start over|rewind)|(?:getting )?ahead of myself|(?:i['’]ll|we['’]ll|i['’]m gonna|let me) (?:come|get|go|circle) back to (?:it|that|this)|(?:almost|nearly) forgot|(?:gonna|going to) need (?:it|that|this) later|left hanging|where was i|i digress|before i forget|deixa eu voltar|me adiantando|me adiantei|(?:já|depois eu|a gente) volt[oa] (?:nisso|a isso)|quase esqueci|ia esquecendo|onde eu estava|peraí, deixa)/giu;
const IMAGINE = /(?<!\p{L})(?:imagine|picture (?:this|someone)|imagina)(?!\p{L})/giu;

const words = (t: string) => t.split(/\s+/).filter(Boolean).length;

type Lists = { hesitation: RegExp; stance: RegExp; ornate: RegExp; /** Só onde há gente medida para comparar. */ strong?: RegExp; variety?: true };
const LISTS: Record<string, Lists> = {
  en: {
    hesitation: /(?<![\w'])(?:u+m+|u+h+|er+m?|h+m+)(?![\w'])/gi,
    stance: /(?<![\w'])(?:to me|for me|i['’]d say|i think|i find|i['’]d bet|honestly|the way i(?:['’]d)? (?:see|put|say)(?: it)?|if you ask me)(?![\w'])/gi,
    ornate: /(?<![\w'])(?:therefore|furthermore|moreover|in addition|additionally|consequently|thus|hence|nevertheless|in conclusion)(?![\w'])/gi,
    strong: /(?<![\w'])(?:really|so much|totally|absolutely|super|literally|every single|very|way (?:more|less|too|longer)|huge|crazy|completely|all of)(?![\w'])/gi,
    variety: true,
  },
  pt: {
    hesitation: /(?<!\p{L})(?:hu+m+|ah+n+|é…|é\.\.\.)(?!\p{L})/giu,
    stance: /(?<!\p{L})(?:pra mim|para mim|eu diria|eu acho|acho que|sinceramente|honestamente|na minha opinião|do meu ponto de vista)(?!\p{L})/giu,
    ornate: /(?<!\p{L})(?:portanto|além disso|ademais|outrossim|consequentemente|desse modo|dessa forma|contudo|entretanto|em suma|em conclusão)(?!\p{L})/giu,
  },
};
/** Uma a três palavras ditas de novo em seguida ("your, your", "the more, the more"). */
const REPEAT = /(?<![\p{L}'’])([\p{L}'’]+(?: [\p{L}'’]+){0,2})(?:,|…|\.\.\.)? \1(?![\p{L}'’])/giu;

/** Palavras diferentes a cada 100 seguidas, em média (não depende do tamanho do texto). Fala repete; texto varia. */
function variety(text: string): number {
  const all = text.toLowerCase().replace(/’/g, "'").match(/[\p{L}']+/gu) ?? [];
  let sum = 0;
  let n = 0;
  for (let i = 0; i + 100 <= all.length; i += 10, n++) sum += new Set(all.slice(i, i + 100)).size;
  return n ? sum / n : 0;
}

export type Fluency = { words: number; /** Por 100 palavras. */ hesitation: number; repeat: number; stance: number; ornate: number; /** Palavra cortada, fala encenada e reticências, por 100 palavras. */ cut: number; quote: number; pause: number; /** Total de estudos com nome, ano ou revista, de "imagine" e de interrupções anunciadas. */ named: number; imagine: number; announced: number; /** Intensificadores por 100 palavras e palavras diferentes a cada 100; nulos sem gente medida no idioma. */ strong: number | null; variety: number | null; /** % das frases com mais de 35 palavras. */ long: number; punctuated: boolean };

export function fluency(text: string, language: string): Fluency | null {
  const l = LISTS[language];
  const n = words(text);
  if (!l || !n) return null;
  const per = (re: RegExp) => ((text.match(re)?.length ?? 0) / n) * 100;
  const sizes = sentences(text).map(words);
  return { words: n, hesitation: per(l.hesitation), repeat: per(REPEAT), stance: per(l.stance), ornate: per(l.ornate), cut: per(CUT), quote: per(QUOTE), pause: per(PAUSE), named: sentences(text).filter((s) => NAMED.test(s)).length, imagine: text.match(IMAGINE)?.length ?? 0, announced: text.match(ANNOUNCED)?.length ?? 0, strong: l.strong ? per(l.strong) : null, variety: l.variety ? variety(text) : null, long: (sizes.filter((s) => s > 35).length / Math.max(sizes.length, 1)) * 100, punctuated: sizes.length >= n / 45 };
}

/** Texto sem nenhum sinal de quem pensa enquanto fala: lido, ou editado depois. */
export const tooClean = (f: Fluency) => f.words >= 300 && f.hesitation + f.repeat < 0.1;

/** Teto ou piso de cada tipo, por 100 palavras (`long`: % das frases). */
const LIMIT = { hesitation: 0.25, stance: 0.55, ornate: 0.05, pause: 0.25, repeat: 0.6, cut: 0.12, quote: 0.15, long: 3.5, /** Cinco pessoas: de 0,52 a 1,38 e de 62 a 71; os roteiros da IA, até 0,35 e 74 (2026-12-26). */ strong: 0.5, variety: 72 };
/** No roteiro inteiro, qualquer que seja o tamanho. */
const MOST = { named: 4, imagine: 2, announced: 0 };

/** Quanto falta para ficar na faixa das pessoas medidas (0 = dentro). Texto curto demais não é cobrado. */
export function fluencyGap(f: Fluency | null): number {
  if (!f || f.words < 500) return 0;
  const over = (v: number, max: number) => Math.max(0, v / max - 1);
  const under = (v: number, min: number) => Math.max(0, 1 - v / min);
  return over(f.hesitation, LIMIT.hesitation) + over(f.stance, LIMIT.stance) + over(f.ornate, LIMIT.ornate) + over(f.pause, LIMIT.pause) + over(f.named, MOST.named) + over(f.imagine, MOST.imagine) + Math.min(f.announced, 4) / 4 + under(f.repeat, LIMIT.repeat) + (f.strong === null ? 0 : under(f.strong, LIMIT.strong)) + (f.variety === null ? 0 : Math.min(over(f.variety, LIMIT.variety) * 10, 1)) + under(f.cut, LIMIT.cut) + under(f.quote, LIMIT.quote) + under(f.long, LIMIT.long);
}

/** Etiquetas que voltam demais, com a contagem ("honestly" 6 vezes). */
function overused(text: string, l: Lists): string[] {
  const count = new Map<string, number>();
  for (const m of text.matchAll(l.stance)) count.set(m[0].toLowerCase(), (count.get(m[0].toLowerCase()) ?? 0) + 1);
  const cap = Math.max(2, Math.round(words(text) / 900));
  return [...count].filter(([, n]) => n > cap).sort((a, b) => b[1] - a[1]).map(([w, n]) => `"${w}" ${n} vezes`);
}

/** O que está fora da faixa, em pedidos concretos (quantos tirar, quantos pôr). Vazio = nada a fazer. */
export function fluencyAlerts(text: string, language: string): string[] {
  const f = fluency(text, language);
  if (!f || f.words < 500) return [];
  const count = (rate: number) => Math.round((rate * f.words) / 100);
  const out: string[] = [];
  if (f.hesitation > LIMIT.hesitation) out.push(`Hesitação ("um", "uh", "hum", "é…") aparece ${count(f.hesitation)} vezes; gente falando neste tipo de vídeo quase não faz isso. Deixe no máximo ${count(0.15)} e apague as outras; no lugar de algumas, use outro jeito de tropeçar (gaguejo, recomeço, correção, frase largada).`);
  if (f.pause > LIMIT.pause) out.push(`Reticências aparecem ${count(f.pause)} vezes, como pausa de ator. Deixe no máximo ${count(0.15)}; nas outras, a frase segue direto ou acaba no ponto.`);
  if (f.stance > LIMIT.stance) out.push(`Etiqueta de opinião ("I'd say", "to me", "honestly", "I think" / "eu diria", "pra mim") aparece ${count(f.stance)} vezes; o normal é até ${count(0.4)}. Tire a etiqueta e deixe a afirmação sozinha; mantenha só onde a opinião é mesmo do criador e pode ser contestada.`);
  const same = overused(text, LISTS[language]);
  if (same.length) out.push(`Expressões que voltam demais: ${same.join(", ")}.`);
  if (f.ornate > LIMIT.ornate) out.push("Há conectivo de texto escrito (\"therefore\", \"moreover\" / \"portanto\", \"além disso\"): troque por emenda de conversa.");
  if (f.repeat < LIMIT.repeat) out.push(`Palavra repetida no arranque aparece ${count(f.repeat)} vezes; quem improvisa faz isso umas ${count(0.9)}. Acrescente cerca de ${Math.max(1, count(0.9) - count(f.repeat))}, ao começar uma frase ou um pedaço dela, com palavras diferentes, quase sempre pequenas ("the, the", "your, your", "I, I", "if, if" / "o, o", "que, que", "eu, eu").`);
  if (f.cut < LIMIT.cut) out.push(`Gaguejo (palavra cortada e recomeçada: "y- you", "w- we're", "th- that" / "v- você", "a- a gente") aparece ${count(f.cut)} vezes. Ponha umas ${Math.max(2, count(0.25))}, longe umas das outras, em palavra pequena.`);
  if (f.quote < LIMIT.quote) out.push(`Fala encenada entre aspas aparece ${count(f.quote)} vezes. Ponha umas ${Math.max(3, count(0.3))}: onde o texto descreve o que alguém pensa ou diria, faça a pessoa falar ("and you go, \"Okay, five minutes.\"" / "aí você pensa: \"Só cinco minutos.\""). Comece com maiúscula dentro das aspas.`);
  if (f.named > MOST.named) out.push(`${f.named} frases citam estudo com nome, ano, revista ou universidade: soa a artigo. Escolha os ${MOST.named - 1} ou ${MOST.named} que mais importam e, nos outros, tire autor, ano e revista ("there's a study where…" / "tem um estudo em que…"), sem mexer no resultado nem no grau de certeza.`);
  if (f.imagine > MOST.imagine) out.push(`"Imagine" aparece ${f.imagine} vezes. Fique com até ${MOST.imagine}; nas outras, entre direto na situação falando com quem ouve ("say you're three years into a job…" / "digamos que você está há três anos…").`);
  if (f.strong !== null && f.strong < LIMIT.strong) out.push(`Quase não há intensidade ("really", "so much", "way too", "every single", "huge"): ${count(f.strong)} vezes. Quem fala põe umas ${count(0.7)}. Acrescente na reação e na opinião, nunca no resultado de um estudo.`);
  if (f.variety !== null && f.variety > LIMIT.variety) out.push("Vocabulário variado demais para fala: a mesma coisa ganha um nome novo a cada frase. Chame cada coisa sempre pelo mesmo nome, repita a palavra na frase seguinte e troque palavra rara por uma comum.");
  if (f.announced > MOST.announced) out.push(`Interrupção anunciada (${[...text.matchAll(ANNOUNCED)].map((m) => `"${m[0]}"`).join(", ")}): soa encenado. Tire todo aviso de que a pessoa se adiantou, esqueceu, voltou atrás ou vai voltar. No lugar, a frase quebra cedo, em ponto banal, e a seguinte já entra, sem comentário; ou o trecho segue reto. Ao retomar um assunto, cite-o pelo nome.`);
  if (f.long < LIMIT.long) out.push("Faltam frases compridas de verdade: em umas três partes de raciocínio, deixe a pessoa emendar uma frase só de 40 a 70 palavras, com \"and\", \"so\", \"because\", \"but then\", mudando de ideia no caminho.");
  return out;
}
