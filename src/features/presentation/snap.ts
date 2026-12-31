import type { Rect } from "./deck";

/** Linha-guia: por onde o cartão alinhou, ou (`gap`) o espaço que ficou igual a outro. */
export type Guide = { x1: number; y1: number; x2: number; y2: number; gap?: boolean };

type Span = { a: number; b: number };
const same = (a: number, b: number) => Math.abs(a - b) < 0.6;
const lines = (s: Span) => [s.a, (s.a + s.b) / 2, s.b];
const along = (r: Rect, x: boolean): Span => (x ? { a: r.x, b: r.x + r.w } : { a: r.y, b: r.y + r.h });

/** Espaços livres entre vizinhos da mesma fila (ou coluna), contando com o cartão que se move. */
function gaps(me: Rect, others: Rect[], x: boolean) {
  const m = along(me, !x);
  const row = [me, ...others.filter((o) => { const s = along(o, !x); return s.a < m.b && s.b > m.a; })].sort((p, q) => along(p, x).a - along(q, x).a);
  return row.slice(1).map((r, i) => ({ from: row[i], to: r, size: along(r, x).a - along(row[i], x).b })).filter((g) => g.size > 0);
}

/** Quanto andar neste eixo para alinhar borda ou centro, ou igualar o espaço entre vizinhos. */
function pull(me: Rect, others: Rect[], x: boolean, reach: number): number {
  const s = along(me, x);
  const size = s.b - s.a;
  const moves = others.flatMap((o) => lines(along(o, x)).flatMap((v) => lines(s).map((mine) => v - mine)));
  const mid = (s.a + s.b) / 2;
  const m = along(me, !x);
  const row = others.filter((o) => { const t = along(o, !x); return t.a < m.b && t.b > m.a; });
  const before = row.filter((o) => (along(o, x).a + along(o, x).b) / 2 < mid).map((o) => along(o, x)).sort((p, q) => q.b - p.b)[0];
  const after = row.filter((o) => (along(o, x).a + along(o, x).b) / 2 >= mid).map((o) => along(o, x)).sort((p, q) => p.a - q.a)[0];
  if (before && after && after.a - before.b > size) moves.push((before.b + after.a - size) / 2 - s.a);
  for (const g of gaps(row[0] ?? me, row.slice(1), x)) {
    if (before && same(along(g.to, x).b, before.b)) moves.push(before.b + g.size - s.a);
    if (after && same(along(g.from, x).a, after.a)) moves.push(after.a - g.size - s.b);
  }
  const best = moves.reduce((p, q) => (Math.abs(q) < Math.abs(p) ? q : p), Infinity);
  return Math.abs(best) <= reach ? best : 0;
}

/** Alinha o cartão com os outros e devolve as guias do que ficou alinhado. */
export function snap(me: Rect, others: Rect[], reach: number): { x: number; y: number; guides: Guide[] } {
  // O segundo eixo já parte do primeiro alinhado, porque a fila de vizinhos depende dele.
  const down = { ...me, y: me.y + pull(me, others, false, reach) };
  const r = { ...down, x: down.x + pull(down, others, true, reach) };
  const guides: Guide[] = [];
  for (const x of [true, false]) {
    for (const v of lines(along(r, x))) {
      const on = others.filter((o) => lines(along(o, x)).some((l) => same(l, v)));
      if (!on.length) continue;
      const ends = [r, ...on].map((o) => along(o, !x));
      const [a, b] = [Math.min(...ends.map((e) => e.a)), Math.max(...ends.map((e) => e.b))];
      guides.push(x ? { x1: v, y1: a, x2: v, y2: b } : { x1: a, y1: v, x2: b, y2: v });
    }
    const all = gaps(r, others, x);
    const mine = all.filter((g) => g.from === r || g.to === r);
    for (const g of all.filter((g) => mine.some((q) => all.some((o) => o !== q && same(o.size, q.size)) && same(q.size, g.size)))) {
      const [p, q] = [along(g.from, !x), along(g.to, !x)];
      const c = (Math.max(p.a, q.a) + Math.min(p.b, q.b)) / 2;
      const [a, b] = [along(g.from, x).b, along(g.to, x).a];
      guides.push(x ? { x1: a, y1: c, x2: b, y2: c, gap: true } : { x1: c, y1: a, x2: c, y2: b, gap: true });
    }
  }
  return { x: r.x, y: r.y, guides };
}
