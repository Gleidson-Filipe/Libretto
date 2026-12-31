import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { ChevronLeft, Pipette, Smile } from "lucide-react";
import { screenShot, type ScreenShot } from "../../lib/backend";
import { inTauri } from "../../lib/window";
import { colors, isHex, paint } from "./deck";
import { Dropper } from "./Dropper";

/* ---------- Caixinha que abre de um botão da barra ---------- */

/** Opção sob o mouse (`data-try`), para mostrar no canvas antes de escolher; `null` = nenhuma, `undefined` = a caixinha fechou. */
export type Try<T> = (v: T | null | undefined) => void;

/** Fecha ao clicar fora; abre para baixo ou para cima, sempre inteira dentro do canvas. */
export function Pick({ label, face, className = "", onTry, children }: { label: string; face: ReactNode; className?: string; onTry?: Try<string>; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const ref = useRef<HTMLSpanElement>(null);
  const pop = useRef<HTMLSpanElement>(null);
  const spot = useRef<[number, number]>([0, 0]);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && !(e.target as HTMLElement).closest?.(".pv-dropper") && setOpen(false);
    window.addEventListener("pointerdown", out, true);
    return () => window.removeEventListener("pointerdown", out, true);
  }, [open]);
  const attempt = useRef(onTry);
  attempt.current = onTry;
  useEffect(() => {
    if (!open) return;
    attempt.current?.(null);
    return () => attempt.current?.(undefined);
  }, [open]);
  const over = (e: RPointerEvent) => {
    const el = e.target as HTMLElement;
    const cell = el.closest<HTMLElement>("[data-try]");
    if (cell) onTry?.(cell.dataset.try!);
    // No vão entre duas opções fica a última, para o canvas não piscar.
    else if (el !== pop.current && !el.matches(".cells")) onTry?.(null);
  };
  useLayoutEffect(() => {
    if (!open) return setAt(null);
    const b = ref.current!.getBoundingClientRect();
    const p = pop.current!.getBoundingClientRect();
    const area = ref.current!.closest(".ap-canvas")!.getBoundingClientRect();
    // Acima ou abaixo da barra inteira, que pode ter duas linhas.
    const bar = ref.current!.closest(".pv-bar")?.getBoundingClientRect() ?? b;
    const below = bar.bottom + 4;
    const above = bar.top - 4 - p.height;
    const top = below + p.height <= area.bottom - 8 ? below : above >= area.top + 8 ? above : Math.max(area.top + 8, area.bottom - 8 - p.height);
    const left = Math.max(area.left + 8, Math.min(b.left, area.right - 8 - p.width));
    // Com um cartão selecionado, abre onde não o tape: a prévia aparece nele. Sem lado livre, fica embaixo do botão.
    const card = document.querySelector(".ap-canvas .pv-card.sel")?.getBoundingClientRect();
    const beside = Math.max(area.top + 8, Math.min(below, area.bottom - 8 - p.height));
    const spots = card ? [[left, below], [left, above], [card.right + 44, beside], [card.left - 44 - p.width, beside]] : [];
    const free = spots.find(([x, y]) =>
      x >= area.left + 8 && y >= area.top + 8 && x + p.width <= area.right - 8 && y + p.height <= area.bottom - 8
      && (x >= card!.right || x + p.width <= card!.left || y >= card!.bottom || y + p.height <= card!.top));
    const [x, y] = free ?? [left, top];
    spot.current = [x, y];
    setAt({ left: x - b.left, top: y - b.top });
  }, [open]);
  // A escolha pode mudar o tamanho do cartão e a barra anda com ele; a caixinha fica parada sob o mouse.
  useLayoutEffect(() => {
    if (!open || !at) return;
    const b = ref.current!.getBoundingClientRect();
    const left = spot.current[0] - b.left;
    const top = spot.current[1] - b.top;
    if (Math.abs(left - at.left) > 0.5 || Math.abs(top - at.top) > 0.5) setAt({ left, top });
  });
  return (
    <span className="pv-pick" ref={ref}>
      <button type="button" title={label} aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}>{face}</button>
      {open && <span ref={pop} className={`pv-pop ${className}`} role="group" aria-label={label} style={at ?? { visibility: "hidden" }} onPointerOver={over} onPointerLeave={() => onTry?.(null)}>{children(() => setOpen(false))}</span>}
    </span>
  );
}

/* ---------- Paleta ---------- */

function toHex(h: number, s: number, v: number) {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255).toString(16).padStart(2, "0");
  };
  return `#${f(5)}${f(3)}${f(1)}`;
}
function toHsv(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const v = Math.max(r, g, b);
  const d = v - Math.min(r, g, b);
  const h = !d ? 0 : v === r ? ((g - b) / d) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, v ? d / v : 0, v];
}

