import { useEffect, useState } from "react";
import { PenLine, TriangleAlert } from "lucide-react";
import { Button } from "../../components/Button";
import { Pill } from "../../components/Pill";
import { baseItems, minCoherent, targets, type DurationMode } from "./data";
import type { Setup } from "./Script";
import type { ProjectDoc } from "../../lib/projectDoc";
import { briefingForAi, type BriefingDoc } from "../briefing/api";
import { studyGroup, type GroupStudy } from "./reference";

type Props = {
  setup: Setup;
  setSetup: (fn: (s: Setup) => Setup) => void;
  onWrite: () => void;
  project: ProjectDoc | null;
  /** Já há um roteiro: volta a ele sem escrever outro. */
  onBack?: () => void;
  /** Cartão de erro de IA, no topo da coluna (pen "Estado / Roteiro — erro de IA"). */
  error?: React.ReactNode;
};

/** "O que o roteirista vai usar", a partir do que está gravado no projeto. */
function realItems(p: ProjectDoc) {
  const b = p.briefing as BriefingDoc | undefined;
  const lived = briefingForAi(b).experiences?.length ?? 0;
  const research = p.research as { findings?: unknown[] } | undefined;
  return [
    { label: "Briefing", value: b ? `${b.ideia.synth} ${b.argumentos.length} argumentos.` : "ainda não escrito" },
    { label: "Sua visão", value: b && (b.opinion || lived) ? `${b.opinion ? "Opinião" : "Sem opinião"} + ${lived} experiências` : "sem opinião: narração de documentário" },
    { label: "Achados", value: research?.findings ? `${research.findings.length} achados` : "sem pesquisa" },
    { label: "Modo de escrita", value: b?.mode === "documental" ? "Documental (do briefing)" : "Falado, para voz de IA (do briefing)" },
    { label: "Estrutura", value: "Criada para este vídeo, diferente da dos seus últimos roteiros" },
  ];
}

/** Estuda como falam nos vídeos do grupo enquanto o criador escolhe a duração (só no modo Falado). */
function useGroupStudy(project: ProjectDoc | null) {
  const [state, setState] = useState<GroupStudy | null>(null);
  const spoken = !!project && (project.briefing as BriefingDoc | undefined)?.mode !== "documental";
  useEffect(() => {
    if (!project || !spoken) return setState(null);
    const run = studyGroup(project);
    const read = () => setState(run.state);
    read();
    run.listeners.add(read);
    return () => void run.listeners.delete(read);
  }, [project?.id, spoken]);
  if (!state?.total) return null;
  const { studies, total, finished } = state;
  if (!finished) return `Vendo como falam nos vídeos do grupo: ${studies.length} de ${total}…`;
  if (!studies.length) return "Não deu para ler a fala dos vídeos do grupo; o roteiro sai sem essa referência";
  const count = (d: string) => studies.filter((s) => s.delivery === d).length;
  const kinds = [[count("improviso"), "de improviso"], [count("misto"), "em parte lido"], [count("lido"), "com texto lido"]].flatMap(([n, label]) => (n ? [`${n} ${label}`] : [])).join(", ");
  const missing = total - studies.length;
  return `${studies.length} ${studies.length > 1 ? "vídeos do grupo estudados" : "vídeo do grupo estudado"}: ${kinds}${missing ? ` (${missing} sem leitura)` : ""}. Só a estrutura entra, nenhum texto`;
}

