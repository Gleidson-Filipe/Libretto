import { formOf, paint, sizes, type Card } from "./deck";
import { forms, outline, type FormId } from "./shapes";

const list = (pts: [number, number][], unit = "") => pts.map((p) => p.map((v) => `${v.toFixed(1)}${unit}`).join(unit ? " " : ",")).join(unit ? ", " : " ");

/** O formato atrás do texto: fundo recortado no contorno e a borda seguindo por cima dele. */
export function CardShape({ card: c, w, h }: { card: Card; w: number; h: number }) {
  const form = formOf(c);
  if (!form || !w || !h) return null;
  const l = c.look!;
  const pts = outline(form, w, h);
  const drawn = c.kind === "forma";
  const own = "var(--l-color, var(--c-accent))";
  const fill = drawn ? (l.fill ? own : undefined) : c.kind === "solto" || l.color === "nenhum" ? undefined : c.kind === "frase" ? "var(--c-inv)" : "var(--c-card)";
  const line = drawn ? { size: l.fill ? 0 : (l.size ?? sizes.forma.start), color: own, dash: false } : { size: l.border?.size ?? 0, color: paint(l.border?.color)?.css ?? "var(--c-accent)", dash: !!l.border?.dash };
  return (
    <div className={fill && !drawn && !l.flat ? "pv-frame shade" : "pv-frame"} aria-hidden="true">
      {fill && <div style={{ background: fill, clipPath: `polygon(${list(pts, "px")})` }} />}
      {line.size > 0 && (
        <svg width={w} height={h}>
          <polygon points={list(pts)} style={{ stroke: line.color, strokeWidth: line.size, strokeDasharray: line.dash ? `${line.size * 2 + 3} ${line.size * 1.5 + 4}` : undefined }} />
        </svg>
      )}
    </div>
  );
}

/** Miniatura do formato, no botão. */
export function ShapeMark({ form }: { form: FormId }) {
  const w = Math.min(20, 16 * (forms[form].ratio ?? 1.25));
  return <svg className="mark" width={w} height={16} aria-hidden="true"><polygon points={list(outline(form, w, 16))} /></svg>;
}
