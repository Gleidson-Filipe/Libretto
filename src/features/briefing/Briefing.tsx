import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight, Circle, CircleDashed, CircleDot, GitMerge, Layers, Loader, MessageSquarePlus, Pencil, Plus, Presentation,
  RectangleHorizontal, RectangleVertical, ScanText, Sparkles, TriangleAlert, UserRound, X,
} from "lucide-react";
import type { ProjectKind, ScreenProps } from "../../app/route";
import { useReached } from "../../lib/useReached";
import { Button } from "../../components/Button";
import { AiError } from "../../components/AiError";
import { Loading } from "../../components/Loading";
import { findPattern } from "../../lib/aiPatterns";
import { loadProject, patchProject, reachStage } from "../../lib/projectDoc";
import { exampleBriefing, generateBriefing, mergeVision, rewriteSentence, visionSignature, type BriefingDoc } from "./api";
import { header, labels, modes, panel, vision, type Note, type SectionId } from "./data";
import "./briefing.css";

const WRITING = "Escrevendo o briefing…";
const MERGING = "Unindo sua visão…";
const kindLabel: Record<ProjectKind, string> = { long: "Long-form", short: "Short", guia: "Guia em tópicos" };
const kindIcon = { long: RectangleHorizontal, short: RectangleVertical, guia: Presentation };

