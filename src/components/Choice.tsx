import { useState, type ReactNode } from "react";
import { Check, Star } from "lucide-react";

/** Menu perto da beirada da janela: desloca para dentro, com 12 px de folga. */
function keepInside(el: HTMLElement | null) {
  if (!el) return;
  el.style.translate = "";
  const r = el.getBoundingClientRect();
  const gap = 12;
  let dx = 0;
  if (r.right > window.innerWidth - gap) dx = window.innerWidth - gap - r.right;
  if (r.left + dx < gap) dx = gap - r.left;
  if (dx) el.style.translate = `${dx}px 0`;
}

export type Option = [value: number | string, label: string];

/**
 * Menu no tema do app, no lugar do <select> do Windows. `children` é o que aparece fechado.
 * Com `favorites` + `onFavorite`, cada opção ganha uma estrela e as favoritas sobem para o topo.
 */
export function Choice({ className, label, value, options, onChange, children, favorites, onFavorite }: {
  className: string;
  label: string;
  value: number | string;
  options: Option[];
  onChange: (v: string) => void;
  children: ReactNode;
  favorites?: string[];
  onFavorite?: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find(([v]) => v === value)?.[1];
  const fav = (v: number | string) => !!favorites?.includes(String(v));
  const top = favorites ? options.filter(([v]) => fav(v)) : [];
  const rest = favorites ? options.filter(([v]) => !fav(v)) : options;

  const item = ([v, text]: Option) => (
    <span key={v} className={onFavorite ? "choice-row starrable" : "choice-row"}>
      <button
        type="button"
        aria-pressed={v === value}
        onClick={() => {
          onChange(String(v));
          setOpen(false);
        }}
      >
        {text}
        {v === value && <Check />}
      </button>
      {onFavorite && (
        <button
          type="button"
          className={fav(v) ? "choice-star on" : "choice-star"}
          aria-pressed={fav(v)}
          aria-label={fav(v) ? `Tirar ${text} dos favoritos` : `Favoritar ${text}`}
          onClick={() => onFavorite(String(v))}
        >
          <Star />
        </button>
      )}
    </span>
  );

  return (
    <span
      className="choice"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <button type="button" className={className} aria-label={`${label}: ${current}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        {children}
      </button>
      {open && (
        <span className="choice-menu" role="group" aria-label={label} ref={keepInside}>
          {top.length > 0 && (
            <>
              <span className="choice-head">Favoritos</span>
              {top.map(item)}
              <span className="choice-sep" />
            </>
          )}
          {rest.map(item)}
        </span>
      )}
    </span>
  );
}
