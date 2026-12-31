/**
 * Motor das cenas animadas (SPEC §4.11). A cena é um ponto no tempo: 1 é o primeiro passo parado, 1,5 é o meio do caminho até o segundo.
 * → e ← só levam esse ponto para a frente e para trás, então a volta é a ida ao contrário. Nada aqui usa IA nem relógio.
 */
import type { EaseId, Scene, SceneCam, ScenePose, SceneShape } from "./deck";

export const STAGE = { w: 680, h: 380 };
/** Duração de um passo que não diz a dele, em segundos. */
export const STEP_TIME = 0.8;

export const eases: Record<EaseId, { label: string; hint: string; f: (u: number) => number }> = {
  suave: { label: "Suave", hint: "começa e termina devagar", f: (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2) },
  chega: { label: "Chega devagar", hint: "sai rápido e pousa", f: (u) => 1 - (1 - u) ** 4 },
  acelera: { label: "Acelera", hint: "sai devagar e dispara", f: (u) => u ** 3 },
  mola: { label: "Com mola", hint: "passa um pouco e assenta", f: (u) => (u >= 1 ? 1 : 1 - Math.exp(-6 * u) * Math.cos(9 * u) * (1 - u)) },
  constante: { label: "Constante", hint: "a mesma velocidade", f: (u) => u },
};
export const easeIds = Object.keys(eases) as EaseId[];
export const isEase = (v: unknown): v is EaseId => easeIds.includes(v as EaseId);

/* ---------- Conta entre dois estados ---------- */

const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const NUM = /-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi;
const skeleton = (d: string) => d.replace(NUM, "#").replace(/[\s,]+/g, "");
/** Dois desenhos só viram um no outro quando têm os mesmos comandos, na mesma ordem. */
export const sameForm = (a: string, b: string) => skeleton(a) === skeleton(b);

function mixPath(a: string, b: string, u: number): string {
  if (a === b || !sameForm(a, b)) return u < 0.5 ? a : b;
  const to = b.match(NUM) ?? [];
  let i = 0;
  // O separador antigo sai junto com o número: duas vírgulas seguidas apagariam o desenho.
  return a.replace(new RegExp(`[\\s,]*(${NUM.source})`, "gi"), (_, n: string) => {
    const m = to[i++];
    return ` ${+n === +m ? n : mix(+n, +m, u).toFixed(2)}`;
  });
}

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function mixColor(a: string, b: string, u: number): string {
  if (a === b) return a;
  const [p, q, k] = [rgb(a), rgb(b), Math.min(1, Math.max(0, u))];
  return `#${p.map((v, i) => Math.round(mix(v, q[i], k)).toString(16).padStart(2, "0")).join("")}`;
}

export type Pose = Required<Pick<ScenePose, "x" | "y" | "sx" | "sy" | "rot" | "op" | "draw" | "blur">> & Pick<ScenePose, "fill" | "stroke" | "d">;
const start = (s: SceneShape): Pose => ({ x: 0, y: 0, sx: 1, sy: 1, rot: 0, op: 1, draw: 1, blur: s.blur ?? 0, fill: s.fill, stroke: s.stroke, d: s.d });

function add(p: Pose, q: ScenePose | undefined): Pose {
  if (!q) return p;
  const { via: _v, at: _a, len: _l, ease: _e, ...own } = q;
  return { ...p, ...own };
}

function between(a: Pose, b: Pose, u: number): Pose {
  if (u <= 0) return a;
  if (u >= 1) return b;
  const hold = (v: number, max = 1) => Math.min(max, Math.max(0, v));
  return {
    x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), sx: mix(a.sx, b.sx, u), sy: mix(a.sy, b.sy, u), rot: mix(a.rot, b.rot, u),
    // A mola passa do ponto na posição e no tamanho, nunca na opacidade nem na cor.
    op: hold(mix(a.op, b.op, u)), draw: hold(mix(a.draw, b.draw, u)), blur: hold(mix(a.blur, b.blur, u), 60),
    fill: a.fill && b.fill ? mixColor(a.fill, b.fill, u) : (b.fill ?? a.fill),
    stroke: a.stroke && b.stroke ? mixColor(a.stroke, b.stroke, u) : (b.stroke ?? a.stroke),
    d: a.d && b.d ? mixPath(a.d, b.d, u) : a.d,
  };
}

