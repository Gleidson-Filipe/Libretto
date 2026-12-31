import { useRef, type MouseEvent, type PointerEvent } from "react";

export type Spot = { clientX: number; clientY: number };

/**
 * Item da Biblioteca que se clica ou se arrasta para o canvas. São eventos de ponteiro, porque no
 * Windows o Tauri fica com o arrastar e soltar do navegador.
 */
export function useCarry() {
  /** O arraste acabou de terminar: o clique que vem junto não conta. */
  const dragged = useRef(false);
  return (act: (at?: Spot) => void) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      const from = e.currentTarget;
      const { clientX: x0, clientY: y0 } = e;
      let ghost: HTMLElement | null = null;
      const move = (ev: globalThis.PointerEvent) => {
        if (!ghost) {
          if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return;
          ghost = document.createElement("div");
          const art = from.querySelector(".pv-lib-art");
          ghost.className = art ? "pv-ghost" : "pv-ghost icon";
          ghost.append((art ?? from.querySelector("svg")!).cloneNode(true));
          from.closest(".ap-live")!.append(ghost);
        }
        ghost.style.translate = `${ev.clientX}px ${ev.clientY}px`;
        ghost.classList.toggle("over", over(ev));
      };
      const over = (ev: Spot) => {
        const el = document.elementFromPoint(ev.clientX, ev.clientY);
        return !!el?.closest(".ap-canvas") && !el.closest(".ap-panel");
      };
      const end = (ev?: Spot) => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", cancel);
        window.removeEventListener("keydown", key, true);
        if (!ghost) return;
        ghost.remove();
        dragged.current = true;
        setTimeout(() => (dragged.current = false));
        if (ev && over(ev)) act({ clientX: ev.clientX, clientY: ev.clientY });
      };
      const cancel = () => end();
      const key = (ev: KeyboardEvent) => {
        if (ev.key !== "Escape" || !ghost) return;
        ev.stopPropagation();
        end();
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", cancel);
      window.addEventListener("keydown", key, true);
    },
    onClick: (_e: MouseEvent) => {
      if (!dragged.current) act();
    },
  });
}
