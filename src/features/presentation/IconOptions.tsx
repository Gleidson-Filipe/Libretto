import { Paintbrush, Plus, Shapes, Trash2 } from "lucide-react";
import { ColorPick, Pick, type Try } from "./ColorPicker";
import { groupSpan, sizes, widthOf, type Card, type Look } from "./deck";
import { brandOf } from "./brands";
import { IconFinder, LibraryIcon } from "./icones";
import { hasCorners, isForm } from "./shapes";
import { BorderLines, borderWith, both, Forms, Size } from "./ToolOptions";

/** Os ícones de um grupo: trocar, tirar e somar. O tamanho de cada um não muda com a quantidade. */
export function GroupIcons({ card: c, onChange }: { card: Card; onChange: (patch: Partial<Card>) => void }) {
  const items = c.items ?? [];
  const put = (next: Card["items"]) => onChange({ items: next, ...(c.w ? { w: Math.round((c.w / groupSpan(c)) * groupSpan({ ...c, items: next })) } : {}) });
  return (
    <>
      {items.map((x, i) => (
        <Pick key={i} label={`Trocar o ícone ${i + 1} do grupo`} className="iconpick" face={<LibraryIcon name={x.a} size={14} />}>
          {(close) => (
            <>
              <IconFinder value={x.a} props={(a) => ({ onClick: () => { put(items.map((y, k) => (k === i ? { a } : y))); close(); } })} />
              {items.length > 1 && <button type="button" className="drop" onClick={() => { put(items.filter((_, k) => k !== i)); close(); }}><Trash2 size={13} />Tirar do grupo</button>}
            </>
          )}
        </Pick>
      ))}
      {items.length < 8 && (
        <Pick label="Pôr mais um ícone no grupo" className="iconpick" face={<Plus size={14} />}>
          {(close) => <IconFinder props={(a) => ({ onClick: () => { put([...items, { a }]); close(); } })} />}
        </Pick>
      )}
    </>
  );
}

/** Opções do ícone selecionado: qual é, tamanho, traço, cor, formato, fundo e borda. */
export function IconOptions({ card: c, onChange, onTry, onSwap, onSize, onCopy }: {
  card: Card; onChange: (patch: Look) => void; onTry: Try<Look>; onSwap: (icon: string) => void; /** Lado do ícone, com o centro parado. */ onSize: (w: number) => void; onCopy: () => void;
}) {
  const look = c.look ?? {};
  const edge = look.border ?? {};
  const brand = brandOf(c.icon);
  const form = isForm(look.shape) ? look.shape : "circulo";
  const live = (patch: (v: string | undefined) => Look) => both(onChange, onTry, patch);
  return (
    <div className="pv-opts" role="group" aria-label="Opções do ícone" onMouseDown={(e) => e.preventDefault()}>
      <Pick label="Trocar o ícone" className="iconpick" face={<Shapes size={14} />}>
        {(close) => <IconFinder value={c.icon} props={(name) => ({ onClick: () => { onSwap(name); close(); } })} />}
      </Pick>
      <i />
      <Size min={24} max={800} name="ícone" value={widthOf(c)!} onChange={onSize} />
      <i />
      <ColorPick label="Cor do ícone" face="icon" value={look.ink ?? ""} none={look.color === "nenhum" ? (brand?.bare ?? "var(--c-loose)") : (brand?.on ?? "var(--c-ink)")} {...live((ink) => ({ ink }))}
        top={!brand && <span className="edge"><span className="cap">Espessura do traço</span><Size {...sizes.icone} name="traço" value={look.size ?? sizes.icone.start} onChange={(size) => onChange({ size })} /></span>} />
      <ColorPick label="Fundo do ícone" fill clear value={look.color ?? ""} none={brand?.css ?? "var(--c-card)"} {...live((color) => ({ color }))} />
      <Forms
        label="Formato e cantos" value={form} onChange={onChange} onTry={onTry} corner={hasCorners(form) ? (look.corner ?? 0) : null}
        patch={(id) => ({ shape: id === "circulo" ? undefined : id, corner: undefined })}
      />
      <ColorPick
        label="Borda e sombra" face="ring" clear skip={["destaque"]} value={edge.size ? (edge.color ?? "") : "nenhum"} none="var(--c-accent)" {...live((id) => borderWith(edge, id))}
        top={
          <>
            <BorderLines edge={edge} onPick={live((id) => borderWith(edge, id)).onPick} onChange={onChange} />
            <span className="edge">
              <span className="cap">Ícone</span>
              <button type="button" aria-pressed={!look.flat} onClick={() => onChange({ flat: !look.flat || undefined })}>Sombra</button>
            </span>
          </>
        }
      />
      <i />
      <button type="button" title="Copiar este visual para outro ícone" aria-label="Copiar o visual" onClick={onCopy}><Paintbrush size={14} /></button>
    </div>
  );
}
