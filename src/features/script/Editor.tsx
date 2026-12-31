import { writingOf } from "./mode";
import type { Cited } from "../research/api";
import type { Finding } from "../research/data";
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  Anchor, ArrowDown, Check, CheckCheck, ChevronDown, Copy, Download, ExternalLink, Maximize2, MessageSquarePlus, Minimize2, PenLine, Redo2, RefreshCw, ScanSearch,
  Sparkles, Timer, TriangleAlert, Undo2, X,
} from "lucide-react";
import { Button } from "../../components/Button";
import { Loading } from "../../components/Loading";
import { Pill } from "../../components/Pill";
import type { ProjectDoc } from "../../lib/projectDoc";
import { findPattern } from "../../lib/aiPatterns";
import { channelOf, useProfiles } from "../../lib/profile";
import { openLink } from "../../lib/backend";
import { hit, isTyping } from "../../lib/shortcuts";
import { covered } from "../../lib/window";
import { humanize, reviseInScript, reviseWhole, reviseText, timed, type Section } from "./api";
import { antiAi, estimate, firstComment, hookReview, initialBlocks, sections as exampleSections, type Block } from "./data";

type Tab = "roteiro" | "fontes";

import type { Took } from "./api";
import type { Setup } from "./Script";
import type { Shape } from "./variety";
import { applyRevision, applyWhole, linkedTo, newVersion, partOf, settle } from "./fit";
import { calmer, narration, spokenOnly } from "./spoken";
import { Writing } from "./Writing";
import type { Job } from "./jobs";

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
type Composing = { /** Nulo: o roteiro todo. */ blockId: string | null; /** Vários parágrafos marcados; a caixa abre sob o último (`blockId`). */ ids?: string[]; quote: string; range: Range | null; text: string };

const startDoc: Doc = { blocks: initialBlocks, sections: exampleSections, ignored: [] };
const startComments: Comment[] = [{ id: "c1", text: firstComment.text, reply: firstComment.reply }];

/** Revisores sob demanda (SPEC: fora da escrita, revisões sob demanda). */
export const reviewers: Record<string, { label: string; request: string; note: string }> = {
  hook: {
    label: "Revisor de hooks",
    request: "Revise a abertura como revisor de hooks: precisa prender em até 10 segundos, com a tensão clara logo de cara e sem enrolação.",
    note: "Revisor de hooks",
  },
};

type Action = { label: string; request: string; note: string };

