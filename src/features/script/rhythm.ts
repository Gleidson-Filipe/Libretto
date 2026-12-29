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

/** Vai em todo pedido de escrita. Sem média nem proporção: alvo igual deixava todo roteiro com a mesma cara (usuário, 2026-12-28). */
export const RHYTHM =
  "O tamanho de cada frase sai do que ela diz: raciocínio, cena e lista da vida correm emendados; frase curta aparece quando a ideia é curta, e não como arremate. Não siga média, proporção nem alternância.";

/** Fila comprida de frases do mesmo tamanho: defeito que se ouve. É alarme, e não medida a atingir. */
const ROW = 6;
export function rhythmAlert(text: string): string | null {
  const { row } = rhythm(text);
  if (row.length < ROW) return null;
  return `Fila de frases do mesmo tamanho, que soa a máquina: “${row.slice(0, 4).join(" ").slice(0, 260)}”. Emende ou parta ali conforme o sentido.`;
}
