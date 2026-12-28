import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  Anchor, ArrowDown, Check, CheckCheck, ChevronDown, Copy, Download, Maximize2, MessageSquarePlus, Minimize2, PenLine, Redo2, RefreshCw, ScanSearch,
  SlidersHorizontal, Sparkles, Timer, TriangleAlert, Undo2, X,
} from "lucide-react";
import { Button } from "../../components/Button";
import { Loading } from "../../components/Loading";
import { Pill } from "../../components/Pill";
import type { ProjectDoc } from "../../lib/projectDoc";
import { findPattern } from "../../lib/aiPatterns";
import { channelOf, useProfiles } from "../../lib/profile";
import { hit, isTyping } from "../../lib/shortcuts";
import { humanize, reviseInScript, reviseWhole, reviseText, timed, type Section } from "./api";
import { antiAi, estimate, firstComment, hookReview, initialBlocks, sections as exampleSections, type Block } from "./data";

type Tab = "roteiro" | "fontes";

import type { Took, WriteStage } from "./api";
import type { Setup } from "./Script";
import type { Shape } from "./variety";
import { applyRevision, applyWhole, linkedTo, newVersion, settle } from "./fit";
import { narration, spokenOnly } from "./spoken";
import { Writing } from "./Writing";

export type Doc = {
  blocks: Block[];
  sections: Section[];
  /** Frases em que o criador clicou em "Ignorar". */
  ignored: string[];
  /** Reescritas recusadas, por parágrafo: a IA não volta a elas. */
  refused?: Record<string, string[]>;
  /** Forma criada para este vídeo (`variety.ts`): os próximos roteiros fogem dela. */
  shape?: Shape;
  /** Abertura reserva do plano. */
  hooks?: string[];
  /** Revisão que não rodou porque a IA falhou. */
  notice?: string;
  /** Segundos por etapa da escrita. */
  took?: Took;
  /** Falso só no roteiro de exemplo do pen. */
  real?: boolean;
};

export type Comment = { id: string; text: string; /** Parágrafo comentado (no comentário sobre o roteiro todo, a primeira mudança). */ blockId?: string; whole?: boolean; /** Parte do texto a que o comentário se refere. */ quote?: string; reply?: string };
/** Um roteiro guardado com o que é dele. */
type Version = { doc: Doc; comments: Comment[]; setup: Setup };
/** O que o projeto grava em `script`. `other`: a versão fora da tela, enquanto o criador não escolhe entre as duas ("Escrever de novo"); `old` diz se ela é a anterior. */
export type Saved = Version & { other?: Other };
type Other = Version & { old: boolean };
type Composing = { /** Nulo: o roteiro todo. */ blockId: string | null; quote: string; range: Range | null; text: string };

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
    request: "Revise o ritmo para ser falado em voz alta: frases de tamanhos variados, respiração natural, sem perder nenhuma informação.",
    note: "Revisor de ritmo",
  },
  clareza: {
    label: "Revisor de clareza (seção atual)",
    request: "Revise a clareza: troque termos vagos por concretos e corte redundâncias, mantendo o tom.",
    note: "Revisor de clareza",
  },
};

type Action = { label: string; request: string; note: string };

/** Menu "Tom" da barra do trecho. Pedido fora da lista vai por Comentar. */
const tones: Action[] = [
  ["Mais próximo", "Deixe o tom mais próximo, como uma conversa com um amigo."],
  ["Mais direto", "Deixe o tom mais direto: vá ao ponto, sem rodeio."],
  ["Mais leve", "Deixe o tom mais leve, com um toque de humor natural, sem piada forçada."],
  ["Mais sério", "Deixe o tom mais sério e contido, sem ficar formal."],
  ["Mais intenso", "Aumente a tensão do trecho, sem exagero nem frase de efeito."],
].map(([label, request]) => ({ label, request, note: `Tom: ${label.toLowerCase()}` }));

