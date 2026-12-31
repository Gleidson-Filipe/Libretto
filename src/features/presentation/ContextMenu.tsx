import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent as RMouseEvent } from "react";

export type MenuItem = { label: string; keys?: string; off?: boolean; run: () => void };
/** Grupos separados por um traço. */
export type MenuAt = { x: number; y: number; label: string; groups: MenuItem[][] };

/** Menu do botão direito, no lugar do menu do navegador. Setas andam, Enter escolhe, Esc fecha. */
export function ContextMenu({ at, onClose }: { at: MenuAt; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState<{ left: number; top: number } | null>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useLayoutEffect(() => {
    const { offsetWidth: w, offsetHeight: h } = ref.current!;
    setSpot({ left: Math.max(8, Math.min(at.x, innerWidth - w - 8)), top: Math.max(8, at.y + h + 8 <= innerHeight ? at.y : Math.min(at.y - h, innerHeight - h - 8)) });
  }, [at]);
  useEffect(() => {
    const out = (e: Event) => !ref.current?.contains(e.target as Node) && close.current();
    const gone = () => close.current();
    const key = (e: KeyboardEvent) => {
      // Com o menu aberto, o teclado é dele.
      e.stopPropagation();
      if (e.key === "Escape" || e.key === "Tab") {
        e.preventDefault();
        return close.current();
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      const all = [...ref.current!.querySelectorAll<HTMLElement>("button:not(:disabled)")];
      const i = all.indexOf(document.activeElement as HTMLElement);
      const down = e.key === "ArrowDown";
      all[i < 0 ? (down ? 0 : all.length - 1) : (i + (down ? 1 : -1) + all.length) % all.length]?.focus();
    };
    window.addEventListener("pointerdown", out, true);
    window.addEventListener("wheel", out, true);
    window.addEventListener("keydown", key, true);
    window.addEventListener("resize", gone);
    window.addEventListener("blur", gone);
    return () => {
      window.removeEventListener("pointerdown", out, true);
      window.removeEventListener("wheel", out, true);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("resize", gone);
      window.removeEventListener("blur", gone);
    };
  }, []);
  return (
    <div
      ref={ref} className="pv-ctx" role="menu" aria-label={at.label} style={spot ?? { left: 0, top: 0, visibility: "hidden" }}
      onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }} onMouseDown={(e) => e.preventDefault()}
    >
      {at.groups.filter((g) => g.length).map((g, i) => (
        <div key={i} role="group">
          {g.map((m) => (
            <button key={m.label} type="button" role="menuitem" disabled={m.off} onClick={() => { close.current(); m.run(); }}>
              <span>{m.label}</span>{m.keys && <kbd>{m.keys}</kbd>}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Campo ou texto em edição sob o mouse. */
export const fieldOf = (e: RMouseEvent) => (e.target as HTMLElement).closest<HTMLElement>("input:not([type=file]), textarea, [contenteditable]:not([contenteditable=false])");

/** Recortar, copiar e colar num campo de texto. */
export function textItems(el: HTMLElement, onFail: (m: string) => void): MenuItem[][] {
  const input = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el : null;
  const some = input ? input.selectionStart !== input.selectionEnd : !!getSelection()?.toString();
  const run = (cmd: string, value?: string) => {
    el.focus();
    document.execCommand(cmd, false, value);
  };
  return [
    [
      { label: "Recortar", keys: "Ctrl+X", off: !some, run: () => run("cut") },
      { label: "Copiar", keys: "Ctrl+C", off: !some, run: () => run("copy") },
      {
        label: "Colar", keys: "Ctrl+V", run: () => void navigator.clipboard.readText().then(
          (t) => t && run("insertText", input instanceof HTMLTextAreaElement ? t : t.replace(/\s+/g, " ")),
          () => onFail("Não consegui ler o que foi copiado. Use Ctrl+V."),
        ),
      },
    ],
    [{ label: "Selecionar tudo", keys: "Ctrl+A", run: () => run("selectAll") }],
  ];
}
