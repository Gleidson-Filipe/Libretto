import { useState, type ReactNode } from "react";
import { AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowUp, ArrowUpDown, Bold, Crop, Italic, Paintbrush, Repeat, Strikethrough, Underline, Volume2 } from "lucide-react";
import { ColorPick, Pick, type Try } from "./ColorPicker";
import { boldText, canShape, cornerStart, fonts, textStart, titleStart, type Card, type Format, type Look } from "./deck";
import { hasCorners, isForm } from "./shapes";
import { BorderLines, borderWith, Forms, Size, both } from "./ToolOptions";

type Props = {
  /** Cartão selecionado, ou só o tipo e o ajuste, com a ferramenta na mão. */
  card: Card;
  /** O cartão mostra um título. */
  titled?: boolean;
  styleFont: string;
  onChange: (patch: Look) => void;
  /** Prévia do que está sob o mouse. */
  onTry?: Try<Look>;
  onTexts?: (patch: Pick<Card, "head" | "text">) => void;
  onCrop?: () => void;
  onCopy?: () => void;
};

/** Letra e cor de qualquer cartão com texto: primeiro a parte (Título ou Texto), depois o que muda nela. */
export function TextOptions({ card: c, titled = false, styleFont, onChange, onTry, onTexts, onCrop, onCopy }: Props) {
  const look = c.look ?? {};
  const media = c.kind === "imagem" || c.kind === "video";
  const loose = c.kind === "solto";
  const edge = look.border ?? {};
  // Estes têm um texto só: não há o que escolher.
  const single = !onTexts || ["titulo", "frase", "solto", "mensagem", "janela", "celular", "checkout", "tela"].includes(c.kind);
  const has = { title: titled && !single, text: !media || !!c.text };
  const [wanted, setPart] = useState<"title" | "text">(media ? "title" : "text");
  const part = has[wanted] ? wanted : wanted === "title" ? "text" : "title";
  const f: Format = part === "title" ? (look.title ?? {}) : look;
  const inPart = (patch: Format): Look => (part === "title" ? { title: { ...look.title, ...patch } } : patch);
  const set = (patch: Format) => onChange(inPart(patch));
  const live = (patch: (v: string | undefined) => Look) => both(onChange, onTry, patch);
  const font = live((n) => inPart({ font: n }));
  const lined = live((id) => inPart({ align: id === side ? undefined : (id as Format["align"]) }));
  const bold = f.bold ?? (part === "title" || boldText(c.kind));
  const key = (label: string, on: boolean, icon: ReactNode, run: () => void) => (
    <button type="button" title={label} aria-label={label} aria-pressed={on} onClick={run}>{icon}</button>
  );
  const swap = c.head && c.text ? "Trocar o título e o texto de lugar" : c.head ? "Passar o título para baixo" : "Passar o texto para o título";
  const form = canShape(c.kind) && isForm(look.shape) ? look.shape : undefined;
  // Num formato, o texto nasce no centro; no cartão, à esquerda.
  const side = form ? "center" : "left";
  const align = f.align ?? side;
  // No texto solto a cor da letra é a do próprio item.
  const ink = (loose ? look.color : f.ink) ?? "";
  // No texto solto o fundo é um ajuste próprio, que nasce sem nada; no cartão é a cor dele.
  const back = !loose ? (look.color ?? "") : !look.back ? "nenhum" : look.back === "cartao" ? "" : look.back;
  const paintBack = live((id) => (loose ? { back: id === "nenhum" ? undefined : (id ?? "cartao") } : { color: id }));
  const line = live((id) => borderWith(edge, id));
  const bare = back === "nenhum";
  return (
    <div className="pv-opts" role="group" aria-label="Opções do texto" onMouseDown={(e) => e.preventDefault()}>
      {!single && (
        <>
          <span className="parts" role="group" aria-label="Parte do cartão">
            <button type="button" aria-pressed={part === "title" && has.title} disabled={!has.title} onClick={() => setPart("title")}>Título</button>
            <button type="button" aria-pressed={part === "text" && has.text} disabled={!has.text} onClick={() => setPart("text")}>Texto</button>
          </span>
          <i />
        </>
      )}
      {(has.title || has.text) && (
        <>
          <Pick label="Fonte" className="list" onTry={font.onTry} face={<span className="font">{f.font ?? styleFont}</span>}>
            {(close) => ["", ...fonts].map((n) => (
              <button key={n} type="button" data-try={n} aria-pressed={(f.font ?? "") === n} style={{ fontFamily: `"${n || styleFont}", var(--font-ui)` }} onClick={() => { font.onPick(n || undefined); close(); }}>{n || `Do estilo (${styleFont})`}</button>
            ))}
          </Pick>
          <Size min={10} max={240} name="letra" value={f.size ?? (part === "title" ? titleStart(c.kind) : textStart[c.kind]!)} onChange={(size) => set({ size })} />
          <i />
          {key("Negrito", bold, <Bold size={14} />, () => set({ bold: !bold }))}
          {key("Itálico", !!f.italic, <Italic size={14} />, () => set({ italic: !f.italic }))}
          {key("Sublinhado", !!f.under, <Underline size={14} />, () => set({ under: !f.under }))}
          {key("Riscado", !!f.strike, <Strikethrough size={14} />, () => set({ strike: !f.strike }))}
          <Pick label="Alinhar" onTry={lined.onTry} face={align === "center" ? <AlignCenter size={14} /> : align === "right" ? <AlignRight size={14} /> : <AlignLeft size={14} />}>
            {(close) => ([["left", "À esquerda", AlignLeft], ["center", "No centro", AlignCenter], ["right", "À direita", AlignRight]] as const).map(([id, name, Mark]) => (
              <button key={id} type="button" data-try={id} title={name} aria-label={name} aria-pressed={align === id} onClick={() => { lined.onPick(id); close(); }}><Mark size={14} /></button>
            ))}
          </Pick>
          <i />
          {/* "do texto" é quase a cor do cartão: em cima dele, a letra sumiria. */}
          <ColorPick label="Cor da letra" face="letter" value={ink} none={loose ? "var(--c-loose)" : "var(--c-ink)"} skip={loose ? [] : ["texto"]} {...live((id) => (loose ? { color: id } : inPart({ ink: id })))} />
        </>
      )}
      <Forms
        label={canShape(c.kind) ? "Formato e cantos" : "Cantos"} plain value={form} onChange={onChange} onTry={onTry}
        // No texto solto sem fundo nem borda, e nos formatos curvos, não há canto para mexer.
        corner={(!loose || !!edge.size || !bare) && (!form || hasCorners(form)) ? (look.corner ?? (form ? 0 : cornerStart(c))) : null}
        // Texto solto sem fundo: o formato só aparece com borda.
        patch={canShape(c.kind) ? (shape) => ({ shape, corner: undefined, ...(loose && shape && !edge.size && bare ? { border: { ...edge, size: 3 } } : {}) }) : undefined}
      />
      <ColorPick
        label={loose ? "Fundo do texto" : "Fundo do cartão"} fill value={back} none={c.kind === "frase" ? "var(--c-inv)" : "var(--c-card)"} {...paintBack} clear
      />
      <ColorPick
        label={loose ? "Borda" : "Borda e sombra"} face="ring" clear skip={["destaque"]} value={edge.size ? (edge.color ?? "") : "nenhum"} none="var(--c-accent)"
        top={
          <>
            <BorderLines edge={edge} onPick={line.onPick} onChange={onChange} />
            {!loose && (
              <span className="edge">
                <span className="cap">Cartão</span>
                <button type="button" aria-pressed={!look.flat} onClick={() => onChange({ flat: !look.flat || undefined })}>Sombra</button>
              </span>
            )}
          </>
        }
        // Escolher a cor ou o estilo já põe a borda.
        {...line}
      />
      {media && onTexts && (
        <>
          <i />
          {c.kind === "imagem" && <button type="button" title="Recortar a imagem" aria-label="Recortar" onClick={onCrop}><Crop size={14} /></button>}
          {c.kind === "video" && key("Com som ao apresentar", !!look.sound, <Volume2 size={14} />, () => onChange({ sound: !look.sound }))}
          {c.kind === "video" && key("Repetir quando acabar", !look.once, <Repeat size={14} />, () => onChange({ once: !look.once }))}
          {(c.head || c.text) && (
            <button type="button" title={swap} aria-label={swap} onClick={() => onTexts({ head: c.text || undefined, text: c.head || undefined })}>
              {c.head && c.text ? <ArrowUpDown size={14} /> : c.head ? <ArrowDown size={14} /> : <ArrowUp size={14} />}
            </button>
          )}
        </>
      )}
      {onCopy && <><i /><button type="button" title="Copiar este visual para outro cartão" aria-label="Copiar o visual" onClick={onCopy}><Paintbrush size={14} /></button></>}
    </div>
  );
}
