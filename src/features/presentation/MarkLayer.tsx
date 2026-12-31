import { useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { X } from "lucide-react";
import { AskField } from "./AskField";
import type { Scene } from "./deck";
import { boxAt, clickPart, partName, partsInside, type Mark } from "./marks";
import { STAGE } from "./motion";

/** Por cima do palco, enquanto o criador marca: clique escolhe uma parte, arrastar circula. */
export function MarkLayer({ scene, mark, onMark }: { scene: Scene; mark: Mark; onMark: (m: Mark) => void }) {
  const [loop, setLoop] = useState<[number, number][] | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const from = useRef<[number, number] | null>(null);
  const spot = (e: RPointerEvent): [number, number] => {
    const r = svg.current!.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * STAGE.w), Math.round(((e.clientY - r.top) / r.height) * STAGE.h)];
  };
  /** A forma pintada sob o mouse, na cena deste cartão. */
  const partAt = (e: { clientX: number; clientY: number }) => {
    const stage = svg.current!.parentElement!;
    for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
      const g = stage.contains(el) && el.closest<SVGGElement>("[data-part]");
      if (g) return g.dataset.part!;
    }
    return null;
  };
  /** As partes que se veem dentro da caixa do traço: o que está escondido atrás de outra não entra. */
  const shownIn = (l: [number, number][]) => {
    const r = svg.current!.getBoundingClientRect();
    const [xs, ys] = [l.map((p) => p[0]), l.map((p) => p[1])];
    const [x, y] = [Math.min(...xs), Math.min(...ys)];
    const [w, h] = [Math.max(...xs) - x, Math.max(...ys) - y];
    const n = 28;
    const got = new Set<string>();
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n; j++) {
        const id = partAt({ clientX: r.left + ((x + (w * i) / n) / STAGE.w) * r.width, clientY: r.top + ((y + (h * j) / n) / STAGE.h) * r.height });
        if (id) got.add(id);
      }
    return got;
  };
  // O que o clique marcaria agora, para mostrar antes.
  const next = over && !loop ? clickPart(scene, mark.step, mark.parts, over).find((p) => !mark.parts.includes(p)) : undefined;
  const frame = (id: string, cls: string) => {
    const b = boxAt(scene, mark.step, id);
    return b && <rect key={`${cls}-${id}`} className={cls} x={Math.max(2, b.x - 3)} y={Math.max(2, b.y - 3)} width={Math.max(6, Math.min(STAGE.w - 2, b.x + b.w + 3) - Math.max(2, b.x - 3))} height={Math.max(6, Math.min(STAGE.h - 2, b.y + b.h + 3) - Math.max(2, b.y - 3))} rx={5} />;
  };
  const line = (l: [number, number][]) => l.map((p) => p.join(",")).join(" ");
  return (
    <svg
      ref={svg} className={mark.loops.length ? "pv-marks circled" : "pv-marks"} viewBox={`0 0 ${STAGE.w} ${STAGE.h}`} aria-label="Clique numa parte ou circule o que deve mudar"
      onDoubleClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        from.current = spot(e);
      }}
      onPointerMove={(e) => {
        const p = spot(e);
        const a = from.current;
        if (!a) return setOver(partAt(e));
        if (loop) setLoop([...loop, p]);
        else if (Math.hypot(p[0] - a[0], p[1] - a[1]) > 6) setLoop([a, p]);
      }}
      onPointerUp={(e) => {
        if (!from.current) return;
        from.current = null;
        if (loop) {
          const got = partsInside(scene, mark.step, loop, shownIn(loop));
          onMark({ ...mark, loops: [...mark.loops, loop], parts: [...new Set([...mark.parts, ...got])] });
          return setLoop(null);
        }
        const id = partAt(e);
        if (id) onMark({ ...mark, parts: clickPart(scene, mark.step, mark.parts, id) });
      }}
      onPointerCancel={() => { from.current = null; setLoop(null); }}
      onPointerLeave={() => setOver(null)}
    >
      <rect width={STAGE.w} height={STAGE.h} fill="transparent" />
      {next && frame(next, "maybe")}
      {mark.parts.map((id) => frame(id, "halo"))}
      {mark.parts.map((id) => frame(id, "part"))}
      {mark.loops.map((l, i) => <polygon key={i} className="loop" points={line(l)} />)}
      {loop && <polyline className="loop" points={line(loop)} />}
    </svg>
  );
}

/** Caixa do pedido, junto da cena: o que está marcado e o que deve mudar. */
export function MarkBox({ mark, busy, onMark, onSend, onCancel }: { mark: Mark; /** O designer ainda está em outro pedido. */ busy: boolean; onMark: (m: Mark) => void; onSend: (text: string) => void; onCancel: () => void }) {
  const [text, setText] = useState("");
  const some = mark.parts.length + mark.loops.length > 0;
  return (
    <>
      <div className="head">
        <span>{some ? `Marcado no passo ${mark.step}` : "Clique numa parte ou circule o que deve mudar"}</span>
        {some && <button type="button" onClick={() => onMark({ ...mark, parts: [], loops: [] })}>Limpar</button>}
        <button type="button" title="Sair sem pedir (Esc)" onClick={onCancel}>Cancelar</button>
      </div>
      {some && (
        <div className="parts">
          {mark.parts.map((p) => <button key={p} type="button" title="Tirar da marcação" onClick={() => onMark({ ...mark, parts: mark.parts.filter((x) => x !== p) })}>{partName(p)}<X size={11} /></button>)}
          {!mark.parts.length && <span>Área circulada</span>}
        </div>
      )}
      <AskField value={text} onChange={setText} onSend={() => onSend(text.trim())} off={busy || !some} placeholder={busy ? "O designer está terminando outro pedido…" : "O que deve mudar aqui?"} label="O que deve mudar na parte marcada" />
    </>
  );
}