/** Uma coluna de cinzas e onze de cor, do claro ao escuro. */
const tones: [number, number][] = [[0.14, 1], [0.32, 1], [0.55, 0.98], [0.8, 0.93], [0.88, 0.74], [0.9, 0.52], [0.85, 0.3]];
const hues = [0, 18, 34, 48, 78, 142, 170, 196, 218, 262, 322];
const grid = tones.map(([s, v], i) => [toHex(0, 0, [1, 0.88, 0.72, 0.54, 0.36, 0.2, 0][i]), ...hues.map((h) => toHex(h, s, v))]);
const blends = ["#ff9a3c,#ff4e50", "#ff6fd8,#ff3d77", "#a24bff,#4d6bff", "#2f80ff,#22d3ee", "#12b886,#a3e635", "#1f2937,#4b5563", "#3b1d60,#b0357a", "#0b3d2e,#2dd4bf"].map((x) => `grad:${x}`);

const RECENT = "libretto.recentColors";
const readRecent = (): string[] => {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(RECENT) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!paint(x)) : [];
  } catch {
    return [];
  }
};

type Native = { new (): { open: () => Promise<{ sRGBHex: string }> } };
const native = () => (window as unknown as { EyeDropper?: Native }).EyeDropper;

type Props = {
  label: string;
  /** Id em uso; vazio = a cor de sempre do item, que é `none`. */
  value: string;
  none: string;
  face?: "dot" | "letter" | "icon" | "ring";
  /** O que vem no alto da caixa, antes das cores. */
  top?: ReactNode;
  /** Fundo aceita também degradê. */
  fill?: boolean;
  /** Tem o quadradinho riscado, "sem cor" (id `nenhum`). */
  clear?: boolean;
  /** Cores do vídeo que não servem aqui. */
  skip?: string[];
  onPick: (id: string | undefined) => void;
  onTry?: Try<string>;
};

export function ColorPick({ label, value, none, face = "dot", fill = false, clear = false, skip = [], top, onPick, onTry }: Props) {
  const css = paint(value)?.css ?? none;
  return (
    <Pick
      label={label} className="colors" onTry={onTry}
      face={face === "letter" || face === "icon" ? <span className="ink">{face === "icon" ? <Smile size={14} /> : "A"}<i style={{ background: value ? css : "currentColor" }} /></span> : face === "ring" ? <span className="dot ring" style={{ borderColor: value === "nenhum" ? "var(--text-3)" : css }} /> : <span className={value === "nenhum" ? "dot nothing" : "dot"} style={{ background: css }} />}
    >
      {(close) => <>{top}<Palette value={value} none={none} css={css} fill={fill} clear={clear} skip={skip} onPick={onPick} onTry={onTry} close={close} /></>}
    </Pick>
  );
}

function Palette({ value, none, css, fill, clear, skip, onPick, onTry, close }: PaletteProps) {
  const [custom, setCustom] = useState<string | null>(null);
  const [recent] = useState(readRecent);
  const probe = useRef<HTMLSpanElement>(null);
  const pick = (id: string, done = true) => {
    // Só o que foi escolhido fora das cores do vídeo entra em "Usadas há pouco".
    if (id.startsWith("grad:") || isHex(id)) localStorage.setItem(RECENT, JSON.stringify([id, ...readRecent().filter((x) => x !== id)].slice(0, 12)));
    onPick(id || undefined);
    if (done) close();
  };
  const cell = (id: string, name: string, background = paint(id)?.css ?? none) => (
    <button key={id || "estilo"} type="button" className="cell" data-try={id} title={name} aria-label={`Cor: ${name}`} aria-pressed={value === id} style={{ background }} onClick={() => pick(id)} />
  );
  const more = () => {
    // A cor atual pode vir de uma variável do estilo: quem sabe o valor é a tela.
    const [r, g, b] = (getComputedStyle(probe.current!).backgroundColor.match(/\d+/g) ?? ["128", "128", "128"]).map(Number);
    setCustom(isHex(value) ? value : `#${[r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`);
  };
  // Enquanto o conta-gotas anda, a caixinha some, para não tapar as cores de trás.
  const [dropping, setDropping] = useState<"abrindo" | ScreenShot | null>(null);
  const suck = async () => {
    if (inTauri) {
      setDropping("abrindo");
      onTry?.(null);
      await new Promise((done) => setTimeout(done, 80));
      try {
        return setDropping(await screenShot());
      } catch {
        setDropping(null); // sem a foto, vale o do navegador, que não tem prévia
      }
    }
    try {
      pick((await new (native()!)().open()).sRGBHex.toLowerCase());
    } catch {
      // Esc no conta-gotas: nada muda.
    }
  };
  if (custom) return <Custom start={custom} onBack={() => setCustom(null)} onPick={(hex) => pick(hex, false)} onTry={onTry} />;
  return (
    <>
      <span className="cap">Da apresentação e básicas</span>
      <span className="cells">{clear && <button type="button" className="cell nothing" data-try="nenhum" title="Sem cor" aria-label="Sem cor" aria-pressed={value === "nenhum"} onClick={() => pick("nenhum")} />}{colors.filter((x) => !skip.includes(x.id)).map((x) => cell(x.id, x.label))}</span>
      <span className="cells grid">{grid.flat().map((hex) => cell(hex, hex))}</span>
      {recent.some((x) => fill || isHex(x)) && (
        <>
          <span className="cap">Usadas há pouco</span>
          <span className="cells">{recent.filter((x) => fill || isHex(x)).map((x) => cell(x, isHex(x) ? x : "degradê usado"))}</span>
        </>
      )}
      {fill && (
        <>
          <span className="cap">Degradê</span>
          <span className="cells">{blends.map((x, i) => cell(x, `degradê ${i + 1}`))}</span>
        </>
      )}
      <span className="foot">
        <span ref={probe} style={{ background: css }} hidden />
        {(inTauri || native()) && <button type="button" title="Pegar uma cor da tela" onClick={() => void suck()}><Pipette size={14} />Conta-gotas</button>}
        {dropping && <span className="dropping" hidden />}
        {dropping && dropping !== "abrindo" && <Dropper shot={dropping} onMove={(hex) => onTry?.(hex)} onPick={pick} onCancel={() => { setDropping(null); onTry?.(null); }} />}
        <button type="button" onClick={more}><span className="wheel" />Mais cores</button>
      </span>
    </>
  );
}
type PaletteProps = Required<Omit<Props, "label" | "face" | "top" | "onTry">> & { onTry?: Try<string>;  css: string; close: () => void };

