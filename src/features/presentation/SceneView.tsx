import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Media } from "./cardParts";
import { frameAt, lensOf, pivot, STAGE, STEP_TIME } from "./motion";
import type { Card, Scene, SceneShape } from "./deck";

/** Desenho de uma cena animada num ponto do tempo, e o ponto andando de um passo ao outro. */

const ways = { baixo: [0, 0, 0, 1], lado: [0, 0, 1, 0] } as const;

/** A cena parada no ponto `t` (1 = primeiro passo). */
export function SceneFrame({ scene, t, label }: { scene: Scene; t: number; label?: string }) {
  const uid = useId().replace(/:/g, "");
  const f = frameAt(scene, t);
  const kids = useMemo(() => {
    const ids = new Set(scene.shapes.map((s) => s.id));
    const by = new Map<string, SceneShape[]>();
    for (const s of scene.shapes) {
      const up = s.in && ids.has(s.in) ? s.in : "";
      by.set(up, [...(by.get(up) ?? []), s]);
    }
    return by;
  }, [scene]);
  const lens = lensOf(f);

  const draw = (s: SceneShape) => {
    const p = f.poses[s.id];
    if (p.op <= 0.002) return null;
    const [ox, oy] = pivot(s, scene.shapes);
    const gid = `${uid}-${s.id.replace(/[^\w-]/g, "_")}`;
    const fill = p.fill ?? ((s.t === "path" && p.stroke) || s.fill2 ? "none" : "var(--c-ink)");
    const paint = {
      fill: s.fill2 && p.fill ? `url(#${gid})` : fill,
      stroke: p.stroke, strokeWidth: p.stroke ? (s.sw ?? 2) : undefined, strokeLinecap: "round" as const, strokeLinejoin: "round" as const,
      // Traço que se desenha: o comprimento conta como 1, e o que falta fica no vão do tracejado.
      ...(p.draw < 1 ? { pathLength: 1, strokeDasharray: `${p.draw} 2`, strokeOpacity: p.draw > 0.002 ? 1 : 0 } : {}),
    };
    const grad = s.fill2 && p.fill && (
      s.way === "centro"
        ? <radialGradient id={gid}><stop stopColor={p.fill} /><stop offset="1" stopColor={s.fill2} /></radialGradient>
        : (() => {
            const [x1, y1, x2, y2] = ways[s.way ?? "baixo"];
            return <linearGradient id={gid} x1={x1} y1={y1} x2={x2} y2={y2}><stop stopColor={p.fill} /><stop offset="1" stopColor={s.fill2} /></linearGradient>;
          })()
    );
    const cut = s.t === "group" && !!s.w && !!s.h;
    return (
      <g
        key={s.id} data-part={s.id} opacity={p.op < 1 ? p.op : undefined} style={p.blur > 0.05 ? { filter: `blur(${p.blur.toFixed(2)}px)` } : undefined}
        transform={`translate(${(p.x + ox).toFixed(2)} ${(p.y + oy).toFixed(2)}) rotate(${p.rot.toFixed(2)}) scale(${p.sx.toFixed(4)} ${p.sy.toFixed(4)}) translate(${-ox} ${-oy})`}
      >
        {grad}
        {cut && <clipPath id={gid}><rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} /></clipPath>}
        {s.t === "group" && <g clipPath={cut ? `url(#${gid})` : undefined}>{(kids.get(s.id) ?? []).map(draw)}</g>}
        {s.t === "rect" && <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} {...paint} />}
        {s.t === "circle" && <circle cx={s.x} cy={s.y} r={s.r} {...paint} />}
        {s.t === "ellipse" && <ellipse cx={s.x} cy={s.y} rx={(s.w ?? 0) / 2} ry={(s.h ?? 0) / 2} {...paint} />}
        {s.t === "path" && <path d={p.d} {...paint} />}
        {s.t === "text" && <text x={s.x} y={s.y} fontSize={s.size ?? 40} fontWeight={700} textAnchor="middle" dominantBaseline="central" {...paint}>{s.text}</text>}
      </g>
    );
  };
  const roots = kids.get("") ?? [];
  // O que está preso à tela fica por cima de tudo e não acompanha a câmera.
  return (
    <svg className="pv-scene" viewBox={`0 0 ${STAGE.w} ${STAGE.h}`} role="img" aria-label={label}>
      <rect width={STAGE.w} height={STAGE.h} fill={scene.bg ?? "var(--c-row)"} />
      <g transform={lens}>{roots.filter((s) => !s.fixed).map(draw)}</g>
      {roots.filter((s) => s.fixed).map(draw)}
    </svg>
  );
}

