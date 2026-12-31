import { useEffect, useRef, useState } from "react";
import { CircleCheck, CircleDashed, RectangleHorizontal, Sparkles, Anchor, MessageSquare, Play } from "lucide-react";
import type { ScreenProps } from "../../app/route";
import { Before } from "./Before";
import { AiError } from "../../components/AiError";
import { Editor, reviewers, useEditor, type EditorState } from "./Editor";
import { Choice, type Option } from "../../components/Choice";
import { deckIdOf, loadDeck, onDecksChanged } from "../../lib/presentations";
import { loadProject, patchProject, type ProjectDoc } from "../../lib/projectDoc";
import { clearJob, startWriting, useJob, type Job } from "./jobs";
import type { Saved } from "./Editor";
import { doneSteps, type DurationMode } from "./data";
import { writingOf, type WritingMode } from "./mode";
import "./script.css";

export type Setup = {
  /** Modo de escrita; sem ele, vale o do projeto (`writingOf`). */
  writing?: WritingMode;
  mode: DurationMode;
  target: number;
  /** Alvos em que o criador escolheu manter o tempo mesmo com o aviso do agente. */
  kept: number[];
};

const kindLabel = { long: "Long-form", short: "Short", guia: "Apresentação" } as const;

/** Só para o exemplo do pen: a barra parada no meio. */
const DEMO: Pick<Job, "stage" | "stageAt" | "usual"> = { stage: "rascunho", stageAt: 0, usual: { estudo: 0, forma: 1, rascunho: 1, revisao: 1, acabamento: 0, fala: 0 } };

/** Etapa Roteiro: "Antes de escrever" → Editor (com o loading dentro do editor). */
export default function Script(props: ScreenProps) {
  const { panelOpen, project, go, follow, ver } = props;
  const startEditor = ver.includes("editor");
  const [view, setView] = useState<"antes" | "editor">(startEditor ? "editor" : "antes");
  /** Só o exemplo do pen (sem projeto real); a escrita de verdade vive em `jobs.ts`. */
  const [demo, setDemo] = useState<number | null>(null);
  const job = useJob(project.id);
  const error = job?.state === "falhou" ? (job.error ?? "") : null;
  const writing = job?.state === "escrevendo" ? job : demo ? DEMO : null;
  const [setup, setSetup] = useState<Setup>({ mode: "tempo", target: startEditor ? 9 : 3, kept: [] });
  const [saved, setSaved] = useState<ProjectDoc | null>(null);
  const editor = useEditor();
  const example = useRef<number | undefined>(undefined);

  useEffect(() => {
    void loadProject(project.id).then((p) => {
      if (!p) return;
      setSaved(p);
      const script = p.script as Saved | undefined;
      if (!script) return;
      editor.load(script.doc, script.comments, p, script.other);
      setSetup(script.setup);
      setView("editor");
    });
    return () => {
      window.clearTimeout(example.current);
    };
  }, [project.id]);

  // A escrita segue mesmo fora desta tela: ao terminar (ou na volta), abre o que foi gravado.
  useEffect(() => {
    if (job?.state === "escrevendo") setView("editor");
    // Pen "Estado / Roteiro — erro de IA": o aviso volta para Antes de escrever, de onde o pedido partiu.
    if (job?.state === "falhou") setView("antes");
    if (job?.state === "pronto")
      void loadProject(project.id).then((p) => {
        const script = p?.script as Saved | undefined;
        if (!p || !script) return;
        setSaved(p);
        editor.load(script.doc, script.comments, p, script.other);
        setSetup(script.setup);
        setView("editor");
        clearJob(project.id);
      });
  }, [job?.state, project.id]);

  // Grava o roteiro a cada mudança (só projetos reais).
  useEffect(() => {
    if (saved && editor.doc.real) void patchProject(saved.id, { script: { doc: editor.doc, comments: editor.comments, setup, other: editor.other } });
  }, [editor.doc, editor.comments, editor.other]);

  /** O Long-form também vira apresentação; o roteiro fica como está. */
  const [hasDeck, setHasDeck] = useState(false);
  useEffect(() => {
    const look = () => void loadDeck(deckIdOf(project.id)).then((d) => setHasDeck(!!d));
    look();
    return onDecksChanged(look);
  }, [project.id]);

  async function write() {
    setView("editor");
    // Relê o projeto: o Briefing e a Pesquisa podem ter mudado depois que esta etapa abriu.
    const current = await loadProject(project.id);
    if (!current) {
      editor.reset();
      setDemo(Date.now());
      example.current = window.setTimeout(() => setDemo(null), 1600);
      return;
    }
    setSaved(current);
    startWriting(current, setup);
  }

  /** O roteiro que o projeto já tem: cancelar ou desistir de "Escrever de novo" volta a ele. */
  const written = editor.doc.real ? (saved?.script as Saved | undefined) : undefined;

  function cancel() {
    window.clearTimeout(example.current);
    setDemo(null);
    clearJob(project.id);
    if (written) setSetup(written.setup);
    setView(written ? "editor" : "antes");
  }

  /** Mostra a outra versão, com a duração dela. */
  function swap() {
    const other = editor.swap(setup);
    if (other) setSetup(other);
  }

  const kind = kindLabel[project.kind];
  const targetLabel = setup.mode === "tempo" ? `alvo de ${setup.target} min` : "duração livre";

  return (
    <>
      {panelOpen && (
        <aside className="panel" aria-label="Painel do projeto">
          <div className="sc-project">
            <p className="sc-project-title">{project.title}</p>
            <p className="sc-project-line meta">
              <RectangleHorizontal />
              <span>{view === "antes" ? `${kind}  ·  duração no Roteiro` : `${kind}  ·  ${targetLabel}  ·  ${setup.writing ?? writingOf(saved)}`}</span>
            </p>
            <p className="sc-project-line state">
              <CircleDashed />
              <span>Em andamento</span>
            </p>
          </div>

          {view === "antes" ? (
            <div className="sc-group">
              <p className="sc-group-head">Até aqui</p>
              {doneSteps.map((s) => (
                <button key={s.step} type="button" className="sc-step" onClick={() => go({ area: "projeto", step: s.step })}>
                  <CircleCheck className="done" />
                  <span className="sc-step-text">
                    <span className="name">{s.name}</span>
                    <span className="detail">{saved ? "feito" : s.detail}</span>
                  </span>
                </button>
              ))}
              <div className="sc-step" aria-current="step">
                <CircleDashed />
                <span className="sc-step-text">
                  <span className="name">Roteiro</span>
                  <span className="detail">configurando</span>
                </span>
              </div>
            </div>
          ) : (
            !writing && <EditorPanel s={editor} />
          )}
        </aside>
      )}

      {view === "antes" ? (
        <Before
          setup={setup}
          setSetup={setSetup}
          onWrite={() => void write()}
          onPresent={project.kind === "short" ? undefined : () => follow("topicos")}
          onBack={written && cancel}
          project={saved}
          error={error && <AiError message={error} what="A escrita" onRetry={() => void write()} onSettings={() => go({ area: "ajustes", section: "ia" })} />}
        />
      ) : (
        <Editor
          s={editor}
          writing={writing}
          error={error}
          title={project.title}
          onCancel={cancel}
          onRewrite={() => void write()}
          onDuration={() => setView("antes")}
          onSwap={swap}
          present={saved && editor.doc.real && project.kind === "long" ? { label: hasDeck || props.presenting ? "Abrir apresentação" : "Gerar apresentação", open: props.present } : undefined}
          onExport={() => saved && void patchProject(saved.id, { done: true })}
          target={setup.mode === "tempo" ? `alvo ${setup.target} min` : "livre"}
        />
      )}
    </>
  );
}

