import type { Mark } from "./marks";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { CardBody } from "./cards";
import { CardShape } from "./CardShape";
import { canShape, formOf, lookClass, within, lookVars, paint, samePair, place, stepsOf, widthOf, type Card, type Crop, type DeckChapter, type Rect, type Size, type Words } from "./deck";
import { dashOf, dents, forms, lineRun } from "./shapes";

/** Mede os cartões de verdade: a disposição usa o tamanho real, com qualquer texto e qualquer fonte. */
export function useLayout(ch: DeckChapter) {
  const [sizes, setSizes] = useState<Record<string, Size>>({});
  const seen = useRef(new Map<string, HTMLElement>());
  const ro = useRef<ResizeObserver | null>(null);
  ro.current ??= new ResizeObserver((entries) => {
    setSizes((old) => {
      let next = old;
      for (const e of entries) {
        const el = e.target as HTMLElement;
        const id = el.dataset.card!;
        const s = { w: el.offsetWidth, h: el.offsetHeight };
        if (s.w && (old[id]?.w !== s.w || old[id]?.h !== s.h)) next = { ...next, [id]: s };
      }
      return next;
    });
  });
  const refs = useRef(new Map<string, (el: HTMLElement | null) => void>());
  const measure = useCallback((id: string) => {
    let fn = refs.current.get(id);
    if (!fn) {
      fn = (el) => {
        const old = seen.current.get(id);
        if (old) ro.current?.unobserve(old);
        seen.current.delete(id);
        if (el) {
          seen.current.set(id, el);
          ro.current?.observe(el);
        }
      };
      refs.current.set(id, fn);
    }
    return fn;
  }, []);
  // Cartão novo é medido antes de a tela ser pintada: esperar o observador escondia todos por um instante, e a tela piscava.
  useLayoutEffect(() => {
    const fresh = ch.cards.flatMap((c) => {
      const el = sizes[c.id] ? undefined : seen.current.get(c.id);
      return el?.offsetWidth ? [[c.id, { w: el.offsetWidth, h: el.offsetHeight }] as const] : [];
    });
    if (fresh.length) setSizes((old) => ({ ...old, ...Object.fromEntries(fresh) }));
  }, [ch.cards, sizes]);
  const ready = ch.cards.every((c) => sizes[c.id]);
  const placed = useMemo(() => place(ch, sizes), [ch, sizes]);
  return { ...placed, ready, measure };
}

type Props = {
  ch: DeckChapter;
  n: number;
  words: Words;
  layout: ReturnType<typeof useLayout>;
  step: number;
  sceneStep: number;
  onSceneStep: (s: number) => void;
  /** Gravando: só aparece o que já foi revelado, com a etapa atual em foco. */
  presenting?: boolean;
  /** Mostra em cada cartão o número da etapa em que ele aparece. */
  order?: boolean;
  selected?: string | null;
  editing?: string | null;
  linking?: string | null;
  /** Vários selecionados; `shift` = os cartões que andam juntos no arraste, e quanto. */
  many?: string[];
  shift?: { ids: string[]; dx: number; dy: number } | null;
  copies?: { card: Card; rect: Rect }[];
  /** Cartão sendo arrastado ou esticado agora. */
  moving?: { id: string; rect: Partial<Rect> } | null;
  onCardDown?: (e: RPointerEvent, c: Card) => void;
  onEdit?: (id: string) => void;
  /** O texto perdeu o foco para fora do cartão. */
  onEditEnd?: (id: string) => void;
  onChange?: (id: string, patch: Partial<Card>) => void;
  onResize?: (e: RPointerEvent, c: Card) => void;
  /** Linha selecionada, e o clique nela. */
  picked?: { a: string; b: string } | null;
  onEdge?: (e: RPointerEvent, l: { a: string; b: string }) => void;
  /** Imagem sendo recortada. */
  cropping?: { id: string; crop: Crop } | null;
  onCrop?: (r: Crop) => void;
  onCropStart?: (id: string) => void;
  /** Pôr ou tirar a imagem de dentro de um mockup. */
  onPicture?: (c: Card) => void;
  onReveal?: (c: Card, kind: "imagem" | "video") => void;
  mark?: Mark | null;
  onMark?: (m: Mark) => void;
};

