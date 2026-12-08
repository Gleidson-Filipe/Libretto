import type { CSSProperties } from "react";
import { Icon } from "./icons";
import { afterDoor, sceneChips, sceneSteps } from "./data";

/**
 * Cena animada controlada "Porta de entrada" (U1Z5AK): → avança um passo, ← retrai.
 * O visor desenha o passo atual (1..5) com transições de 0,6 s ("suave").
 * As miniaturas dos passos são o mesmo desenho reduzido (118/680).
 */
export function DoorScene({ step, style }: { step: number; style?: CSSProperties }) {
  const open = step >= 3;
  const through = step === 4;
  const reveal = step >= 5;
  return (
    <div className={["ap-door", open && "open", through && "through", reveal && "reveal"].filter(Boolean).join(" ")} style={style}>
      <span className="floor" />
      <span className="jamb" />
      <span className="gap" />
      <span className="floor-light" />
      <span className="leaf" />
      <span className={step === 2 ? "knob turned" : "knob"} />
      <span className="glow" />
      <span className="side left" />
      <span className="side right" />
      <span className="word">Um horário.</span>
    </div>
  );
}

type Props = {
  step: number;
  setStep: (s: number) => void;
  after: string;
  setAfter: (a: (typeof afterDoor)[number]["id"]) => void;
};

export function SceneCanvas({ step, setStep, after, setAfter }: Props) {
  return (
    <>
      <div className="ap-scene-card" style={{ left: 330, top: 64, width: 720 }} data-step={1}>
        <div className="head">
          <Icon name="door-open" size={16} color="#2453FF" />
          <span className="title">Cena animada · Porta de entrada</span>
          <span className="badge">passo {step} de 5</span>
        </div>
        <div className="viewer">
          <DoorScene step={step} />
        </div>
        <div className="chips">
          {sceneChips.map((c) => (
            <span key={c.label}>
              <Icon name={c.icon} size={13} />
              {c.label}
            </span>
          ))}
        </div>
      </div>

      <div className="ap-scene-card steps" style={{ left: 330, top: 600, width: 720 }}>
        <div className="head">
          <span className="title">Passos da cena</span>
          <button type="button" className="ap-keycap" aria-label="Voltar um passo" disabled={step <= 1} onClick={() => setStep(step - 1)}>
            <Icon name="arrow-left" size={13} />
          </button>
          <span className="hint">volta</span>
          <button type="button" className="ap-keycap" aria-label="Avançar um passo" disabled={step >= 5} onClick={() => setStep(step + 1)}>
            <Icon name="arrow-right" size={13} />
          </button>
          <span className="hint">avança</span>
        </div>
        <div className="frames">
          {sceneSteps.map((label, i) => (
            <button
              key={label}
              type="button"
              className={i + 1 === step ? "frame on" : "frame"}
              aria-pressed={i + 1 === step}
              onClick={() => setStep(i + 1)}
            >
              <span className="thumb">
                <DoorScene step={i + 1} style={{ transform: `scale(${118 / 680})`, transformOrigin: "0 0" }} />
              </span>
              <span className="caption">
                <span className="n">{i + 1}</span>
                {label}
              </span>
            </button>
          ))}
        </div>
        <div className="after">
          <span>Depois da porta, mostrar:</span>
          {afterDoor.map((a) => (
            <button key={a.id} type="button" className={a.id === after ? "on" : ""} aria-pressed={a.id === after} onClick={() => setAfter(a.id)}>
              <Icon name={a.icon} size={12} />
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
