import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  Anchor, Check, ChevronDown, Download, LoaderCircle, Maximize2, MessageSquarePlus, Minimize2, PenLine, Redo2, ScanSearch,
  SlidersHorizontal, Sparkles, Timer, TriangleAlert, Undo2, X,
} from "lucide-react";
import { Button } from "../../components/Button";
import { Pill } from "../../components/Pill";
import { findPattern } from "../../lib/aiPatterns";
import { hit, isTyping } from "../../lib/shortcuts";
import { reviseText, timed, type Section } from "./api";
import { antiAi, estimate, firstComment, hookReview, initialBlocks, sections as exampleSections, type Block } from "./data";

type Tab = "roteiro" | "fontes";

export type Doc = {
  blocks: Block[];
  sections: Section[];
  /** Frases em que o criador clicou em "Ignorar". */
  ignored: string[];
  /** Falso só no roteiro de exemplo do pen. */
  real?: boolean;
};

export type Comment = { id: string; text: string; reply?: string; draft?: boolean };

const startDoc: Doc = { blocks: initialBlocks, sections: exampleSections, ignored: [] };
const startComments: Comment[] = [{ id: "c1", text: firstComment.text, reply: firstComment.reply }];

/** Revisores sob demanda (SPEC: fora da escrita, revisões sob demanda). */
export const reviewers: Record<string, { label: string; request: string; note: string }> = {
  hook: {
    label: "Revisor de hooks",
    request: "Revise a abertura como revisor de hooks: precisa prender em até 10 segundos, com a tensão clara logo de cara e sem enrolação.",
    note: "Revisor de hooks",
  },
  ritmo: {
    label: "Revisor de ritmo (seção atual)",
    request: "Revise o ritmo para ser falado em voz alta: frases mais curtas, respiração natural, sem perder nenhuma informação.",
    note: "Revisor de ritmo",
  },
  clareza: {
    label: "Revisor de clareza (seção atual)",
    request: "Revise a clareza: troque termos vagos por concretos e corte redundâncias, mantendo o tom.",
    note: "Revisor de clareza",
  },
};

