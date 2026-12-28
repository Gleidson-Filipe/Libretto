import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import {
  ArrowRight, ArrowUp, Check, ChevronUp, Circle, CircleDashed, CircleDot, GitMerge, Layers, Loader, MessageSquarePlus, Pencil, Plus, Presentation,
  RectangleHorizontal, RectangleVertical, ScanText, Sparkles, TriangleAlert, Undo2, UserRound, X,
} from "lucide-react";
import type { ProjectKind, ScreenProps } from "../../app/route";
import { useReached } from "../../lib/useReached";
import { Button } from "../../components/Button";
import { AiError } from "../../components/AiError";
import { Loading } from "../../components/Loading";
import { findPattern } from "../../lib/aiPatterns";
import { loadProject, patchProject, reachStage } from "../../lib/projectDoc";
import { askCreator, exampleBriefing, generateBriefing, isOpen, mergeVision, rewriteSentence, visionSignature, type BriefingDoc } from "./api";
import { header, labels, modes, panel, vision, type Note, type SectionId } from "./data";
import "./briefing.css";

const WRITING = "Escrevendo o briefing…";
const MERGING = "Unindo sua visão…";
const ASKING = "Pensando nas perguntas…";
const REVIEWING = "Repensando as perguntas…";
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
  /** O que saiu da última busca ou revisão das perguntas. */
  const [askNote, setAskNote] = useState<string | null>(null);
  /** Opinião ou experiência confirmada: as perguntas sem resposta esperam ser repensadas. */
  const [stale, setStale] = useState(false);
  /** Muda quando o briefing gravado abre: o texto que já estava lá conta como confirmado. */
  const [opened, setOpened] = useState(0);
  const [merged, setMerged] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<{ of: string; text: string } | null>({
    of: exampleBriefing.mensagem.final,
    text: "Quem desliga às 19h chega no dia seguinte com a cabeça no lugar.",
  });
  const expRefs = useRef<(HTMLTextAreaElement | null)[]>([]);
  const nextId = useRef(Date.now());
  /** Uma chave por experiência: apagar uma do meio não troca o estado das outras. */
  const expKeys = useRef<number[]>([]);
  const job = useRef<{ cancel: () => void } | null>(null);
  /** Só projetos que existem no banco são gravados (o de exemplo não). */
  const real = useRef(false);
  const { notes, opinion, experiences, mode } = doc;
  while (expKeys.current.length < experiences.length) expKeys.current.push(nextId.current++);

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
      setOpened((n) => n + 1);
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
    if (t) setStale(true);
    if (t) change((d) => ({ ...d, notes: { ...d.notes, [id]: [...d.notes[id], { id: nextId.current++, text: t }] } }));
    setComposing(null);
  }

  function addExperience() {
    change((d) => ({ ...d, experiences: [...d.experiences, ""] }));
    requestAnimationFrame(() => expRefs.current[expRefs.current.length - 1]?.focus());
  }

  /** Perguntas dos pontos altos do briefing. As respondidas ficam; as outras dão lugar às novas. */
  function ask() {
    setAskNote(null);
    setStale(false);
    void run(
      ASKING,
      askCreator(doc, project.title),
      (found) => {
        setAskNote(found.length ? null : vision.noQuestions);
        change((d) => ({
          ...d,
          questions: [...(d.questions ?? []).filter((q) => !q.dismissed && q.answer.trim()), ...found.map(({ text }) => ({ id: `q${nextId.current++}`, text, answer: "" }))],
          asked: [...new Set([...(d.asked ?? []), ...found.map((q) => q.text)])],
          refused: [...(d.refused ?? []), ...(d.questions ?? []).filter((q) => q.dismissed === true).map((q) => q.text)],
        }));
      },
      ask,
    );
  }
  const questions = doc.questions ?? [];
  const waiting = questions.some(isOpen);
  const thinking = busy === ASKING || busy === REVIEWING;

  /** Repensa as perguntas sem resposta: elas disputam lugar com as novas. O que o criador respondeu ou dispensou enquanto isso fica como está. */
  function review() {
    setAskNote(null);
    const open = questions.filter(isOpen);
    void run(
      REVIEWING,
      askCreator(doc, project.title, open),
      (chosen) => {
        const stay = new Map(chosen.flatMap((c) => (c.id ? [[c.id, c.text] as const] : [])));
        const fresh = chosen.filter((c) => !c.id);
        const out = open.length - stay.size;
        const parts = [stay.size && `${stay.size} ${stay.size > 1 ? "ficaram" : "ficou"}`, out && `${out} ${out > 1 ? "saíram" : "saiu"}`, fresh.length && `${fresh.length} ${fresh.length > 1 ? "novas" : "nova"}`].filter(Boolean);
        setAskNote(`Perguntas repensadas com a sua visão: ${parts.join(", ")}.`);
        const was = new Set(open.map((q) => q.id));
        change((d) => {
          const before = (d.questions ?? []).filter((q) => q.dismissed !== "agente");
          return {
            ...d,
            questions: [
              ...before.filter((q) => !(isOpen(q) && was.has(q.id))),
              ...chosen.flatMap((c) => {
                if (!c.id) return [{ id: `q${nextId.current++}`, text: c.text, answer: "" }];
                const q = before.find((x) => x.id === c.id);
                return q && isOpen(q) ? [{ ...q, text: c.text }] : [];
              }),
              ...before.filter((q) => isOpen(q) && was.has(q.id) && !stay.has(q.id)).map((q) => ({ ...q, dismissed: "agente" as const })),
            ],
            asked: [...new Set([...(d.asked ?? []), ...chosen.map((c) => c.text)])],
          };
        });
      },
      review,
    );
  }
  const removed = questions.filter((q) => q.dismissed === "agente");

  // Espera a tarefa em andamento terminar; sem pergunta em aberto, não chama a IA.
  useEffect(() => {
    if (!stale || busy) return;
    setStale(false);
    if (real.current && waiting) review();
  }, [stale, busy, waiting]);

  // Visão já usada (unida ao briefing, ou o projeto seguiu para a pesquisa): vira um resumo, até ele abrir de novo.
  const [expanded, setExpanded] = useState(false);
  const lived = experiences.filter((x) => x.trim()).length;
  const answered = questions.filter((q) => !q.dismissed && q.answer.trim()).length;
  const unanswered = questions.filter(isOpen).length;
  const united = !!doc.mergedVision && doc.mergedVision === visionSignature(doc);
  const used = !!(opinion.trim() || lived || answered) && (united || reached >= 1);
  const told = [opinion.trim() && "opinião", lived && `${lived} ${lived > 1 ? "experiências" : "experiência"}`, answered && `${answered} ${answered > 1 ? "respostas" : "resposta"}`].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " e $1");

  /** Perguntas que ele acabou de dispensar: a linha com "Desfazer" fica uns segundos e some. A pergunta segue dispensada no projeto. */
  const [undoable, setUndoable] = useState<string[]>([]);
  const forget = (id: string) => setUndoable((u) => u.filter((x) => x !== id));
  const dismiss = (id: string, dismissed: boolean) => {
    setUndoable((u) => [...u.filter((x) => x !== id), ...(dismissed ? [id] : [])]);
    change((d) => ({ ...d, questions: d.questions?.map((x) => (x.id === id ? { ...x, dismissed } : x)) }));
  };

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
            {/* Sair do campo já guarda a nota, e o clique aqui sai do campo. */}
            <button type="button" className="br-send ready" aria-label="Guardar a nota" title="Guardar a nota (Enter)" onClick={() => setComposing(null)}>
              <ArrowUp />
            </button>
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

                {used && !expanded ? (
                  <div className="br-used">
                    <p>
                      <Check />
                      <span>{told[0].toUpperCase() + told.slice(1)}</span>
                    </p>
                    <p className="br-note-small">
                      {united ? "Já está no briefing." : "A pesquisa e o roteiro usam."}
                      {unanswered > 0 && ` ${unanswered > 1 ? `${unanswered} perguntas ficaram` : "1 pergunta ficou"} sem resposta.`}
                    </p>
                    <button type="button" className="br-add" onClick={() => setExpanded(true)}>
                      <Pencil />
                      Ver e editar
                    </button>
                  </div>
                ) : (
                // Mexeu num campo: fica aberto, mesmo que o texto novo já conte como visão usada.
                <div className="br-fields" onFocusCapture={() => setExpanded(true)}>
                <div className="br-field-group">
                  <span className="br-field-label">{vision.opinionLabel}</span>
                  <ConfirmField
                    key={opened}
                    className="br-opinion"
                    rows={3}
                    value={opinion}
                    label={vision.opinionLabel}
                    placeholder="O que você pensa sobre o assunto? Vale uma frase."
                    onChange={(v) => change((d) => ({ ...d, opinion: v }))}
                    onConfirm={() => setStale(true)}
                  />
                </div>

                <div className="br-field-group">
                  <span className="br-field-label">{vision.experiencesLabel}</span>
                  {experiences.map((x, i) => (
                    <ConfirmField
                      key={`${opened}-${expKeys.current[i]}`}
                      className="br-exp"
                      inputRef={(el) => {
                        expRefs.current[i] = el;
                      }}
                      value={x}
                      label={`Experiência ${i + 1}`}
                      placeholder="Algo que aconteceu com você sobre o assunto"
                      onChange={(v) => change((d) => ({ ...d, experiences: d.experiences.map((old, j) => (j === i ? v : old)) }))}
                      onConfirm={() => setStale(true)}
                      onEmpty={() => {
                        expKeys.current.splice(i, 1);
                        change((d) => ({ ...d, experiences: d.experiences.filter((_, j) => j !== i) }));
                      }}
                    />
                  ))}
                  <button type="button" className="br-add" onClick={addExperience}>
                    <Plus />
                    {vision.addExperience}
                  </button>
                </div>

                <div className="br-field-group">
                  <span className="br-field-label">{vision.questionsLabel}</span>
                  {questions.filter((q) => (q.dismissed ? q.dismissed === true && undoable.includes(q.id) : !(thinking && isOpen(q)))).map((q) => q.dismissed ? (
                    <Dismissed key={q.id} text={q.text} onUndo={() => dismiss(q.id, false)} onGone={() => forget(q.id)} />
                  ) : (
                    <ConfirmField
                      key={`${opened}-${q.id}`}
                      className="br-exp"
                      question={q.text}
                      onDismiss={() => dismiss(q.id, true)}
                      value={q.answer}
                      label={q.text}
                      placeholder="Responda se quiser, do seu jeito"
                      onChange={(v) => change((d) => ({ ...d, questions: d.questions?.map((x) => (x.id === q.id ? { ...x, answer: v } : x)) }))}
                    />
                  ))}
                  {!thinking && removed.length > 0 && (
                    <p className="br-dismissed">
                      <span title={removed.map((q) => q.text).join("\n")}>O agente tirou {removed.length === 1 ? "1 pergunta" : `${removed.length} perguntas`}</span>
                      <button type="button" onClick={() => change((d) => ({ ...d, questions: d.questions?.map((q) => (q.dismissed === "agente" ? { ...q, dismissed: false } : q)) }))}>
                        <Undo2 />
                        Desfazer
                      </button>
                    </p>
                  )}
                  {thinking ? (
                    <div className="br-asking">
                      {busy === ASKING ? (
                        <Loading title="Pensando nas perguntas">Escolhendo só as que podem trazer algo seu.</Loading>
                      ) : (
                        <Loading title="Repensando as perguntas">Vendo o que muda com o que você contou.</Loading>
                      )}
                    </div>
                  ) : (
                    (
                      <button type="button" className="br-add" disabled={!!busy} onClick={ask}>
                        <Sparkles />
                        {waiting ? vision.askAgain : questions.some((q) => !q.dismissed) ? vision.askMore : vision.ask}
                      </button>
                    )
                  )}
                  {askNote && <p className="br-note-small" role="status">{askNote}</p>}
                </div>

                {used && (
                  <button type="button" className="br-add" onMouseDown={(e) => e.preventDefault()} onClick={() => setExpanded(false)}>
                    <ChevronUp />
                    Recolher
                  </button>
                )}
                </div>
                )}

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
                              setExpanded(false);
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