export function World({ ch, n, words, layout, step, sceneStep, onSceneStep, presenting, order, many, shift, copies, selected, editing, linking, moving, onCardDown, onEdit, onEditEnd, onChange, onResize, picked, onEdge, cropping, onCrop, onCropStart, onPicture, onReveal, mark, onMark }: Props) {
  // Ao abrir a edição, o cursor já entra no texto, com ele marcado: é só digitar.
  useEffect(() => {
    if (!editing || !layout.ready) return; // cartão novo ainda sem medida está escondido e não recebe o cursor
    const t = setTimeout(() => {
      const texts = [...document.querySelectorAll<HTMLElement>(`[data-card="${editing}"] [contenteditable]`)];
      const el = texts.find((t) => t.textContent) ?? texts[0];
      if (!el || el.closest("[data-card]")!.contains(document.activeElement)) return;
      el.focus();
      document.getSelection()?.selectAllChildren(el);
    });
    return () => clearTimeout(t);
  }, [editing, layout.ready]);
  const groups = stepsOf(ch);
  const stepOf = new Map(groups.flatMap((g, i) => g.map((c) => [c.id, i + 1] as const)));
  const rectOf = (id: string): Rect => {
    const r = layout.rects[id];
    if (shift?.ids.includes(id)) return { ...r, x: r.x + shift.dx, y: r.y + shift.dy };
    return { ...r, ...(moving?.id === id ? moving.rect : {}) };
  };
  const dent = (id: string) => {
    const card = ch.cards.find((c) => c.id === id)!;
    const form = formOf(card);
    const r = rectOf(id);
    return form && r.w && r.h ? dents(form, r.w, r.h, card.look?.corner) : undefined;
  };
  // A seção entra com o primeiro cartão dela e só sai de foco depois do último.
  const lastOf = new Map<string, number>();
  for (const s of ch.cards) {
    if (s.kind !== "secao" || !layout.rects[s.id]) continue;
    const inside = ch.cards.flatMap((c) => (c !== s && within(layout.rects[s.id], layout.rects[c.id]) ? (stepOf.get(c.id) ?? []) : []));
    stepOf.set(s.id, Math.min(...inside, groups.length || 1));
    lastOf.set(s.id, inside.length ? Math.max(...inside) : Infinity);
  }
  /** Pontas das linhas de cada cartão: ficam inteiras em cima da borda dele, e atrás dos cartões que o cobrem. */
  const ends = new Map<string, ReactNode[]>();
  /** Só a cena da etapa atual anda: a que já passou fica no fim, e a próxima espera no começo. */
  const sceneOf = (id: string) => {
    const s = stepOf.get(id) ?? 0;
    return s === step ? sceneStep : s < step ? 999 : 1;
  };
  const hidden = (id: string) => presenting && (stepOf.get(id) ?? 0) > step;
  return (
    <>
      <svg className="pv-links" aria-hidden="true">
        {layout.edges.map((e, i) => {
          if (presenting && (hidden(e.a) || hidden(e.b))) return null;
          const { d, p, q, dir } = curve(rectOf(e.a), rectOf(e.b), e.look?.route, dent(e.a), dent(e.b));
          const on = presenting && stepOf.get(e.b) === step; // editando, a linha fica sempre na cor dela
          const tint = paint(e.look?.color)?.css;
          const size = e.look?.size ?? 2;
          const dot = Math.max(5, size * 1.6);
          const end = (id: string, at: number[]) => {
            const list = ends.get(id) ?? [];
            list.push(<circle key={`${i}-${at}`} className={on ? "on" : undefined} cx={at[0]} cy={at[1]} r={dot} style={{ fill: on ? undefined : tint }} />);
            ends.set(id, list);
          };
          end(e.a, p);
          if (!e.look?.arrow) end(e.b, q);
          const run = lineRun(dashOf(e.look?.dash), size);
          const flow = e.look?.flow;
          const moving = flow && { animation: `${run.lap ? "pv-run" : "pv-spark"} ${run.lap ? run.lap / (24 + size * 6) : 2.4}s linear infinite ${flow === "volta" ? "reverse" : ""}`, "--lap": run.lap };
          const tip = 9 + size * 2.4;
          // Para onde a ponta olha: a reta segue a própria inclinação; as outras chegam de frente no cartão.
          const turn = e.look?.route === "reta" ? Math.atan2(q[1] - p[1], q[0] - p[0]) : dir === "x" ? (q[0] < p[0] ? Math.PI : 0) : q[1] < p[1] ? -Math.PI / 2 : Math.PI / 2;
          const [ux, uy] = [Math.cos(turn), Math.sin(turn)];
          const [bx, by] = [q[0] - ux * tip, q[1] - uy * tip];
          return (
            <g key={`${e.a}-${e.b}-${i}`} className={[on && "on", picked && samePair(picked, e) && "picked"].filter(Boolean).join(" ")}>
              {onEdge && <path className="hit" data-edge={`${e.a}|${e.b}`} d={d} onPointerDown={(ev) => onEdge(ev, e)} />}
              <path d={d} style={{ stroke: tint, strokeWidth: size, ...run.css, ...(run.lap ? moving : {}) } as CSSProperties} />
              {/* Linha contínua não mostra que anda: corre um trecho aceso por cima dela. */}
              {moving && !run.lap && <path className="spark" d={d} pathLength={100} style={{ strokeWidth: size + 1.5, stroke: tint || on ? "var(--c-loose)" : undefined, ...moving } as CSSProperties} />}
              {e.look?.arrow && <polygon points={`${q[0]},${q[1]} ${bx - uy * tip * 0.6},${by + ux * tip * 0.6} ${bx + uy * tip * 0.6},${by - ux * tip * 0.6}`} style={{ fill: tint }} />}
            </g>
          );
        })}
      </svg>
      {ch.cards.map((c) => {
        if (presenting && c.kind === "anotacao") return null;
        const r = rectOf(c.id);
        const s = stepOf.get(c.id);
        const cls = ["pv-card", `k-${c.kind}`, s !== undefined && s <= step && (lastOf.get(c.id) ?? s) >= step && "now", hidden(c.id) && "off", presenting && s !== undefined && (lastOf.get(c.id) ?? s) < step && "past", (selected === c.id || many?.includes(c.id)) && "sel", linking === c.id && "link", editing === c.id && "edit", cropping?.id === c.id && "cropping", lookClass(c)];
        const w = moving?.id === c.id && moving.rect.w ? moving.rect.w : widthOf(c);
        return (
          <Fragment key={c.id}>
          <div
            ref={layout.measure(c.id)}
            data-card={c.id}
            className={cls.filter(Boolean).join(" ")}
            style={{ ...lookVars(c), ...formVars(c), left: r.x, top: r.y, width: c.kind === "solto" && !c.w && !(moving?.id === c.id && moving.rect.w) ? "max-content" : w, maxWidth: c.kind === "solto" && !c.w && moving?.id !== c.id ? w : undefined, zIndex: cropping?.id === c.id ? undefined : c.kind === "secao" ? (c.z ?? 0) - 1000 : c.z, visibility: layout.ready ? undefined : "hidden" } as CSSProperties}
            onPointerDown={onCardDown && ((e) => onCardDown(e, c))}
            onBlur={editing === c.id ? (e) => {
              const card = e.currentTarget;
              setTimeout(() => document.hasFocus() && !card.contains(document.activeElement) && onEditEnd?.(c.id));
            } : undefined}
            onDoubleClick={onEdit && (() => onEdit(c.id))}
          >
            <CardShape card={c} w={r.w} h={r.h} />
            <CardBody card={moving?.id === c.id && moving.rect.h ? { ...c, h: moving.rect.h } : c} n={n} words={words} editing={editing === c.id} onPicture={onPicture && (() => onPicture(c))} onReveal={onReveal && ((kind) => onReveal(c, kind))} mark={mark?.card === c.id ? mark : undefined} onMark={onMark} onChange={(p) => onChange?.(c.id, p)} sceneStep={sceneOf(c.id)} onSceneStep={onSceneStep} live={presenting}
              draft={cropping?.id === c.id ? cropping.crop : undefined} onCrop={onCrop} onCropStart={c.kind === "imagem" && onCropStart ? () => onCropStart(c.id) : undefined} />
            {order && !presenting && s !== undefined && !c.with && c.kind !== "secao" && <span className="ap-badge">{s}</span>}
            {selected === c.id && c.kind !== "desenho" && cropping?.id !== c.id && <span className="pv-resize" onPointerDown={(e) => onResize?.(e, c)} />}
          </div>
          {ends.has(c.id) && <svg className="pv-links" style={{ zIndex: c.kind === "secao" ? undefined : c.z }} aria-hidden="true">{ends.get(c.id)}</svg>}
          </Fragment>
        );
      })}
      {/* Alt + arrastar: a cópia segue o mouse. */}
      {copies?.map(({ card: c, rect: r }) => (
        <div key={`copia-${c.id}`} className={`pv-card pv-copy k-${c.kind} sel ${lookClass(c)}`} style={{ ...lookVars(c), ...formVars(c), left: r.x, top: r.y, width: r.w } as CSSProperties}>
          <CardShape card={c} w={r.w} h={r.h} />
          <CardBody card={c} n={n} words={words} editing={false} onChange={() => {}} sceneStep={sceneStep} />
        </div>
      ))}
    </>
  );
}

