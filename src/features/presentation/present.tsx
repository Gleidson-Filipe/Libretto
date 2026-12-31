import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./icons";
import { chapters, type Chapter } from "./data";

/** Faixa de capítulos do modo Apresentar (jvfDN › u9Pblj): nome + barra de progresso. */
export function ChapterBand({ list = chapters, chapter, step }: { list?: Chapter[]; chapter: number; step: number }) {
  return (
    <div className="ap-band">
      {list.map((c, i) => {
        const state = i < chapter ? "done" : i === chapter ? "now" : "next";
        const fill = i < chapter ? 1 : i === chapter ? step / c.steps : 0;
        return (
          <div key={c.n} className={`ap-band-ch ${state}`} aria-current={i === chapter ? "step" : undefined}>
            <span className="label">
              <span className="n">{c.n}</span>
              <span className="t">{c.title}</span>
            </span>
            <span className="bar"><i style={{ width: `${fill * 100}%` }} /></span>
          </div>
        );
      })}
    </div>
  );
}

/** Dica no canto (some em 3 s). */
export function PresentHint({ step, steps }: { step: number; steps: number }) {
  const [shown, setShown] = useState(true);
  useLayoutEffect(() => {
    setShown(true);
    const t = setTimeout(() => setShown(false), 3000);
    return () => clearTimeout(t);
  }, [step]);
  return (
    <div className={shown ? "ap-hint" : "ap-hint gone"} aria-live="polite">
      <span>Esc sai</span>
      <span>← → etapas</span>
      <span className="mono">{step}/{steps}</span>
    </div>
  );
}

/** Palco de 1440×900 que escala para caber na janela, como o pen. */
export function Stage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setS(Math.min(el.clientWidth / 1440, el.clientHeight / 900));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="ap-stage-wrap" ref={ref}>
      <div className="ap-stage" style={{ transform: `translate(-50%, -50%) scale(${s})` }}>{children}</div>
    </div>
  );
}

/** Etapa 2 do Capítulo 3 em foco (jvfDN): o dado ocupa o centro, vizinhos esmaecidos. */
export function FocusCap3Dado() {
  return (
    <Stage>
      <div className="ap-focus-grid" />
      <svg className="ap-links" width={1440} height={900} viewBox="0 0 1440 900" aria-hidden="true">
        <path d="M-10 300 C255 300 255 450 520 450" fill="none" stroke="#E8572B" strokeWidth={4} strokeLinecap="round" />
        <path d="M1180 560 C1310 560 1310 780 1440 780" fill="none" stroke="#6F746F" strokeWidth={3} strokeLinecap="round" />
      </svg>
      <div className="ap-fnode side" style={{ left: -170, top: 250, width: 300 }}>
        <span className="k">Capítulo 3</span>
        <span className="t">A urgência que podia esperar</span>
      </div>
      <div className="ap-fnode main" style={{ left: 520, top: 230, width: 660 }}>
        <div className="head">
          <Icon name="chart-no-axes-column" size={24} />
          <span>Dado</span>
        </div>
        <div className="num">+8,2%</div>
        <div className="row">mensagens fora do horário no primeiro ano de remoto</div>
      </div>
      <span className="ap-fdot" style={{ left: 513, top: 443 }} />
      <span className="ap-fdot" style={{ left: 1173, top: 553 }} />
      <div className="ap-fnode side next" style={{ left: 1290, top: 700, width: 360 }}>
        <span className="q">“Recebo mensagem às 23h e é sempre…”</span>
      </div>
      <span className="ap-cursor" style={{ left: 1110, top: 470 }} />
    </Stage>
  );
}
