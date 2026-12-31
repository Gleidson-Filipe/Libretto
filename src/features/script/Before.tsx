import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronRight, ListTree, Minus, Pencil, PenLine, Plus, Presentation, SlidersHorizontal, TriangleAlert } from "lucide-react";
import { Button } from "../../components/Button";
import { Pill } from "../../components/Pill";
import { baseItems, minCoherent, targets, type DurationMode } from "./data";
import type { Setup } from "./Script";
import type { ProjectDoc } from "../../lib/projectDoc";
import { visionSummary, type BriefingDoc } from "../briefing/api";
import { writingModes, writingOf, type WritingMode } from "./mode";
import { studyGroup, type GroupStudy } from "./reference";

type Props = {
  setup: Setup;
  setSetup: (fn: (s: Setup) => Setup) => void;
  onWrite: () => void;
  /** Segue para os Tópicos, de onde sai a apresentação. Sem ele (Short), só há roteiro. */
  onPresent?: () => void;
  project: ProjectDoc | null;
  /** Já há um roteiro: volta a ele sem escrever outro. */
  onBack?: () => void;
  /** Cartão de erro de IA, no topo da coluna (pen "Estado / Roteiro — erro de IA"). */
  error?: React.ReactNode;
};

/** "O que o roteirista vai usar", a partir do que está gravado no projeto. */
function realItems(p: ProjectDoc) {
  const b = p.briefing as BriefingDoc | undefined;
  const research = p.research as { findings?: unknown[] } | undefined;
  return [
    { label: "Briefing", value: b ? `${b.ideia.synth} ${b.argumentos.length} argumentos.` : "ainda não escrito" },
    { label: "Sua visão", value: visionSummary(b).text || "sem opinião: narração de documentário" },
    { label: "Achados", value: research?.findings ? `${research.findings.length} achados` : "sem pesquisa" },
    { label: "Estrutura", value: "Criada para este vídeo, diferente da dos seus últimos roteiros" },
  ];
}

/** Estuda como falam nos vídeos do grupo enquanto o criador escolhe a duração (só no modo Falado). */
function useGroupStudy(project: ProjectDoc | null, writing: WritingMode) {
  const [state, setState] = useState<GroupStudy | null>(null);
  const spoken = !!project && writing === "falado";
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

const MAX_TARGET = 60;

/** "Outro" alvo: − e + de um em um, ou o número digitado (vale no Enter ou ao sair; Esc desiste). */
function OtherTarget({ value, focus, onChange }: { value: number; focus: boolean; onChange: (n: number) => void }) {
  /** O que está sendo digitado; null quando o campo só mostra o alvo. */
  const [draft, setDraft] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (focus) input.current?.focus();
  }, [focus]);
  const clamp = (n: number) => Math.max(1, Math.min(MAX_TARGET, n));
  const typed = Number(draft) || value;
  /** O valor mais novo, para a repetição enquanto o botão está pressionado. */
  const now = useRef(typed);
  now.current = typed;
  const step = (d: number) => {
    now.current = clamp(now.current + d);
    setDraft(null);
    onChange(now.current);
  };
  /** Lado pressionado: anda um na hora e, segurando, continua sozinho, cada vez um pouco mais rápido. */
  const [held, setHeld] = useState<-1 | 1 | null>(null);
  const move = useRef(step);
  move.current = step;
  useEffect(() => {
    if (!held) return;
    let wait = 150;
    let timer = window.setTimeout(function again() {
      move.current(held);
      if (now.current <= 1 || now.current >= MAX_TARGET) return;
      wait = Math.max(55, wait * 0.93);
      timer = window.setTimeout(again, wait);
    }, 400);
    const stop = () => setHeld(null);
    const ends = ["pointerup", "pointercancel", "blur"];
    ends.forEach((e) => window.addEventListener(e, stop));
    return () => {
      window.clearTimeout(timer);
      ends.forEach((e) => window.removeEventListener(e, stop));
    };
  }, [held]);
  const side = (d: -1 | 1) => ({
    type: "button" as const,
    className: `key ${d < 0 ? "first" : "last"}${held === d ? " on" : ""}`,
    disabled: d < 0 ? typed <= 1 : typed >= MAX_TARGET,
    // Não tira o foco do campo: o número digitado conta antes do passo.
    onMouseDown: (e: React.MouseEvent) => e.preventDefault(),
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      step(d);
      setHeld(d);
    },
    onPointerLeave: () => setHeld(null),
    // Só o teclado (Enter ou Espaço): o clique do mouse já andou ao pressionar.
    onClick: (e: React.MouseEvent) => {
      if (e.detail === 0) step(d);
    },
  });
  function commit() {
    if (draft !== null && clamp(typed) !== value) onChange(clamp(typed));
    setDraft(null);
  }
  return (
    <span className="pill sc-stepper" role="group" aria-label="Outro alvo, em minutos">
      <span className="pill-aro">
        <span className="pill-track">
          <button {...side(-1)} aria-label="Um minuto a menos">
            <span className="face">
              <Minus />
            </span>
          </button>
          <span className={held === -1 ? "divider gap" : "divider wall"} />
          <label className="key on">
            <span className="face">
              <input
                ref={input}
                inputMode="numeric"
                style={{ width: `${Math.max(1, (draft ?? String(value)).length)}ch` }}
                value={draft ?? value}
                aria-label="Minutos"
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 2))}
                onBlur={commit}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commit();
                  else if (e.key === "Escape") setDraft(null);
                  else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                    e.preventDefault();
                    step(e.key === "ArrowUp" ? 1 : -1);
                  }
                }}
              />
              min
            </span>
          </label>
          <span className={held === 1 ? "divider gap" : "divider wall"} />
          <button {...side(1)} aria-label="Um minuto a mais">
            <span className="face">
              <Plus />
            </span>
          </button>
        </span>
      </span>
    </span>
  );
}