/** Quanto da janela de uma forma já passou, em `u` do passo inteiro. */
const windowed = (u: number, q: { at?: number; len?: number } | undefined) => {
  const at = Math.min(0.95, q?.at ?? 0);
  const len = Math.max(0.02, Math.min(1 - at, q?.len ?? 1 - at));
  return Math.min(1, Math.max(0, (u - at) / len));
};

/* ---------- A cena num ponto do tempo ---------- */

export type Frame = { poses: Record<string, Pose>; cam: { x: number; y: number; k: number } };
const still = { x: STAGE.w / 2, y: STAGE.h / 2, k: 1 };

export function frameAt(scene: Scene, t: number): Frame {
  const last = scene.steps.length;
  const now = Math.min(last, Math.max(1, t));
  const done = Math.floor(now + 1e-6); // passos completos
  const u = now - done;
  const next = u > 1e-6 ? scene.steps[done] : undefined;
  const poses: Record<string, Pose> = {};
  for (const s of scene.shapes) {
    let p = start(s);
    for (const step of scene.steps.slice(0, done)) p = add(p, step.set[s.id]);
    const q = next?.set[s.id];
    if (q) {
      const w = windowed(u, q);
      const ease = eases[q.ease ?? next.ease ?? "suave"].f;
      const end = add(p, q);
      if (q.via?.length) {
        // Passa pelos pontos do meio, na ordem, e termina no estado do passo.
        const stops = [p, ...q.via.map((v) => add(p, v)), end];
        const at = Math.min(stops.length - 1 - 1e-6, w * (stops.length - 1));
        p = w >= 1 ? end : between(stops[Math.floor(at)], stops[Math.floor(at) + 1], ease(at % 1));
      } else p = between(p, end, ease(w));
    }
    poses[s.id] = p;
  }
  let cam: { x: number; y: number; k: number } = { ...still };
  const lens = (c: SceneCam | undefined) => (c ? { x: c.x ?? cam.x, y: c.y ?? cam.y, k: c.k ?? cam.k } : cam);
  for (const step of scene.steps.slice(0, done)) cam = lens(step.cam);
  if (next?.cam) {
    const to = lens(next.cam);
    const e = eases[next.cam.ease ?? next.ease ?? "suave"].f(windowed(u, next.cam));
    const k = cam.k * (to.k / cam.k) ** e;
    // Com aproximação, o olhar segue a lente: o ponto de chegada não escorrega pela tela.
    const v = Math.abs(to.k - cam.k) < 1e-3 ? e : (1 / cam.k - 1 / k) / (1 / cam.k - 1 / to.k);
    cam = { x: mix(cam.x, to.x, v), y: mix(cam.y, to.y, v), k };
  }
  return { poses, cam };
}

export const lensOf = ({ cam }: Frame) => `translate(${STAGE.w / 2} ${STAGE.h / 2}) scale(${cam.k.toFixed(4)}) translate(${(-cam.x).toFixed(2)} ${(-cam.y).toFixed(2)})`;

/* ---------- Onde cada forma está ---------- */

export type Box = { x: number; y: number; w: number; h: number };
const sizes: Record<string, number> = { M: 2, L: 2, T: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7, Z: 0 };

