import { useState } from "react";
import { Undo2 } from "lucide-react";

/** Tempo do "Desfazer" depois de tirar alguma coisa. */
const UNDO_MS = 6000;

/** O que acabou de sair, com "Desfazer". A barra encolhe e a linha some; com o foco do teclado nela, a barra para (o mouse não conta: depois do clique ele já está em cima). */
export function UndoNote({ children, onUndo, onGone }: { children: string; onUndo: () => void; onGone: () => void }) {
  const [held, setHeld] = useState(false);
  return (
    <p className={held ? "undo-note timed held" : "undo-note timed"} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <span title={children}>{children}</span>
      <button type="button" onClick={onUndo}>
        <Undo2 />
        Desfazer
      </button>
      {/* O tempo que falta: a própria barra decide a hora de sumir. */}
      <i aria-hidden="true" style={{ animationDuration: `${UNDO_MS}ms` }} onAnimationEnd={onGone} />
    </p>
  );
}
