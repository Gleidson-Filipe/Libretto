import { useEffect, useRef, useState } from "react";
import { ArrowRight, Circle, CornerDownRight, Minus, MoveUpRight, PaintBucket, Plus, Slash, Spline, Square, Star } from "lucide-react";
import { ShapeMark } from "./CardShape";
import { ColorPick, Pick } from "./ColorPicker";
import { sizes, type Card, type Look } from "./deck";
import { formIds, forms, isForm, type FormId } from "./shapes";

/** Opções de cada ferramenta (as de texto ficam em TextOptions.tsx). As mesmas aparecem no item selecionado. Quem não está aqui não tem o que ajustar. */
export type OptionKind = "forma" | "desenho" | "linha" | "borracha";
const kinds: OptionKind[] = ["forma", "desenho"];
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

export function ToolOptions({ kind, look = {}, onChange }: { kind: OptionKind; look?: Look; onChange: (patch: Look) => void }) {
  const key = (label: string, on: boolean, icon: React.ReactNode, patch: Look) => (
    <button key={label} type="button" title={label} aria-label={label} aria-pressed={on} onClick={() => onChange(patch)}>{icon}</button>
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
          <Forms label="Outros formatos" value={isForm(shape) ? shape : undefined} onPick={(id) => onChange({ shape: id })} />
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
          {key("Tracejada", !!look.dash, <Dashes />, { dash: !look.dash })}
          {key("Seta na ponta", !!look.arrow, <ArrowRight size={14} />, { arrow: !look.arrow })}
          <i />
        </>
      )}
      {!(kind === "forma" && filled) && <Size {...sizes[kind]} name={kind === "borracha" ? "borracha" : "traço"} value={look.size ?? sizes[kind].start} onChange={(size) => onChange({ size })} />}
      {kind !== "borracha" && (
        <>
          <i />
          <ColorPick label="Cor" value={look.color ?? ""} none={kind === "linha" ? "var(--c-line)" : "var(--c-accent)"} onPick={(color) => onChange({ color })} />
        </>
      )}
    </div>
  );
}

/** Formatos em miniatura. Com `plain`, o primeiro volta ao cartão de sempre. */
export function Forms({ label, value, plain, onPick }: { label: string; value?: FormId; plain?: boolean; onPick: (id: FormId | undefined) => void }) {
  return (
    <Pick label={label} className="forms" face={value ? <ShapeMark form={value} /> : plain ? <Square size={14} /> : <Star size={14} />}>
      {(close) => [...(plain ? [undefined] : []), ...formIds].map((id) => {
        const name = id ? forms[id].label : "Cantos arredondados";
        return <button key={name} type="button" title={name} aria-label={name} aria-pressed={value === id} onClick={() => { onPick(id); close(); }}>{id ? <ShapeMark form={id} /> : <svg className="mark" width={20} height={16} aria-hidden="true"><rect width={20} height={16} rx={3} /></svg>}</button>;
      })}
    </Pick>
  );
}

const Dashes = () => <svg width={14} height={14} viewBox="0 0 14 14" aria-hidden="true"><path d="M1 7h3M5.5 7h3M10 7h3" stroke="currentColor" strokeWidth={2} /></svg>;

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
