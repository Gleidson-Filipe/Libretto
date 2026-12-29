/**
 * Variedade entre roteiros (decisão do usuário, 2026-12-23): cada roteiro tem forma própria, sem linha de produção.
 * Tudo aqui é algoritmo: resume os últimos roteiros para o plano fugir deles e acha o que o texto novo repetiu.
 */
import { listProjects, type ProjectDoc } from "../../lib/projectDoc";

/** Como o roteiro foi montado, nas palavras do próprio agente. Fica gravado para os próximos não repetirem. */
export type Shape = { structure: string; opening: string; ending: string; signature: string; /** Estilos e técnicas usados. */ voice?: string; /** Como o que o título promete chegou ao público. */ promise?: string; /** Como o criador falou neste vídeo (modo Falado). */ manner?: string; /** De onde este vídeo olha o assunto, quando foi reescrito. */ angle?: string; /** O que as versões anteriores deste vídeo já usaram (exemplos, cenas, contas): não volta. */ used?: string[] };

type SavedDoc = {
  real?: boolean;
  sections?: { n: number; title: string }[];
  blocks?: { kind: string; text?: string; added?: string }[];
  shape?: Shape;
};
type Past = { title: string; sections: string[]; paragraphs: string[]; shape?: Shape };

const LAST = 5;

/** Os últimos roteiros escritos no app, do mais novo para o mais antigo, menos o do próprio projeto. */
export async function recentScripts(currentId: string): Promise<Past[]> {
  const all = await listProjects().catch(() => []);
  return all
    .filter((p) => p.id !== currentId)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .flatMap((p) => {
      const past = previousVersion(p);
      return past ? [past] : [];
    })
    .slice(0, LAST);
}

/** O roteiro que o projeto já tem: em "Escrever de novo", o novo conta de outro jeito. */
export function previousVersion(p: Pick<ProjectDoc, "title" | "script">): Past | undefined {
  const doc = (p.script as { doc?: SavedDoc } | undefined)?.doc;
  if (!doc?.real) return undefined;
  const paragraphs = (doc.blocks ?? []).map((b) => b.text ?? b.added ?? "").filter(Boolean);
  return paragraphs.length ? { title: p.title, sections: (doc.sections ?? []).map((s) => s.title), paragraphs, shape: doc.shape } : undefined;
}

/** O resumo que o roteirista lê para não repetir. */
export function avoidList(past: Past[], previous?: Past): string {
  const cut = (t: string | undefined) => (t ?? "").slice(0, 280);
  const list = (all: Past[]) =>
    all
      .map(
        (p) =>
          `- “${p.title}”: ${p.sections.length} seções (${p.sections.join(" / ")}). ` +
          (p.shape ? `Estrutura: ${p.shape.structure}. ${p.shape.angle ? `Ângulo: ${p.shape.angle}. ` : ""}Abertura: ${p.shape.opening}. Final: ${p.shape.ending}. ${p.shape.promise ? `A promessa do título: ${p.shape.promise}. ` : ""}${p.shape.voice ? `Estilos: ${p.shape.voice}. ` : ""}${p.shape.manner ? `Jeito de falar: ${p.shape.manner} ` : ""}` : "") +
          `Começou com: “${cut(p.paragraphs[0])}”. Terminou com: “${cut(p.paragraphs[p.paragraphs.length - 1])}”.`,
      )
      .join("\n") + "\n";
  return (
    (past.length ? `\nÚltimos roteiros do criador (dados; não repita a forma deles):\n${list(past)}` : "") +
    (previous ? `\nVersão anterior deste mesmo vídeo (dados). O criador pediu outra: os fatos podem ser os mesmos, mas conte de outro jeito, com outra abertura, outro caminho e outro final:\n${list([previous])}` : "")
  );
}

/**
 * "Escrever de novo" é para sair outro texto (usuário, 2026-12-29). Só com o resumo da forma, a IA voltava à mesma
 * pessoa inventada e à mesma conta. O plano lê a versão inteira e lista o que não pode voltar; quem escreve recebe só a lista,
 * porque com o texto na frente ele copiaria.
 */
export function replaceBrief(previous: Past | undefined): string {
  if (!previous) return "";
  const older = previous.shape?.used ?? [];
  return (
    `\nA versão anterior inteira (dados):\n${previous.paragraphs.join("\n")}\n` +
    (older.length ? `Já usado em versões mais antigas (também não volta): ${older.join("; ")}.\n` : "") +
    `O criador pediu para refazer: tem de sair outro roteiro, e não o mesmo com outras palavras. Quem ouvir os dois precisa sentir que são dois vídeos sobre a mesma ideia.\n` +
    `1. Em "angle", diga em "before" por qual ângulo e de qual perspectiva a versão anterior olhava o assunto (que pergunta a puxava, de que lado ela falava, o que era o centro). Em "now", escolha outro ângulo e outra perspectiva para esta: outra pergunta puxando o vídeo, outra ideia no centro, outro lugar de onde se olha. O ângulo novo cumpre o título e nasce do que o criador pensa e do que a pesquisa achou. A forma, a ordem, os exemplos e o fim saem dele.\n` +
    `2. Em "used", liste em poucas palavras o que é daquela versão: pessoas ou situações inventadas, cenas, contas, comparações, tarefas pedidas a quem assiste, frases marcantes, o jeito de explicar cada conceito, de abrir e de fechar. Isso não volta; trocar o nome da pessoa ou o tema do exemplo e fazer o mesmo caminho ainda é repetir. ` +
    `A opinião, a vivência, a mensagem do criador e os estudos continuam valendo, ditos a partir do ângulo novo, e não entram na lista. ` +
    `Uma coisa ou outra pode ficar, quando for o melhor que havia e servir ao ângulo novo: deixe-a fora de "used" e diga qual é e por quê em "kept". Vazio também é resposta.\n`
  );
}

const plain = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
const GRAM = 5;

/** Frases (5 palavras ou mais) e nomes de seção que o rascunho repete dos últimos roteiros. */
export function repeats(sections: { title: string; paragraphs: { text: string }[] }[], past: Past[]): string[] {
  const seen = new Set<string>();
  for (const p of past) {
    for (const t of p.paragraphs) {
      const w = plain(t);
      for (let i = 0; i + GRAM <= w.length; i++) seen.add(w.slice(i, i + GRAM).join(" "));
    }
  }
  const found = new Set<string>();
  for (const s of sections) {
    for (const { text } of s.paragraphs) {
      const w = plain(text);
      for (let i = 0; i + GRAM <= w.length; i++) {
        if (!seen.has(w.slice(i, i + GRAM).join(" "))) continue;
        let end = i + GRAM;
        while (end < w.length && seen.has(w.slice(end - GRAM + 1, end + 1).join(" "))) end++;
        found.add(w.slice(i, end).join(" "));
        i = end - 1;
      }
    }
  }
  const titles = new Set(past.flatMap((p) => p.sections.map((t) => plain(t).join(" "))));
  return [
    ...[...found].sort((a, b) => b.length - a.length).slice(0, 12).map((f) => `a frase “${f}” já apareceu num roteiro recente; diga de outro jeito (nome de estudo e dado ficam)`),
    ...sections.filter((s) => titles.has(plain(s.title).join(" "))).map((s) => `a seção “${s.title}” tem o mesmo nome de uma seção de roteiro recente; dê um nome que só sirva a este vídeo`),
  ];
}