/** Menu "Revisor" da barra do trecho; o de abertura só vale na primeira seção. */
const reviews = (opening: boolean): Action[] => [
  { label: "Vícios de IA", request: "Revise como editor: tire vícios de escrita de IA, redundâncias e frases de efeito.", note: "Revisor anti-IA" },
  { label: "Ritmo", request: reviewers.ritmo.request, note: reviewers.ritmo.note },
  { label: "Clareza", request: reviewers.clareza.request, note: reviewers.clareza.note },
  ...(opening ? [{ label: "Força do hook", request: reviewers.hook.request, note: reviewers.hook.note }] : []),
];

/** Estado do editor (fica no Script para o painel e o editor lerem o mesmo). */
export function useEditor() {
  const [doc, setDoc] = useState<Doc>(startDoc);
  const [past, setPast] = useState<Doc[]>([]);
  const [future, setFuture] = useState<Doc[]>([]);
  const [comments, setComments] = useState<Comment[]>(startComments);
  const [suggestion, setSuggestion] = useState(antiAi.suggestion);
  const [busy, setBusy] = useState<string | null>(null);
  /** Parágrafos sendo reescritos (texto vazio) ou que falharam (motivo): o aviso aparece neles. */
  const [working, setWorking] = useState<Record<string, string>>({});
  const mark = (id: string, text: string | null) =>
    setWorking(({ [id]: _old, ...rest }) => (text === null ? rest : { ...rest, [id]: text }));
  const [other, setOther] = useState<Other | undefined>(undefined);
  const latest = useRef(doc);
  latest.current = doc;
  /** Muda ao abrir outro roteiro: uma reescrita atrasada não cai no texto errado. */
  const opened = useRef(0);
  /** Projeto aberto: modo de escrita, opinião e pesquisa. */
  const project = useRef<ProjectDoc | undefined>(undefined);
  /** Mudança no roteiro todo em andamento: o carregando toma o lugar do texto. */
  const [overall, setOverall] = useState<{ title: string; detail: string } | null>(null);
  /** Comentário sendo escrito (a caixa sob o parágrafo). */
  const [composing, setComposing] = useState<Composing | null>(null);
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

  /** Guarda a versão recusada (as 5 últimas de cada parágrafo). */
  function refuse(d: Doc, id: string): Doc {
    const b = d.blocks.find((x) => x.id === id);
    return b?.kind === "diff" ? { ...d, refused: { ...d.refused, [id]: [...(d.refused?.[id] ?? []), b.added].slice(-5) } } : d;
  }

  function decide(id: string, accept: boolean, all = false) {
    commit((d) => ({ ...(accept ? d : refuse(d, id)), blocks: settle(d.blocks, id, accept, all) }));
    setBarAt(null);
  }

  /** Versão nova do roteiro todo: fica com ela inteira ou volta à anterior. */
  function decideVersion(accept: boolean) {
    commit((d) => ({ ...d, blocks: newVersion(d.blocks).reduce((all, id) => settle(all, id, accept), d.blocks) }));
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

  /** O que está na tela vale mais que o gravado: pode haver digitação ainda não salva. */
  function textOf(blockId: string): string | null {
    const b = doc.blocks.find((x) => x.id === blockId);
    const typed = document.querySelector<HTMLElement>(`[data-block="${blockId}"] > .sc-p`)?.innerText.trimEnd();
    return b?.kind === "p" ? typed || b.text : b?.kind === "diff" ? b.added : null;
  }

  /** Pede a reescrita de um parágrafo; ele e os que dependiam dele aparecem como diff no texto. */
  async function revise(blockId: string, request: string, note: string, again = false): Promise<string | null> {
    // "Outra versão": parte do texto original, com a versão atual já contada como recusada.
    const start = (d: Doc): Doc => (again ? { ...refuse(d, blockId), blocks: settle(d.blocks, blockId, false) } : d);
    const base = start(doc);
    const block = base.blocks.find((x) => x.id === blockId);
    const text = again && block?.kind === "p" ? block.text : textOf(blockId);
    if (!text || working[blockId] === "") return null;
    (document.activeElement as HTMLElement | null)?.blur?.();
    document.getSelection()?.removeAllRanges();
    setBarAt(null);
    mark(blockId, "");
    const here = opened.current;
    try {
      const revision = await reviseInScript(base.blocks, base.sections, blockId, text, request, base.refused?.[blockId], (project.current?.briefing as { mode?: string } | undefined)?.mode !== "documental");
      if (here !== opened.current) return null;
      const before = latest.current;
      setPast((p) => [...p, before]);
      setFuture([]);
      const from = start(before);
      const blocks = applyRevision(from.blocks, base.blocks, blockId, text, revision, note, request);
      setDoc({ ...from, blocks });
      mark(blockId, null);
      const others = linkedTo(blocks, blockId).length;
      return others
        ? `Roteirista reescreveu o trecho e ajustou mais ${others === 1 ? "um" : others} para encaixar. Veja o antes e depois no texto.`
        : "Roteirista reescreveu o trecho. Veja o antes e depois no texto.";
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      if (here === opened.current) mark(blockId, message);
      return null; // o motivo aparece no parágrafo
    }
  }

  /** "Outra versão" de um diff, com o mesmo pedido. */
  function another(id: string) {
    const b = doc.blocks.find((x) => x.id === id);
    if (b?.kind !== "diff") return;
    // Diffs de antes de 2026-12-24 não guardavam o pedido: vale o comentário feito no trecho.
    const request = b.request ?? comments.filter((c) => c.quote && b.removed.includes(c.quote)).pop()?.text ?? "Reescreva mantendo o sentido.";
    void revise(id, request, b.note, true);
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

  /** Põe no texto as mudanças do roteiro todo e leva até a primeira; devolve o id dela. */
  function proposeAll(seen: Block[], changes: { id: string; text: string }[], note: string): string | undefined {
    const before = latest.current;
    const { blocks, main } = applyWhole(before.blocks, seen, changes, note);
    if (!main) return;
    setPast((p) => [...p, before]);
    setFuture([]);
    setDoc({ ...before, blocks });
    window.setTimeout(() => document.querySelector(`[data-block="${main}"], [data-version="${main}"]`)?.scrollIntoView({ block: "center" }), 60);
    return main;
  }

  /** Comentário sobre o roteiro todo. */
  async function judge(text: string) {
    if (overall) return;
    const here = opened.current;
    const seen = doc.blocks;
    const id = `c${Date.now()}`;
    setComposing(null);
    setOverall({ title: "Aplicando o seu comentário", detail: "Relendo o roteiro inteiro e mudando o que for preciso" });
    try {
      const { reply, changes } = await reviseWhole(seen, doc.sections, project.current, text);
      if (here !== opened.current) return;
      const blockId = proposeAll(seen, changes, "Mudado pelo seu comentário");
      setComments((c) => [...c, { id, text, quote: "Roteiro todo", whole: true, blockId, reply: reply || (blockId ? "A mudança já está no texto, esperando você decidir." : "Nada mudou no roteiro.") }]);
    } catch (e) {
      // Não perde o que foi escrito: a caixa volta com o texto.
      if (here !== opened.current) return;
      setComposing({ blockId: null, quote: "", range: null, text });
      setBusy(e instanceof Error ? e.message : String(e));
    } finally {
      if (here === opened.current) setOverall(null);
    }
  }

  /** "Fala mais humana (roteiro todo)": cada parágrafo mudado vira diff; quando são muitos, o editor mostra a versão inteira. */
  async function speak() {
    if (overall) return;
    const here = opened.current;
    const seen = doc.blocks;
    setTab("roteiro");
    setBarAt(null);
    setBusy(null);
    setOverall({ title: "Deixando a fala mais humana", detail: "Pausas, hesitações e primeira pessoa, sem mexer nos fatos" });
    try {
      const changes = await humanize(seen, doc.sections, project.current?.briefing);
      if (here !== opened.current) return;
      if (!proposeAll(seen, changes, "Fala mais humana")) setBusy("A fala já está natural");
    } catch (e) {
      if (here === opened.current) setBusy(e instanceof Error ? e.message : String(e));
    } finally {
      if (here === opened.current) setOverall(null);
    }
  }

  /** "Rodar um revisor…": o anti-IA pede sugestão; os outros reescrevem o 1º parágrafo da seção (o hook, na seção 1). */
  function runReviewer(kind: string) {
    if (kind === "fala") return void speak();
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

  /** "Comentar": abre a caixa sob o parágrafo e guarda a parte marcada. */
  function addComment() {
    if (!barAt) return;
    const text = textOf(barAt);
    if (!text) return;
    const root = document.querySelector<HTMLElement>(`[data-block="${barAt}"]`);
    const el = root?.querySelector<HTMLElement>(".sc-added p") ?? root?.querySelector<HTMLElement>(".sc-p");
    const sel = document.getSelection();
    let range: Range | null = null;
    if (el) {
      range = document.createRange();
      range.selectNodeContents(el);
      if (sel?.rangeCount) {
        // Seleção que passa do parágrafo: vale só a parte dentro dele.
        const r = sel.getRangeAt(0);
        if (el.contains(r.startContainer)) range.setStart(r.startContainer, r.startOffset);
        if (el.contains(r.endContainer)) range.setEnd(r.endContainer, r.endOffset);
      }
    }
    const quote = range?.toString().trim() || text;
    setComposing((c) => ({ blockId: barAt, quote, range, text: c?.text ?? "" }));
    setBarAt(null);
  }

  function sendComment() {
    const text = composing?.text.trim();
    if (!composing || !text) return;
    if (composing.blockId === null) return void judge(text);
    const { blockId, quote } = composing;
    const id = `c${Date.now()}`;
    const whole = quote === textOf(blockId)?.trim();
    setComments((c) => [...c, { id, text, quote, blockId }]);
    setComposing(null);
    const request = whole ? text : `${text}\n\nO pedido fala desta parte: "${quote}". Mude o resto só se for preciso para o texto encaixar.`;
    void revise(blockId, request, "Reescrito a partir do seu comentário").then((reply) => {
      if (reply) setComments((c) => c.map((x) => (x.id === id ? { ...x, reply } : x)));
    });
  }

  /** Atendido o comentário (mudança aceita, rejeitada ou desfeita), ele sai da margem; volta se a decisão for desfeita. */
  const openComments = comments.filter(
    (c) => !c.reply || !c.quote || (c.whole && !c.blockId) || doc.blocks.some((b) => b.kind === "diff" && (c.blockId ? b.id === c.blockId || b.with === c.blockId : b.removed.includes(c.quote!))),
  );

  /** Abre um roteiro gravado ou recém-escrito. */
  function load(next: Doc, list: Comment[] = [], from?: ProjectDoc, beside?: Other) {
    project.current = from;
    setOther(beside);
    setOverall(null);
    opened.current++;
    setWorking({});
    // Roteiros de antes de 2026-12-24 tinham indicações de tela no meio da fala.
    setDoc({ ...next, blocks: spokenOnly(next.blocks) });
    setPast([]);
    setFuture([]);
    setComments(list);
    setComposing(null);
    setSuggestion("");
    setBusy(null);
    setActiveSection(1);
    setTab("roteiro");
    setBarAt(null);
  }

  /** Mostra a outra versão; as duas continuam editáveis. Devolve a duração com que ela foi escrita. */
  function swap(setup: Setup): Setup | undefined {
    if (!other) return;
    load(other.doc, other.comments, project.current, { doc, comments, setup, old: !other.old });
    return other.setup;
  }

  /** Fica com a versão da tela. A outra sai, e "Desfazer" ainda a traz de volta enquanto o editor estiver aberto. */
  function keep() {
    if (!other) return;
    const left = other.doc;
    setPast((p) => [...p, left]);
    setFuture([]);
    setOther(undefined);
  }

  function reset() {
    setOther(undefined);
    opened.current++;
    setWorking({});
    setDoc(startDoc);
    setPast([]);
    setFuture([]);
    setComments(startComments);
    setComposing(null);
    setSuggestion(antiAi.suggestion);
    setActiveSection(1);
    setTab("roteiro");
    setBarAt("d1");
  }

  return {
    doc, comments, openComments, suggestion, setSuggestion, activeSection, tab, setTab, barAt, setBarAt,
    flagged, busy, overall, working, dismiss: (id: string) => mark(id, null), load, revise, another, suggest, timing: timed(doc.sections, doc.blocks), antiAiCount: flagged.length, canUndo: past.length > 0, canRedo: future.length > 0,
    undo, redo, setText, decide, decideVersion, resolveAntiAi, scrollTo, runReviewer, goToSection, addComment, sendComment, composing,
    commentAll: () => {
      setTab("roteiro");
      setBarAt(null);
      setBusy(null);
      setComposing((c) => ({ blockId: null, quote: "", range: null, text: c?.text ?? "" }));
    },
    writeComment: (text: string) => setComposing((c) => c && { ...c, text }),
    cancelComment: () => setComposing(null),
    removeComment: (id: string) => setComments((c) => c.filter((x) => x.id !== id)),
    reset, other, swap, keep,
  };
}

export type EditorState = ReturnType<typeof useEditor>;

type Props = { s: EditorState; writing: { stage: WriteStage; startedAt: number } | null; onCancel: () => void; target: string; title: string; error: string | null; /** "Escrever de novo". */ onRewrite: () => void; /** Troca a versão na tela. */ onSwap: () => void; onExport: () => void };

/** "Projeto / Editor de roteiro" (OE2FI / AahCA). */
export function Editor({ s, writing, onCancel, target, error, onExport: exported, onRewrite, onSwap, title }: Props) {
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

  // O foco vai para a caixa do comentário, e a seleção some: o trecho segue aceso por um destaque próprio.
  const marked = s.composing?.range;
  useEffect(() => {
    if (!marked || !("highlights" in CSS)) return;
    CSS.highlights.set("sc-comentando", new Highlight(marked));
    return () => void CSS.highlights.delete("sc-comentando");
  }, [marked]);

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
        if (newVersion(st.doc.blocks).includes(diff.id)) st.decideVersion(!!hit(e, "aceitar"));
        else st.decide(diff.id, !!hit(e, "aceitar"));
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
  // Muitos parágrafos mudados: o texto aparece limpo, na versão nova ou na anterior, com uma decisão só.
  const version = newVersion(blocks);
  const [old, setOld] = useState(false);
  useEffect(() => {
    if (!version.length) setOld(false);
  }, [version.length]);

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
        <Button size="head" className="sc-icon" aria-label="Desfazer" title="Desfazer" onClick={s.undo} disabled={!!writing}>
          <Undo2 />
        </Button>
        <Button size="head" className="sc-icon" aria-label="Refazer" title="Refazer" onClick={s.redo} disabled={!!writing}>
          <Redo2 />
        </Button>
        <Button size="create" className="sc-copy" icon={<MessageSquarePlus />} disabled={!!writing || !!s.overall || !blocks.length} title="Diga o que achou do roteiro todo, e a IA muda o que for preciso" onClick={s.commentAll}>
          Comentar
        </Button>
        {s.doc.real && (
          <Button
            size="create"
            className="sc-copy"
            icon={<PenLine />}
            disabled={!!writing || !!s.overall || !!s.other || Object.values(s.working).includes("")}
            title={s.other ? "Escolha primeiro com qual das duas versões ficar" : "Outro roteiro do zero, com o mesmo briefing e a mesma pesquisa. O atual fica guardado para comparar"}
            onClick={onRewrite}
          >
            Escrever de novo
          </Button>
        )}
        <CopyButton blocks={blocks} disabled={!!writing} />
        <ExportButton s={s} disabled={!!writing} onExport={onExport} />
      </div>

      <div className="sc-editor-cols">
        <div className="sc-doc" ref={docRef} aria-busy={!!writing}>
          {writing ? (
            <Writing stage={writing.stage} onCancel={onCancel} />
          ) : s.overall ? (
            <Loading title={s.overall.title}>{s.overall.detail}</Loading>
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
            <>
            {s.composing?.blockId === null && <Composer whole error={s.busy} text={s.composing.text} onText={s.writeComment} onSend={s.sendComment} onCancel={s.cancelComment} />}
            {/* Uma decisão por vez: primeiro entre os dois roteiros, depois as mudanças dentro do escolhido. */}
            {s.other ? (
              <VersionBar old={!s.other.old} detail={`${s.other.old ? "escrita de novo" : "o roteiro que você já tinha"} · ${s.timing.total} min`} onSwitch={onSwap} onKeep={s.keep} />
            ) : version.length > 0 && (
              <VersionBar
                old={old}
                detail={old ? "como estava antes" : `${(blocks.find((b) => b.id === version[0]) as Extract<Block, { kind: "diff" }>).note} · ${version.length} parágrafos mudaram`}
                onSwitch={() => setOld(!old)}
                onKeep={() => s.decideVersion(!old)}
              />
            )}
            {blocks.map((b) => b.kind === "diff" && version.includes(b.id) ? (
              <VersionBlock key={b.id} text={old ? b.removed : b.added} source={b.source} id={b.id} />
            ) : (
              <Fragment key={b.id}>
                {b.kind !== "section" &&
                  (b.id in s.working ? (
                    <WorkingNote error={s.working[b.id]} onClose={() => s.dismiss(b.id)} />
                  ) : (
                    s.barAt === b.id && <SelectionBar opening={/^p1-/.test(b.id)} onComment={s.addComment} onRevise={(a) => void s.revise(b.id, a.request, a.note)} />
                  ))}
                <DocBlock b={b} s={s} />
                {s.composing?.blockId === b.id && (
                  <Composer text={s.composing.text} onText={s.writeComment} onSend={s.sendComment} onCancel={s.cancelComment} />
                )}
              </Fragment>
            ))}
            </>
          )}
        </div>

        {!writing && (
          <div className="sc-margin" aria-label="Comentários e pendências">
            {s.doc.notice && <p className="sc-notice" role="status">{s.doc.notice}</p>}
            {s.openComments.map((c, i) => (
              <CommentCard key={c.id} c={c} first={i === 0} real={!!s.doc.real} onRemove={() => s.removeComment(c.id)} />
            ))}
            {s.flagged.length > 0 && (
              <section className="sc-mcard" id="sc-m-anti-ia">
                <p className="sc-author">
                  <TriangleAlert className="caution" />
                  <span className="name">{antiAi.name}</span>
                </p>
                <p className="sc-pattern">Padrão {findPattern(s.flagged[0].text)}.</p>
                {s.busy && <p className="sc-comment" role="status">{s.busy}</p>}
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

/** Decisão sobre a versão inteira; acompanha a leitura no alto do texto. */
function VersionBar({ old, detail, onSwitch, onKeep }: { old: boolean; detail: string; onSwitch: () => void; onKeep: () => void }) {
  return (
    <div className="sc-version" role="group" aria-label="Versão do roteiro">
      <p role="status">
        <strong>{old ? "Versão anterior" : "Versão nova"}</strong>
        <span>{detail}</span>
      </p>
      <Button size="sm" className="sc-b11" icon={<RefreshCw />} onClick={onSwitch}>
        {old ? "Ver a nova" : "Ver a anterior"}
      </Button>
      <Button variant="primary" size="sm" className="sc-b11" icon={<Check />} onClick={onKeep}>
        {old ? "Ficar com a anterior" : "Usar a nova"}
      </Button>
    </div>
  );
}

/** Parágrafo da versão em decisão, só para ler. O cortado some. */
function VersionBlock({ id, text, source }: { id: string; text: string; source?: string }) {
  if (!text.trim()) return null;
  return (
    <>
      <div className="sc-block" data-version={id}>
        <p className="sc-p sc-version-p">{text}</p>
      </div>
      {source && <span className="sc-source">{source}</span>}
    </>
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
    const linked = linkedTo(s.doc.blocks, b.id);
    // No principal, leva ao primeiro ajuste; num ajuste, ao seguinte do mesmo grupo.
    const siblings = b.with ? linkedTo(s.doc.blocks, b.with) : [];
    const busy = s.working[b.id] === "";
    const next = linked[0] ?? siblings[siblings.indexOf(b.id) + 1];
    return (
      <div className={busy ? "sc-diff busy" : "sc-diff"} data-block={b.id} inert={busy}>
        <div className="sc-removed">
          <span className="mono sign">−</span>
          <p>{b.removed}</p>
        </div>
        <div className="sc-added">
          <span className="mono sign">+</span>
          <p>{b.added || <em>Parágrafo cortado</em>}</p>
        </div>
        <div className="sc-decision">
          <Button variant="primary" size="sm" className="sc-b11" icon={<Check />} onClick={() => s.decide(b.id, true)}>
            Aceitar
          </Button>
          {linked.length > 0 && (
            <Button size="sm" className="sc-b11" icon={<CheckCheck />} onClick={() => s.decide(b.id, true, true)}>
              Aceitar tudo
            </Button>
          )}
          {!b.with && !b.whole && (
            <Button size="sm" className="sc-b11" icon={<RefreshCw />} title="Descarta esta e escreve de outro jeito" onClick={() => s.another(b.id)}>
              Outra versão
            </Button>
          )}
          <Button
            size="sm"
            className="sc-b11"
            icon={<X />}
            title={linked.length ? "Desfaz também os ajustes que dependiam deste trecho" : undefined}
            onClick={() => s.decide(b.id, false)}
          >
            Rejeitar
          </Button>
          <span className="note">{b.note}</span>
          {next && (
            <button type="button" className="sc-next" onClick={() => document.querySelector(`[data-block="${next}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" })}>
              {linked.length ? `${linked.length} ${linked.length === 1 ? "ajuste" : "ajustes"} no resto do texto` : "Próximo ajuste"}
              <ArrowDown />
            </button>
          )}
        </div>
      </div>
    );
  }
  const rewriting = s.working[b.id] === "";
  const para = <Editable className={rewriting ? "sc-p rewriting" : "sc-p"} locked={rewriting} text={b.text} onCommit={(t) => s.setText(b.id, t)} label="Parágrafo do roteiro" />;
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
function Editable({ text, onCommit, className, label, locked }: { text: string; onCommit: (t: string) => void; className: string; label: string; locked?: boolean }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && el.innerText !== text) el.textContent = text;
  }, [text]);
  return (
    <p
      ref={ref}
      className={className}
      contentEditable={locked ? false : "plaintext-only"}
      suppressContentEditableWarning
      spellCheck={false}
      role="textbox"
      aria-multiline="true"
      aria-label={label}
      onBlur={(e) => onCommit(e.currentTarget.innerText.replace(/\n+$/, ""))}
    />
  );
}

/** "Barra do trecho": Comentar · Reescrever · Encurtar · Expandir · Tom · Revisor. Flutua sobre o texto, sem empurrá-lo. */
function SelectionBar({ opening, onComment, onRevise }: { opening: boolean; onComment: () => void; onRevise: (a: Action) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const keep = (e: React.MouseEvent) => e.preventDefault(); // não perde a seleção ao clicar
  const action = (icon: ReactNode, label: string, request: string) => (
    <button type="button" className="sc-action" onClick={() => onRevise({ label, request, note: "Reescrito pelo roteirista" })}>
      {icon}
      {label}
    </button>
  );
  const menu = (icon: ReactNode, label: string, options: Action[]) => (
    <span className="sc-action-menu">
      <button type="button" className={open === label ? "sc-action on" : "sc-action"} aria-haspopup="menu" aria-expanded={open === label} onClick={() => setOpen(open === label ? null : label)}>
        {icon}
        {label}
        <ChevronDown className="open" />
      </button>
      {open === label && (
        <span className="choice-menu" role="menu" aria-label={label}>
          {options.map((o) => (
            <button key={o.label} type="button" role="menuitem" onClick={() => onRevise(o)}>
              {o.label}
            </button>
          ))}
        </span>
      )}
    </span>
  );
  return (
    <div className="sc-float">
      <div className="sc-bar" role="toolbar" aria-label="Ações no trecho" onMouseDown={keep}>
        <Button variant="primary" size="sm" className="sc-w500" icon={<MessageSquarePlus />} onClick={onComment}>
          Comentar
        </Button>
        {action(<PenLine />, "Reescrever", "Reescreva mantendo o sentido.")}
        {action(<Minimize2 />, "Encurtar", "Encurte, mantendo o essencial.")}
        {action(<Maximize2 />, "Expandir", "Expanda com mais desenvolvimento, sem inventar fatos.")}
        {menu(<SlidersHorizontal />, "Tom", tones)}
        {menu(<ScanSearch />, "Revisor", reviews(opening))}
      </div>
    </div>
  );
}

/** Aviso no próprio parágrafo, no lugar da barra: reescrevendo, ou por que não deu. */
function WorkingNote({ error, onClose }: { error: string; onClose: () => void }) {
  return (
    <div className="sc-float">
      <div className="sc-bar sc-working loading-state" role={error ? "alert" : "status"}>
        {error ? <TriangleAlert className="caution" /> : <span className="load-bar" aria-hidden="true" />}
        <span className="text">{error ? `Não deu para reescrever: ${error}` : "Reescrevendo…"}</span>
        {error && (
          <button type="button" className="sc-action" aria-label="Fechar aviso" onClick={onClose}>
            <X />
          </button>
        )}
      </div>
    </div>
  );
}

/** Caixa do comentário, logo abaixo do parágrafo; o trecho marcado segue aceso no texto. */
function Composer({ whole, error, text, onText, onSend, onCancel }: { /** Sobre o roteiro todo: fica no alto do texto, mesmo rolando. */ whole?: boolean; error?: string | null; text: string; onText: (t: string) => void; onSend: () => void; onCancel: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    field.current?.focus({ preventScroll: true });
    if (!whole) box.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);
  return (
    <div className={whole ? "sc-float whole" : "sc-float"}>
      <div className="sc-composer" ref={box} role="group" aria-label={whole ? "Comentar o roteiro todo" : "Comentar o trecho"}>
        {whole && <p className="sc-composer-title">Sobre o roteiro todo</p>}
        <textarea
          ref={field}
          rows={2}
          value={text}
          placeholder={whole ? "O que você achou? O que quer mudar?" : "O que você quer mudar neste trecho?"}
          aria-label="Seu comentário"
          onChange={(e) => onText(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Escape") onCancel();
            else if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onSend();
            } else return;
            e.stopPropagation(); // Ctrl+Enter aqui envia; não aceita um diff aberto
          }}
        />
        {error && <p className="sc-composer-error" role="alert">{error}</p>}
        <div className="sc-mactions">
          <Button size="sm" className="sc-b11" onClick={onCancel}>
            Cancelar
          </Button>
          <Button variant="primary" size="sm" className="sc-b11" disabled={!text.trim()} onClick={onSend}>
            Enviar
          </Button>
        </div>
      </div>
    </div>
  );
}

function CommentCard({ c, first, real, onRemove }: { c: Comment; first: boolean; real: boolean; onRemove: () => void }) {
  const { active } = useProfiles();
  return (
    <section className="sc-mcard" id={first ? "sc-m-comentarios" : undefined}>
      <div className="sc-author">
        <span className="sc-avatar">{real ? channelOf(active).initials : firstComment.initials}</span>
        <span className="name">{firstComment.author}</span>
        {!real && <span className="when">{firstComment.when}</span>}
        {real && (
          <button type="button" className="sc-remove" aria-label="Remover comentário" title="Remover comentário" onClick={onRemove}>
            <X />
          </button>
        )}
      </div>
      {c.quote && <p className="sc-quote">{c.quote}</p>}
      <p className="sc-comment">{c.text}</p>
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

type ExportKind = "md" | "txt";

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
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  a.download = `${title.replace(/[\\/:*?"<>|]+/g, "").slice(0, 80)}.${kind}`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** Copia só a narração, pronta para colar na voz de IA. */
function CopyButton({ blocks, disabled }: { blocks: Block[]; disabled: boolean }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <Button
      size="create"
      className="sc-copy"
      icon={copied ? <Check /> : <Copy />}
      disabled={disabled || !blocks.length}
      title="Copia só a fala, sem títulos nem fontes"
      onClick={() =>
        void navigator.clipboard.writeText(narration(blocks)).then(() => {
          setCopied(true);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => setCopied(false), 2000);
        })
      }
    >
      {copied ? "Copiado" : "Copiar"}
    </Button>
  );
}

function ExportButton({ s, disabled, onExport }: { s: EditorState; disabled: boolean; onExport: (k: ExportKind) => void }) {
  const [open, setOpen] = useState(false);
  const options: [ExportKind, string][] = [["md", "Baixar Markdown"], ["txt", "Baixar TXT"]];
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
