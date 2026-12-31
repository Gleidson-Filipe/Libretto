import { useEffect, useState } from "react";
import { Star, Trash2 } from "lucide-react";
import { ConfirmBox } from "../../components/ConfirmBox";
import { UndoNote } from "../../components/UndoNote";
import { dropSavedBg, listSavedBgs, mediaUrl, putSavedBg, type SavedBg } from "../../lib/presentations";
import { newId, type Deck } from "./deck";
import { shaderShot } from "./ShaderBg";

/** Fundos que já entraram por arquivo, colados ou pelo designer. Servem a qualquer apresentação. */
export function useSavedBgs(deck: Deck) {
  const [list, setList] = useState<SavedBg[]>([]);
  useEffect(() => {
    void listSavedBgs().then((found) => {
      // Antes de existir o histórico, o que estava em uso nesta apresentação entra nele, uma vez só.
      const key = "libretto.shaderHistory";
      if (!localStorage.getItem(key)) {
        for (const b of deck.bgs) if (b.code && !found.some((s) => s.code === b.code)) found.push(fresh(found, { name: b.name ?? "Shader", code: b.code }));
        found.forEach((s) => void putSavedBg(s));
        localStorage.setItem(key, "1");
      }
      setList((now) => [...now, ...found.filter((f) => !now.some((s) => same(s, f)))]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const put = (s: SavedBg) => {
    setList((l) => [...l.filter((x) => x.id !== s.id), s]);
    void putSavedBg(s);
  };
  return {
    list: [...list].sort((a, b) => Number(!!b.fav) - Number(!!a.fav) || b.at - a.at),
    put,
    add: (bg: What) => {
      const known = list.find((s) => same(s, bg));
      put(known ? { ...known, at: Date.now() } : fresh(list, bg));
    },
    drop: (id: string) => {
      setList((l) => l.filter((s) => s.id !== id));
      void dropSavedBg(id);
    },
  };
}

/** Colar de novo com outro espaçamento continua sendo o mesmo shader. */
const tight = (code: string) => code.replace(/\s+/g, "");
type What = Pick<SavedBg, "name" | "code" | "media" | "mkind">;
const same = (a: Omit<What, "name">, b: Omit<What, "name">) => (a.code && b.code ? tight(a.code) === tight(b.code) : !!a.media && a.media === b.media);

/** Dois com o mesmo nome ganham número. */
function fresh(list: SavedBg[], { name, code, media, mkind }: What): SavedBg {
  let label = name;
  for (let i = 2; list.some((s) => s.name === label); i++) label = `${name} ${i}`;
  return { id: newId(), name: label, code, media, mkind, at: Date.now() };
}

function Shot({ bg: { code, media, mkind } }: { bg: SavedBg }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (media) {
      let live = true;
      void mediaUrl(media).then((u) => live && setUrl(u));
      return () => void (live = false);
    }
    const t = setTimeout(() => {
      if (!code) return;
      try {
        setUrl(shaderShot(code));
      } catch {
        setUrl(null); // não desenha nesta placa: fica o quadro vazio
      }
    });
    return () => clearTimeout(t);
  }, [code, media]);
  if (url && mkind === "video") return <video className="ap-bg ap-imported" src={url} muted preload="metadata" />;
  return url ? <img className="ap-bg ap-imported" src={url} alt="" /> : null;
}

export function BgShelf({ shelf, using, off, onTry, onUse }: { shelf: ReturnType<typeof useSavedBgs>; using: Omit<What, "name">; off: boolean; onTry: (s: SavedBg | null) => void; onUse: (s: SavedBg) => void }) {
  const [asking, setAsking] = useState<SavedBg | null>(null);
  const [gone, setGone] = useState<SavedBg | null>(null);
  if (!shelf.list.length && !gone) return null;
  return (
    <div className="ap-group confirm-at pv-shelf">
      <span className="label">Seus fundos</span>
      <div className="pv-bgs" onPointerLeave={() => onTry(null)}>
        {shelf.list.map((s) => (
          <div key={s.id} className="pv-saved" onPointerMove={() => !off && onTry(s)}>
            <button type="button" className={same(s, using) ? "ap-bgitem on" : "ap-bgitem"} aria-pressed={same(s, using)} disabled={off} title={s.name} onClick={() => onUse(s)}>
              <span className="thumb"><Shot bg={s} /></span>
              <span className="cap"><span className="t">{s.name}</span></span>
            </button>
            <button type="button" className="pv-chip star" aria-pressed={!!s.fav} aria-label={s.fav ? `Tirar ${s.name} dos favoritos` : `Favoritar ${s.name}`} title={s.fav ? "Tirar dos favoritos" : "Favoritar"} onClick={() => shelf.put({ ...s, fav: !s.fav })}><Star size={12} /></button>
            <button type="button" className="pv-chip bin" aria-label={`Apagar ${s.name}`} title="Apagar" onClick={() => setAsking(s)}><Trash2 size={12} /></button>
          </div>
        ))}
      </div>
      {asking && (
        <ConfirmBox action="Apagar" onCancel={() => setAsking(null)} onConfirm={() => {
          shelf.drop(asking.id);
          setGone(asking);
          setAsking(null);
        }}>{`Apagar “${asking.name}” dos seus fundos? Quem já usa continua com ele.`}</ConfirmBox>
      )}
      {gone && <UndoNote key={gone.id} onUndo={() => (shelf.put(gone), setGone(null))} onGone={() => setGone(null)}>{`Fundo apagado: ${gone.name}`}</UndoNote>}
    </div>
  );
}
