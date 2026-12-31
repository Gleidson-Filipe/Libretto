import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { mediaUrl } from "../../lib/presentations";
import type { Card } from "./deck";

/** Peças que os cartões e os mockups dividem: texto editável e imagem ou vídeo guardado. */

type TextProps = { v: string | undefined; on: boolean; set: (v: string) => void; className?: string; hint?: string };

/** Texto que vira editável no próprio cartão (duplo clique). */
export function T({ v, on, set, className, hint }: TextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (ref.current && document.activeElement !== ref.current && ref.current.textContent !== (v ?? "")) ref.current.textContent = v ?? "";
  }, [v, on]);
  if (!on && !v) return null;
  return (
    <span
      ref={ref}
      className={["pv-t", className].filter(Boolean).join(" ")}
      contentEditable={on ? "plaintext-only" : undefined} spellCheck={false}
      suppressContentEditableWarning
      data-hint={hint}
      onBlur={(e) => {
        const next = (e.currentTarget.textContent ?? "").replace(/\s+/g, " ").trim();
        if (on && next !== (v ?? "")) set(next);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== "Escape") return;
        e.preventDefault();
        e.currentTarget.blur();
      }}
    />
  );
}

export function Media({ id, kind, live, look }: { id: string; kind: "image" | "video"; live?: boolean; look?: Card["look"] }) {
  const [url, setUrl] = useState<string | null | undefined>();
  useEffect(() => {
    let on = true;
    void mediaUrl(id).then((u) => on && setUrl(u));
    return () => {
      on = false;
    };
  }, [id]);
  if (!url) return <span className="pv-media empty">{url === null ? "Arquivo não encontrado" : ""}</span>;
  return kind === "video" ? <video className="pv-media" src={url} muted={!(live && look?.sound)} loop={!look?.once} playsInline autoPlay={live} controls={!live} /> : <img className="pv-media" src={url} alt="" draggable={false} />;
}
