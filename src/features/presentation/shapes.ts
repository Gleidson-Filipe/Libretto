/** Formatos de cartão: cada um é um contorno em pontos, para servir de recorte do fundo e de traço da borda. */

export type FormId =
  | "retangulo" | "quadrado" | "pilula" | "oval" | "circulo" | "losango" | "paralelo" | "hexagono" | "octogono" | "etiqueta" | "fita" | "balao"
  | "nuvem" | "explosao" | "selo" | "estrela" | "flor" | "coracao" | "diamante" | "folha" | "escudo";
type P = [number, number];

const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, n = 12): P[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)];
  });
/** Retângulo com um raio por canto: alto à esquerda, alto à direita, baixo à direita, baixo à esquerda. */
export const rounded = (w: number, h: number, [a, b, c, d]: number[]): P[] => [
  ...arc(a, a, a, a, 180, 270), ...arc(w - b, b, b, b, 270, 360), ...arc(w - c, h - c, c, c, 0, 90), ...arc(d, h - d, d, d, 90, 180),
];
/** Leva um contorno qualquer a ocupar exatamente a caixa de 0 a 1. */
const fit = (pts: P[]): P[] => {
  const [xs, ys] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(...xs) - x, Math.max(...ys) - y];
  return pts.map((p) => [(p[0] - x) / w, (p[1] - y) / h]);
};
/** Contorno em volta do centro, com o raio dado por `r` em cada ângulo. */
const polar = (n: number, r: (i: number, t: number) => number) =>
  fit(Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2 - Math.PI / 2;
    return [r(i, t) * Math.cos(t), r(i, t) * Math.sin(t)] as P;
  }));
const petals = (n: number, deep: number) => polar(n * 20, (_, t) => 1 - deep + deep * Math.abs(Math.sin(((t + Math.PI / 2) * n) / 2)));
const tips = [1, 0.86, 0.97, 0.8, 1, 0.9, 0.84, 1, 0.88, 0.96, 0.82, 1, 0.87, 0.94, 0.83, 0.98];

const box: P[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
const still: Partial<Record<FormId, P[]>> = {
  retangulo: box,
  quadrado: box,
  oval: arc(0.5, 0.5, 0.5, 0.5, 0, 357, 119),
  circulo: arc(0.5, 0.5, 0.5, 0.5, 0, 357, 119),
  losango: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]],
  nuvem: petals(9, 0.17),
  selo: petals(18, 0.08),
  flor: petals(6, 0.26),
  explosao: polar(32, (i) => (i % 2 ? 0.66 : tips[i / 2])),
  estrela: polar(10, (i) => (i % 2 ? 0.52 : 1)),
  coracao: fit(Array.from({ length: 180 }, (_, i) => {
    const t = (i / 180) * Math.PI * 2;
    return [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))] as P;
  })),
  diamante: [[0.2, 0], [0.8, 0], [1, 0.32], [0.5, 1], [0, 0.32]],
  escudo: [[0, 0], [1, 0], ...Array.from({ length: 13 }, (_, i) => [1 - 0.5 * (i / 12) ** 1.8, 0.45 + 0.55 * (i / 12)] as P), ...Array.from({ length: 12 }, (_, i) => [0.5 * ((11 - i) / 12) ** 1.8, 0.45 + (0.55 * (11 - i)) / 12] as P)],
};

/** Formatos de quina viva, que aceitam o ajuste de cantos; os outros já são curvos. */
const sharp: FormId[] = ["retangulo", "quadrado", "losango", "paralelo", "hexagono", "octogono", "etiqueta", "fita", "explosao", "estrela", "diamante", "escudo"];
export const hasCorners = (id: FormId) => sharp.includes(id);
/** Troca cada quina por um arco de raio `r`, no máximo até o meio dos lados vizinhos. */
function soften(pts: P[], r: number): P[] {
  return pts.flatMap((p, i) => {
    const [a, b] = [pts[(i + pts.length - 1) % pts.length], pts[(i + 1) % pts.length]];
    const [la, lb] = [Math.hypot(a[0] - p[0], a[1] - p[1]), Math.hypot(b[0] - p[0], b[1] - p[1])];
    if (!la || !lb) return [p];
    const [u, v]: P[] = [[(a[0] - p[0]) / la, (a[1] - p[1]) / la], [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb]];
    const half = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2;
    if (half > 1.4) return [p]; // quase reto: é ponto de curva, e não quina
    const t = Math.min(r / Math.tan(half), la / 2, lb / 2);
    const k = Math.sin(half);
    return Array.from({ length: 9 }, (_, j) => {
      const s = j / 8;
      const [m, n, o] = [(1 - s) ** 2, 2 * k * s * (1 - s), s ** 2];
      return [0, 1].map((x) => (m * (p[x] + u[x] * t) + n * p[x] + o * (p[x] + v[x] * t)) / (m + n + o)) as P;
    });
  });
}

