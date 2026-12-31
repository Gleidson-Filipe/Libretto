import { Fragment, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, ListOrdered, Minus, Plus, Scan } from "lucide-react";
import { chapters, type Chapter } from "./data";

/** Peças das barras (versão C), usadas pela apresentação de verdade e pela de exemplo do pen. */

export const ZOOMS = [50, 65, 80, 100, 125, 150];

/* ---------- Botão de ícone com sulco (Sulco / X: r12, padding 2; face 32×30, r10) ---------- */

export function IconButton({ label, on, onClick, disabled, children }: { label: string; on?: boolean; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <span className={on ? "groove ap-g is-on" : "groove ap-g"}>
      <button type="button" className="btn secondary ap-ib" aria-label={label} title={label} aria-pressed={on} onClick={onClick} disabled={disabled}>
        {children}
      </button>
    </span>
  );
}

/* ---------- Capítulos (pílula com sombra por tecla, i7z4A; um número por capítulo, nunca por cartão: não caberia) ---------- */

export function ChapterPill({ list = chapters, chapter, content, onPrev, onNext, onGo, onName }: {
  list?: Chapter[]; chapter: number; content: boolean; onPrev: () => void; onNext: () => void; onGo: (chapter: number) => void;
  /** Clique no nome: abre a lista de capítulos. */
  onName?: () => void;
}) {
  const ch = list[chapter];
  // Com muitos capítulos, só os vizinhos do atual; a lista inteira abre no nome.
  const first = Math.max(0, Math.min(chapter - 3, list.length - 7));
  const near = list.map((_, i) => i).slice(first, first + 7);
  const trackRef = useRef<HTMLDivElement>(null);
  const [rects, setRects] = useState<{ left: number; width: number; down: boolean }[]>([]);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => {
      const keys = Array.from(track.querySelectorAll<HTMLElement>(":scope > .ap-k")).filter((k) => k.offsetWidth);
      const total = track.offsetWidth + 3;
      setRects(
        keys.map((k, i) => {
          const start = i === 0 ? 0 : keys[i - 1].offsetLeft + keys[i - 1].offsetWidth + 1.5;
          const end = i === keys.length - 1 ? total : k.offsetLeft + k.offsetWidth + 1.5;
          return { left: start, width: end - start, down: k.classList.contains("on") };
        }),
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    return () => ro.disconnect();
  }, [chapter, list.length]);

  const last = rects.length - 1;
  return (
    <div className="pill ap-chpill" style={{ "--r": "14px" } as CSSProperties} role="group" aria-label="Capítulos">
      {!content && (
        <div className="pill-shadows" aria-hidden="true">
          {rects.map((r, i) => (
            <span key={i} className={[r.down && "down", i === 0 && "first", i === last && "last"].filter(Boolean).join(" ")} style={{ left: r.left, width: r.width }} />
          ))}
        </div>
      )}
      <div className="pill-aro">
        <div className="pill-track" ref={trackRef}>
          <button type="button" className="ap-k chev" aria-label="Capítulo anterior" disabled={chapter === 0} onClick={onPrev}>
            <ChevronLeft size={15} />
          </button>
          <span className="divider" />
          <span className="ap-k chname" title={`Cap. ${ch.n} · ${ch.title}`}>
            {onName ? <button type="button" onClick={onName}>Cap. {ch.n} · {ch.title}</button> : <span>Cap. {ch.n} · {ch.title}</span>}
          </span>
          <span className="divider" />
          <button type="button" className="ap-k chev" aria-label="Próximo capítulo" disabled={chapter === list.length - 1} onClick={onNext}>
            <ChevronRight size={15} />
          </button>
          {list.length > 1 && near.map((i) => {
            const on = i === chapter;
            return (
              <Fragment key={i}>
                <span className={["divider", !content && (on || i - 1 === chapter) && "wall", Math.abs(i - chapter) > 1 && "far"].filter(Boolean).join(" ")} />
                <button type="button" className={["ap-k", "num", on && "on", Math.abs(i - chapter) > 1 && "far"].filter(Boolean).join(" ")} title={list[i].title} aria-label={`Capítulo ${i + 1}`} aria-pressed={on} onClick={() => onGo(i)}>
                  <span className="face">{i + 1}</span>
                </button>
              </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------- Zoom (AHJeE) e minimapa (zhMOS) ---------- */

export function ZoomPill({ zoom, min = zoom === ZOOMS[0], max = zoom === ZOOMS[ZOOMS.length - 1], content, onOut, onIn, onFit, order, onOrder }: { zoom: number; min?: boolean; max?: boolean; content: boolean; onOut: () => void; onIn: () => void; onFit: () => void; /** Números da ordem nos cartões. */ order?: boolean; onOrder?: () => void }) {
  return (
    <div className={content ? "ap-zoom content" : "ap-zoom"} role="group" aria-label="Zoom">
      <div className="pill-track">
        <button type="button" className="ap-zk" aria-label="Diminuir o zoom" disabled={min} onClick={onOut}><Minus size={15} /></button>
        <span className="divider" />
        <button type="button" className="ap-zk" aria-label="Aumentar o zoom" disabled={max} onClick={onIn}><Plus size={15} /></button>
        <span className="divider" />
        <span className="ap-zpct mono">{zoom}%</span>
        <span className="divider" />
        <button type="button" className="ap-zk" aria-label="Enquadrar tudo" onClick={onFit}><Scan size={15} /></button>
        {onOrder && (
          <>
            <span className="divider" />
            <button type="button" className={order ? "ap-zk key on" : "ap-zk key"} title={order ? "Esconder a ordem dos cartões" : "Mostrar a ordem em que os cartões aparecem"} aria-label="Ordem dos cartões" aria-pressed={!!order} onClick={onOrder}><span className="face"><ListOrdered size={15} /></span></button>
          </>
        )}
      </div>
    </div>
  );
}
