/**
 * Tropeço de sobra, sem IA (usuário, 2026-12-28: "muita repetição de palavra anti natural"). Na conversa a palavra
 * repetida vem de quem está pensando; a IA a encaixa em qualquer ponto de uma frase pronta ("comparing the, the two").
 * Gaguejo de letra cortada ("B- but") sai sempre: a pessoa não fala assim no texto, e virou cacoete.
 * "So, so" também: nenhuma das falas reais tem.
 * Só fica a que abre a frase ou a oração, onde a pessoa ainda procura o que dizer. Repetição que dá força ("no, no", "very, very") não é tropeço.
 */
const SMALL =
  "the|a|an|i|you|we|they|he|she|it|that|this|these|those|which|what|when|where|who|if|because|and|but|or|to|of|in|on|at|for|with|by|from|as|than|is|are|was|were|be|my|your|our|their|his|her|its|just|there|" +
  "(?:i|you|we|they|he|she|it|that|there|what|who|where)['’](?:s|re|m|ll|d|ve)|" +
  "o|os|um|uma|eu|você|ele|ela|eles|elas|gente|que|se|porque|mas|ou|de|do|da|em|na|por|para|pra|com|meu|minha|seu|sua|quando|onde|quem|isso|esse|essa|está|tá";
const EDGE = "(?<![\\p{L}'’-])";
const TAIL = "(?![\\p{L}'’-])";
/** "the, the" · "they never, they never" (começando por pronome) · "y- you". "So, so" só antes de quem age: "so, so good" fica. */
const STUMBLE = new RegExp(
  `${EDGE}(?:(?<one>${SMALL})(?:,|…|\\.\\.\\.) \\k<one>${TAIL}|(?<two>(?:i|you|we|they|he|she|it|that|there|where|how|when|if|eu|você|ele|ela|eles|elas)(?:['’]\\p{L}+)?(?: [\\p{L}'’]+){1,2}), \\k<two>${TAIL}|(?<so>so), so(?= (?:the|i|you|we|they|it|your|my|that)${TAIL})|(?<cut>\\p{L}{1,3})[-–—] ?(?<whole>(?=\\k<cut>)[\\p{L}'’]+))`,
  "giu",
);

/** "a, um, system" → "um, a system": na fala real trazida pelo usuário, a hesitação vem antes do artigo, e não entre ele e o nome. */
const LATE_UM = /(?<![\p{L}'’])(a|an|the|your|my|our|this|that|o|os|as|uma|seu|sua|meu|minha|esse|essa),? (um|uh|hum|é…),? (?=\p{L})/giu;
/** "…, you know." fechando o parágrafo: vira carimbo de fim. */
const TAIL_FILLER = /,? (?:you know|sabe|né)[.?]$/iu;
/**
 * Parada logo antes da última palavra ("your day, um, breaks", "just… not happening"): é pausa de ator. Fica quando vem
 * depois de emenda ("and… yeah"), que é onde a pessoa para de verdade.
 */
const LATE_STOP = /(?<![\p{L}'’])([\p{L}'’]+)(?:…|\.\.\.|, (?:um|uh|hum|é…),) ((?:[\p{L}\p{N}'’-]+ )?[\p{L}\p{N}'’-]+[.?!])(?=\s|$)/giu;
const LINK = /^(?:and|so|but|because|like|then|or|e|aí|mas|porque|então|tipo|só|que)$/iu;
const place = (text: string) =>
  text
    .replace(LATE_STOP, (all, word: string, rest: string) => (LINK.test(word) || /^\p{Lu}/u.test(rest) ? all : `${word} ${rest}`))
    .replace(LATE_UM, (all, article: string, um: string, at: number) => (/^\p{Lu}/u.test(article) ? all : `${/[,.…!?;:]\s*$/u.test(text.slice(0, at)) ? "" : "\u0001"}${um}, ${article} `))
    .replace(/ ?\u0001/g, ", ")
    .replace(TAIL_FILLER, ".")
    .replace(/(^|[.!?…]["”’]? )So, so (?!much|many|good|bad)/gu, "$1So ");

/** Os parágrafos sem tropeço no meio de frase, na mesma ordem. */
export function fewerStumbles(texts: string[]): string[] {
  return texts.map(place).map((text, i) => {
    let from = 0;
    let out = "";
    for (const m of text.matchAll(STUMBLE)) {
      out += text.slice(from, m.index);
      from = m.index + m[0].length;
      const opens = /(?:^|[.!?…:;]["”’)]?\s+|["“]|(?<![\p{L}'’])(?:and|but|because|so|e|mas|porque|então),? )$/iu.test(text.slice(0, m.index));
      // Nunca na primeira fala do vídeo.
      if (opens && i && !m.groups!.cut && !m.groups!.so) {
        out += m[0];
        continue;
      }
      const g = m.groups!;
      const kept = g.one ?? g.two ?? g.so ?? g.whole;
      out += /^\p{Lu}/u.test(m[0]) ? kept.replace(/^\p{L}/u, (c) => c.toUpperCase()) : kept;
    }
    return out + text.slice(from);
  });
}
