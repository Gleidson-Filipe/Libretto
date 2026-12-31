import type { PointerEvent as RPointerEvent } from "react";
import type { Crop } from "./deck";

/** Pontos de puxar: -1 mexe na borda de cima ou da esquerda, 1 na de baixo ou da direita. */
const grips = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]] as const;
const LEAST = 0.08;
const keep = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Moldura sobre a imagem inteira: puxar as bordas recorta, arrastar por dentro escolhe a parte. */
export function CropBox({ value: v, onChange }: { value: Crop; onChange: (c: Crop) => void }) {
  const grab = (e: RPointerEvent, sx: number, sy: number) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const area = (e.currentTarget as HTMLElement).closest(".pv-crop")!.getBoundingClientRect();
    const [x0, y0] = [e.clientX, e.clientY];
    const move = (ev: PointerEvent) => {
      const [dx, dy] = [(ev.clientX - x0) / area.width, (ev.clientY - y0) / area.height];
      if (!sx && !sy) return onChange({ ...v, x: keep(v.x + dx, 0, 1 - v.w), y: keep(v.y + dy, 0, 1 - v.h) });
      const side = (s: number, a: number, len: number, d: number): [number, number] => {
        const start = s < 0 ? keep(a + d, 0, a + len - LEAST) : a;
        const end = s > 0 ? keep(a + len + d, a + LEAST, 1) : a + len;
        return [start, end - start];
      };
      const [x, w] = side(sx, v.x, v.w, dx);
      const [y, h] = side(sy, v.y, v.h, dy);
      onChange({ ...v, x, y, w, h });
    };
    const ends = ["pointerup", "pointercancel"] as const;
    const stop = () => {
      window.removeEventListener("pointermove", move);
      ends.forEach((n) => window.removeEventListener(n, stop));
    };
    window.addEventListener("pointermove", move);
    ends.forEach((n) => window.addEventListener(n, stop));
  };
  const pct = (n: number) => `${n * 100}%`;
  const at = { left: pct(v.x), top: pct(v.y), width: pct(v.w), height: pct(v.h) };
  return (
    <div className="pv-crop">
      <div className="shade"><i style={at} /></div>
      <div className="frame" style={at} onPointerDown={(e) => grab(e, 0, 0)}>
        {grips.map(([sx, sy]) => (
          <span key={`${sx}${sy}`} className={sx && sy ? "grip" : "grip side"} style={{ left: pct((sx + 1) / 2), top: pct((sy + 1) / 2), cursor: !sx ? "ns-resize" : !sy ? "ew-resize" : sx === sy ? "nwse-resize" : "nesw-resize" }} onPointerDown={(e) => grab(e, sx, sy)} />
        ))}
      </div>
    </div>
  );
}
