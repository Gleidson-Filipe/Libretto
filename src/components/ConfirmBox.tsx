import { useEffect, useRef } from "react";
import { Button } from "./Button";

type Props = { children: string; action: string; onCancel: () => void; onConfirm: () => void };

/** Confirmação que flutua sob o botão que apaga. Vai dentro de um `.confirm-at`, junto do botão. Esc ou clicar fora cancela. */
export function ConfirmBox({ children, action, onCancel, onConfirm }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const cancel = useRef(onCancel);
  cancel.current = onCancel;
  useEffect(() => {
    box.current?.scrollIntoView({ block: "nearest" });
    const outside = (e: PointerEvent) => {
      if (!box.current?.parentElement?.contains(e.target as Node)) cancel.current();
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") cancel.current();
    };
    window.addEventListener("pointerdown", outside, true);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("keydown", esc);
    };
  }, []);
  return (
    <div className="confirm-box" ref={box} role="alertdialog" aria-label={children} onClick={(e) => e.stopPropagation()}>
      <p>{children}</p>
      <div className="confirm-row">
        <Button size="apply" autoFocus onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="primary" size="apply" onClick={onConfirm}>
          {action}
        </Button>
      </div>
    </div>
  );
}
