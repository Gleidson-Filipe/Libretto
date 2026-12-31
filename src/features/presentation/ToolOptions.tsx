import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, Circle, CornerDownRight, Minus, MoveUpRight, PaintBucket, Plus, Slash, Spline, Square, Star } from "lucide-react";
import { ShapeMark } from "./CardShape";
import { ColorPick, Pick, type Try } from "./ColorPicker";
import { sizes, type Card, type Look } from "./deck";
import { dashIds, dashOf, dashRun, dashes, formIds, forms, hasCorners, isForm, lineIds, lineRun, type DashId, type FormId } from "./shapes";

/** Opções de cada ferramenta (as de texto ficam em TextOptions.tsx). As mesmas aparecem no item selecionado. Quem não está aqui não tem o que ajustar. */
export type OptionKind = "forma" | "desenho" | "linha" | "borracha" | "secao";
const kinds: OptionKind[] = ["forma", "desenho", "secao"];
export const optionsOf = (c: Card | undefined) => kinds.find((k) => k === c?.kind);

const SAVED = "libretto.presentationTools";
export type Looks = Partial<Record<OptionKind | "solto" | "texto", Look>>;
/** O último ajuste de cada ferramenta vale para os próximos itens, também em outra apresentação. */
export const readLooks = (): Looks => {
  try {
    return JSON.parse(localStorage.getItem(SAVED) ?? "{}") as Looks;
  } catch {
    return {};
  }
};
export const saveLooks = (l: Looks) => localStorage.setItem(SAVED, JSON.stringify(l));

/** A mesma mudança para escolher e para a prévia com o mouse em cima. */
export const both = (onChange: (patch: Look) => void, onTry: Try<Look> | undefined, patch: (v: string | undefined) => Look) => ({
  onPick: (v: string | undefined) => onChange(patch(v)),
  onTry: onTry && ((v: string | null | undefined) => onTry(v == null ? v : patch(v || undefined))),
});

export function ToolOptions({ kind, look = {}, onChange, onTry }: { kind: OptionKind; look?: Look; onChange: (patch: Look) => void; onTry?: Try<Look> }) {
  const key = (label: string, on: boolean, icon: React.ReactNode, patch: Look) => (
    <button key={label} type="button" title={label} aria-label={label} aria-pressed={on} onClick={() => onChange(patch)}
      // Formato e caminho da linha também mostram a prévia.
      {...("shape" in patch || "route" in patch ? { onPointerEnter: () => onTry?.(patch), onPointerLeave: () => onTry?.(undefined) } : {})}
    >{icon}</button>
  );
  const shape = look.shape ?? "ret";
  const filled = !!look.fill && shape !== "seta";
  return (
    <div className="pv-opts" role="group" aria-label="Opções" onMouseDown={(e) => e.preventDefault()}>
      {kind === "forma" && (
        <>
          {key("Retângulo", shape === "ret", <Square size={14} />, { shape: "ret" })}
          {key("Círculo", shape === "elipse", <Circle size={14} />, { shape: "elipse" })}
          {key("Seta", shape === "seta", <MoveUpRight size={14} />, { shape: "seta" })}
          <Forms
            label="Outros formatos e cantos" value={isForm(shape) ? shape : undefined} onChange={onChange} onTry={onTry}
            corner={shape === "ret" ? (look.corner ?? 18) : isForm(shape) && hasCorners(shape) ? (look.corner ?? 0) : null}
            patch={(id) => ({ shape: id, corner: undefined })}
          />
          <i />
          {shape !== "seta" && <>{key("Preencher com a cor", filled, <PaintBucket size={14} />, { fill: !filled })}<i /></>}
        </>
      )}
      {kind === "linha" && (
        <>
          {key("Curva", !look.route, <Spline size={14} />, { route: undefined })}
          {key("Reta", look.route === "reta", <Slash size={14} />, { route: "reta" })}
          {key("Em degraus", look.route === "degraus", <CornerDownRight size={14} />, { route: "degraus" })}
          <i />
          <LineStyle look={look} onChange={onChange} onTry={onTry} />
          {key("Seta na ponta", !!look.arrow, <ArrowRight size={14} />, { arrow: !look.arrow })}
          <i />
        </>
      )}
      {!(kind === "forma" && filled) && <Size {...sizes[kind]} name={kind === "borracha" ? "borracha" : kind === "secao" ? "contorno" : "traço"} value={look.size ?? sizes[kind].start} onChange={(size) => onChange({ size })} />}
      {kind !== "borracha" && (
        <>
          <i />
          <ColorPick label="Cor" value={look.color ?? ""} none={kind === "linha" ? "var(--c-line)" : "var(--c-accent)"} {...both(onChange, onTry, (color) => ({ color }))} />
        </>
      )}
    </div>
  );
}