/** Faixas e proporção do formato, para o texto cair na parte de dentro. */
function formVars(c: Card) {
  const form = canShape(c.kind) && formOf(c);
  if (!form) return {};
  const [t, r, b, l] = forms[form].inner;
  return { "--rows": `${t}fr ${100 - t - b}fr ${b}fr`, "--cols": `${l}fr ${100 - r - l}fr ${r}fr`, "--ratio": forms[form].ratio ?? "auto" };
}

type Dents = { l: number; r: number; t: number; b: number };
const flush: Dents = { l: 0, r: 0, t: 0, b: 0 };

/** Pontas quase alinhadas ficam na mesma altura: o desvio de poucos pontos parecia linha torta. */
const level = (a: number, b: number) => (Math.abs(a - b) <= 14 ? [(a + b) / 2, (a + b) / 2] : [a, b]);

/** Linha entre as bordas que se olham: curva, reta ou em degraus. */
export function curve(a: Rect, b: Rect, route?: "reta" | "degraus", da: Dents = flush, db: Dents = flush) {
  const ca = [a.x + a.w / 2, a.y + a.h / 2];
  const cb = [b.x + b.w / 2, b.y + b.h / 2];
  const gapX = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w));
  const gapY = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
  // Havendo corredor entre as colunas, a linha passa por ele, e não por trás dos cartões.
  if (gapX >= gapY || gapX >= 40) {
    const right = cb[0] >= ca[0];
    const [ya, yb] = level(ca[1], cb[1]);
    const p = [right ? a.x + a.w - da.r : a.x + da.l, ya];
    const q = [right ? b.x + db.l : b.x + b.w - db.r, yb];
    const m = (p[0] + q[0]) / 2;
    return { p, q, dir: "x" as const, d: route === "reta" ? `M${p} L${q}` : route === "degraus" ? `M${p} L${m} ${p[1]} L${m} ${q[1]} L${q}` : `M${p} C${m} ${p[1]} ${m} ${q[1]} ${q}` };
  }
  const down = cb[1] >= ca[1];
  const [xa, xb] = level(ca[0], cb[0]);
  const p = [xa, down ? a.y + a.h - da.b : a.y + da.t];
  const q = [xb, down ? b.y + db.t : b.y + b.h - db.b];
  const m = (p[1] + q[1]) / 2;
  return { p, q, dir: "y" as const, d: route === "reta" ? `M${p} L${q}` : route === "degraus" ? `M${p} L${p[0]} ${m} L${q[0]} ${m} L${q}` : `M${p} C${p[0]} ${m} ${q[0]} ${m} ${q}` };
}

