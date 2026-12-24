/**
 * Ritmo das frases, sem IA. Frases curtas e do mesmo tamanho em fila soam a máquina (pedido do usuário, 2026-12-24).
 * A faixa humana vem de 6 palestras do TED transcritas (Urban, Brown, Gilbert, Robinson, Schwartz, Cutts), medidas
 * com esta mesma conta: média de 11,5 a 15,8 palavras; 11% a 28% das frases acima de 20; 11% a 27% em fila igual.
 */
const words = (t: string) => t.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** Reticências no meio da frase são pausa, e não fim: só corta se o que vem depois começa com maiúscula, número ou aspas. */
export const sentences = (text: string) => text.replace(/\s+/g, " ").split(/(?<=[.!?…]["”’)]*)\s+(?=["“‘(]?[\p{Lu}\p{Lo}\p{N}¿¡])/u).filter((s) => words(s) > 0);

export type Rhythm = { count: number; mean: number; long: number; inRow: number; /** Maior fila de frases do mesmo tamanho, em texto. */ row: string[] };

export function rhythm(text: string): Rhythm {
  const all = sentences(text);
  const sizes = all.map(words);
  const count = sizes.length;
  if (!count) return { count, mean: 0, long: 0, inRow: 0, row: [] };
  let inRow = 0;
  let row: string[] = [];
  for (let i = 0, start = 0; i < count; i++) {
    if (i + 1 < count && Math.abs(sizes[i + 1] - sizes[i]) <= 3) continue;
    const size = i - start + 1;
    if (size >= 3) inRow += size;
    if (size >= 3 && size > row.length) row = all.slice(start, i + 1);
    start = i + 1;
  }
  return { count, mean: sizes.reduce((a, b) => a + b, 0) / count, long: (sizes.filter((n) => n > 20).length / count) * 100, inRow: (inRow / count) * 100, row };
}

/** 1 = dentro da faixa humana; cai conforme se afasta. Texto curto demais para medir vale 1. */
export function rhythmScore(text: string): number {
  const r = rhythm(text);
  if (r.count < 12) return 1;
  return (Math.min(r.mean / 11, 1) + Math.min(r.long / 10, 1) + Math.min(30 / Math.max(r.inRow, 1), 1)) / 3;
}

export const RHYTHM_TARGET =
  "Tamanho das frases como em gente falando: média de 12 a 16 palavras; de cada dez, duas ou três passam de 20 (algumas de 30 ou mais, emendadas) e duas ou três têm até 6; o resto varia no meio. " +
  "Nunca três seguidas de tamanho parecido, e sem padrão fixo de alternância (longa-curta-longa-curta também é molde).";

/** O que está fora da faixa, para o reparo e para a segunda tentativa. */
export function rhythmAlert(text: string): string | null {
  const r = rhythm(text);
  if (r.count < 12 || rhythmScore(text) > 0.97) return null;
  const quote = r.row.length ? ` Maior fila: “${r.row.slice(0, 4).join(" ").slice(0, 220)}”.` : "";
  return `Ritmo de máquina: média de ${r.mean.toFixed(1)} palavras por frase, ${Math.round(r.long)}% acima de 20 e ${Math.round(r.inRow)}% em fila do mesmo tamanho.${quote} ${RHYTHM_TARGET}`;
}