/** Menu "Revisor" da barra do trecho; o de abertura só vale na primeira seção. */
const reviews = (opening: boolean): Action[] => [
  { label: "Vícios de IA", request: "Revise como editor: tire vícios de escrita de IA, redundâncias e frases de efeito.", note: "Revisor anti-IA" },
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
  /** Parágrafos marcados juntos (arrastando pelo texto ou clicando no nome da seção). */
  const [marked, setMarked] = useState<string[]>([]);
  const picked = marked.filter((id) => doc.blocks.some((b) => b.id === id));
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
    const part = partOf(doc.blocks, id);
    if (part.length) commit((d) => decidePart(d, part, accept, all));
    else commit((d) => ({ ...(accept ? d : refuse(d, id)), blocks: settle(d.blocks, id, accept, all) }));
    setBarAt(null);
  }

  /** Vários parágrafos do mesmo pedido: uma decisão só. */
  function decidePart(d: Doc, part: string[], accept: boolean, all = false): Doc {
    const from = accept ? d : part.reduce(refuse, d);
    return { ...from, blocks: part.reduce((blocks, id) => settle(blocks, id, accept, all), from.blocks) };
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
      const revision = await reviseInScript(base.blocks, base.sections, blockId, text, request, base.refused?.[blockId], writingOf(project.current) === "falado");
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

  /** O que foi marcado, em palavras: a seção pelo nome, ou de onde o trecho começa. */
  function nameOf(ids: string[]): string {
    const at = doc.blocks.findIndex((b) => b.id === ids[0]);
    const head = doc.blocks[at - 1];
    const after = doc.blocks[at + ids.length];
    if (head?.kind === "section" && (!after || after.kind === "section")) return `Seção "${doc.sections.find((x) => x.n === head.n)?.title ?? head.n}"`;
    return `${ids.length} parágrafos, desde "${(textOf(ids[0]) ?? "").split(/\s+/).slice(0, 6).join(" ")}…"`;
  }

  /** Um pedido só para vários parágrafos, lidos como um bloco. */
  async function reviseMany(ids: string[], request: string, note: string, commentId?: string, base: Doc = doc) {
    if (ids.some((id) => working[id] === "")) return;
    const here = opened.current;
    const seen = base.blocks;
    setMarked([]);
    setBarAt(null);
    setWorking((w) => ({ ...w, ...Object.fromEntries(ids.map((id) => [id, ""])) }));
    const free = (error?: string) =>
      setWorking((w) => ({ ...Object.fromEntries(Object.entries(w).filter(([id]) => !ids.includes(id))), ...(error ? { [ids[0]]: error } : {}) }));
    try {
      const { reply, changes } = await reviseWhole(seen, base.sections, project.current, request, ids, base.refused);
      if (here !== opened.current) return;
      const main = proposeAll(seen, changes, note, ids, request);
      free(main || commentId ? undefined : "a IA não viu o que mudar nesta parte.");
      if (commentId)
        setComments((c) => c.map((x) => (x.id === commentId ? { ...x, whole: true, blockId: main, reply: reply || (main ? "A mudança já está no texto, esperando você decidir." : "Nada mudou nesta parte.") } : x)));
    } catch (e) {
      if (here === opened.current) free(e instanceof Error ? e.message : String(e));
    }
  }

  /** "Outra versão" de um diff, com o mesmo pedido. */
  function another(id: string) {
    const b = doc.blocks.find((x) => x.id === id);
    if (b?.kind !== "diff") return;
    const part = partOf(doc.blocks, id);
    if (part.length) {
      const base = decidePart(doc, part, false);
      commit(() => base);
      return void reviseMany(part, b.request ?? "Reescreva mantendo o sentido.", b.note, undefined, base);
    }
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
  function proposeAll(seen: Block[], changes: { id: string; text: string }[], note: string, part?: string[], request?: string): string | undefined {
    const before = latest.current;
    const { blocks, main } = applyWhole(before.blocks, seen, changes, note, part, request);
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

  /** "Rodar um revisor…": o anti-IA pede sugestão; o de hooks reescreve o 1º parágrafo da abertura. */
  function runReviewer(kind: string) {
    if (kind === "fala") return void speak();
    if (kind === "anti-ia") {
      if (!flagged[0]) {
        const none = "Nenhum vício de IA encontrado";
        setBusy(none);
        window.setTimeout(() => setBusy((b) => (b === none ? null : b)), 5000);
        return;
      }
      scrollTo("anti-ia");
      void suggest();
      return;
    }
    const r = reviewers[kind];
    if (!r) return;
    const n = 1;
    const start = doc.blocks.findIndex((b) => b.kind === "section" && b.n === n);
    const target = doc.blocks.slice(start + 1).find((b) => b.kind === "p" || b.kind === "diff");
    if (!target) return;
    goToSection(n);
    void revise(target.id, r.request, r.note);
  }

  function scrollTo(target: "anti-ia" | "comentarios") {
    setTab("roteiro");
    requestAnimationFrame(() => {
      const card = document.getElementById(`sc-m-${target}`);
      card?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      card?.animate([{ backgroundColor: "var(--evidence-tint)" }, { backgroundColor: "var(--evidence-tint)", offset: 0.4 }, {}], 1600); // mostra qual é, mesmo já à vista
    });
    if (target === "anti-ia") {
      requestAnimationFrame(() => document.querySelector(`[data-block="${flagged[0]?.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
    }
  }

  function goToSection(n: number) {
    setActiveSection(n);
    setTab("roteiro");
    requestAnimationFrame(() => document.querySelector(`[data-block="s${n}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
    requestAnimationFrame(() => glow(n));
  }

  /** Volta ao roteiro num parágrafo e o acende por um instante. */
  function showBlock(id: string) {
    setTab("roteiro");
    window.setTimeout(() => {
      const el = textElement(id);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.animate([{ backgroundColor: "var(--evidence-tint)" }, { backgroundColor: "var(--evidence-tint)", offset: 0.6 }, {}], 2000);
    }, 60);
  }

  /** Marca a seção inteira, para comentar ou pedir mudança nela toda. */
  function pickSection(n: number) {
    const start = doc.blocks.findIndex((b) => b.kind === "section" && b.n === n) + 1;
    const end = doc.blocks.findIndex((b, i) => i >= start && b.kind === "section");
    pick(doc.blocks.slice(start, end < 0 ? undefined : end).map((b) => b.id));
  }

  /** Um parágrafo só vira a seleção comum do texto. */
  function pick(ids: string[]) {
    const free = ids.filter((id) => working[id] !== "");
    setMarked(free.length > 1 ? free : []);
    if (free.length) setBarAt(null);
    const only = free.length === 1 && textElement(free[0]);
    if (only) document.getSelection()?.selectAllChildren(only);
  }

  /** "Comentar": abre a caixa sob o parágrafo e guarda a parte marcada. */
  function addComment() {
    if (picked.length) {
      setComposing((c) => ({ blockId: picked[picked.length - 1], ids: picked, quote: nameOf(picked), range: null, text: c?.text ?? "" }));
      setMarked([]);
      return;
    }
    if (!barAt) return;
    const text = textOf(barAt);
    if (!text) return;
    const el = textElement(barAt);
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
    const { blockId, quote, ids } = composing;
    const id = `c${Date.now()}`;
    if (ids) {
      setComments((c) => [...c, { id, text, quote, blockId: ids[0] }]);
      setComposing(null);
      return void reviseMany(ids, text, "Mudado pelo seu comentário", id);
    }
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
    // Os de antes de 2026-12-28 repetiam palavra demais no modo Falado.
    setDoc({ ...next, blocks: next.real ? calmer(spokenOnly(next.blocks)) : spokenOnly(next.blocks) });
    setPast([]);
    setFuture([]);
    setComments(list);
    setComposing(null);
    setMarked([]);
    setSuggestion("");
    setBusy(null);
    setActiveSection(1);
    setTab("roteiro");
    setBarAt(null);
  }

  /** Mostra a outra versão; as duas continuam editáveis. Devolve a duração com que ela foi escrita. */
  function swap(setup: Setup): Setup | undefined {
    if (!other) return;
    // Cada versão pode ter sido escrita num modo: as revisões seguem o da que está na tela.
    const shown = project.current && { ...project.current, script: { ...(project.current.script as Saved), setup: other.setup } };
    load(other.doc, other.comments, shown, { doc, comments, setup, old: !other.old });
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
    setMarked([]);
    setSuggestion(antiAi.suggestion);
    setActiveSection(1);
    setTab("roteiro");
    setBarAt("d1");
  }

  return {
    doc, comments, openComments, suggestion, setSuggestion, activeSection, tab, setTab, barAt, setBarAt,
    flagged, busy, overall, working, dismiss: (id: string) => mark(id, null), load, revise, another, suggest, timing: timed(doc.sections, doc.blocks), antiAiCount: flagged.length, canUndo: past.length > 0, canRedo: future.length > 0,
    undo, redo, setText, decide, decideVersion, resolveAntiAi, scrollTo, runReviewer, goToSection, addComment, sendComment, composing, picked, pick, setMarked, pickSection, reviseMany,
    commentAll: () => {
      setTab("roteiro");
      setBarAt(null);
      setMarked([]);
      setBusy(null);
      setComposing((c) => ({ blockId: null, quote: "", range: null, text: c?.text ?? "" }));
    },
    writeComment: (text: string) => setComposing((c) => c && { ...c, text }),
    cancelComment: () => setComposing(null),
    removeComment: (id: string) => setComments((c) => c.filter((x) => x.id !== id)),
    reset, other, swap, keep,
    findings: (project.current?.research as { findings?: Finding[] } | undefined)?.findings ?? [],
    showBlock,
    /** Fontes numeradas da pesquisa do projeto. */
    cited: (project.current?.research as { cited?: Cited[] } | undefined)?.cited ?? [],
  };
}

/** O texto de um parágrafo na tela; num antes e depois, o novo. */
function textElement(id: string): HTMLElement | null {
  const inPart = document.querySelector<HTMLElement>(`[data-para="${id}"]`);
  if (inPart) return inPart;
  const root = document.querySelector<HTMLElement>(`[data-block="${id}"]`);
  return root?.querySelector<HTMLElement>(".sc-added p") ?? root?.querySelector<HTMLElement>(".sc-p") ?? null;
}

/** Tira o cursor e a seleção do texto. */
function leaveText() {
  const active = document.activeElement as HTMLElement | null;
  if (active?.classList.contains("sc-p")) active.blur();
  document.getSelection()?.removeAllRanges();
}

/** Luz rápida sobre a seção escolhida no painel: mostra onde ela está mesmo quando o texto não tem mais para onde rolar. */
function glow(n: number) {
  const head = document.querySelector<HTMLElement>(`[data-block="s${n}"]`);
  const doc = head?.parentElement;
  if (!head || !doc) return;
  let last: Element = head;
  for (let e = head.nextElementSibling; e && !e.classList.contains("sc-sec"); e = e.nextElementSibling) if (e.matches("[data-block], [data-version]")) last = e;
  doc.querySelectorAll(".sc-glow").forEach((e) => e.remove());
  const light = document.createElement("div");
  light.className = "sc-glow";
  light.style.top = `${head.offsetTop - 4}px`;
  light.style.height = `${(last as HTMLElement).offsetTop + (last as HTMLElement).offsetHeight - head.offsetTop + 12}px`;
  light.addEventListener("animationend", () => light.remove());
  doc.append(light);
}

export type EditorState = ReturnType<typeof useEditor>;

type Props = { s: EditorState; writing: Pick<Job, "stage" | "stageAt" | "usual"> | null; onCancel: () => void; target: string; title: string; error: string | null; /** "Escrever de novo", já confirmado: começa com a duração atual. */ onRewrite: () => void; /** Abre "Antes de escrever" para trocar a duração. */ onDuration: () => void; /** Troca a versão na tela. */ onSwap: () => void; onExport: () => void; /** Long-form gravado: abre ou gera a apresentação dele. */ present?: { label: string; open: () => void } };

/** "Projeto / Editor de roteiro" (OE2FI / AahCA). */
export function Editor({ s, writing, onCancel, target, error, onExport: exported, onRewrite, onDuration, onSwap, title, present }: Props) {
  const onExport = (kind: ExportKind) => {
    exportDoc(kind, title, s.doc);
    exported();
  };
  const docRef = useRef<HTMLDivElement>(null);
  const { setBarAt } = s;
  const sRef = useRef(s);
  sRef.current = s;

  /** Quando a janela voltou: o clique que a traz de volta não desmarca o texto. */
  const returned = useRef(-1000);
  const returning = () => performance.now() - returned.current < 300;

  // Ao selecionar um trecho do documento, a barra de ações aparece acima do bloco selecionado.
  useEffect(() => {
    // Minimizar ou trocar de janela pode apagar a seleção, na saída ou só na volta. Ela só deixa de valer por um
    // clique ou uma tecla do criador; perdida de outro jeito, é refeita na volta, com a barra.
    let last: Range | null = null;
    let timers: number[] = [];
    const restore = () => {
      const sel = document.getSelection();
      // Vários parágrafos marcados: nenhum deles está em edição, e a sobra da seleção comum não volta.
      if (sRef.current.picked.length) {
        last = null;
        leaveText();
        return;
      }
      if (!last || last.collapsed || !sel?.isCollapsed || !docRef.current?.contains(last.commonAncestorContainer)) return;
      const range = last.cloneRange();
      sel.removeAllRanges();
      sel.addRange(range);
    };
    const back = () => {
      returned.current = performance.now();
      timers.forEach(window.clearTimeout);
      timers = [0, 80, 250].map((ms) => window.setTimeout(restore, ms)); // a janela às vezes mexe no foco depois de voltar
    };
    // Cursor devolvido a um parágrafo com vários marcados: sai, senão uma tecla mudaria o texto sem aviso.
    const refocus = () => {
      if (sRef.current.picked.length) leaveText();
    };
    const drop = (e: Event) => {
      if (e instanceof KeyboardEvent ? /^(Control|Shift|Alt|Meta|Tab)$/.test(e.key) || e.altKey || e.metaKey || (e.ctrlKey && e.key.toLowerCase() === "c") : returning() || (e.target as Element).closest?.(".titlebar")) return;
      last = null;
    };
    function onSelection() {
      const sel = document.getSelection();
      const root = docRef.current;
      if (!sel || !root || !document.hasFocus()) return;
      // Sem seleção no texto não há barra.
      if (!sel.anchorNode || !root.contains(sel.anchorNode)) return setBarAt(null);
      // Com vários parágrafos marcados, a seleção que sobra do arrasto não conta: a barra é uma só.
      if (sRef.current.picked.length) {
        if (!sel.isCollapsed) sel.removeAllRanges();
        return setBarAt(null);
      }
      const el = (sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode.parentElement)?.closest<HTMLElement>("[data-block]");
      if (sel.isCollapsed || !el || el.classList.contains("sc-part")) return setBarAt(null);
      last = sel.getRangeAt(0).cloneRange();
      setBarAt(el.dataset.block ?? null);
    }
    document.addEventListener("selectionchange", onSelection);
    window.addEventListener("focus", back);
    window.addEventListener("focusin", refocus);
    window.addEventListener("pointerdown", drop, true);
    window.addEventListener("keydown", drop, true);
    return () => {
      timers.forEach(window.clearTimeout);
      document.removeEventListener("selectionchange", onSelection);
      window.removeEventListener("focus", back);
      window.removeEventListener("focusin", refocus);
      window.removeEventListener("pointerdown", drop, true);
      window.removeEventListener("keydown", drop, true);
    };
  }, [setBarAt]);

  // O foco vai para a caixa do comentário, e a seleção some: o trecho segue aceso por um destaque próprio.
  // O mesmo destaque acende os parágrafos marcados juntos, que o navegador não deixa selecionar de uma vez.
  const range = s.composing?.range;
  const lit = (s.composing?.ids ?? s.picked).join(" ");
  useEffect(() => {
    if ((!range && !lit) || !("highlights" in CSS)) return;
    const ranges = range ? [range] : lit.split(" ").flatMap((id) => {
      const el = textElement(id);
      if (!el) return [];
      const r = document.createRange();
      r.selectNodeContents(el);
      return [r];
    });
    CSS.highlights.set("sc-comentando", new Highlight(...ranges));
    return () => void CSS.highlights.delete("sc-comentando");
  }, [range, lit, s.doc.blocks]);

  // Arrastar de um parágrafo a outro marca os parágrafos inteiros; dentro de um só, vale a seleção comum.
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    let from: string | null = null;
    let to: string | null = null;
    let y = 0;
    let timer = 0;
    const paragraphs = () => [...(docRef.current?.querySelectorAll<HTMLElement>("[data-block]:not(.sc-sec)") ?? [])];
    const under = () => paragraphs().find((e) => {
      const r = e.getBoundingClientRect();
      return y >= r.top && y <= r.bottom;
    })?.dataset.block ?? null;
    const extend = () => {
      const now = under() ?? to;
      if (!from || !now || (now === to && timer) || (now === from && !timer)) return;
      to = now;
      if (!timer) {
        setDragging(true);
        (document.activeElement as HTMLElement | null)?.blur?.();
        timer = window.setInterval(roll, 16);
      }
      // Um bloco de vários parágrafos entra inteiro.
      const ids = paragraphs().flatMap((e) => partOf(sRef.current.doc.blocks, e.dataset.block!).concat(e.dataset.block!).filter((id, i, all) => all.indexOf(id) === i));
      const ends = [from, to].flatMap((id) => [id, ...partOf(sRef.current.doc.blocks, id)]).map((id) => ids.indexOf(id));
      const [a, b] = [Math.min(...ends), Math.max(...ends)];
      sRef.current.setMarked(ids.slice(a, b + 1));
    };
    // Perto da borda, o texto rola sozinho.
    const roll = () => {
      document.getSelection()?.removeAllRanges();
      const doc = docRef.current;
      const box = doc && (doc.scrollHeight > doc.clientHeight && getComputedStyle(doc).overflowY !== "visible" ? doc : doc.parentElement);
      if (!box) return;
      const r = box.getBoundingClientRect();
      const push = y < r.top + 40 ? y - r.top - 40 : y > r.bottom - 40 ? y - r.bottom + 40 : 0;
      if (!push) return;
      box.scrollTop += Math.max(-16, Math.min(16, push / 3));
      extend();
    };
    const down = (e: PointerEvent) => {
      const at = e.target as HTMLElement;
      const doc = docRef.current;
      if (e.button !== 0 || returning() || at.closest?.(".sc-float, .titlebar") || (at === doc && e.offsetX >= doc.clientWidth)) return; // barra do trecho, barra da janela e barra de rolagem
      sRef.current.setMarked([]);
      y = e.clientY;
      from = to = doc?.contains(at) && !at.closest("button") ? under() : null;
    };
    const move = (e: PointerEvent) => {
      if (!from) return;
      if (!(e.buttons & 1)) return up();
      y = e.clientY;
      extend();
    };
    const up = () => {
      const [a, b, live] = [from, to, timer];
      from = to = null;
      timer = 0;
      if (!live) return;
      window.clearInterval(live);
      document.getSelection()?.removeAllRanges();
      setDragging(false);
      leaveText();
      sRef.current.setBarAt(null); // o começo do arrasto ainda era uma seleção comum
      if (a && a === b) sRef.current.pick([a]);
    };
    const copy = (e: ClipboardEvent) => {
      const { picked, doc } = sRef.current;
      if (covered() || !picked.length || !document.getSelection()?.isCollapsed) return;
      e.preventDefault();
      e.clipboardData?.setData("text/plain", narration(doc.blocks.filter((b) => picked.includes(b.id))));
    };
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    document.addEventListener("copy", copy);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.removeEventListener("copy", copy);
    };
  }, []);

  // Atalhos do editor (Ajustes › Atalhos): comentar o trecho, aceitar/rejeitar a sugestão, desfazer/refazer.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (covered()) return;
      const st = sRef.current;
      if (e.key === "Escape" && st.picked.length) return st.setMarked([]);
      if (hit(e, "comentar") && (st.barAt || st.picked.length)) {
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

  const rewriteOff = !!writing || !!s.overall || !!s.other || Object.values(s.working).includes("");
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
          {s.doc.real && !rewriteOff ? (
            <button type="button" className="sc-duration-link" title="Mudar a duração e escrever de novo" onClick={onDuration}>
              {target}
            </button>
          ) : (
            <span>{target}</span>
          )}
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
          <RewriteButton disabled={rewriteOff} choosing={!!s.other} onRewrite={onRewrite} />
        )}
        <CopyButton blocks={blocks} disabled={!!writing} />
        <ExportButton s={s} disabled={!!writing} onExport={onExport} present={present} />
      </div>

      <div className="sc-editor-cols">
        <div className={`sc-doc${dragging ? " picking" : ""}${s.picked.length || s.composing?.ids ? " several" : ""}`} ref={docRef} aria-busy={!!writing}>
          {writing ? (
            <Writing job={writing} onCancel={onCancel} />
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
            <SourcesList s={s} />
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
            {blocks.map((b, i) => b.kind === "diff" && version.includes(b.id) ? (
              <VersionBlock key={b.id} text={old ? b.removed : b.added} id={b.id} />
            ) : (
              <Fragment key={b.id}>
                {b.kind !== "section" &&
                  (b.id in s.working && !(s.working[b.id] && s.picked[0] === b.id) ? (
                    // Vários parágrafos no mesmo pedido: um aviso só, no primeiro.
                    (s.working[b.id] || s.working[blocks[i - 1]?.id] !== "") && (
                      <WorkingNote part={s.working[blocks[i + 1]?.id] === ""} error={s.working[b.id]} onClose={() => s.dismiss(b.id)} />
                    )
                  ) : s.picked[0] === b.id ? (
                    !dragging && <SelectionBar part opening={/^p1-/.test(b.id)} onComment={s.addComment} onRevise={(a) => void s.reviseMany(s.picked, a.request, a.note)} />
                  ) : (
                    s.barAt === b.id && !s.picked.length && <SelectionBar opening={/^p1-/.test(b.id)} onComment={s.addComment} onRevise={(a) => void s.revise(b.id, a.request, a.note)} />
                  ))}
                {partOf(blocks, b.id).length ? <PartBlock id={b.id} s={s} /> : <DocBlock b={b} s={s} />}
                {s.composing?.blockId === b.id && (
                  <Composer part={s.composing.ids && s.composing.quote} text={s.composing.text} onText={s.writeComment} onSend={s.sendComment} onCancel={s.cancelComment} />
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
function VersionBlock({ id, text }: { id: string; text: string }) {
  if (!text.trim()) return null;
  return (
    <div className="sc-block" data-version={id}>
      <p className="sc-p sc-version-p">{text}</p>
    </div>
  );
}

/** Vários parágrafos de um pedido só: o texto novo corrido, num bloco, com uma decisão. O primeiro desenha todos. */
function PartBlock({ id, s }: { id: string; s: EditorState }) {
  const [old, setOld] = useState(false);
  const part = partOf(s.doc.blocks, id);
  if (part[0] !== id) return null;
  const list = s.doc.blocks.filter((b) => part.includes(b.id));
  const main = list.find((b): b is Extract<Block, { kind: "diff" }> => b.kind === "diff")!;
  const outside = linkedTo(s.doc.blocks, list.find((b) => b.kind === "diff" && !b.with)?.id ?? main.id).filter((x) => !part.includes(x));
  const busy = part.some((x) => s.working[x] === "");
  return (
    <div className={busy ? "sc-diff sc-part busy" : "sc-diff sc-part"} data-block={id} inert={busy}>
      <div className={old ? "sc-removed" : "sc-added"}>
        <span className="mono sign">{old ? "−" : "+"}</span>
        <div className="sc-part-text">
          {list.map((b) => {
            const text = b.kind === "diff" ? (old ? b.removed : b.added) : b.kind === "p" ? b.text : "";
            return text.trim() ? <p key={b.id} data-para={b.id}>{text}</p> : null;
          })}
          {!old && list.every((b) => b.kind === "diff" && !b.added.trim()) && <p><em>Trecho cortado</em></p>}
        </div>
      </div>
      <div className="sc-decision">
        <Button variant="primary" size="sm" className="sc-b11" icon={<Check />} onClick={() => s.decide(id, true)}>
          Aceitar
        </Button>
        {outside.length > 0 && (
          <Button size="sm" className="sc-b11" icon={<CheckCheck />} onClick={() => s.decide(id, true, true)}>
            Aceitar tudo
          </Button>
        )}
        <Button size="sm" className="sc-b11" icon={<RefreshCw />} title="Descarta esta e escreve de outro jeito" onClick={() => s.another(main.id)}>
          Outra versão
        </Button>
        <Button size="sm" className="sc-b11" icon={<X />} title={outside.length ? "Desfaz também os ajustes que dependiam deste trecho" : undefined} onClick={() => s.decide(id, false)}>
          Rejeitar
        </Button>
        <button type="button" className="sc-next" aria-pressed={old} onClick={() => setOld(!old)}>
          {old ? "Ver o novo" : "Ver como era"}
        </button>
        <span className="note">{main.note}</span>
        {outside.length > 0 && (
          <button type="button" className="sc-next" onClick={() => document.querySelector(`[data-block="${outside[0]}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" })}>
            {`${outside.length} ${outside.length === 1 ? "ajuste" : "ajustes"} no resto do texto`}
            <ArrowDown />
          </button>
        )}
      </div>
    </div>
  );
}

function DocBlock({ b, s }: { b: Block; s: EditorState }) {
  if (b.kind === "section") {
    const sec = s.timing.sections.find((x) => x.n === b.n)!;
    return (
      <div className="sc-sec" data-block={b.id}>
        <span className="mono n">{sec.n}</span>
        <button type="button" className="title" title="Marcar a seção inteira" onClick={() => s.pickSection(sec.n)}>{sec.title}</button>
        <span className="line" />
        <span className="mono time">{sec.time}</span>
      </div>
    );
  }
  if (b.kind === "diff") {
    const linked = linkedTo(s.doc.blocks, b.id);
    // No principal, leva ao primeiro ajuste; num ajuste, ao seguinte do mesmo grupo.
    const siblings = b.with ? linkedTo(s.doc.blocks, b.with).filter((id) => !partOf(s.doc.blocks, id).length) : [];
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
      {/* No roteiro real a fonte fica só na guia Fontes: o número solto no texto não dizia nada. */}
      {b.source && !s.doc.real && <span className="sc-source">{b.source}</span>}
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

/** "Barra do trecho": Comentar · Reescrever · Encurtar · Expandir · Revisor. Flutua sobre o texto, sem empurrá-lo. */
function SelectionBar({ part, opening, onComment, onRevise }: { /** Vários parágrafos: a barra acompanha a rolagem. */ part?: boolean; opening: boolean; onComment: () => void; onRevise: (a: Action) => void }) {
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
    <div className={part ? "sc-float part" : "sc-float"}>
      <div className="sc-bar" role="toolbar" aria-label="Ações no trecho" onMouseDown={keep}>
        <Button variant="primary" size="sm" className="sc-w500" icon={<MessageSquarePlus />} onClick={onComment}>
          Comentar
        </Button>
        {action(<PenLine />, "Reescrever", "Reescreva mantendo o sentido.")}
        {action(<Minimize2 />, "Encurtar", "Encurte, mantendo o essencial.")}
        {action(<Maximize2 />, "Expandir", "Expanda com mais desenvolvimento, sem inventar fatos.")}
        {/* Fora da abertura só há um revisor: vai direto, sem menu de um item. */}
        {opening ? (
          menu(<ScanSearch />, "Revisor", reviews(true))
        ) : (
          <button type="button" className="sc-action" title="Tira vícios de escrita de IA do trecho" onClick={() => onRevise(reviews(false)[0])}>
            <ScanSearch />
            Anti-IA
          </button>
        )}
      </div>
    </div>
  );
}

/** Aviso no próprio parágrafo, no lugar da barra: reescrevendo, ou por que não deu. */
function WorkingNote({ part, error, onClose }: { part?: boolean; error: string; onClose: () => void }) {
  return (
    <div className={part ? "sc-float part" : "sc-float"}>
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
function Composer({ whole, part, error, text, onText, onSend, onCancel }: { /** Sobre o roteiro todo: fica no alto do texto, mesmo rolando. */ whole?: boolean; /** Vários parágrafos: o nome da parte marcada. */ part?: string; error?: string | null; text: string; onText: (t: string) => void; onSend: () => void; onCancel: () => void }) {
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
        {part && <p className="sc-composer-title">{part}</p>}
        <textarea
          ref={field}
          rows={2}
          value={text}
          placeholder={whole ? "O que você achou? O que quer mudar?" : part ? "O que você quer mudar nesta parte?" : "O que você quer mudar neste trecho?"}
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

/** Guia Fontes: cada fonte com o link, o que a pesquisa tirou dela e onde ela aparece no roteiro. */
function SourcesList({ s }: { s: EditorState }) {
  const { blocks } = s.doc;
  const used = blocks.filter((b): b is Exclude<Block, { kind: "section" }> => b.kind !== "section" && !!b.source);
  const numbers = (text?: string) => (text ?? "").split(/\D+/);
  /** Seção em que o parágrafo está. */
  const sectionOf = (id: string) => {
    const head = blocks.slice(0, blocks.findIndex((b) => b.id === id)).filter((b) => b.kind === "section").pop();
    return s.timing.sections.find((x) => head?.kind === "section" && x.n === head.n);
  };
  const list = s.cited.map((c) => ({
    c,
    said: s.findings.filter((f) => f.state !== "descartar" && numbers(f.sources).includes(c.n)),
    at: used.filter((b) => numbers(b.source).includes(c.n)),
  }));
  const inScript = list.filter((x) => x.at.length);
  // O que o criador descartou nos Achados não volta aqui.
  const left = list.filter((x) => !x.at.length && x.said.length);
  const card = ({ c, said, at }: (typeof list)[number]) => (
    <section key={c.n} className="sc-source-item">
      <SourceHead c={c} />
      {said.length > 0 && (
        <div className="sc-source-part">
          <p className="sc-source-label">O que a pesquisa achou nela</p>
          {said.map((f) => <p key={f.id} className="sc-source-said">{f.text}</p>)}
        </div>
      )}
      {at.length > 0 && (
        <div className="sc-source-part">
          <p className="sc-source-label">No roteiro</p>
          {at.map((b) => {
            const sec = sectionOf(b.id);
            return (
              <button key={b.id} type="button" className="sc-source-use" title="Ver no roteiro" onClick={() => s.showBlock(b.id)}>
                {sec && <span className="where">{sec.title}<span className="mono">{sec.time}</span></span>}
                <span className="text">{b.kind === "p" ? b.text : b.added}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
  if (inScript.length || left.length)
    return (
      <>
        {inScript.map(card)}
        {left.length > 0 && <p className="sc-source-rest">Pesquisadas, fora do roteiro</p>}
        {left.map(card)}
      </>
    );
  return (
    <>
      {used.map((b) => (
        <div key={b.id} className="sc-source-item">
          <span className="sc-source">{b.source}</span>
          <p className="sc-p">{b.kind === "p" ? b.text : b.added}</p>
        </div>
      ))}
    </>
  );
}

/** Nome da fonte (abre o link), o site e os botões. */
function SourceHead({ c }: { c: Cited }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const url = /^https?:\/\//i.test(c.url ?? "") ? c.url! : "";
  const site = url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
  const name = /^https?:/.test(c.title) ? site.split("/")[0] : c.title;
  return (
    <div className="sc-source-head">
      <div className="sc-source-id">
        {url ? (
          <button type="button" className="sc-source-name" title="Abrir no navegador" onClick={() => openLink(url)}>{name}</button>
        ) : (
          <span className="sc-source-name">{name}</span>
        )}
        <span className="sc-source-site">{[site, c.meta && `achada pelo ${c.meta}`].filter(Boolean).join(" · ")}</span>
      </div>
      {url && (
        <>
          <Button size="sm" className="sc-b11" icon={<ExternalLink />} onClick={() => openLink(url)}>Abrir</Button>
          <Button
            size="sm"
            className="sc-b11"
            icon={copied ? <Check /> : <Copy />}
            onClick={() =>
              void navigator.clipboard.writeText(url).then(() => {
                setCopied(true);
                window.clearTimeout(timer.current);
                timer.current = window.setTimeout(() => setCopied(false), 2000);
              })
            }
          >
            {copied ? "Copiado" : "Copiar link"}
          </Button>
        </>
      )}
    </div>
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

/** "Escrever de novo": o clique abre a confirmação ali mesmo, sem sair do editor. */
function RewriteButton({ disabled, choosing, onRewrite }: { disabled: boolean; /** Há duas versões à espera de escolha. */ choosing: boolean; onRewrite: () => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const shown = open && !disabled;
  useEffect(() => {
    if (!shown) return;
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", outside, true);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("keydown", esc);
    };
  }, [shown]);
  return (
    <span className="sc-framework" ref={box}>
      <Button
        size="create"
        className="sc-copy"
        icon={<PenLine />}
        disabled={disabled}
        aria-expanded={shown}
        title={choosing ? "Escolha primeiro com qual das duas versões ficar" : undefined}
        onClick={() => setOpen(!shown)}
      >
        Escrever de novo
      </Button>
      {shown && (
        <span className="sc-confirm" role="dialog" aria-label="Confirmar: escrever de novo">
          <span>Sai outro roteiro do zero, com o mesmo briefing e a mesma pesquisa. O atual fica guardado para você comparar.</span>
          <span className="sc-confirm-row">
            <Button size="head" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button
              variant="primary"
              size="head"
              autoFocus
              onClick={() => {
                setOpen(false);
                onRewrite();
              }}
            >
              Confirmar
            </Button>
          </span>
        </span>
      )}
    </span>
  );
}

function ExportButton({ s, disabled, onExport, present }: { s: EditorState; disabled: boolean; onExport: (k: ExportKind) => void; present: Props["present"] }) {
  const [open, setOpen] = useState(false);
  const options: [ExportKind, string][] = [["md", "Baixar Markdown"], ["txt", "Baixar TXT"]];
  return (
    <span className="sc-framework">
      <Button variant="primary" size="create" className="sc-export" iconEnd={<Download />} disabled={disabled || !s.doc.blocks.length} onClick={() => setOpen((v) => !v)}>
        Exportar
      </Button>
      {open && (
        <span className="sc-menu end" role="menu">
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
          {present && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                present.open();
              }}
            >
              {present.label}
            </button>
          )}
        </span>
      )}
    </span>
  );
}
