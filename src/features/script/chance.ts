/**
 * O acaso da fala e da estrutura, sorteado por script (usuário, 2026-12-28: "tem que ser aleatório, nunca um número fixo",
 * "e ter uma boa quantidade de aleatoriedade"). IA não sorteia: pedir "varie" dá sempre o mesmo meio-termo.
 *
 * O que vem de pesquisa (skills/FONTES.md): pessoas diferem muito, na quantidade (algumas, o triplo da média) e no tipo
 * (quem repete a palavra × quem larga a frase e recomeça), Shriberg 2001, McDougall & Duckworth 2017; hesitação,
 * repetição e recomeço caem no começo da frase, mais ainda se vem algo longo ou difícil (Shriberg 2001).
 * As rajadas e os pesos daqui são escolha do Libretto.
 */
import type { Draft } from "./repair";

type Rng = () => number;
const words = (t: string) => t.split(/\s+/).filter(Boolean).length;
const pickOne = <T,>(list: T[], r: Rng) => list[Math.floor(r() * list.length)];
/** Sorteio em sino, para espalhar as pessoas: quase todas perto do meio, algumas muito longe. */
const bell = (r: Rng) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

type Move = { say: string[]; /** O que é mais comum na fala de verdade pesa mais (ouvido, e não medido). */ base?: number; /** Some mais fácil do repertório da pessoa. */ rare?: boolean; /** Chama a atenção: quase não volta depois de sair. */ tag?: boolean; /** Todo mundo faz, e o vídeo inteiro: nunca fica de fora nem perde força. */ often?: boolean; /** Ligado a formular o pensamento: chama mais nos parágrafos que abrem assunto ou são compridos. */ plan?: boolean };
const MOVES: Record<string, Move> = {
  hum: { base: 2.4, often: true, plan: true, say: ["abre a ideia nova com um “um”/“uh” (“hum”, “é…”), ainda achando o que dizer", "solta um “um”/“uh” (“hum”, “é…”) entre uma ideia e a próxima", "um “um”/“uh” (“é…”, “hum”) distraído no meio da frase, logo depois do verbo"] },
  emenda: { base: 2, say: ["emenda este trecho numa frase só, que vai andando, como quem conta o que aconteceu", "liga ao anterior do jeito mais simples e vai contando em ordem"] },
  larga: { plan: true, say: ["começa a frase de um jeito, larga e recomeça de outro, sem avisar", "a frase começa numa construção e termina em outra, sem consertar"] },
  repete: { plan: true, rare: true, tag: true, say: ["repete a primeira palavra da frase enquanto pensa no resto"] },
  vago: { base: 1.4, say: ["deixa uma coisa vaga, com palavra comum, porque não vem o nome exato", "resume um pedaço em poucas palavras frouxas"] },
  completa: { say: ["encaixa no meio da frase um detalhe que faltou, e segue"] },
  pausa: { base: 3, often: true, plan: true, say: ["diz a emenda (“and”, “but”, “because” / “e”, “mas”, “porque”) e para (…) antes de saber o resto da frase", "para no meio da frase (…), procurando como continuar, e continua", "duas paradas (…) no mesmo raciocínio, em pontos sem importância"] },
  troca: { rare: true, tag: true, say: ["exagera e recua em seguida, sem anunciar"] },
  encena: { rare: true, say: ["diz o que a pessoa pensa naquela hora como parte da frase, com “like” (“tipo”)"] },
  reage: { rare: true, tag: true, say: ["uma reação curta e comum, no meio do que está contando, do que ele sente mesmo"] },
  pergunta: { rare: true, tag: true, say: ["uma pergunta de verdade para quem ouve"] },
};

/** Um falante novo a cada roteiro: o que ele faz muito, pouco e nunca. */
function speaker(r: Rng) {
  const taste = new Map(Object.entries(MOVES).map(([k, m]) => [k, !m.often && r() < (m.rare ? 0.55 : 0.22) ? 0 : (m.base ?? 1) * Math.exp(bell(r) * 0.9)]));
  // Quem repete tende a recomeçar pouco, e o contrário (Shriberg).
  taste.set(r() < 0.5 ? "repete" : "larga", r() * 0.3);
  return { taste, /** Quanto a fala dele é solta. */ loose: Math.exp(bell(r) * 0.55) };
}

