import { Fragment, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type PillOption<T extends string> = {
  id: T;
  label: ReactNode;
  /** Segunda linha (tipo de vídeo na Ficha). */
  sub?: ReactNode;
  count?: ReactNode;
  disabled?: boolean;
  hint?: string;
};

type Props<T extends string> = {
  options: PillOption<T>[];
  value: T | null;
  onChange: (id: T) => void;
  label: string;
  /** Raio do trilho; o aro soma 1,5. */
  radius: number;
  /** Padding da tecla solta [vertical, horizontal]; a apertada perde 1,5 de cada lado. */
  pad: [number, number];
  fontSize: number;
  /** Cor do rótulo das teclas soltas. */
  tone?: "text-2" | "text-3";
  /** Ocupa a largura toda, com teclas iguais. */
  block?: boolean;
  /** Rótulo alinhado à esquerda, em duas linhas (tipo de vídeo). */
  stacked?: boolean;
  /** Largura fixa do pen (com block, as teclas dividem essa largura). */
  width?: number;
};

type Rect = { left: number; width: number; down: boolean };

/**
 * Pílula de teclas (pen: "Pílula com sombra / X" > "Aro / X" > trilho).
 * A tecla apertada fica num vão de 1,5 px; as divisórias vizinhas viram parede;
 * cada tecla projeta a própria sombra, e a apertada quase nenhuma.
 */
export function Pill<T extends string>({ options, value, onChange, label, radius, pad, fontSize, tone = "text-2", block, stacked, width }: Props<T>) {
  const on = options.findIndex((o) => o.id === value);
  const trackRef = useRef<HTMLDivElement>(null);
  const [rects, setRects] = useState<Rect[]>([]);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => {
      const keys = Array.from(track.querySelectorAll<HTMLElement>(":scope > .key"));
      const total = track.offsetWidth + 3;
      const next = keys.map((k, i) => {
        const start = i === 0 ? 0 : (keys[i - 1].offsetLeft + keys[i - 1].offsetWidth) + 1.5;
        const end = i === keys.length - 1 ? total : k.offsetLeft + k.offsetWidth + 1.5;
        return { left: start, width: end - start, down: i === on };
      });
      setRects(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    return () => ro.disconnect();
  }, [on, options.length]);

  const style = {
    "--r": `${radius}px`,
    "--pv": `${pad[0]}px`,
    "--ph": `${pad[1]}px`,
    "--fs": `${fontSize}px`,
    "--tone": `var(--${tone})`,
    ...(width ? { width, maxWidth: "100%" } : {}),
  } as CSSProperties;

  const last = options.length - 1;

  return (
    <div className={["pill", block && "block", stacked && "stacked"].filter(Boolean).join(" ")} style={style} role="group" aria-label={label}>
      <div className="pill-shadows" aria-hidden="true">
        {rects.map((r, i) => (
          <span
            key={i}
            className={[r.down ? "down" : "", i === 0 ? "first" : "", i === last ? "last" : ""].join(" ")}
            style={{ left: r.left, width: r.width }}
          />
        ))}
      </div>
      <div className="pill-aro">
        <div className="pill-track" ref={trackRef}>
          {options.map((o, i) => {
            const isOn = i === on;
            const wall = i === on || i - 1 === on;
            const pos = i === 0 ? "first" : i === last ? "last" : "";
            return (
              <Fragment key={o.id}>
                {i > 0 && <span className={wall ? "divider wall" : "divider"} aria-hidden="true" />}
                <button
                  type="button"
                  className={["key", pos, isOn && "on"].filter(Boolean).join(" ")}
                  aria-pressed={isOn}
                  disabled={o.disabled}
                  title={o.hint}
                  onClick={() => onChange(o.id)}
                >
                  <span className="face">
                    <span className="label">{o.label}</span>
                    {o.sub && <span className="sub">{o.sub}</span>}
                    {o.count !== undefined && <span className="count mono">{o.count}</span>}
                  </span>
                </button>
              </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}
