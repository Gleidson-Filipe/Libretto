import { ChevronDown, LassoSelect, Minus, Plus, Quote, Spline, Timer } from "lucide-react";
import { Pick } from "./ColorPicker";
import { easeIds, eases, STEP_TIME } from "./motion";
import type { Card, Scene } from "./deck";

/** Opções da cena selecionada: tempo e movimento do passo em que ela está, e a fala que ela acompanha. */
export function SceneOptions({ card: c, step, spoken, onChange, onMark }: { /** Marcar no palco o que o designer deve mudar. */ onMark: () => void; card: Card; step: number; /** Falas do capítulo. */ spoken: { id: string; text: string }[]; onChange: (patch: Partial<Card>) => void }) {
  const scene = c.scene!;
  // O movimento é o de chegar ao passo: no primeiro, vale o do seguinte.
  const i = Math.min(scene.steps.length, Math.max(2, step)) - 1;
  const now = scene.steps[i];
  const dur = now.dur ?? STEP_TIME;
  const ease = now.ease ?? "suave";
  const put = (patch: Partial<Scene["steps"][number]>, all = false) => onChange({ scene: { ...scene, steps: scene.steps.map((s, k) => (all || k === i ? { ...s, ...patch } : s)) } });
  const time = (d: number) => put({ dur: Math.min(6, Math.max(0.2, Math.round((dur + d) * 10) / 10)) });
  const said = spoken.find((s) => c.from?.includes(s.id));
  return (
    <div className="pv-opts" role="group" aria-label="Opções da cena" onMouseDown={(e) => e.preventDefault()}>
      <button type="button" title="Clique numa parte da cena ou circule, e diga o que deve mudar" onClick={onMark}><LassoSelect size={14} />Marcar o que mudar</button>
      <i />
      <span className="cap" title="O tempo e o movimento são os deste passo"><Timer size={14} />Passo {i + 1}</span>
      <button type="button" title="Mais rápido" aria-label="Mais rápido" disabled={dur <= 0.2} onClick={() => time(-0.1)}><Minus size={14} /></button>
      <span className="mono" title="Duração do passo">{dur.toLocaleString("pt-BR", { minimumFractionDigits: 1 })} s</span>
      <button type="button" title="Mais devagar" aria-label="Mais devagar" disabled={dur >= 6} onClick={() => time(0.1)}><Plus size={14} /></button>
      <Pick label="Movimento do passo" className="list" face={<><Spline size={14} />{eases[ease].label}<ChevronDown size={12} /></>}>
        {(close) => easeIds.map((e) => <button key={e} type="button" aria-pressed={e === ease} onClick={() => { put({ ease: e }); close(); }}>{eases[e].label}<span className="hint">{eases[e].hint}</span></button>)}
      </Pick>
      <button type="button" title="O mesmo tempo e movimento em todos os passos" onClick={() => put({ dur, ease }, true)}>Usar em todos</button>
      {spoken.length > 0 && (
        <>
          <i />
          <Pick label={said ? `Fala da cena: ${said.text}` : "A fala que esta cena acompanha"} className="list said" face={<><Quote size={14} />{said ? "Fala ligada" : "Ligar a uma fala"}<ChevronDown size={12} /></>}>
            {(close) => (
              <>
                {spoken.map((s) => <button key={s.id} type="button" aria-pressed={s === said} onClick={() => { onChange({ from: [s.id] }); close(); }}>{s.text}</button>)}
                {said && <button type="button" onClick={() => { onChange({ from: undefined }); close(); }}>Nenhuma fala</button>}
              </>
            )}
          </Pick>
        </>
      )}
    </div>
  );
}
