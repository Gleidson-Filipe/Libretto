import { Icon } from "./icons";

/** Caixa de pedido: cresce com o texto e rola quando fica alta. Enter envia; Shift+Enter quebra a linha. */
export function AskField({ value, onChange, onSend, placeholder, label, off, autoFocus }: { value: string; onChange: (t: string) => void; onSend: () => void; placeholder: string; label: string; off?: boolean; autoFocus?: boolean }) {
  const send = () => value.trim() && !off && onSend();
  return (
    <form className="pv-askfield" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <textarea
        rows={1} value={value} placeholder={placeholder} aria-label={label} autoFocus={autoFocus} onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
          e.preventDefault();
          send();
        }}
      />
      <button type="submit" title="Enviar (Enter)" aria-label="Enviar" disabled={!value.trim() || off}><Icon name="arrow-up" size={14} /></button>
    </form>
  );
}