/** Caixa aproximada de um desenho: pontos e puxadores, sem resolver as curvas. */
function pathBox(d: string): Box {
  let [x, y, x0, y0] = [0, 0, 0, 0];
  const xs: number[] = [];
  const ys: number[] = [];
  for (const [, letter, rest] of d.matchAll(/([a-z])([^a-z]*(?:e[+-]?\d+[^a-z]*)*)/gi)) {
    const c = letter.toUpperCase();
    const n = (rest.match(NUM) ?? []).map(Number);
    const rel = letter !== c;
    const size = sizes[c] ?? 0;
    if (c === "Z") [x, y] = [x0, y0];
    for (let i = 0; size && i + size <= n.length; i += size) {
      const part = n.slice(i, i + size);
      const [bx, by] = rel ? [x, y] : [0, 0];
      if (c === "H") x = bx + part[0];
      else if (c === "V") y = by + part[0];
      else if (c === "A") [x, y] = [bx + part[5], by + part[6]];
      else
        for (let k = 0; k < size; k += 2) {
          [x, y] = [bx + part[k], by + part[k + 1]];
          xs.push(x);
          ys.push(y);
        }
      if (c === "M" && !i) [x0, y0] = [x, y];
      xs.push(x);
      ys.push(y);
    }
  }
  const [l, t] = [Math.min(...xs), Math.min(...ys)];
  return xs.length ? { x: l, y: t, w: Math.max(...xs) - l, h: Math.max(...ys) - t } : { x: 0, y: 0, w: 0, h: 0 };
}

export function boxOf(s: SceneShape, shapes: SceneShape[], d = s.d): Box {
  const [x, y] = [s.x ?? 0, s.y ?? 0];
  if (s.t === "circle") return { x: x - (s.r ?? 0), y: y - (s.r ?? 0), w: 2 * (s.r ?? 0), h: 2 * (s.r ?? 0) };
  if (s.t === "ellipse") return { x: x - (s.w ?? 0) / 2, y: y - (s.h ?? 0) / 2, w: s.w ?? 0, h: s.h ?? 0 };
  if (s.t === "text") {
    const size = s.size ?? 40;
    const w = (s.text?.length ?? 0) * size * 0.56;
    return { x: x - w / 2, y: y - size / 2, w, h: size };
  }
  if (s.t === "path") return pathBox(d ?? "");
  if (s.t === "group" && !(s.w && s.h)) {
    const inside = shapes.filter((c) => c.in === s.id).map((c) => boxOf(c, shapes));
    if (!inside.length) return { x: 0, y: 0, w: 0, h: 0 };
    const [l, t] = [Math.min(...inside.map((b) => b.x)), Math.min(...inside.map((b) => b.y))];
    return { x: l, y: t, w: Math.max(...inside.map((b) => b.x + b.w)) - l, h: Math.max(...inside.map((b) => b.y + b.h)) - t };
  }
  return { x, y, w: s.w ?? 0, h: s.h ?? 0 };
}

/** Ponto em volta do qual a forma gira e cresce: o que ela diz, ou o centro. */
export function pivot(s: SceneShape, shapes: SceneShape[]): [number, number] {
  const b = s.ox === undefined || s.oy === undefined ? boxOf(s, shapes) : undefined;
  return [s.ox ?? b!.x + b!.w / 2, s.oy ?? b!.y + b!.h / 2];
}

/* ---------- Conferência, sem IA ---------- */

type Matrix = [number, number, number, number, number, number];
const times = (m: Matrix, n: Matrix): Matrix => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const apply = (m: Matrix, x: number, y: number) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

/** Onde a forma cai na tela, em `f`, com o quanto se vê dela (0 a 1). */
export function onScreen(s: SceneShape, shapes: SceneShape[], f: Frame): Box & { op: number } {
  let op = 1;
  let m: Matrix = [1, 0, 0, 1, 0, 0];
  for (let c: SceneShape | undefined = s; c; c = shapes.find((g) => g.id === c!.in)) {
    const p = f.poses[c.id];
    const [ox, oy] = pivot(c, shapes);
    const a = (p.rot * Math.PI) / 180;
    op *= p.op;
    m = times(times(times([1, 0, 0, 1, p.x + ox, p.y + oy], [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]), times([p.sx, 0, 0, p.sy, 0, 0], [1, 0, 0, 1, -ox, -oy])), m);
  }
  const root = rootOf(s, shapes);
  if (!root.fixed) m = times([f.cam.k, 0, 0, f.cam.k, STAGE.w / 2 - f.cam.x * f.cam.k, STAGE.h / 2 - f.cam.y * f.cam.k], m);
  const b = boxOf(s, shapes, f.poses[s.id].d);
  const pts = [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].map(([x, y]) => apply(m, x, y));
  const [l, t] = [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1]))];
  return { x: l, y: t, w: Math.max(...pts.map((p) => p[0])) - l, h: Math.max(...pts.map((p) => p[1])) - t, op };
}
export const rootOf = (s: SceneShape, shapes: SceneShape[]): SceneShape => {
  const up = s.in ? shapes.find((g) => g.id === s.in) : undefined;
  return up ? rootOf(up, shapes) : s;
};

