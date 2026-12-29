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
/**
 * Nota de rodapé lida em voz alta ("this next part is me reading those studies, they don't say it, I do"): a pessoa
 * sai da conversa para explicar o próprio texto (reprovado pelo usuário, 2026-12-28).
 */
const FOOTNOTE =
  /(?:this|the|that)(?: next| last)? (?:part|bit)(?: is|['’]s) (?:just |all )?(?:me|my)(?![\w'’])|(?:they|it|(?:the|that|this) (?:study|studies|paper|research|model)|those studies) (?:do|does|did)(?:n['’]t| not) (?:say|claim|test) (?:it|that|this|so|the)|(?<![\w'’])my (?:own )?read(?:ing)? (?:is|of (?:it|this|that|those))|put (?:a (?:couple(?: of)?|few) |some )?limits on (?:it|that|this)|(?:wanna|want to|have to|gotta|need to) be (?:really |super )?(?:careful|honest|clear|precise) (?:here|about (?:this|that))|it['’]s (?:just |only )?a working paper|(?:do|does|did)(?:n['’]t| not) (?:prove|promise)|(?:not|isn['’]t) (?:a )?proof|(?:just|only) an association|it['’]s an association|that['’]s (?:just |only )?one (?:specific |particular )?(?:group|study)|(?:these|those|the) numbers (?:i['’]ve got (?:here )?)?are (?:only |just )?about|(?:take|treat|read) (?:them|it|this|that) (?:as|like) (?:a|some)(?![\w'’])[^.!?]{0,40}(?:forecast|law|rule|promise)|(?<![\w'’])to be fair(?![\w'’])|not a forecast|(?:essa|esta)(?: próxima)? parte (?:agora )?(?:é|sou) (?:só )?(?:eu|minha)|(?:o estudo|os estudos|a pesquisa|as pesquisas|eles) não (?:diz|dizem|fala|falam) isso|minha leitura (?:é|d)|(?:isso )?não (?:prova|garante) (?:que|nada|qual)|é só uma associação|é (?:só )?um grupo específico|sendo justo|não é prova|(?:é|isso é) leitura minha|(?:preciso|tenho que|quero) ser (?:cuidados[oa]|honest[oa]|clar[oa]) aqui/giu;
/** Trechos em que o texto comenta a si mesmo. */
export const footnotes = (text: string): string[] => [...text.matchAll(FOOTNOTE)].map((m) => m[0]);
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

export type Fluency = { words: number; /** Por 100 palavras. */ hesitation: number; repeat: number; stance: number; ornate: number; /** Palavra cortada, fala encenada e reticências, por 100 palavras. */ cut: number; quote: number; pause: number; /** Total de estudos com nome, ano ou revista, de "imagine" e de interrupções anunciadas. */ named: number; imagine: number; announced: number; /** Notas de rodapé faladas. */ footnote: number; /** Intensificadores por 100 palavras e palavras diferentes a cada 100; nulos sem gente medida no idioma. */ strong: number | null; variety: number | null; /** % das frases com mais de 35 palavras. */ long: number; punctuated: boolean };

export function fluency(text: string, language: string): Fluency | null {
  const l = LISTS[language];
  const n = words(text);
  if (!l || !n) return null;
  const per = (re: RegExp) => ((text.match(re)?.length ?? 0) / n) * 100;
  const sizes = sentences(text).map(words);
  return { words: n, hesitation: per(l.hesitation), repeat: per(REPEAT), stance: per(l.stance), ornate: per(l.ornate), cut: per(CUT), quote: per(QUOTE), pause: per(PAUSE), named: sentences(text).filter((s) => NAMED.test(s)).length, imagine: text.match(IMAGINE)?.length ?? 0, announced: text.match(ANNOUNCED)?.length ?? 0, footnote: footnotes(text).length, strong: l.strong ? per(l.strong) : null, variety: l.variety ? variety(text) : null, long: (sizes.filter((s) => s > 35).length / Math.max(sizes.length, 1)) * 100, punctuated: sizes.length >= n / 45 };
}

/** Texto sem nenhum sinal de quem pensa enquanto fala: lido, ou editado depois. */
export const tooClean = (f: Fluency) => f.words >= 300 && f.hesitation + f.repeat < 0.1;

/** "dull, well, boring": conserto sempre anunciado do mesmo jeito. Ouvido três vezes, já é cacoete do texto. */
const FIXED = /[^\s.,]+(?:,|…|\.\.\.|\.) (?:well|quer dizer|ou melhor|or rather), [^\s.,]+(?: [^\s.,]+)?/gi;

/**
 * "the reading or the email or the project, whatever it is": a IA cobre todas as opções porque não sabe quem ouve. O
 * usuário notou (2026-12-28); nas duas falas reais que ele trouxe há uma só, e cada roteiro tinha de 3 a 6.
 */
const W = "[\\p{L}\\p{N}'’-]+";
const CHUNK = `${W}(?: ${W}){0,6}`;
const OPTIONS = new RegExp(
  `(?<![\\p{L}'’])(?:${W}(?: ${W}){0,4}(?:,? (?:or|ou) |, )${CHUNK},? (?:or|ou) ${CHUNK}|${W}(?: ${W}){0,3}, ${CHUNK}, (?:(?:or|ou) )?(?:whatever|seja (?:o que|qual) for|sei lá)(?: (?:it|that) (?:is|was|means))?)`,
  "giu",
);
export const optionLists = (text: string): string[] => [...text.matchAll(OPTIONS)].map((m) => m[0]);

/**
 * "you never see it go, so it feels free": raciocínio sempre no encaixe "isto, so aquilo" (usuário, 2026-12-29: "muito so").
 * Gente também diz muito "so", mas para seguir contando ("So, I did…"): no meio da frase, quase nunca.
 */
const DEDUCES = /[^\s.,…]+(?: [^\s.,…]+){0,3}(?:,|…) (?:so|então)…? (?!much|many|far|that's it)[^\s.,…]+(?: [^\s.,…]+){0,3}/giu;
export const deductions = (text: string): string[] => [...text.matchAll(DEDUCES)].map((m) => m[0]);

/**
 * Uma palavra só carregando o texto. O usuário (2026-12-29): "tem que ter variedade mesmo, mas 22 ocorrências disso é
 * demais". Vale a preferência dele, e não a fala real: há gente que diz "so" tanto quanto isso.
 */
const OPEN = "(?:^|[.!?…]\\s+)";
const CARRY: Record<string, [string, RegExp][]> = {
  en: [
    ["so", /(?<![\w'])so(?![\w']| (?:much|many|far|good|that\b))/gi],
    ["And (abrindo frase)", new RegExp(`${OPEN}And\\b`, "gm")],
    ["But (abrindo frase)", new RegExp(`${OPEN}But\\b`, "gm")],
    ["because", /\bbecause\b/gi],
    ["um / uh (repare nos que abrem frase)", /\b(?:um|uh)\b/gi],
    ["you know", /\byou know\b/gi],
    ["I think", /\bI think\b/gi],
    ["just", /\bjust\b/gi],
    ["actually", /\bactually\b/gi],
    ["kind of / sort of", /\b(?:kind|sort) of\b/gi],
    ["right?", /\bright\?/gi],
  ],
  pt: [
    ["então", /(?<!\p{L})então(?!\p{L})/giu],
    ["aí", /(?<!\p{L})aí(?!\p{L})/giu],
    ["E (abrindo frase)", new RegExp(`${OPEN}E `, "gm")],
    ["Mas (abrindo frase)", new RegExp(`${OPEN}Mas `, "gm")],
    ["hum / é… (repare nos que abrem frase)", /(?<!\p{L})(?:hum+|é…)/giu],
    ["porque", /(?<!\p{L})porque(?!\p{L})/giu],
    ["sabe", /(?<!\p{L})sabe(?=[,.?])/giu],
    ["tipo", /(?<!\p{L})tipo(?!\p{L})/giu],
    ["né", /(?<!\p{L})né(?!\p{L})/giu],
    ["eu acho", /(?<!\p{L})(?:eu )?acho(?!\p{L})/giu],
    ["na verdade", /na verdade/giu],
  ],
};
/** Aviso, e não alvo: acima disto por 100 palavras a palavra é ouvida como repetição. Não entra em pedido de escrita. */
const HEARD = 0.6;
export const carried = (text: string, language: string): [string, number][] =>
  (CARRY[language] ?? []).map(([w, re]): [string, number] => [w, text.match(re)?.length ?? 0]).filter(([, n]) => n > 4 && (n / words(text)) * 100 > HEARD);

/** Cena ou frase contada duas vezes com as mesmas palavras. */
const SAME = 8;
export function toldTwice(text: string): string[] {
  const w = text.split(/\s+/).filter(Boolean);
  const key = w.map((x) => x.toLowerCase().replace(/[^\p{L}\p{N}'’]/gu, ""));
  const seen = new Map<string, number>();
  const out: string[] = [];
  for (let i = 0; i + SAME <= w.length; i++) {
    const gram = key.slice(i, i + SAME).join(" ");
    const first = seen.get(gram);
    if (first === undefined) {
      seen.set(gram, i);
      continue;
    }
    let end = SAME;
    while (i + end < w.length && key[first + end] === key[i + end]) end++;
    out.push(w.slice(i, i + end).join(" "));
    i += end - 1;
  }
  return out;
}

export const footnoteAlert = (text: string) =>
  `O texto para a conversa para explicar a si mesmo (${footnotes(text).map((t) => `"${t}"`).join(", ")}). Tire essas frases inteiras. Se a conclusão é do criador, ele só conclui ("so I think…" / "então eu acho que…"); quem foi estudado entra em poucas palavras na frase que conta o resultado. Não ponha outra ressalva no lugar.`;

/**
 * Defeitos que se ouvem, em pedidos concretos. Não há faixa, mínimo nem alvo de nenhum recurso: cobrar quantidade
 * deixava todos os roteiros iguais (usuário, 2026-12-28). Repetir uma palavra às vezes é de gente; o defeito é
 * uma só carregar o texto (`carried`). Vazio = nada a fazer.
 */
export function speechFlaws(text: string, language: string): string[] {
  const l = LISTS[language];
  if (!l) return [];
  const out: string[] = [];
  const mended = [...text.matchAll(FIXED)].map((m) => `"${m[0]}"`);
  if (mended.length > 2) out.push(`Conserto encenado, sempre com a mesma forma: ${mended.join(", ")}. Diga direto a palavra certa em todos, menos onde o conserto muda mesmo o sentido.`);
  const options = optionLists(text);
  // Uma ou outra é de gente; o defeito é voltar o vídeo inteiro.
  if (options.length > 2) out.push(`Lista de opções para servir a qualquer um: ${options.map((t) => `"${t}"`).join(", ")}. Quem fala dá um exemplo só, o que veio à cabeça, e segue. Fique com um (diferente em cada lugar) e tire os outros e o "whatever"; não ponha outra lista no lugar. Se cada item é uma informação de verdade, separe em frases.`);
  const heavy = carried(text, language);
  if (heavy.length) out.push(`Falta equilíbrio: ${heavy.map(([w, n]) => `"${w}" aparece ${n} vezes`).join("; ")}. Quem ouve percebe a palavra. Tire o excesso, começando pelas que estão perto umas das outras, sem zerar: todas continuam existindo na fala, espalhadas aqui e ali, e o texto corre como antes, sem virar fila de frases secas. No lugar das que saem, varie de verdade: às vezes nada, ponto e a frase seguinte; em outras, a ordem muda, duas frases viram uma, ou entra outra palavra comum. Não eleja outra palavra para carregar o texto no lugar desta.`);
  const deduced = deductions(text);
  if (deduced.length > 3) out.push(`Raciocínio sempre no mesmo encaixe, "isto, so aquilo": ${deduced.map((t) => `"${t}"`).join(", ")}. Quem ouve escuta "so" o vídeo inteiro. Deixe só onde a consequência surpreende. Nos outros a consequência já se entende sozinha: ponto e a frase seguinte sem emenda, ou a consequência antes e a causa depois. Não troque "so" por outra palavra de ligação igual em todos, e olhe também os "So" e "And so" que abrem frase: a maioria sai sem fazer falta.`);
  const twice = toldTwice(text);
  if (twice.length) out.push(`Dito duas vezes com as mesmas palavras: ${twice.map((t) => `"${t}"`).join(", ")}. Na segunda vez, conte outra parte ou só toque no assunto.`);
  const ornate = [...new Set([...text.matchAll(l.ornate)].map((m) => `"${m[0]}"`))];
  if (ornate.length) out.push(`Conectivo de texto escrito: ${ornate.join(", ")}. Troque por emenda de conversa.`);
  const announced = [...text.matchAll(ANNOUNCED)].map((m) => `"${m[0]}"`);
  if (announced.length) out.push(`Interrupção anunciada (${announced.join(", ")}): soa encenado. Tire o aviso; a frase muda de rumo sem comentário, ou o trecho segue reto.`);
  if (footnotes(text).length) out.push(footnoteAlert(text));
  return out;
}
