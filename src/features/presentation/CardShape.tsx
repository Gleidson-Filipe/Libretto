import { useId } from "react";
import { brandOf } from "./brands";
import { backOf, cornerStart, formOf, paint, sizes, type Card } from "./deck";
import { dashOf, dashRun, forms, outline, rounded, type DashId, type FormId } from "./shapes";

const list = (pts: [number, number][], unit = "") => pts.map((p) => p.map((v) => `${v.toFixed(1)}${unit}`).join(unit ? " " : ",")).join(unit ? ", " : " ");

/** Traço que acompanha um contorno fechado. */
function Edge({ pts, w, h, size, color, dash }: { pts: [number, number][]; w: number; h: number; size: number; color: string; dash?: DashId }) {
  const mask = useId();
  const length = pts.reduce((n, p, i) => n + Math.hypot(p[0] - pts[(i + 1) % pts.length][0], p[1] - pts[(i + 1) % pts.length][1]), 0);
  const points = list(pts);
  return (
    <svg width={w} height={h}>
      {/* Dupla: o miolo do traço fica vazado. */}
      {dash === "dupla" && (
        <mask id={mask} maskUnits="userSpaceOnUse" x={-size} y={-size} width={w + size * 2} height={h + size * 2}>
          <polygon points={points} style={{ stroke: "#fff", strokeWidth: size }} />
          <polygon points={points} style={{ stroke: "#000", strokeWidth: size / 3 }} />
        </mask>
      )}
      <polygon points={points} mask={dash === "dupla" ? `url(#${mask})` : undefined} style={{ stroke: color, strokeWidth: size, ...dashRun(dash, size, length) }} />
    </svg>
  );
}

/** O formato atrás do texto: fundo recortado no contorno e a borda seguindo por cima dele. No cartão comum, só a borda tracejada. */
export function CardShape({ card: c, w, h }: { card: Card; w: number; h: number }) {
  const form = formOf(c);
  const l = c.look;
  if (!l || !w || !h) return null;
  const drawn = c.kind === "forma";
  const own = "var(--l-color, var(--c-accent))";
  const line = drawn ? { size: l.fill ? 0 : (l.size ?? sizes.forma.start), color: own } : { size: l.border?.size ?? 0, color: paint(l.border?.color)?.css ?? "var(--c-accent)", dash: dashOf(l.border?.dash) };
  if (!form) {
    if (drawn || !line.size || !line.dash || line.dash === "dupla") return null;
    const half = line.size / 2;
    const r = Math.max(0, Math.min(l.corner ?? cornerStart(c), w / 2, h / 2) - half);
    const pts = rounded(w - line.size, h - line.size, [r, r, r, r]).map(([x, y]) => [x + half, y + half] as [number, number]);
    return <div className="pv-frame line" aria-hidden="true"><Edge pts={pts} w={w} h={h} {...line} /></div>;
  }
  const pts = outline(form, w, h, l.corner);
  const fill = drawn ? (l.fill ? own : undefined) : c.kind === "solto" ? backOf(c)?.css : l.color === "nenhum" ? undefined : c.kind === "icone" ? `var(--l-color, ${brandOf(c.icon)?.css ?? "var(--c-card)"})` : c.kind === "frase" ? "var(--c-inv)" : "var(--c-card)";
  return (
    <div className={fill && !drawn && c.kind !== "solto" && !l.flat ? "pv-frame shade" : "pv-frame"} aria-hidden="true">
      {fill && <div style={{ background: fill, clipPath: `polygon(${list(pts, "px")})` }} />}
      {line.size > 0 && <Edge pts={pts} w={w} h={h} {...line} />}
    </div>
  );
}

/** Miniatura do formato, no botão. */
export function ShapeMark({ form }: { form: FormId }) {
  const w = Math.min(20, 16 * (forms[form].ratio ?? 1.25));
  return <svg className="mark" width={w} height={16} aria-hidden="true"><polygon points={list(outline(form, w, 16))} /></svg>;
}