/** Qualquer cor: tom na faixa, claridade no quadro, ou o código. Grava ao soltar, para um arraste ser um Desfazer só. */
function Custom({ start, onBack, onPick, onTry }: { start: string; onBack: () => void; onPick: (hex: string) => void; onTry?: Try<string> }) {
  const [hsv, setHsv] = useState(() => toHsv(start));
  const [typed, setTyped] = useState<string | null>(null);
  const hex = toHex(...hsv);
  const slide = (e: RPointerEvent, to: (x: number, y: number) => [number, number, number]) => {
    if (e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    let last = hsv;
    const move = (ev: { clientX: number; clientY: number }) => {
      const part = (v: number) => Math.min(1, Math.max(0, v));
      last = to(part((ev.clientX - r.left) / r.width), part((ev.clientY - r.top) / r.height));
      setHsv(last);
      setTyped(null);
      onTry?.(toHex(...last));
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      onPick(toHex(...last));
      onTry?.(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    move(e);
  };
  const [h, s, v] = hsv;
  return (
    <>
      <span className="foot"><button type="button" onClick={onBack}><ChevronLeft size={14} />Paleta</button></span>
      <span className="square" role="img" aria-label="Claridade e força da cor" style={{ background: `linear-gradient(transparent, #000), linear-gradient(90deg, #fff, ${toHex(h, 1, 1)})` }} onPointerDown={(e) => slide(e, (x, y) => [h, x, 1 - y])}>
        <span className="knob" style={{ left: `${s * 100}%`, top: `${(1 - v) * 100}%`, background: hex }} />
      </span>
      <span className="hue" role="img" aria-label="Tom" onPointerDown={(e) => slide(e, (x) => [Math.min(359.9, x * 360), s, v])}>
        <span className="knob" style={{ left: `${(h / 360) * 100}%`, top: "50%", background: toHex(h, 1, 1) }} />
      </span>
      <span className="code">
        <span className="dot" style={{ background: hex }} />
        <input
          aria-label="Código da cor" spellCheck={false} maxLength={7} value={typed ?? hex}
          onMouseDown={(e) => e.stopPropagation()}
          onChange={(e) => {
            const t = e.target.value.trim().toLowerCase();
            const full = t.startsWith("#") ? t : `#${t}`;
            setTyped(e.target.value);
            if (!isHex(full)) return;
            setHsv(toHsv(full));
            onPick(full);
          }}
          onBlur={() => setTyped(null)}
        />
        {(["R", "G", "B"] as const).map((name, i) => <Channel key={name} name={name} value={parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)} onChange={(n) => {
          const full = hex.slice(0, 1 + i * 2) + n.toString(16).padStart(2, "0") + hex.slice(3 + i * 2);
          setTyped(null);
          setHsv(toHsv(full));
          onPick(full);
        }} />)}
      </span>
    </>
  );
}

/** Vermelho, verde ou azul, de 0 a 255. */
function Channel({ name, value, onChange }: { name: string; value: number; onChange: (n: number) => void }) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <label className="rgb">{name}
      <input
        aria-label={{ R: "Vermelho", G: "Verde", B: "Azul" }[name]} inputMode="numeric" maxLength={3} value={typed ?? value}
        onMouseDown={(e) => e.stopPropagation()}
        onChange={(e) => {
          const t = e.target.value.replace(/\D/g, "");
          setTyped(t);
          if (t && Number(t) <= 255) onChange(Number(t));
        }}
        onBlur={() => setTyped(null)}
      />
    </label>
  );
}