/** Escolha principal e, na linha de baixo, a mesma pílula um pouco menor (quadros aprovados em 2026-12-30). */
const mainPill = { radius: 12, pad: [10, 16] as [number, number], fontSize: 13 };
const smallPill = { radius: 10, pad: [6, 13] as [number, number], fontSize: 13 };

/** Com Apresentação apertada: o que vem depois desta tela. */
const steps = [
  { icon: <ListTree />, title: "Tópicos", sub: "a IA organiza a pesquisa" },
  { icon: <Pencil />, title: "Seus ajustes", sub: "ordem, cortes e notas" },
  { icon: <Presentation />, title: "Apresentação", sub: "em tela cheia" },
];

/** "Projeto / Roteiro — antes de escrever" (R0xLda / WevUH). */
export function Before({ setup, setSetup, onWrite, onPresent, onBack, project, error }: Props) {
  const { mode, target, kept } = setup;
  const writing = setup.writing ?? writingOf(project);
  const [output, setOutput] = useState<"roteiro" | "apresentacao">("roteiro");
  // Escrevendo de novo, o caminho já é o roteiro; a apresentação dele sai em Exportar.
  const choose = !!onPresent && !onBack;
  const present = choose && output === "apresentacao";
  const speech = useGroupStudy(project, writing);
  /** "Outro" aberto: continua aberto mesmo passando por um valor que já tem botão. */
  const [otherOpen, setOtherOpen] = useState(false);
  const other = otherOpen || !(targets as readonly number[]).includes(target);
  const pick = (n: number) => {
    setOtherOpen(false);
    set({ target: n });
  };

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
              : present
                ? "O agente organiza a pesquisa em tópicos. Você ajusta, e deles sai a apresentação."
                : "O roteirista e os revisores trabalham juntos com estas escolhas. Você pode cancelar a qualquer momento."}
          </p>
        </div>
        {onBack && (
          <Button size="lg" onClick={onBack}>
            Voltar ao roteiro
          </Button>
        )}
        {present ? (
          <Button variant="primary" size="lg" className="sc-ico15" icon={<ArrowRight />} onClick={onPresent}>
            Seguir para os Tópicos
          </Button>
        ) : (
          <Button variant="primary" size="lg" className="sc-ico15" icon={<PenLine />} onClick={onWrite}>
            {onBack ? "Escrever de novo" : "Escrever roteiro"}
          </Button>
        )}
      </div>

      <div className="sc-scroll">
        <div className="sc-before">
          <div className="sc-before-main">
          {error}
          <section className="sc-card sc-pick">
            {choose && (
              <div className="sc-pick-main">
                <div className="sc-create">
                  <span className="sc-pick-label">O que criar</span>
                  <Pill<"roteiro" | "apresentacao">
                    label="O que criar"
                    options={[
                      { id: "roteiro", label: <><PenLine />Roteiro</> },
                      { id: "apresentacao", label: <><Presentation />Apresentação</> },
                    ]}
                    value={output}
                    onChange={setOutput}
                    {...mainPill}
                  />
                </div>
                {present ? (
                  <ol className="sc-steps">
                    {steps.map((s, i) => (
                      <Fragment key={s.title}>
                        {i > 0 && <ChevronRight className="sc-steps-next" aria-hidden="true" />}
                        <li>
                          {s.icon}
                          <span>
                            <span className="title">{s.title}</span>
                            <span className="sub">{s.sub}</span>
                          </span>
                        </li>
                      </Fragment>
                    ))}
                  </ol>
                ) : (
                  <span className="sc-pick-note">texto corrido, para narrar</span>
                )}
              </div>
            )}
            {!present && (
              <div className="sc-pick-details">
                <div className="sc-pick-group">
                  <span className="sc-pick-label">Modo de escrita</span>
                  <Pill<WritingMode>
                    label="Modo de escrita"
                    options={writingModes.map(({ id, label, sub }) => ({ id, label, hint: sub }))}
                    value={writing}
                    onChange={(w) => set({ writing: w })}
                    {...smallPill}
                  />
                </div>
                <div className="sc-pick-group">
                  <span className="sc-pick-label">Duração</span>
                  <Pill<DurationMode>
                    label="Duração"
                    options={[
                      { id: "livre", label: "Livre", hint: "até onde o assunto rende" },
                      { id: "tempo", label: "Com tempo", hint: "alvo aproximado" },
                    ]}
                    value={mode}
                    onChange={(m) => set({ mode: m })}
                    {...smallPill}
                  />
                </div>
                {mode === "tempo" && (
                  <div className="sc-target" role="group" aria-label="Alvo">
                    {targets.map((t) => (
                      <button key={t} type="button" className={"sc-chip" + (!other && t === target ? " on" : "")} aria-pressed={!other && t === target} onClick={() => pick(t)}>
                        {t} min
                      </button>
                    ))}
                    {other ? (
                      <OtherTarget value={target} focus={otherOpen} onChange={(n) => set({ target: n })} />
                    ) : (
                      <button type="button" className="sc-chip" onClick={() => setOtherOpen(true)}>
                        <SlidersHorizontal />
                        Outro
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          {!present && warn && (
            <section className="sc-warn" role="status">
              <div className="sc-warn-body">
                <p className="sc-warn-title">
                  <TriangleAlert />
                  {target} min é pouco para este material
                </p>
                <p className="sc-warn-text">A pesquisa juntou bastante material. Para cobrir tudo com coerência, o mínimo fica perto de {minCoherent}&nbsp;min.</p>
              </div>
              <div className="sc-warn-actions">
                <Button variant="primary" size="apply" onClick={() => pick(minCoherent)}>
                  Usar ~{minCoherent} min
                </Button>
                <Button size="apply" onClick={() => setSetup((s) => ({ ...s, kept: [...s.kept, target] }))}>
                  Manter {target} min
                </Button>
                <Button size="apply" onClick={() => pick(1)}>
                  Transformar em Short
                </Button>
              </div>
            </section>
          )}

          </div>

          <section className="sc-base" aria-label={present ? "O que entra nos tópicos" : "O que o roteirista vai usar"}>
            <h2>{present ? "O que entra nos tópicos" : "O que o roteirista vai usar"}</h2>
            <div className="sc-base-items">
              {(project ? [...realItems(project), ...(speech ? [{ label: "Jeito de falar", value: speech }] : [])] : baseItems)
                .filter((i) => !present || !["Estrutura", "Jeito de falar"].includes(i.label))
                .map((i) => (
                  <div key={i.label} className="sc-base-item">
                    <span className="label">{i.label}</span>
                    <span className="value">{i.value}</span>
                  </div>
                ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
