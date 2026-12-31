/** O que o criador marcou numa cena para o designer mudar: partes clicadas e traços à mão em volta. Sem IA. */
import type { Scene, SceneShape } from "./deck";
import { frameAt, onScreen, STAGE } from "./motion";

type Point = [number, number];
export type Mark = { /** Cartão da cena. */ card: string; /** Passo em que ele marcou. */ step: number; parts: string[]; /** Traços, em coordenadas do palco. */ loops: Point[][] };

const pathTo = (id: string, shapes: SceneShape[]): SceneShape[] => {
  const s = shapes.find((x) => x.id === id);
  return s ? [...(s.in ? pathTo(s.in, shapes) : []), s] : [];
};
export const boxAt = (scene: Scene, step: number, id: string) => {
  const s = scene.shapes.find((x) => x.id === id);
  return s && onScreen(s, scene.shapes, frameAt(scene, step));
};
/** Ocupa o palco quase todo: é o lugar, e não um objeto. */
const wide = (b: { w: number; h: number }) => b.w > STAGE.w * 0.9 && b.h > STAGE.h * 0.9;

/** Clique numa forma: marca o objeto inteiro; clicar de novo desce para a peça; na última, desmarca. */
export function clickPart(scene: Scene, step: number, parts: string[], leaf: string): string[] {
  const all = pathTo(leaf, scene.shapes);
  const way = all.filter((s, i) => i === all.length - 1 || !wide(boxAt(scene, step, s.id)!)).map((s) => s.id);
  const at = way.findIndex((id) => parts.includes(id));
  if (at < 0) return [...parts.filter((p) => !pathTo(p, scene.shapes).some((s) => s.id === way[0])), way[0]];
  const rest = parts.filter((p) => p !== way[at]);
  return at === way.length - 1 ? rest : [...rest, way[at + 1]];
}

const inside = ([x, y]: Point, loop: Point[]) => {
  let hit = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [[ax, ay], [bx, by]] = [loop[i], loop[j]];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
};

/** Partes que ficam quase todas dentro do traço (`shown` = as que se veem ali, sem outra por cima); o grupo entra no lugar delas quando está inteiro lá. */
export function partsInside(scene: Scene, step: number, loop: Point[], shown: Set<string>): string[] {
  const f = frameAt(scene, step);
  const leaves = scene.shapes.filter((s) => s.t !== "group").flatMap((s) => {
    const b = onScreen(s, scene.shapes, f);
    const [l, t] = [Math.max(0, b.x), Math.max(0, b.y)];
    const [r, d] = [Math.min(STAGE.w, b.x + b.w), Math.min(STAGE.h, b.y + b.h)];
    if (b.op < 0.05 || r < l || d < t || !shown.has(s.id)) return [];
    const grid = [0.1, 0.3, 0.5, 0.7, 0.9];
    const n = grid.flatMap((u) => grid.map((v): Point => [l + (r - l) * u, t + (d - t) * v])).filter((p) => inside(p, loop)).length;
    return [{ id: s.id, way: pathTo(s.id, scene.shapes).map((x) => x.id), in: n >= 15 }];
  });
  const got = new Set(leaves.filter((l) => l.in).map((l) => l.way.find((g) => leaves.every((o) => o.in || !o.way.includes(g))) ?? l.id));
  return [...got];
}

/** "porta-folha" → "porta folha": o nome que o designer deu, legível. */
export const partName = (id: string) => id.replace(/[-_]+/g, " ").replace(/([a-z])([A-Z0-9])/g, "$1 $2").toLowerCase();

const round = (b: { x: number; y: number; w: number; h: number }) => ({ x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h) });
const around = (l: Point[]) => {
  const [xs, ys] = [l.map((p) => p[0]), l.map((p) => p[1])];
  return round({ x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) });
};
/** A marca em texto, para a IA. */
export function markText(scene: Scene, m: Mark): string {
  const parts = m.parts.flatMap((id) => {
    const b = boxAt(scene, m.step, id);
    return b ? [{ id, naTela: round(b), pecas: scene.shapes.filter((s) => s.id !== id && pathTo(s.id, scene.shapes).some((g) => g.id === id)).map((s) => s.id) }] : [];
  });
  return `Ele marcou no passo ${m.step} ("${scene.steps[m.step - 1]?.label}"). Partes: ${JSON.stringify(parts)}. ${m.loops.length ? `Traços à mão em volta de: ${JSON.stringify(m.loops.map(around))} (px da tela nesse passo).` : ""}`;
}
