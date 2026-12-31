import { useEffect, useRef, type PointerEvent as RPointerEvent } from "react";
import { createPortal } from "react-dom";
import type { ScreenShot } from "../../lib/backend";

/** Pixels à mostra na lupa, de um lado ao outro (ímpar, para ter um no centro). */
const SPAN = 11;

/** Conta-gotas com prévia: a cor sai da foto da tela, tirada antes de a prévia mudar o cartão. */
export function Dropper({ shot, onMove, onPick, onCancel }: { shot: ScreenShot; onMove: (hex: string) => void; onPick: (hex: string) => void; onCancel: () => void }) {
  const lens = useRef<HTMLDivElement>(null);
  const zoom = useRef<HTMLCanvasElement>(null);
  const code = useRef<HTMLSpanElement>(null);
  const cancel = useRef(onCancel);
  cancel.current = onCancel;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      // Com o conta-gotas na mão, o teclado é dele.
      e.stopImmediatePropagation();
      if (e.key !== "Escape") return;
      e.preventDefault();
      cancel.current();
    };
    const gone = () => cancel.current();
    window.addEventListener("keydown", key, true);
    window.addEventListener("resize", gone);
    return () => {
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("resize", gone);
    };
  }, []);

  const spot = (e: RPointerEvent) => [shot.x + Math.floor(e.clientX * devicePixelRatio), shot.y + Math.floor(e.clientY * devicePixelRatio)] as const;
  const at = (x: number, y: number): [number, number, number] => {
    const i = (Math.min(shot.h - 1, Math.max(0, y)) * shot.w + Math.min(shot.w - 1, Math.max(0, x))) * 4;
    return [shot.px[i + 2], shot.px[i + 1], shot.px[i]];
  };
  const hexAt = (e: RPointerEvent) => `#${at(...spot(e)).map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  const move = (e: RPointerEvent) => {
    const [x, y] = spot(e);
    const hex = hexAt(e);
    const g = zoom.current!.getContext("2d")!;
    const half = (SPAN - 1) / 2;
    const image = g.createImageData(SPAN, SPAN);
    for (let j = 0; j < SPAN; j++) for (let i = 0; i < SPAN; i++) image.data.set([...at(x + i - half, y + j - half), 255], (j * SPAN + i) * 4);
    g.putImageData(image, 0, 0);
    code.current!.textContent = hex;
    // A lupa fica ao lado do mouse e troca de lado perto da beirada.
    const { offsetWidth: w, offsetHeight: h } = lens.current!;
    lens.current!.style.translate = `${e.clientX + 24 + w > innerWidth ? e.clientX - 24 - w : e.clientX + 24}px ${e.clientY + 24 + h > innerHeight ? e.clientY - 24 - h : e.clientY + 24}px`;
    lens.current!.style.visibility = "visible";
    onMove(hex);
  };

  return createPortal(
    <div
      className="pv-dropper"
      onPointerMove={(e) => { e.stopPropagation(); move(e); }}
      // Segurando o botão, dá para sair da janela e pegar uma cor de fora.
      onPointerDown={(e) => { e.stopPropagation(); if (e.button === 0) e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerUp={(e) => { e.stopPropagation(); if (e.button === 0) onPick(hexAt(e)); }}
      onPointerOver={(e) => e.stopPropagation()}
      onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); onCancel(); }}
    >
      <div ref={lens} className="lens" style={{ visibility: "hidden" }}>
        <canvas ref={zoom} width={SPAN} height={SPAN} />
        <span ref={code} className="hex" />
      </div>
    </div>,
    document.body,
  );
}