/** Sinais de movimento de máquina que dá para contar. Não são defeito certo: quem revisa olha os quadros e decide. */
export function sceneHints(scene: Scene): string[] {
  const out: string[] = [];
  const moves = (q: ScenePose) => [q.x, q.y, q.sx, q.sy, q.rot, q.d].some((v) => v !== undefined);
  scene.steps.slice(1).forEach((step) => {
    const all = Object.values(step.set).filter(moves);
    if (all.length > 3 && all.every((q) => q.at === undefined && q.len === undefined)) out.push(`Em "${step.label}", tudo começa e acaba no mesmo instante.`);
  });
  const curves = scene.steps.slice(1).flatMap((s) => [s.ease ?? "suave", ...Object.values(s.set).filter(moves).map((q) => q.ease ?? s.ease ?? "suave")]);
  if (curves.length > 4 && new Set(curves).size === 1) out.push("A cena inteira usa a mesma curva.");
  return out;
}

/** Defeitos que dá para achar contando: o que voltou aqui vai para o designer corrigir. */
export function sceneFlaws(scene: Scene): string[] {
  const out: string[] = [];
  const ids = new Set(scene.shapes.map((s) => s.id));
  const frames = scene.steps.map((_, i) => frameAt(scene, i + 1));
  scene.steps.forEach((step, i) => {
    for (const [id, q] of Object.entries(step.set)) {
      if (!ids.has(id)) out.push(`O passo "${step.label}" mexe em "${id}", que não existe em shapes.`);
      const s = scene.shapes.find((x) => x.id === id);
      if (s && q.d && s.d && !sameForm(s.d, q.d)) out.push(`Em "${step.label}", o "d" de "${id}" tem comandos diferentes do desenho original: use os mesmos comandos, na mesma ordem, só com outros números.`);
    }
    if (i && JSON.stringify(frames[i]) === JSON.stringify(frames[i - 1]) && !Object.values(step.set).some((q) => q.via?.length)) out.push(`Nada muda no passo "${step.label}".`);
  });
  const leaves = scene.shapes.filter((s) => s.t !== "group");
  const between = scene.steps.slice(1).flatMap((_, i) => [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map((u) => frameAt(scene, i + 1 + u)));
  for (const s of leaves) {
    const seen = frames.map((f) => onScreen(s, scene.shapes, f));
    const inView = (b: Box & { op: number }) => b.op > 0.02 && b.x < STAGE.w && b.y < STAGE.h && b.x + b.w > 0 && b.y + b.h > 0;
    // O que só passa no meio de um passo (tremor, faísca) também aparece.
    if (!seen.some(inView) && !between.some((f) => inView(onScreen(s, scene.shapes, f)))) out.push(`"${s.id}" nunca aparece na tela em nenhum passo.`);
    if (s.t === "text") {
      const i = seen.findIndex((b, k) => b.op > 0.5 && (frames[k].cam.k === 1 || rootOf(s, scene.shapes).fixed) && (b.x < -4 || b.y < -4 || b.x + b.w > STAGE.w + 4 || b.y + b.h > STAGE.h + 4) && b.x < STAGE.w && b.x + b.w > 0);
      if (i >= 0) out.push(`O texto "${s.text}" sai cortado na borda no passo "${scene.steps[i].label}".`);
    }
  }
  // Uma cena parada no começo: sem nada à vista, o primeiro passo é uma tela vazia.
  if (!leaves.some((s) => onScreen(s, scene.shapes, frames[0]).op > 0.02)) out.push("O primeiro passo está vazio.");
  return out;
}