/** Sorteia o que acontece em cada parágrafo. Parágrafo que não aparece ficou sem nada, de propósito. */
export function speechDraw(draft: Draft, skip: Set<string> = new Set(), r: Rng = Math.random): Map<string, string[]> {
  const who = speaker(r);
  const out = new Map<string, string[]>();
  let burst = r() < 0.5; // trecho solto × trecho que corre limpo
  draft.sections.forEach((s, i) =>
    s.paragraphs.forEach((p, j) => {
      const id = `${i + 1}.${j + 1}`;
      if (r() < (burst ? 0.45 : 0.4)) burst = !burst;
      const n = words(p.text);
      if (skip.has(id) || n < 6) return;
      const hard = j === 0 || n > 70;
      const got: string[] = [];
      const used = new Set<string>();
      let chance = Math.min(0.92, (burst ? 0.8 : 0.24) * who.loose * (n > 40 ? 1 : 0.7));
      while (r() < chance) {
        const bag = [...who.taste].map(([k, w]) => [k, used.has(k) ? 0 : w * (MOVES[k].plan && hard ? 1.8 : 1)] as const);
        let at = r() * bag.reduce((sum, [, w]) => sum + w, 0);
        const hit = bag.find(([, w]) => (at -= w) < 0)?.[0];
        if (!hit) break;
        used.add(hit);
        who.taste.set(hit, who.taste.get(hit)! * (MOVES[hit].tag ? r() * 0.15 : MOVES[hit].often ? 0.85 + r() * 0.3 : 0.45 + r() * 0.4)); // já apareceu: perde força, para não virar tique
        got.push(pickOne(MOVES[hit].say, r));
        chance *= 0.85;
      }
      if (got.length) out.set(id, got);
    }),
  );
  return out;
}

/** Muletas: a palavra que sai sem a pessoa perceber. Quase todo mundo tem uma ou duas que dominam, e quase não usa as outras. */
const CRUTCH: Record<string, string[]> = {
  en: ["um / uh", "like", "you know", "sort of / kind of", "just", "right?", "I don't know", "I think", "actually"],
  pt: ["é… / hum", "tipo", "sabe?", "meio que", "né", "aí", "então", "sei lá", "eu acho que", "na verdade", "assim"],
};

/** A muleta do falante deste roteiro, em palavras para o pedido; vazio quando ele sai com a fala limpa. */
export function crutchDraw(language: string, r: Rng = Math.random): string {
  const bag = [...(CRUTCH[language] ?? [])];
  const take = () => bag.splice(Math.floor(r() * bag.length), 1)[0];
  if (r() < 0.12) return "nenhuma palavra em especial; esta pessoa fala limpo";
  const main = take();
  const side = main && r() < 0.6 ? take() : undefined;
  if (!main) return "escolha a palavra que uma pessoa comum repete sem perceber neste idioma";
  return `“${main}”, que sai sem ela perceber, mais no meio da frase que no fim, sempre entre um pedaço e outro dela (nunca partindo um verbo ou uma expressão ao meio), às vezes colada em outra e às vezes sumida por um bom tempo${side ? `; de vez em quando, “${side}”` : ""}. Das outras, quase nada`;
}

/** Eixos da estrutura. Só alguns saem no sorteio de cada roteiro; os outros ficam livres. */
const AXES: string[][] = [
  ["poucos blocos, compridos", "muitos blocos, alguns de um parágrafo só", "um bloco enorme e o resto curto", "blocos que vão encolhendo", "blocos que vão crescendo"],
  ["começa pelo fim da história e volta", "segue a ordem em que a pessoa vive aquilo", "parte de uma coisa pequena e só depois mostra o tamanho", "parte da resposta e passa o vídeo pondo ela à prova", "anda por perguntas que uma puxa a outra"],
  ["a opinião do criador aparece logo", "a opinião dele só aparece quando o material já disse muito", "a opinião dele muda ou se ajusta no caminho", "a opinião dele vai saindo aos pedaços"],
  ["a pesquisa entra toda perto de um ponto só", "a pesquisa entra espalhada, de passagem", "um estudo é contado com calma e os outros quase não aparecem", "a pesquisa só entra depois que a ideia já foi sentida"],
  ["o conselho prático fica no meio, e não no fim", "o conselho vai saindo ao longo do vídeo", "quase não há conselho: a ideia basta", "o vídeo termina no conselho", "um conselho só, bem explicado"],
  ["um assunto é largado e volta bem depois", "o vídeo anda direto, sem voltar a nada", "dois assuntos correm juntos e se encontram", "um bloco contradiz o anterior"],
  ["acaba de repente", "acaba numa dúvida honesta", "acaba num detalhe pequeno", "acaba falando direto com a pessoa", "acaba na opinião dele, sem lição"],
  ["um caso só atravessa quase tudo", "vários casos rápidos", "quase sem casos: raciocínio puro", "um caso longo num bloco e nenhum nos outros"],
];

export function structureDraw(r: Rng = Math.random): string[] {
  const share = 0.35 + r() * 0.5;
  const drawn = AXES.filter(() => r() < share).map((axis) => pickOne(axis, r));
  return drawn.length ? drawn : [pickOne(pickOne(AXES, r), r)];
}