/** O contorno na medida do cartão, com as quinas arredondadas em `corner`. */
export const outline = (id: FormId, w: number, h: number, corner = 0) => (corner > 0 && hasCorners(id) ? soften(drawn(id, w, h), corner) : drawn(id, w, h));

/** Pontas e cantos seguem a altura, para não esticar num cartão largo. */
function drawn(id: FormId, w: number, h: number): P[] {
  const fixed = still[id];
  if (fixed) return fixed.map(([x, y]) => [x * w, y * h]);
  const low = Math.min(w, h);
  if (id === "pilula") return rounded(w, h, Array(4).fill(Math.min(h / 2, w * 0.25)));
  if (id === "folha") return rounded(w, h, [low * 0.45, 0, low * 0.45, 0]);
  if (id === "octogono") {
    const c = low * 0.27;
    return [[c, 0], [w - c, 0], [w, c], [w, h - c], [w - c, h], [c, h], [0, h - c], [0, c]];
  }
  if (id === "balao") {
    const b = h * 0.82;
    const r = Math.min(b * 0.3, 26);
    const box = rounded(w, b, Array(4).fill(r));
    // A ponta sai da base, entre os dois cantos de baixo.
    return [...box.slice(0, 39), [w * 0.34, b], [w * 0.2, h], [w * 0.2, b], ...box.slice(39)];
  }
  const s = { paralelo: Math.min(h * 0.4, w * 0.14), hexagono: Math.min(h * 0.35, w * 0.16), etiqueta: Math.min(h * 0.4, w * 0.16), fita: Math.min(h * 0.3, w * 0.09) }[id as "paralelo" | "hexagono" | "etiqueta" | "fita"];
  if (id === "paralelo") return [[s, 0], [w, 0], [w - s, h], [0, h]];
  if (id === "hexagono") return [[s, 0], [w - s, 0], [w, h / 2], [w - s, h], [s, h], [0, h / 2]];
  if (id === "etiqueta") return [[0, 0], [w - s, 0], [w, h / 2], [w - s, h], [0, h]];
  return [[0, 0], [w, 0], [w - s, h / 2], [w, h], [0, h], [s, h / 2]];
}

/** Nome na tela; folga do texto em cada lado (%: alto, direita, baixo, esquerda), medida para ele caber dentro do contorno; largura ÷ altura de partida. */
export const forms: Record<FormId, { label: string; inner: [number, number, number, number]; ratio?: number }> = {
  retangulo: { label: "Retângulo", inner: [5, 4, 5, 4] },
  quadrado: { label: "Quadrado", inner: [6, 6, 6, 6], ratio: 1 },
  pilula: { label: "Pílula", inner: [7, 12, 7, 12] },
  oval: { label: "Oval", inner: [16, 14, 16, 14] },
  circulo: { label: "Círculo", inner: [16, 14, 16, 14], ratio: 1 },
  losango: { label: "Losango", inner: [26, 26, 26, 26], ratio: 1.6 },
  paralelo: { label: "Inclinado", inner: [4, 14, 4, 14] },
  hexagono: { label: "Hexágono", inner: [5, 16, 5, 16] },
  octogono: { label: "Octógono", inner: [14, 14, 14, 14] },
  etiqueta: { label: "Etiqueta", inner: [5, 16, 5, 4] },
  fita: { label: "Fita", inner: [5, 11, 5, 11] },
  balao: { label: "Balão de fala", inner: [5, 5, 22, 5] },
  nuvem: { label: "Nuvem", inner: [18, 16, 16, 16], ratio: 1.5 },
  explosao: { label: "Explosão", inner: [24, 24, 22, 24], ratio: 1.35 },
  selo: { label: "Selo", inner: [16, 14, 16, 14], ratio: 1 },
  estrela: { label: "Estrela", inner: [34, 24, 18, 24], ratio: 1.05 },
  flor: { label: "Flor", inner: [12, 20, 12, 20], ratio: 1 },
  coracao: { label: "Coração", inner: [27, 18, 44, 18], ratio: 1.1 },
  diamante: { label: "Diamante", inner: [6, 20, 42, 20], ratio: 1.25 },
  folha: { label: "Folha", inner: [14, 14, 14, 14] },
  escudo: { label: "Escudo", inner: [8, 12, 30, 12], ratio: 0.95 },
};
export const formIds = Object.keys(forms) as FormId[];
export const isForm = (x: string | undefined): x is FormId => !!x && x in forms;

