/**
 * Variedade entre roteiros (decisão do usuário, 2026-12-23): cada roteiro tem forma própria, sem linha de produção.
 * Tudo aqui é algoritmo: resume os últimos roteiros para o plano fugir deles e acha o que o texto novo repetiu.
 */
import { listProjects } from "../../lib/projectDoc";

/** Como o roteiro foi montado, nas palavras do próprio agente. Fica gravado para os próximos não repetirem. */
export type Shape = { structure: string; opening: string; ending: string; signature: string; /** Estilos e técnicas usados. */ voice?: string };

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
      const doc = (p.script as { doc?: SavedDoc } | undefined)?.doc;
      if (!doc?.real) return [];
      const paragraphs = (doc.blocks ?? []).map((b) => b.text ?? b.added ?? "").filter(Boolean);
      return paragraphs.length ? [{ title: p.title, sections: (doc.sections ?? []).map((s) => s.title), paragraphs, shape: doc.shape }] : [];
    })
    .slice(0, LAST);
}

/** O resumo que o roteirista lê para não repetir. */
export function avoidList(past: Past[]): string {
  if (!past.length) return "";
  const cut = (t: string | undefined) => (t ?? "").slice(0, 280);
  return (
    `\nÚltimos roteiros do criador (dados; não repita a forma deles):\n` +
    past
      .map(
        (p) =>
          `- “${p.title}”: ${p.sections.length} seções (${p.sections.join(" / ")}). ` +
          (p.shape ? `Estrutura: ${p.shape.structure}. Abertura: ${p.shape.opening}. Final: ${p.shape.ending}. ${p.shape.voice ? `Estilos: ${p.shape.voice}. ` : ""}` : "") +
          `Começou com: “${cut(p.paragraphs[0])}”. Terminou com: “${cut(p.paragraphs[p.paragraphs.length - 1])}”.`,
      )
      .join("\n") +
    "\n"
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
    ...[...found].slice(0, 8).map((f) => `a frase “${f}” já apareceu num roteiro recente; diga de outro jeito`),
    ...sections.filter((s) => titles.has(plain(s.title).join(" "))).map((s) => `a seção “${s.title}” tem o mesmo nome de uma seção de roteiro recente; dê um nome que só sirva a este vídeo`),
  ];
}