/** Painel do Editor: "Seções" e "Pendências dos revisores". */
function EditorPanel({ s }: { s: EditorState }) {
  return (
    <>
      <div className="sc-group">
        <p className="sc-group-head">
          Seções <span className="mono count">{s.timing.sections.length}</span>
          <span className="total">{s.doc.real ? s.timing.total : "~9 min"}</span>
        </p>
        {s.timing.sections.map((sec) => (
          <button
            key={sec.n}
            type="button"
            className={"sc-row" + (s.activeSection === sec.n ? " on" : "")}
            aria-current={s.activeSection === sec.n ? "true" : undefined}
            onClick={() => s.goToSection(sec.n)}
          >
            <span className="mono n">{sec.n}</span>
            <span className="label">{sec.title}</span>
            <span className="mono time">{sec.time}</span>
          </button>
        ))}
      </div>

      <div className="sc-group">
        {/* Cada linha só existe quando há o que ver: sem pendência, o clique não levava a nada. */}
        <p className="sc-group-head">{s.antiAiCount || s.openComments.length || !s.doc.real ? "Pendências dos revisores" : "Revisores"}</p>
        {(s.antiAiCount > 0 || !s.doc.real) && <button type="button" className="sc-row rev" onClick={() => s.scrollTo("anti-ia")}>
          <Sparkles />
          <span className="label">Revisor anti-IA</span>
          {s.antiAiCount > 0 && <span className="mono c caution">{s.antiAiCount}</span>}
        </button>}
        {!s.doc.real && <button type="button" className="sc-row rev" onClick={() => s.goToSection(1)}>
          <Anchor />
          <span className="label">Revisor de hooks</span>
          <span className="mono c">1</span>
        </button>}
        {(s.openComments.length > 0 || !s.doc.real) && <button type="button" className="sc-row rev" onClick={() => s.scrollTo("comentarios")}>
          <MessageSquare />
          <span className="label">Seus comentários</span>
          <span className="mono c">{s.openComments.length}</span>
        </button>}
        <Choice
          className="sc-row run"
          label="Rodar um revisor"
          value=""
          options={[["fala", "Fala mais humana (roteiro todo)"], ["anti-ia", "Revisor anti-IA"], ...Object.entries(reviewers).map(([k, r]) => [k, r.label] as Option)]}
          onChange={s.runReviewer}
        >
          <Play />
          <span className="label">{s.busy ?? "Rodar um revisor…"}</span>
        </Choice>
      </div>
    </>
  );
}
