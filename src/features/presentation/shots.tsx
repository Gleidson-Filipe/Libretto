import { renderToStaticMarkup } from "react-dom/server";
import type { Scene, Style } from "./deck";
import type { Mark } from "./marks";
import { boxAt } from "./marks";
import { STAGE } from "./motion";
import { SceneFrame } from "./SceneView";

/** Quadros da cena em imagem, para o designer ver o que desenhou e o que o criador marcou. */

const PINK = "#ff2bd6"; // a marca não pode se confundir com a cena

async function picture(scene: Scene, t: number, style: Style): Promise<HTMLImageElement> {
  const svg = renderToStaticMarkup(<SceneFrame scene={scene} t={t} />)
    .replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="${STAGE.w}" height="${STAGE.h}" font-family="Segoe UI, sans-serif" `)
    .replaceAll("var(--c-ink)", style.ink).replaceAll("var(--c-row)", style.card);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  return img;
}

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  [c.width, c.height] = [w, h];
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, w, h);
  return { c, g };
};
const png = (c: HTMLCanvasElement) => c.toDataURL("image/png").split(",")[1];

/** A cena inteira numa folha: cada passo parado e o meio do caminho até ele, com o número em cima. */
export async function sheet(scene: Scene, style: Style): Promise<string> {
  const times = scene.steps.flatMap((_, i) => (i ? [i + 0.35, i + 0.7, i + 1] : [1]));
  const [cols, w, h, top] = [3, 420, 235, 22];
  // O primeiro quadro fica sozinho na linha: cada linha seguinte é um passo.
  const { c, g } = canvas(cols * (w + 8) + 8, scene.steps.length * (h + top + 8) + 8);
  g.font = "600 14px sans-serif";
  for (const [i, t] of times.entries()) {
    const cell = i ? i + 2 : 0;
    const [x, y] = [8 + (cell % cols) * (w + 8), 8 + Math.floor(cell / cols) * (h + top + 8)];
    g.fillStyle = "#111111";
    const n = Math.ceil(t - 1e-6);
    g.fillText(t === n ? `passo ${n}: ${scene.steps[n - 1].label}`.slice(0, 52) : `indo para o passo ${n} (${Math.round((t % 1) * 100)}%)`, x, y + 15);
    g.drawImage(await picture(scene, t, style), x, y + top, w, h);
  }
  return png(c);
}

/** O passo marcado, com as partes contornadas e os traços do criador. */
export async function marked(scene: Scene, m: Mark, style: Style): Promise<string> {
  const k = 1.5;
  const { c, g } = canvas(STAGE.w * k, STAGE.h * k);
  g.drawImage(await picture(scene, m.step, style), 0, 0, c.width, c.height);
  g.strokeStyle = g.fillStyle = PINK;
  g.lineWidth = 3;
  g.font = "600 15px sans-serif";
  g.setLineDash([8, 5]);
  for (const id of m.parts) {
    const b = boxAt(scene, m.step, id);
    if (!b) continue;
    g.strokeRect(b.x * k, b.y * k, b.w * k, b.h * k);
    g.fillText(id, Math.max(4, b.x * k), Math.max(16, b.y * k - 5));
  }
  g.setLineDash([]);
  for (const l of m.loops) {
    g.beginPath();
    l.forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k)));
    g.closePath();
    g.stroke();
  }
  return png(c);
}