const CornerMark = ({ r }: { r: number }) => {
  const k = Math.sqrt(Math.min(1, r / 48)) * 11; // a raiz separa melhor os raios pequenos
  return <svg className="mark" width={16} height={16} aria-hidden="true"><path d={`M2 3H${13 - k}A${k} ${k} 0 0 1 13 ${3 + k}V14`} fill="none" stroke="currentColor" strokeWidth={1.6} /></svg>;
};
const Stroke = ({ dash, size, w }: { dash?: Parameters<typeof dashRun>[0]; size: number; w: number }) => (
  <svg className="mark" width={w} height={14} aria-hidden="true">
    {dash === "dupla"
      ? <path d={`M2 5H${w - 2}M2 9H${w - 2}`} style={{ strokeWidth: 1.5 }} />
      : <path d={`M2 7H${w - 2}`} style={{ strokeWidth: size, ...dashRun(dash, size, w - 4) }} />}
  </svg>
);
/** Ids de estilo e de espessura, que dividem a prévia com as cores da caixinha. */
const DASH = "traco:", WEIGHT = "peso:";
export function borderWith(edge: NonNullable<Look["border"]>, id: string | undefined): Look {
  if (id === "nenhum") return { border: undefined };
  const size = edge.size || 3;
  if (id?.startsWith(DASH)) return { border: { ...edge, size, dash: dashIds.find((d) => DASH + d === id) } };
  if (id?.startsWith(WEIGHT)) return { border: { ...edge, size: Number(id.slice(WEIGHT.length)) } };
  return { border: { ...edge, size, color: id } };
}
/** Borda: estilo do traço e espessura, desenhados, e o número exato. */
export function BorderLines({ edge, onPick, onChange }: { edge: NonNullable<Look["border"]>; onPick: (id: string) => void; onChange: (patch: Look) => void }) {
  const on = edge.size ? dashOf(edge.dash) : null;
  return (
    <>
      <span className="cap">Estilo da borda</span>
      <span className="cells lines">
        {[undefined, ...dashIds].map((d) => {
          const name = d ? dashes[d].label : "Contínua";
          return <button key={name} type="button" data-try={DASH + (d ?? "")} title={name} aria-label={`Borda: ${name}`} aria-pressed={on === d} onClick={() => onPick(DASH + (d ?? ""))}><Stroke dash={d} size={2} w={78} /></button>;
        })}
      </span>
      <span className="edge">
        <span className="cap">Espessura</span>
        <Size min={0} max={40} name="borda" value={edge.size ?? 0} onChange={(size) => onChange({ border: { ...edge, size } })} />
      </span>
      <span className="cells weights">
        {[1, 2, 3, 4, 6, 8].map((n) => (
          <button key={n} type="button" data-try={WEIGHT + n} title={`Espessura ${n}`} aria-label={`Espessura ${n}`} aria-pressed={edge.size === n} onClick={() => onPick(WEIGHT + n)}><Stroke size={n} w={34} /></button>
        ))}
      </span>
    </>
  );
}

const CORNER = "canto:";
/** Formato e cantos numa caixinha só. `corner` nulo = o formato em uso não tem canto para mexer; sem `patch`, só os cantos. */
export function Forms({ label, value, plain, corner, patch, onChange, onTry }: { label: string; value?: FormId; plain?: boolean; corner: number | null; patch?: (id: FormId | undefined) => Look; onChange: (patch: Look) => void; onTry?: Try<Look> }) {
  const run = both(onChange, onTry, (id) => (id?.startsWith(CORNER) ? { corner: Number(id.slice(CORNER.length)) } : (patch?.(id as FormId | undefined) ?? {})));
  const face = !patch ? <CornerMark r={corner ?? 0} /> : value ? <ShapeMark form={value} /> : plain ? <Square size={14} /> : <Star size={14} />;
  return (
    <Pick label={label} className="forms" onTry={run.onTry} face={face}>
      {() => (
        <>
          {patch && (
            <span className="cells shapes">
              {[...(plain ? [undefined] : []), ...formIds].map((id) => {
                const name = id ? forms[id].label : "Padrão";
                return <button key={name} type="button" data-try={id ?? ""} title={name} aria-label={name} aria-pressed={value === id} onClick={() => run.onPick(id)}>{id ? <ShapeMark form={id} /> : <svg className="mark" width={20} height={16} aria-hidden="true"><rect width={20} height={16} rx={3} /></svg>}</button>;
              })}
            </span>
          )}
          {/* Fica no lugar, apagado, para a caixinha não mudar de tamanho ao trocar de formato. */}
          <span className={corner === null ? "round off" : "round"} inert={corner === null}>
            <span className="edge"><span className="cap">Cantos</span><Size min={0} max={120} name="cantos" value={corner ?? 0} onChange={(n) => onChange({ corner: n })} /></span>
            <span className="cells tiles">
              {[0, 4, 8, 12, 16, 24, 32, 48].map((n) => (
                <button key={n} type="button" data-try={CORNER + n} title={n ? `Raio ${n}` : "Retos"} aria-label={n ? `Cantos: raio ${n}` : "Cantos retos"} aria-pressed={corner === n} onClick={() => run.onPick(CORNER + n)}><CornerMark r={n} /></button>
              ))}
            </span>
          </span>
        </>
      )}
    </Pick>
  );
}