/** Tamanho atual de um elemento. Editar e apresentar têm canvas diferentes: a medida segue o que está na tela. */
export function useBox<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [el, setEl] = useState<T | null>(null);
  const [box, setBox] = useState<Size>({ w: 0, h: 0 });
  useLayoutEffect(() => setEl(ref.current));
  useLayoutEffect(() => {
    if (!el) return;
    const read = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    read();
    const o = new ResizeObserver(read);
    o.observe(el);
    return () => o.disconnect();
  }, [el]);
  return { ref, box };
}

export type Cam = { x: number; y: number; k: number };

/** Limite do canvas: os cartões nunca ficam a mais de meia tela da borda. */
export function leash(c: Cam, r: Rect, box: Size): Cam {
  const hold = (v: number, start: number, len: number, size: number) => Math.min(size * 1.5 - start * c.k, Math.max(-size * 0.5 - (start + len) * c.k, v));
  return { k: c.k, x: hold(c.x, r.x, r.w, box.w), y: hold(c.y, r.y, r.h, box.h) };
}

/** Enquadra `r` dentro da área, com respiro e os painéis descontados. */
export function frame(r: Rect, box: Size, inset: { l: number; r: number; t: number; b: number }, max: number): Cam {
  const w = Math.max(100, box.w - inset.l - inset.r);
  const h = Math.max(100, box.h - inset.t - inset.b);
  const k = Math.min(max, w / Math.max(1, r.w), h / Math.max(1, r.h));
  return { k, x: inset.l + (w - r.w * k) / 2 - r.x * k, y: inset.t + (h - r.h * k) / 2 - r.y * k };
}
