import { useState, type ReactNode } from "react";
import { Check } from "lucide-react";

export type Option = [value: number | string, label: string];

/** Menu no tema do app, no lugar do <select> do Windows. `children` é o que aparece fechado. */
export function Choice({ className, label, value, options, onChange, children }: {
  className: string;
  label: string;
  value: number | string;
  options: Option[];
  onChange: (v: string) => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find(([v]) => v === value)?.[1];
  return (
    <span
      className="choice"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <button type="button" className={className} aria-label={`${label}: ${current}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        {children}
      </button>
      {open && (
        <span className="choice-menu" role="group" aria-label={label}>
          {options.map(([v, text]) => (
            <button
              key={v}
              type="button"
              aria-pressed={v === value}
              onClick={() => {
                onChange(String(v));
                setOpen(false);
              }}
            >
              {text}
              {v === value && <Check />}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}