/** Estado do editor (fica no Script para o painel e o editor lerem o mesmo). */
export function useEditor() {
  const [doc, setDoc] = useState<Doc>(startDoc);
  const [past, setPast] = useState<Doc[]>([]);
  const [future, setFuture] = useState<Doc[]>([]);
  const [comments, setComments] = useState<Comment[]>(startComments);
  const [suggestion, setSuggestion] = useState(antiAi.suggestion);
  const [busy, setBusy] = useState<string | null>(null);
  /** Bloco em que o próximo comentário atua. */
  const commentOn = useRef<string | null>(null);
  const flagged = doc.blocks.filter((b): b is Extract<Block, { kind: "p" }> => b.kind === "p" && !!findPattern(b.text) && !doc.ignored.includes(b.text));
  const [activeSection, setActiveSection] = useState(1);
  const [tab, setTab] = useState<Tab>("roteiro");
  const [barAt, setBarAt] = useState<string | null>("d1");

  function commit(next: (d: Doc) => Doc) {
    setPast((p) => [...p, doc]);
    setFuture([]);
    setDoc(next(doc));
  }

  function undo() {
    if (!past.length) return;
    setFuture((f) => [doc, ...f]);
    setDoc(past[past.length - 1]);
    setPast((p) => p.slice(0, -1));
  }

  function redo() {
    if (!future.length) return;
    setPast((p) => [...p, doc]);
    setDoc(future[0]);
    setFuture((f) => f.slice(1));
  }

  function setText(id: string, text: string) {
    const b = doc.blocks.find((x) => x.id === id);
    if (!b || b.kind !== "p" || b.text === text) return;
    commit((d) => ({ ...d, blocks: d.blocks.map((x) => (x.id === id && x.kind === "p" ? { ...x, text } : x)) }));
  }

  function decide(id: string, accept: boolean) {
    commit((d) => ({
      ...d,
      blocks: d.blocks.map((x) => (x.id === id && x.kind === "diff" ? { id, kind: "p", text: accept ? x.added : x.removed } : x)),
    }));
    setBarAt(null);
  }

  function resolveAntiAi(apply: boolean) {
    const target = flagged[0];
    if (!target) return;
    commit((d) =>
      apply
        ? { ...d, blocks: d.blocks.map((x) => (x.id === target.id && x.kind === "p" ? { ...x, text: suggestion } : x)) }
        : { ...d, ignored: [...d.ignored, target.text] },
    );
    setSuggestion("");
  }

  /** Pede a reescrita de um parágrafo; o resultado aparece como diff no texto. */
  async function revise(blockId: string, request: string, note: string): Promise<string> {
    const b = doc.blocks.find((x) => x.id === blockId);
    const text = b?.kind === "p" ? b.text : b?.kind === "diff" ? b.added : null;
    if (!text) return "";
    setBarAt(null);
    setBusy("Reescrevendo o trecho…");
    try {
      const added = await reviseText(text, request).done;
      setPast((p) => [...p, doc]);
      setFuture([]);
      setDoc((d) => ({ ...d, blocks: d.blocks.map((x) => (x.id === blockId ? { id: blockId, kind: "diff", removed: text, added, note } : x)) }));
      setBusy(null);
      return "Roteirista reescreveu o trecho. Veja o antes e depois no texto.";
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      setBusy(message);
      return message;
    }
  }

  async function suggest() {
    const target = flagged[0];
    if (!target) return;
    setBusy("Pedindo uma sugestão…");
    try {
      setSuggestion(await reviseText(target.text, "Reescreva sem o padrão de IA " + findPattern(target.text)).done);
      setBusy(null);
    } catch (e) {
      setBusy(e instanceof Error ? e.message : String(e));
    }
  }

  /** "Rodar um revisor…": o anti-IA pede sugestão; os outros reescrevem o 1º parágrafo da seção (o hook, na seção 1). */
  function runReviewer(kind: string) {
    if (kind === "anti-ia") {
      scrollTo("anti-ia");
      if (flagged[0]) void suggest();
      return;
    }
    const r = reviewers[kind];
    if (!r) return;
    const n = kind === "hook" ? 1 : activeSection;
    const start = doc.blocks.findIndex((b) => b.kind === "section" && b.n === n);
    const target = doc.blocks.slice(start + 1).find((b) => b.kind === "p" || b.kind === "diff");
    if (!target) return;
    goToSection(n);
    void revise(target.id, r.request, r.note);
  }

  function scrollTo(target: "anti-ia" | "comentarios") {
    setTab("roteiro");
    requestAnimationFrame(() => document.getElementById(`sc-m-${target}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
    if (target === "anti-ia") {
      requestAnimationFrame(() => document.querySelector(`[data-block="${flagged[0]?.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
    }
  }

  function goToSection(n: number) {
    setActiveSection(n);
    setTab("roteiro");
    requestAnimationFrame(() => document.querySelector(`[data-block="s${n}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function addComment() {
    commentOn.current = barAt;
    setComments((c) => [...c, { id: `c${Date.now()}`, text: "", draft: true }]);
    requestAnimationFrame(() => document.getElementById("sc-m-comentarios")?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  }

  function saveComment(id: string, text: string) {
    setComments((c) => (text.trim() ? c.map((x) => (x.id === id ? { ...x, text: text.trim(), draft: false } : x)) : c.filter((x) => x.id !== id)));
    const block = commentOn.current;
    if (!text.trim() || !block) return;
    commentOn.current = null;
    void revise(block, text.trim(), "Reescrito a partir do seu comentário").then((reply) =>
      setComments((c) => c.map((x) => (x.id === id ? { ...x, reply } : x))),
    );
  }

  /** Abre um roteiro gravado ou recém-escrito. */
  function load(next: Doc, list: Comment[] = []) {
    setDoc(next);
    setPast([]);
    setFuture([]);
    setComments(list);
    setSuggestion("");
    setBusy(null);
    setActiveSection(1);
    setTab("roteiro");
    setBarAt(null);
  }

  function reset() {
    setDoc(startDoc);
    setPast([]);
    setFuture([]);
    setComments(startComments);
    setSuggestion(antiAi.suggestion);
    setActiveSection(1);
    setTab("roteiro");
    setBarAt("d1");
  }

  return {
    doc, comments, suggestion, setSuggestion, activeSection, tab, setTab, barAt, setBarAt,
    flagged, busy, load, revise, suggest, timing: timed(doc.sections, doc.blocks), antiAiCount: flagged.length, canUndo: past.length > 0, canRedo: future.length > 0,
    undo, redo, setText, decide, resolveAntiAi, scrollTo, runReviewer, goToSection, addComment, saveComment, reset,
  };
}

export type EditorState = ReturnType<typeof useEditor>;

type Props = { s: EditorState; writing: boolean; onCancel: () => void; target: string; title: string; error: string | null; onExport: () => void };

/** "Projeto / Editor de roteiro" (OE2FI / AahCA). */
export function Editor({ s, writing, onCancel, target, error, onExport: exported, title }: Props) {
  const onExport = (kind: ExportKind) => {
    exportDoc(kind, title, s.doc);
    exported();
  };
  const docRef = useRef<HTMLDivElement>(null);
  const { setBarAt } = s;

  // Ao selecionar um trecho do documento, a barra de ações aparece acima do bloco selecionado.
  useEffect(() => {
    function onSelection() {
      const sel = document.getSelection();
      const root = docRef.current;
      if (!sel || !root || !sel.anchorNode || !root.contains(sel.anchorNode)) return;
      const el = (sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode.parentElement)?.closest<HTMLElement>("[data-block]");
      if (sel.isCollapsed || !el) setBarAt(null);
      else setBarAt(el.dataset.block ?? null);
    }
    document.addEventListener("selectionchange", onSelection);
    return () => document.removeEventListener("selectionchange", onSelection);
  }, [setBarAt]);

  // Atalhos do editor (Ajustes › Atalhos): comentar o trecho, aceitar/rejeitar a sugestão, desfazer/refazer.
  const sRef = useRef(s);
  sRef.current = s;
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const st = sRef.current;
      if (hit(e, "comentar") && st.barAt) {
        e.preventDefault();
        st.addComment();
        return;
      }
      const diff = st.doc.blocks.find((b) => b.kind === "diff");
      if (diff && (hit(e, "aceitar") || hit(e, "rejeitar"))) {
        e.preventDefault();
        st.decide(diff.id, !!hit(e, "aceitar"));
        return;
      }
      if (isTyping(e)) return; // no texto, o desfazer nativo do campo vale
      const u = hit(e, "desfazer");
      if (u) {
        e.preventDefault();
        if (u.index === 0) st.undo();
        else st.redo();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const blocks = s.doc.blocks;

  return (
    <main className="main sc-main">
      <div className="sc-top">
        <Pill<Tab>
          label="Guias da etapa"
          options={[
            { id: "roteiro", label: "Roteiro" },
            { id: "fontes", label: "Fontes" },
          ]}
          value={s.tab}
          onChange={s.setTab}
          radius={16}
          pad={[13, 21]}
          fontSize={13}
        />
        <span className="sc-spacer" />
        <span className="sc-duration">
          <Timer />
          <span>{target}</span>
          {!writing && (
            <>
              <span className="sep">·</span>
              <span className="mono est">{s.doc.real ? s.timing.total : estimate}</span>
            </>
          )}
        </span>
        <Button size="head" className="sc-icon" aria-label="Desfazer" title="Desfazer" onClick={s.undo} disabled={writing}>
          <Undo2 />
        </Button>
        <Button size="head" className="sc-icon" aria-label="Refazer" title="Refazer" onClick={s.redo} disabled={writing}>
          <Redo2 />
        </Button>
        <ExportButton s={s} disabled={writing} onExport={onExport} />
      </div>

      <div className="sc-editor-cols">
        <div className="sc-doc" ref={docRef} aria-busy={writing}>
          {writing ? (
            <div className="sc-loading" role="status">
              <LoaderCircle className="spin" />
              <span>Escrevendo o roteiro…</span>
              <Button size="sm" className="sc-b11" onClick={onCancel}>
                Cancelar
              </Button>
            </div>
          ) : error ? (
            <div className="sc-loading" role="alert">
              <span>{error}</span>
              <Button size="sm" className="sc-b11" onClick={onCancel}>
                Voltar
              </Button>
            </div>
          ) : s.tab === "fontes" ? (
            <SourcesList blocks={blocks} />
          ) : (
            blocks.map((b) => (
              <Fragment key={b.id}>
                {s.barAt === b.id && b.kind !== "section" && <SelectionBar onComment={s.addComment} onRevise={(r) => void s.revise(b.id, r, "Reescrito pelo roteirista")} />}
                <DocBlock b={b} s={s} />
              </Fragment>
            ))
          )}
        </div>

        {!writing && (
          <div className="sc-margin" aria-label="Comentários e pendências">
            {s.busy && <p className="sc-pattern" role="status">{s.busy}</p>}
            {s.comments.map((c, i) => (
              <CommentCard key={c.id} c={c} first={i === 0} onSave={(t) => s.saveComment(c.id, t)} />
            ))}
            {s.flagged.length > 0 && (
              <section className="sc-mcard" id="sc-m-anti-ia">
                <p className="sc-author">
                  <TriangleAlert className="caution" />
                  <span className="name">{antiAi.name}</span>
                </p>
                <p className="sc-pattern">Padrão {findPattern(s.flagged[0].text)}.</p>
                <Editable className="sc-suggestion" text={s.suggestion} onCommit={s.setSuggestion} label="Sugestão do revisor" />
                <div className="sc-mactions">
                  <Button variant="primary" size="sm" className="sc-b11" onClick={() => (s.suggestion ? s.resolveAntiAi(true) : void s.suggest())}>
                    {s.suggestion ? "Aplicar" : "Sugerir"}
                  </Button>
                  <Button size="sm" className="sc-b11" onClick={() => s.resolveAntiAi(false)}>
                    Ignorar
                  </Button>
                </div>
              </section>
            )}
            {!s.doc.real && <button type="button" className="sc-hookcard" onClick={() => s.goToSection(1)}>
              <span className="sc-author">
                <Anchor />
                <span className="name">{hookReview.name}</span>
              </span>
              <span className="text">{hookReview.text}</span>
            </button>}
          </div>
        )}
      </div>
    </main>
  );
}

function DocBlock({ b, s }: { b: Block; s: EditorState }) {
  if (b.kind === "section") {
    const sec = s.timing.sections.find((x) => x.n === b.n)!;
    return (
      <div className="sc-sec" data-block={b.id}>
        <span className="mono n">{sec.n}</span>
        <span className="title">{sec.title}</span>
        <span className="line" />
        <span className="mono time">{sec.time}</span>
      </div>
    );
  }
  if (b.kind === "diff") {
    return (
      <div className="sc-diff" data-block={b.id}>
        <div className="sc-removed">
          <span className="mono sign">−</span>
          <p>{b.removed}</p>
        </div>
        <div className="sc-added">
          <span className="mono sign">+</span>
          <p>{b.added}</p>
        </div>
        <div className="sc-decision">
          <Button variant="primary" size="sm" className="sc-b11" icon={<Check />} onClick={() => s.decide(b.id, true)}>
            Aceitar
          </Button>
          <Button size="sm" className="sc-b11" icon={<X />} onClick={() => s.decide(b.id, false)}>
            Rejeitar
          </Button>
          <span className="note">{b.note}</span>
        </div>
      </div>
    );
  }
  const para = <Editable className="sc-p" text={b.text} onCommit={(t) => s.setText(b.id, t)} label="Parágrafo do roteiro" />;
  return (
    <>
      <div className={s.flagged.some((f) => f.id === b.id) ? "sc-flagged" : "sc-block"} data-block={b.id}>
        {para}
      </div>
      {b.source && <span className="sc-source">{b.source}</span>}
    </>
  );
}

/** Texto editável à mão (contentEditable). O DOM só é reescrito quando o texto muda por fora (aceitar, desfazer…). */
function Editable({ text, onCommit, className, label }: { text: string; onCommit: (t: string) => void; className: string; label: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && el.innerText !== text) el.textContent = text;
  }, [text]);
  return (
    <p
      ref={ref}
      className={className}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck={false}
      role="textbox"
      aria-multiline="true"
      aria-label={label}
      onBlur={(e) => onCommit(e.currentTarget.innerText.replace(/\n+$/, ""))}
    />
  );
}

/** "Barra do trecho": Comentar · Reescrever · Encurtar · Expandir · Tom · Revisor. */
function SelectionBar({ onComment, onRevise }: { onComment: () => void; onRevise: (request: string) => void }) {
  const keep = (e: React.MouseEvent) => e.preventDefault(); // não perde a seleção ao clicar
  const action = (icon: ReactNode, label: string, request: string, menu?: boolean) => (
    <button type="button" className="sc-action" onMouseDown={keep} onClick={() => onRevise(request)}>
      {icon}
      {label}
      {menu && <ChevronDown className="open" />}
    </button>
  );
  return (
    <div className="sc-bar" role="toolbar" aria-label="Ações no trecho" onMouseDown={keep}>
      <Button variant="primary" size="sm" className="sc-w500" icon={<MessageSquarePlus />} onClick={onComment}>
        Comentar
      </Button>
      {action(<PenLine />, "Reescrever", "Reescreva mantendo o sentido.")}
      {action(<Minimize2 />, "Encurtar", "Encurte, mantendo o essencial.")}
      {action(<Maximize2 />, "Expandir", "Expanda com mais desenvolvimento, sem inventar fatos.")}
      {action(<SlidersHorizontal />, "Tom", "Deixe o tom mais próximo, como uma conversa com um amigo.", true)}
      {action(<ScanSearch />, "Revisor", "Revise como editor: tire vícios de escrita de IA, redundâncias e frases de efeito.", true)}
    </div>
  );
}

function CommentCard({ c, first, onSave }: { c: Comment; first: boolean; onSave: (t: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (c.draft) ref.current?.focus();
  }, [c.draft]);
  return (
    <section className="sc-mcard" id={first ? "sc-m-comentarios" : undefined}>
      <p className="sc-author">
        <span className="sc-avatar">{firstComment.initials}</span>
        <span className="name">{firstComment.author}</span>
        <span className="when">{firstComment.when}</span>
      </p>
      {c.draft ? (
        <textarea
          ref={ref}
          className="sc-comment-input"
          aria-label="Seu comentário sobre o trecho"
          rows={3}
          onBlur={(e) => onSave(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) e.currentTarget.blur();
          }}
        />
      ) : (
        <p className="sc-comment">{c.text}</p>
      )}
      {c.reply && (
        <p className="sc-reply">
          <Sparkles />
          <span>{c.reply}</span>
        </p>
      )}
    </section>
  );
}

/** Guia "Fontes": as etiquetas de fonte do roteiro, com o parágrafo que as usa. */
function SourcesList({ blocks }: { blocks: Block[] }) {
  const used = blocks.filter((b): b is Extract<Block, { kind: "p" }> => b.kind === "p" && !!b.source);
  return (
    <>
      {used.map((b) => (
        <div key={b.id} className="sc-source-item">
          <span className="sc-source">{b.source}</span>
          <p className="sc-p">{b.text}</p>
        </div>
      ))}
    </>
  );
}

type ExportKind = "copiar" | "md" | "txt";

function exportDoc(kind: ExportKind, title: string, doc: Doc) {
  const body = doc.blocks
    .map((b) => {
      if (b.kind === "section") {
        const name = doc.sections.find((x) => x.n === b.n)?.title ?? "";
        return kind === "md" ? `## ${name}` : name.toUpperCase();
      }
      return b.kind === "p" ? b.text : b.added;
    })
    .join("\n\n");
  const text = `${kind === "md" ? "# " : ""}${title}\n\n${body}\n`;
  if (kind === "copiar") return void navigator.clipboard.writeText(text);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  a.download = `${title.replace(/[\\/:*?"<>|]+/g, "").slice(0, 80)}.${kind}`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function ExportButton({ s, disabled, onExport }: { s: EditorState; disabled: boolean; onExport: (k: ExportKind) => void }) {
  const [open, setOpen] = useState(false);
  const options: [ExportKind, string][] = [["copiar", "Copiar texto"], ["md", "Baixar Markdown"], ["txt", "Baixar TXT"]];
  return (
    <span className="sc-framework">
      <Button variant="primary" size="create" className="sc-export" iconEnd={<Download />} disabled={disabled || !s.doc.blocks.length} onClick={() => setOpen((v) => !v)}>
        Exportar
      </Button>
      {open && (
        <span className="sc-menu" role="menu">
          {options.map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="menuitem"
              onClick={() => {
                onExport(k);
                setOpen(false);
              }}
            >
              {label}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}