/** "Projeto / Roteiro — antes de escrever" (R0xLda / WevUH). */
export function Before({ setup, setSetup, onWrite, onBack, project, error }: Props) {
  const { mode, target, kept } = setup;
  const speech = useGroupStudy(project);
  const custom = !(targets as readonly number[]).includes(target);

  // Aviso do agente: o alvo é curto para o material (pesquisa profunda, mínimo coerente ~9 min).
  const many = !project || ((project.research as { findings?: unknown[] } | undefined)?.findings?.length ?? 0) >= 5;
  const warn = many && mode === "tempo" && target < 8 && !kept.includes(target);

  const set = (patch: Partial<Setup>) => setSetup((s) => ({ ...s, ...patch }));

  return (
    <main className="main sc-main">
      <div className="sc-head">
        <div className="sc-head-text">
          <h1>Antes de escrever</h1>
          <p>
            {onBack
              ? "Sai outro roteiro, contado de outro jeito, com o mesmo briefing e a mesma pesquisa. O atual fica guardado para você comparar e escolher."
              : "O roteirista e os revisores trabalham juntos com estas escolhas. Você pode cancelar a qualquer momento."}
          </p>
        </div>
        {onBack && (
          <Button size="lg" onClick={onBack}>
            Voltar ao roteiro
          </Button>
        )}
        <Button variant="primary" size="lg" className="sc-ico15" icon={<PenLine />} onClick={onWrite}>
          {onBack ? "Escrever de novo" : "Escrever roteiro"}
        </Button>
      </div>

      <div className="sc-scroll">
        <div className="sc-cols">
          <div className="sc-choices">
            {error}
            <section className="sc-card">
              <div className="sc-card-head">
                <h2>Duração</h2>
                <p>Decidida agora, depois da pesquisa, quando já se sabe quanto material existe.</p>
              </div>

              <Pill<DurationMode>
                label="Duração"
                options={[
                  { id: "livre", label: "Livre", sub: "a IA vai até onde o assunto se sustenta" },
                  { id: "tempo", label: "Com tempo", sub: "alvo aproximado; a IA resume ou amplia" },
                ]}
                value={mode}
                onChange={(m) => set({ mode: m })}
                radius={13}
                pad={[12, 18]}
                fontSize={13}
                stacked
              />

              {mode === "tempo" && (
                <div className="sc-target" role="group" aria-label="Alvo">
                  <span className="sc-target-label">Alvo</span>
                  {targets.map((t) => (
                    <button key={t} type="button" className={"sc-chip" + (t === target ? " on" : "")} aria-pressed={t === target} onClick={() => set({ target: t })}>
                      {t} min
                    </button>
                  ))}
                  {custom ? (
                    <label className="sc-chip on custom">
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={target}
                        aria-label="Outro alvo, em minutos"
                        onChange={(e) => set({ target: Math.max(1, Math.min(60, Number(e.target.value) || 1)) })}
                      />
                      min
                    </label>
                  ) : (
                    <button type="button" className="sc-chip" onClick={() => set({ target: minCoherent + 1 })}>
                      Outro
                    </button>
                  )}
                </div>
              )}

              {warn && (
                <div className="sc-warn" role="status">
                  <p className="sc-warn-title">
                    <TriangleAlert />
                    {target} min é pouco para este material
                  </p>
                  <p className="sc-warn-text">
                    {project
                      ? `A pesquisa juntou bastante material. Para cobrir tudo com coerência, o mínimo fica perto de ${minCoherent} min.`
                      : `A pesquisa foi profunda: são 3 argumentos com 7 evidências mantidas, 2 delas destacadas, além da oportunidade e do contraponto. Para cobrir tudo com coerência, o mínimo fica perto de ${minCoherent} min. Com ${target} min, o roteiro vira quase um Short.`}
                  </p>
                  <div className="sc-warn-actions">
                    <Button variant="primary" size="sm" className="sc-b11" onClick={() => set({ target: minCoherent })}>
                      Usar ~{minCoherent} min
                    </Button>
                    <Button size="sm" className="sc-b11" onClick={() => setSetup((s) => ({ ...s, kept: [...s.kept, target] }))}>
                      Manter {target} min{project ? "" : " com os 2 destacados"}
                    </Button>
                    <Button size="sm" className="sc-b11" onClick={() => set({ target: 1 })}>
                      Transformar em Short
                    </Button>
                  </div>
                </div>
              )}
            </section>
          </div>

          <aside className="sc-base" aria-label="O que o roteirista vai usar">
            <h2>O que o roteirista vai usar</h2>
            {(project ? [...realItems(project), ...(speech ? [{ label: "Jeito de falar", value: speech }] : [])] : baseItems).map((i) => (
              <div key={i.label} className="sc-base-item">
                <span className="label">{i.label}</span>
                <span className="value">{i.value}</span>
              </div>
            ))}
          </aside>
        </div>
      </div>
    </main>
  );
}