/** Linha desenhada no botão, andando quando o estilo anda. */
const LineMark = ({ dash, flow, w }: { dash?: DashId; flow?: Look["flow"]; w: number }) => {
  const { lap, css } = lineRun(dash, 2);
  const run = (name: string, s: number) => (flow ? ({ animation: `${name} ${s}s linear infinite ${flow === "volta" ? "reverse" : ""}`, "--lap": lap } as React.CSSProperties) : {});
  return (
    <svg className="mark" width={w} height={14} aria-hidden="true">
      <path d={`M2 7H${w - 2}`} style={{ strokeWidth: 2, ...css, ...(lap ? run("pv-run", lap / 30) : { opacity: flow ? 0.4 : 1 }) }} />
      {flow && !lap && <path d={`M2 7H${w - 2}`} pathLength={100} className="spark" style={{ strokeWidth: 3, ...run("pv-spark", 1.8) }} />}
    </svg>
  );
};
/** Onde vale o que se muda na barra da linha. */
export type LineScope = "esta" | "capitulo" | "tudo";
export function LineReach({ scope, first, onScope }: { scope: LineScope; /** Nome da opção que não mexe nas outras linhas. */ first: string; onScope: (s: LineScope) => void }) {
  const names: Record<LineScope, string> = { esta: first, capitulo: "Todas do capítulo", tudo: "Da apresentação toda" };
  return (
    <Pick label="Em quais linhas vale" className="list" face={<>{names[scope]}<ChevronDown size={12} /></>}>
      {(close) => (Object.keys(names) as LineScope[]).map((s) => (
        <button key={s} type="button" aria-pressed={s === scope} onClick={() => { onScope(s); close(); }}>{names[s]}</button>
      ))}
    </Pick>
  );
}
const FLOW = "mov:";
/** Estilo do traço e movimento da linha entre cartões. */
function LineStyle({ look, onChange, onTry }: { look: Look; onChange: (patch: Look) => void; onTry?: Try<Look> }) {
  const dash = dashOf(look.dash);
  const run = both(onChange, onTry, (id) => (id?.startsWith(FLOW) ? { flow: (id.slice(FLOW.length) || undefined) as Look["flow"] } : { dash: dashIds.find((d) => DASH + d === id) }));
  return (
    <Pick label="Estilo e movimento da linha" className="forms" onTry={run.onTry} face={<LineMark dash={dash} flow={look.flow} w={28} />}>
      {() => (
        <>
          <span className="cap">Estilo da linha</span>
          <span className="cells lines">
            {[undefined, ...lineIds].map((d) => {
              const name = d ? dashes[d].label : "Contínua";
              return <button key={name} type="button" data-try={DASH + (d ?? "")} title={name} aria-label={`Linha: ${name}`} aria-pressed={dash === d} onClick={() => run.onPick(DASH + (d ?? ""))}><LineMark dash={d} w={70} /></button>;
            })}
          </span>
          <span className="cap">Movimento</span>
          <span className="cells lines">
            {([["", "Parada"], ["vai", "Para a frente"], ["volta", "Para trás"]] as const).map(([id, name]) => (
              <button key={name} type="button" className="named" data-try={FLOW + id} aria-pressed={(look.flow ?? "") === id} onClick={() => run.onPick(FLOW + id)}><LineMark dash={dash} flow={id || undefined} w={70} />{name}</button>
            ))}
          </span>
        </>
      )}
    </Pick>
  );
}

/** Tamanho com − e +; segurar repete. */
export function Size({ min, max, value, onChange, name }: { min: number; max: number; name: string; value: number; onChange: (n: number) => void }) {
  const [held, setHeld] = useState<-1 | 1 | null>(null);
  const move = useRef<(d: -1 | 1) => void>(() => {});
  // O passo cresce com o tamanho: fino embaixo, rápido em cima.
  move.current = (d) => onChange(Math.min(max, Math.max(min, value + d * Math.max(1, Math.round(value * 0.12)))));
  useEffect(() => {
    if (!held) return;
    let timer = setTimeout(function again() {
      move.current(held);
      timer = setTimeout(again, 90);
    }, 400);
    const stop = () => setHeld(null);
    const ends = ["pointerup", "pointercancel", "blur"];
    ends.forEach((e) => window.addEventListener(e, stop));
    return () => {
      clearTimeout(timer);
      ends.forEach((e) => window.removeEventListener(e, stop));
    };
  }, [held]);
  const side = (d: -1 | 1, label: string) => (
    <button type="button" title={label} aria-label={label} disabled={d < 0 ? value <= min : value >= max} onPointerDown={() => setHeld(d)} onClick={() => move.current(d)}>
      {d < 0 ? <Minus size={14} /> : <Plus size={14} />}
    </button>
  );
  return (
    <>
      {side(-1, `Diminuir: ${name}`)}
      <span className="mono" title={`Tamanho: ${name}`}>{value}</span>
      {side(1, `Aumentar: ${name}`)}
    </>
  );
}