type FieldProps = {
  className: string;
  value: string;
  label: string;
  placeholder: string;
  rows?: number;
  /** Pergunta do agente, em cima do campo, com × para dispensar. */
  question?: string;
  onDismiss?: () => void;
  inputRef?: Ref<HTMLTextAreaElement>;
  onChange: (v: string) => void;
  /** Clicou na seta. */
  onConfirm?: () => void;
  /** Saiu do campo sem texto. */
  onEmpty?: () => void;
};

/** Tempo do "Desfazer" depois do ×. */
const UNDO_MS = 6000;

/** Pergunta recém-dispensada. Some sozinha; com o mouse ou o foco nela, espera. */
function Dismissed({ text, onUndo, onGone }: { text: string; onUndo: () => void; onGone: () => void }) {
  const [held, setHeld] = useState(false);
  const gone = useRef(onGone);
  gone.current = onGone;
  useEffect(() => {
    if (held) return;
    const t = setTimeout(() => gone.current(), UNDO_MS);
    return () => clearTimeout(t);
  }, [held]);
  return (
    <p className="br-dismissed" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <span title={text}>Dispensada: {text}</span>
      <button type="button" onClick={onUndo}>
        <Undo2 />
        Desfazer
      </button>
    </p>
  );
}

/**
 * Campo com a seta de confirmar dentro (pedido do usuário, 2026-12-28). Confirmado, encolhe para uma linha, e o clique abre de novo.
 * O texto já é guardado enquanto se digita: confirmar avisa o agente e tira o campo do caminho.
 */