/** Leva o ponto da cena até o passo pedido, no tempo de cada passo; sem saltar quando a tecla vem no meio. */
function usePlayhead(scene: Scene, target: number) {
  const [t, setT] = useState(target);
  const at = useRef(target);
  useEffect(() => {
    // Passo escolhido na miniatura, longe do atual: vai direto.
    if (Math.abs(target - at.current) > 1.999) {
      at.current = target;
      return setT(target);
    }
    let raf = 0;
    let before = 0;
    const tick = (now: number) => {
      const dt = before ? Math.min(0.05, (now - before) / 1000) : 1 / 60;
      before = now;
      const gap = target - at.current;
      const dir = Math.sign(gap);
      const step = scene.steps[dir > 0 ? Math.floor(at.current + 1e-6) : Math.ceil(at.current - 1e-6) - 1];
      // Tecla apertada antes de o passo acabar: o que falta corre mais depressa.
      const move = (dt / (step?.dur ?? STEP_TIME)) * Math.max(1, Math.abs(gap) * 1.8);
      at.current = Math.abs(gap) <= move ? target : at.current + dir * move;
      setT(at.current);
      if (at.current !== target) raf = requestAnimationFrame(tick);
    };
    if (at.current !== target) raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [scene, target]);
  return t;
}

/** A cena com o que ela revela no fim (`card.after`): palavra, imagem ou vídeo, num passo a mais. */
export function SceneView({ card, step, live, children }: { card: Card; step: number; live?: boolean; /** Camada por cima do palco. */ children?: ReactNode }) {
  const scene = card.scene!;
  const n = scene.steps.length;
  const t = usePlayhead(scene, Math.min(step, n + (card.after ? 1 : 0)));
  const show = Math.max(0, Math.min(1, t - n));
  const u = 1 - (1 - show) ** 3;
  const label = scene.steps[Math.min(step, n) - 1]?.label;
  return (
    <div className="pv-stage">
      <SceneFrame scene={scene} t={t} label={label} />
      {card.after && show > 0 && <Reveal card={card} live={live} style={{ opacity: Math.min(1, show * 2), "--in": u } as React.CSSProperties} />}
      {children}
    </div>
  );
}

export function Reveal({ card, live, style }: { card: Card; live?: boolean; style?: React.CSSProperties }) {
  const a = card.after!;
  const word = a.text?.trim() || "Sua palavra";
  // "4 hours of scroll": o número é a notícia, e vem grande, com a unidade dele.
  const [, big, rest] = word.match(/^((?:R\$|US\$|[$€£])?\s?\d[\d.,:]*\s?(?:%|[xh](?=\s)|\s\p{L}+(?=\s))?)\s+(.+)$/u) ?? [];
  const size = (text: string, most: number, room: number) => `${Math.min(most, room / Math.max(5, text.length)).toFixed(1)}cqw`;
  return (
    <div className={`pv-reveal ${a.kind}`} style={style}>
      {a.kind === "palavra"
        ? (
          <>
            {card.scene && <div className="behind"><SceneFrame scene={card.scene} t={card.scene.steps.length} /></div>}
            <span className="word">
              {big && <b style={{ fontSize: size(big, 30, 90) }}>{big}</b>}
              <span style={{ fontSize: size(rest ?? word, big ? 9 : 14, 128) }}>{(rest ?? word).split(/\s+/).map((w, i, all) => <i key={i} style={{ "--k": all.length > 1 ? i / (all.length - 1) : 0 } as React.CSSProperties}>{w}{" "}</i>)}</span>
            </span>
          </>
        )
        : card.media ? <Media id={card.media} kind={a.kind === "video" ? "video" : "image"} live={live} look={card.look} /> : <span className="none">Falta escolher {a.kind === "video" ? "o vídeo" : "a imagem"}</span>}
    </div>
  );
}