/** Pen: "Projeto / Briefing" (N7ZVQK) e "Projeto / Briefing — escuro" (JXBPm). */
export default function Briefing(props: ScreenProps) {
  const { project, go, panelOpen } = props;
  const KindIcon = kindIcon[project.kind];
  const kind = kindLabel[project.kind];
  const guide = project.kind === "guia";
  // Etapas à frente só abrem depois de "Seguir para…" (mesma regra do funil do Descobrir).
  const reached = useReached(project.id);

  const [doc, setDoc] = useState<BriefingDoc>(exampleBriefing);
  const [composing, setComposing] = useState<SectionId | null>(null);
  const [editing, setEditing] = useState<SectionId | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Resultado da última união: em que pontos a visão entrou. */
  const [merged, setMerged] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<{ of: string; text: string } | null>({
    of: exampleBriefing.mensagem.final,
    text: "Quem desliga às 19h chega no dia seguinte com a cabeça no lugar.",
  });
  const expRefs = useRef<(HTMLTextAreaElement | null)[]>([]);
  const nextId = useRef(Date.now());
  const job = useRef<{ cancel: () => void } | null>(null);
  /** Só projetos que existem no banco são gravados (o de exemplo não). */
  const real = useRef(false);
  const { notes, opinion, experiences, mode } = doc;

  function change(fn: (d: BriefingDoc) => BriefingDoc) {
    setDoc((d) => {
      const next = fn(d);
      if (real.current) void patchProject(project.id, { briefing: next });
      return next;
    });
  }

  /** Último pedido à IA, para o "Tentar de novo" do cartão de erro. */
  const lastRun = useRef<(() => void) | null>(null);

  async function run<T>(label: string, task: { cancel: () => void; done: Promise<T> }, apply: (r: T) => void, again?: () => void) {
    lastRun.current = again ?? null;
    job.current = task;
    setBusy(label);
    setError(null);
    try {
      apply(await task.done);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  useEffect(() => {
    let off = false;
    void loadProject(project.id).then((saved) => {
      if (off || !saved) return;
      real.current = true;
      if (saved.briefing) setDoc(saved.briefing as BriefingDoc);
      else {
        const write = () => void run(WRITING, generateBriefing(project.title, project.kind, saved.ficha), (d) => change(() => d), write);
        write();
      }
    });
    return () => {
      off = true;
      job.current?.cancel();
    };
  }, [project.id]);

  const patterns = [doc.mensagem.final, doc.ideia.synth].filter((t) => findPattern(t) && !doc.kept.includes(t)).length;

  function addNote(id: SectionId, text: string) {
    const t = text.trim();
    if (t) change((d) => ({ ...d, notes: { ...d.notes, [id]: [...d.notes[id], { id: nextId.current++, text: t }] } }));
    setComposing(null);
  }

  function addExperience() {
    change((d) => ({ ...d, experiences: [...d.experiences, ""] }));
    requestAnimationFrame(() => expRefs.current[expRefs.current.length - 1]?.focus());
  }

  /** Texto do briefing: editável com o lápis da seção, salvo ao sair. */
  const field = (id: SectionId, className: string, text: string, set: (d: BriefingDoc, v: string) => BriefingDoc, tag: "p" | "span" = "p") => {
    const Tag = tag;
    return (
      <Tag
        key={text}
        className={className}
        contentEditable={editing === id}
        suppressContentEditableWarning
        onBlur={(e: React.FocusEvent<HTMLElement>) => {
          const v = e.currentTarget.innerText.trim();
          if (v !== text) change((d) => set(d, v));
        }}
      >
        {text}
      </Tag>
    );
  };

  const marked = (t: string) => !!findPattern(t) && !doc.kept.includes(t);

  const detectorBox = (sentence: string, apply: (text: string) => void) => {
    if (!marked(sentence)) return null;
    const pattern = findPattern(sentence)!;
    const proposed = suggestion?.of === sentence ? suggestion.text : null;
    return (
      <div className="br-detector">
        <div className="br-detector-head">
          <TriangleAlert />
          <span>Padrão de IA: {pattern}</span>
        </div>
        {proposed && <p>Sugestão: “{proposed}”</p>}
        <div className="br-detector-actions">
          {proposed && (
            <span className="groove br-xs">
              <button type="button" className="btn primary br-xs" onClick={() => apply(proposed)}>
                Usar sugestão
              </button>
            </span>
          )}
          <span className="groove br-xs">
            <button
              type="button"
              className="btn secondary br-xs"
              disabled={!!busy}
              onClick={() => {
                const again = () => void run("Reescrevendo a frase…", rewriteSentence(sentence, pattern), (text) => setSuggestion({ of: sentence, text }), again);
                again();
              }}
            >
              Reescrever
            </button>
          </span>
          <span className="groove br-xs">
            <button type="button" className="btn secondary br-xs" onClick={() => change((d) => ({ ...d, kept: [...d.kept, sentence] }))}>
              Manter
            </button>
          </span>
        </div>
      </div>
    );
  };

  const noteBox = (n: Note) => (
    <div key={n.id} className="br-note">
      <UserRound />
      <p>Você: “{n.text}”</p>
    </div>
  );

  /** "Seção / X": rótulo 110 · conteúdo · ações (Sua visão, Editar). */
  const section = (id: SectionId, content: ReactNode) => (
    <section className="br-section" aria-label={labels[id]}>
      <h2 className="br-label">{labels[id]}</h2>
      <div className="br-content">
        <div className={editing === id ? "br-editable br-on" : "br-editable"}>
          {content}
        </div>
        {notes[id].filter((n) => n.after === undefined).map(noteBox)}
        {composing === id && (
          <div className="br-note br-compose">
            <UserRound />
            <textarea
              autoFocus
              rows={1}
              placeholder="Você: …"
              aria-label={`Sua visão sobre ${labels[id]}`}
              onBlur={(e) => addNote(id, e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  addNote(id, e.currentTarget.value);
                }
                if (e.key === "Escape") setComposing(null);
              }}
            />
          </div>
        )}
      </div>
      <div className="br-actions">
        <button type="button" className={composing === id ? "br-on" : ""} aria-label="Sua visão" title="Sua visão" onClick={() => setComposing(id)}>
          <MessageSquarePlus className="br-i14" />
        </button>
        <button
          type="button"
          className={editing === id ? "br-on" : ""}
          aria-label="Editar"
          title="Editar"
          aria-pressed={editing === id}
          onClick={() => setEditing(editing === id ? null : id)}
        >
          <Pencil className="br-i13" />
        </button>
      </div>
    </section>
  );

  return (
    <>
      {panelOpen && (
        <aside className="panel" aria-label="Painel do projeto">
          <div className="br-project">
            <p className="br-project-title">{project.title}</p>
            <div className="br-project-meta">
              <KindIcon />
              <span>{guide ? kind : `${kind}  ·  ${panel.meta}`}</span>
            </div>
            <div className="br-project-situation">
              <CircleDashed />
              <span>{panel.situation}</span>
            </div>
          </div>

          <nav className="br-steps" aria-label="Etapas do projeto">
            <div className="br-steps-head">{panel.stepsHead}</div>
            <button type="button" className="br-step" aria-current="step" onClick={() => go({ area: "projeto", step: "briefing" })}>
              <Loader className="br-now" />
              <span className="br-step-text">
                <span className="br-name">Briefing</span>
                <span className="br-detail">
                  {panel.briefingDetail} · {kind}
                </span>
              </span>
            </button>
            <button type="button" className="br-step" disabled={reached < 1} onClick={() => go({ area: "projeto", step: "pesquisa" })}>
              <CircleDashed />
              <span className="br-step-text">
                <span className="br-name">Pesquisa</span>
                <span className="br-detail">{panel.researchDetail}</span>
              </span>
            </button>
            <button type="button" className="br-step" disabled={reached < 2} onClick={() => go({ area: "projeto", step: guide ? "topicos" : "roteiro" })}>
              <CircleDashed />
              <span className="br-step-text">
                <span className="br-name">{guide ? "Tópicos" : "Roteiro"}</span>
                <span className="br-detail">{panel.scriptDetail}</span>
              </span>
            </button>
          </nav>
        </aside>
      )}

      <main className="main">
        <div className="br">
          <header className="br-head">
            <div className="br-head-text">
              <h1>{header.title}</h1>
              <p role="status">{busy ?? header.detail}</p>
            </div>
            <Button variant="primary" size="lg" iconEnd={<ArrowRight />} onClick={() => void reachStage(project.id, "Pesquisa").then(() => go({ area: "projeto", step: "pesquisa" }))}>
              {header.next}
            </Button>
          </header>

          <div className="br-scroll">
            {error && (
              <AiError
                message={error}
                what="O pedido"
                onRetry={() => (lastRun.current ? lastRun.current() : setError(null))}
                onSettings={() => go({ area: "ajustes", section: "ia" })}
              />
            )}
            {busy === WRITING && <Loading title="Escrevendo o briefing">Ideia central, problema, assuntos, argumentos e mensagem aparecem aqui.</Loading>}
            {busy === MERGING && <Loading title="Unindo sua visão ao briefing">Sua opinião, suas experiências e suas notas entram nos pontos que elas tocam.</Loading>}
            <div className="br-cols" hidden={busy === WRITING || busy === MERGING}>
              <article className="br-preview" aria-label="Prévia do conteúdo">
                {section(
                  "ideia",
                  <>
                    {field("ideia", "br-synth", doc.ideia.synth, (d, v) => ({ ...d, ideia: { ...d.ideia, synth: v } }))}
                    {detectorBox(doc.ideia.synth, (v) => change((d) => ({ ...d, ideia: { ...d.ideia, synth: v } })))}
                    {field("ideia", "br-p", doc.ideia.text, (d, v) => ({ ...d, ideia: { ...d.ideia, text: v } }))}
                  </>,
                )}
                <hr className="br-divider" />
                {section(
                  "problema",
                  <>
                    {field("problema", "br-p br-strong", doc.problema.main, (d, v) => ({ ...d, problema: { ...d.problema, main: v } }))}
                    {field("problema", "br-p", doc.problema.data, (d, v) => ({ ...d, problema: { ...d.problema, data: v } }))}
                  </>,
                )}
                <hr className="br-divider" />
                {section(
                  "assuntos",
                  doc.assuntos.map((a, i) => (
                    <div key={i} className="br-topic">
                      <span className="br-name">{a.name}</span>
                      {field("assuntos", "br-p", a.text, (d, v) => ({ ...d, assuntos: d.assuntos.map((x, j) => (j === i ? { ...x, text: v } : x)) }), "span")}
                    </div>
                  )),
                )}
                <hr className="br-divider" />
                {section(
                  "argumentos",
                  doc.argumentos.map((a, i) => (
                    <div key={i} className="br-arg-wrap">
                      <div className="br-arg">
                        <span className="br-n">{i + 1}</span>
                        <div className="br-arg-text">
                          {field("argumentos", "br-p br-title", a.title, (d, v) => ({ ...d, argumentos: d.argumentos.map((x, j) => (j === i ? { ...x, title: v } : x)) }))}
                          {field("argumentos", "br-p", a.text, (d, v) => ({ ...d, argumentos: d.argumentos.map((x, j) => (j === i ? { ...x, text: v } : x)) }))}
                        </div>
                      </div>
                      {notes.argumentos.filter((n) => n.after === i).map(noteBox)}
                    </div>
                  )),
                )}
                <hr className="br-divider" />
                {section(
                  "mensagem",
                  <>
                    {field("mensagem", marked(doc.mensagem.final) ? "br-p br-title br-marked" : "br-p br-title", doc.mensagem.final, (d, v) => ({ ...d, mensagem: { ...d.mensagem, final: v } }))}
                    {detectorBox(doc.mensagem.final, (v) => change((d) => ({ ...d, mensagem: { ...d.mensagem, final: v } })))}
                    {field("mensagem", "br-p", doc.mensagem.text, (d, v) => ({ ...d, mensagem: { ...d.mensagem, text: v } }))}
                  </>,
                )}
                <hr className="br-divider" />
                {section(
                  "oportunidade",
                  <div className="br-find">
                    <Sparkles />
                    {field("oportunidade", "", doc.oportunidade, (d, v) => ({ ...d, oportunidade: v }))}
                  </div>,
                )}

                <span className="br-fill" />
                <footer className="br-foot">
                  <Layers />
                  <span className="br-base">{doc.base}</span>
                  <span className={patterns ? "br-counter" : "br-counter br-clear"}>
                    <ScanText />
                    {patterns ? `Detector de IA: ${patterns} ${patterns > 1 ? "padrões" : "padrão"}` : "Detector de IA: nenhum padrão"}
                  </span>
                </footer>
              </article>

              <aside className="br-vision" aria-label={vision.title}>
                <h2>{vision.title}</h2>

                <label className="br-field-group">
                  <span className="br-field-label">{vision.opinionLabel}</span>
                  <span className="br-opinion">
                    <textarea value={opinion} rows={3} placeholder="O que você pensa sobre o assunto? Vale uma frase." onChange={(e) => change((d) => ({ ...d, opinion: e.target.value }))} />
                  </span>
                </label>

                <div className="br-field-group">
                  <span className="br-field-label">{vision.experiencesLabel}</span>
                  {experiences.map((x, i) => (
                    <span key={i} className="br-exp">
                      <UserRound />
                      <textarea
                        ref={(el) => {
                          expRefs.current[i] = el;
                        }}
                        value={x}
                        rows={1}
                        placeholder="Algo que aconteceu com você sobre o assunto"
                        aria-label={`Experiência ${i + 1}`}
                        onChange={(e) => change((d) => ({ ...d, experiences: d.experiences.map((v, j) => (j === i ? e.target.value : v)) }))}
                        onBlur={(e) => {
                          if (!e.target.value.trim()) change((d) => ({ ...d, experiences: d.experiences.filter((_, j) => j !== i) }));
                        }}
                      />
                    </span>
                  ))}
                  <button type="button" className="br-add" onClick={addExperience}>
                    <Plus />
                    {vision.addExperience}
                  </button>
                </div>

                <span className="br-fill" />

                <div className="br-field-group">
                  <span className="br-field-label" id="br-mode-label">
                    {vision.modeLabel}
                  </span>
                  <div className="br-modes" role="radiogroup" aria-labelledby="br-mode-label">
                    {modes.map((m) => {
                      const on = mode === m.id;
                      return (
                        <button key={m.id} type="button" role="radio" aria-checked={on} className={on ? "br-mode br-on" : "br-mode"} onClick={() => change((d) => ({ ...d, mode: m.id }))}>
                          {on ? <CircleDot /> : <Circle />}
                          <span className="br-mode-text">
                            <span className="br-lbl">{m.label}</span>
                            <span className="br-detail">{m.detail}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="br-note-small">{vision.modeNote}</p>
                </div>

                <span className="groove br-merge">
                  <button
                    type="button"
                    className="btn primary br-merge"
                    // Apagado sem visão escrita, depois de unir a mesma visão e durante outra tarefa da IA.
                    disabled={busy ? busy !== MERGING : !visionSignature(doc) || visionSignature(doc) === doc.mergedVision}
                    title={busy ? undefined : !visionSignature(doc) ? "Escreva sua opinião, uma experiência ou uma nota para unir." : visionSignature(doc) === doc.mergedVision ? "Esta visão já foi unida. Mude algo para unir de novo." : undefined}
                    onClick={() => {
                      // Só cancela a própria união; outra tarefa da IA em andamento deixa o botão desligado.
                      if (busy === MERGING) job.current?.cancel();
                      else if (!busy) {
                        setMerged(null);
                        const sig = visionSignature(doc);
                        const again = () =>
                          void run(MERGING, mergeVision(doc), (c) =>
                            change((d) => {
                              const keys = (Object.keys(c) as (keyof typeof c)[]).filter((k) => JSON.stringify(c[k]) !== JSON.stringify(d[k]));
                              setMerged(
                                keys.length
                                  ? `Sua visão entrou em: ${keys.map((k) => labels[k as SectionId]).join(", ")}.`
                                  : "Nada mudou: a IA achou que o briefing já segue sua visão. Escreva a opinião mais direta e tente de novo.",
                              );
                              return { ...d, ...c, mergedVision: sig };
                            }),
                          again);
                        again();
                      }
                    }}
                  >
                    {busy === MERGING ? <X /> : <GitMerge />}
                    {busy === MERGING ? "Cancelar" : vision.merge}
                  </button>
                </span>
                <p className="br-note-small br-merge-note" role="status">{merged ?? vision.mergeNote}</p>
              </aside>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