function ConfirmField({ className, value, label, placeholder, rows = 1, question, onDismiss, inputRef, onChange, onConfirm, onEmpty }: FieldProps) {
  const text = value.trim();
  const [confirmed, setConfirmed] = useState(text);
  const [open, setOpen] = useState(!text);
  /** Aberto pelo clique na linha: o cursor já vai para o fim do texto. */
  const reopened = useRef(false);
  const ready = !!text && text !== confirmed;

  function confirm() {
    if (!text) return;
    if (ready) onConfirm?.();
    setConfirmed(text);
    setOpen(false);
  }

  if (!open && text)
    return (
      <button
        type="button"
        className="br-told"
        title="Abrir para editar"
        onClick={() => {
          reopened.current = true;
          setOpen(true);
        }}
      >
        <Check />
        <span>
          {question && <span className="br-told-q">{question}</span>}
          <span className={question ? "br-told-a" : "br-told-a two"}>{text}</span>
        </span>
      </button>
    );

  const field = (
    <label className={className}>
      <textarea
        ref={inputRef}
        value={value}
        rows={rows}
        placeholder={placeholder}
        aria-label={label}
        autoFocus={reopened.current}
        onFocus={(e) => {
          if (reopened.current) e.target.setSelectionRange(e.target.value.length, e.target.value.length);
          reopened.current = false;
        }}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && e.ctrlKey) {
            e.preventDefault();
            confirm();
          }
        }}
        onBlur={() => {
          if (!text) onEmpty?.();
          else if (!ready) setOpen(false);
        }}
      />
      <button type="button" className={ready ? "br-send ready" : "br-send"} aria-label="Confirmar" title="Confirmar (Ctrl+Enter)" disabled={!text} onClick={confirm}>
        <ArrowUp />
      </button>
    </label>
  );
  if (!question) return field;
  return (
    <div className="br-question">
      <div className="br-question-head">
        <p>{question}</p>
        <button type="button" aria-label="Dispensar a pergunta" title="Dispensar a pergunta" onClick={onDismiss}>
          <X />
        </button>
      </div>
      {field}
    </div>
  );
}