/** Estilos de traço da borda: traço e vão, em vezes a espessura. O traço 0 é um ponto redondo. */
export const dashes = {
  tracos: { label: "Traços", run: [3, 2] },
  curtos: { label: "Traços curtos", run: [1.5, 1.5] },
  longos: { label: "Traços longos", run: [7, 3] },
  pontos: { label: "Pontos", run: [0, 2.2] },
  tracoponto: { label: "Traço e ponto", run: [5, 2.5, 0, 2.5] },
  doispontos: { label: "Traço e dois pontos", run: [5, 2.5, 0, 2.5, 0, 2.5] },
  longocurto: { label: "Longo e curto", run: [8, 2, 3, 2] },
  dupla: { label: "Dupla", run: [] },
} satisfies Record<string, { label: string; run: number[] }>;
export type DashId = keyof typeof dashes;
export const dashIds = Object.keys(dashes) as DashId[];
/** Apresentação antiga guarda só ligado ou desligado. */
export const dashOf = (d: boolean | DashId | undefined): DashId | undefined => (d === true ? "tracos" : d || undefined);
/** Medidas do traço numa linha de comprimento `length`, ajustadas para dar um número inteiro de voltas. */
export function dashRun(id: DashId | undefined, size: number, length: number): { strokeDasharray?: string; strokeLinecap?: "round" } {
  const run: number[] = id ? dashes[id].run : [];
  if (!run.length) return {};
  const unit = Math.max(size, 2);
  const lap = run.reduce((a, b) => a + b, 0) * unit;
  const k = length / Math.max(1, Math.round(length / lap)) / lap;
  return { strokeDasharray: run.map((v) => (v * unit * k).toFixed(2)).join(" "), ...(run.includes(0) ? { strokeLinecap: "round" as const } : {}) };
}

/** Estilos da linha entre cartões. A dupla fica só na borda. */
export const lineIds = dashIds.filter((d) => d !== "dupla");
/** Traço de uma linha aberta; `lap` = o quanto ela anda até o desenho se repetir. */
export function lineRun(id: DashId | undefined, size: number) {
  const run = (id ? dashes[id].run : []).map((v) => v * Math.max(size, 2) * 1.5);
  return { lap: run.reduce<number>((a, b) => a + b, 0), css: run.length ? { strokeDasharray: run.join(" "), strokeLinecap: run.includes(0) ? ("round" as const) : ("butt" as const) } : {} };
}

/** Quanto o contorno recua da caixa no meio de cada lado: a linha termina nele, e não no ar. */
export function dents(id: FormId, w: number, h: number, corner = 0) {
  const pts = outline(id, w, h, corner);
  const cross = (axis: 0 | 1, at: number) => {
    const hits = pts.flatMap((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const [a, b] = [p[1 - axis], q[1 - axis]];
      return a > at === b > at ? [] : [p[axis] + ((q[axis] - p[axis]) * (at - a)) / (b - a)];
    });
    return hits.length ? [Math.min(...hits), Math.max(...hits)] : [0, axis ? h : w];
  };
  const [l, r] = cross(0, h / 2);
  const [t, b] = cross(1, w / 2);
  return { l, r: w - r, t, b: h - b };
}
