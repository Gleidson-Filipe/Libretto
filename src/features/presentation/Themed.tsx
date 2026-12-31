import { useState, type ReactNode } from "react";
import { LayoutGrid, type LucideIcon } from "lucide-react";
import { Icon } from "./icons";

export const plain = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** `find` = as palavras que acham o item, já sem acento. */
export type Theme<I> = { title: string; icon: LucideIcon; items: I[] };

/** Busca em cima, temas com a contagem à esquerda e os itens à direita, com um título por tema. */
export function Themed<I extends { find: string }>({ themes, what, cells, extra, empty }: {
  themes: Theme<I>[]; /** "ícone", "mockup". */ what: string; cells: (items: I[], theme?: string) => ReactNode; /** Achados de fora da lista. */ extra?: (q: string) => ReactNode; empty?: string;
}) {
  const [query, setQuery] = useState("");
  const [at, setAt] = useState<string | null>(null);
  const q = plain(query.trim());
  const found = q ? themes.flatMap((t) => t.items).filter((i) => i.find.includes(q)) : [];
  const more = q && extra?.(q);
  const entry = (title: string | null, Mark: LucideIcon, n: number) => (
    <button key={title} type="button" aria-pressed={!q && at === title} onClick={() => { setAt(title); setQuery(""); }}>
      <Mark size={13} aria-hidden="true" /><span className="name">{title ?? "Todos"}</span><span className="n">{n}</span>
    </button>
  );
  return (
    <>
      <label className="ap-search" onMouseDown={(e) => e.stopPropagation()}>
        <Icon name="search" size={13} />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Buscar ${what}`} aria-label={`Buscar ${what}`} />
      </label>
      <div className="pv-themes">
        <div className="rail" role="group" aria-label="Temas">
          {entry(null, LayoutGrid, themes.reduce((n, t) => n + t.items.length, 0))}
          {themes.map((t) => entry(t.title, t.icon, t.items.length))}
        </div>
        <div className="shelf" key={q ? "busca" : at}>
          {!q ? themes.filter((t) => !at || t.title === at).map((t) => (
            <div key={t.title} className="ap-group">
              <span className="label">{t.title}<span className="n">{t.items.length}</span></span>
              {cells(t.items, t.title)}
            </div>
          )) : found.length || more ? <>{found.length > 0 && cells(found)}{more}</> : <p className="pv-status" role="status">Nenhum {what} com “{query.trim()}”.{empty && ` ${empty}`}</p>}
        </div>
      </div>
    </>
  );
}
