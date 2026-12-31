import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as RMouseEvent, type PointerEvent as RPointerEvent } from "react";
import {
  ArrowLeft, LibraryBig, Link2, Minus, Palette, PenLine, Play, Plus, Redo2, Sparkles, Square, Trash2, Undo2, Wallpaper, X,
} from "lucide-react";
import { Button } from "../../components/Button";
import { ConfirmBox } from "../../components/ConfirmBox";
import { describeAiError } from "../../components/AiError";
import { Loading } from "../../components/Loading";
import { copyMedia, loadDeck, listDecks, mediaUrl, saveDeck, saveMedia } from "../../lib/presentations";
import { loadProfiles } from "../../lib/profile";
import { loadProject } from "../../lib/projectDoc";
import { comboText, hit, isTyping } from "../../lib/shortcuts";
import { appWindow } from "../../lib/window";
import { buildDeck, defaultWords, reviseDeck, reviseMarked, sceneInto, shaderFor, styleVariation, type Built, type Revised, type Task } from "./api";
import { ChapterPill, IconButton, ZoomPill } from "./bars";
import { Background } from "./canvases";
import type { ToolId } from "./data";
import {
  GAP_X, GAP_Y, around, intoSections, within, barsOf, patchBg, unpin, placeBg, ruleFor, barVars, bounds, byHand, copyLook, isBlank, canLink, lineAll, newDeck, newId, pin, rub, samePair, sizes, lookVars, sameSource, sceneLength, sceneSteps, sourceOf, stepsOf, overBg, styleVars, textStart, titleCard, widthOf,
  type BgRule, type Card, type Crop, type Deck, type DeckChapter, type Edge, type Look, type Origin, type Rect, type Source, type Style,
} from "./deck";
import { Icon } from "./icons";
import { ChapterMenu, LiveBackground, LiveDesigner, LiveLibrary, LiveStyle, type LibTab, type Talk } from "./livePanels";
import { ChapterBand, PresentHint } from "./present";
import { LineReach, optionsOf, readLooks, saveLooks, ToolOptions, type LineScope, type Looks, type OptionKind } from "./ToolOptions";
import { brandOf } from "./brands";
import { GroupIcons, IconOptions } from "./IconOptions";
import { SceneOptions } from "./SceneOptions";
import { MarkBox } from "./MarkLayer";
import type { Mark } from "./marks";
import { TextOptions } from "./TextOptions";
import { CardShape } from "./CardShape";
import { ContextMenu, fieldOf, textItems, type MenuAt } from "./ContextMenu";
import { CardBody } from "./cards";
import { hasWebgl, importShader, ShaderBg, shaderCompiles } from "./ShaderBg";
import { shaderName } from "./shaderImport";
import { shaderOf } from "./shaders";
import { curve, frame, leash, useBox, useLayout, World, type Cam } from "./World";
import { learnTime, soundsAnimated, type Work } from "./progress";
import { snap, type Guide } from "./snap";

import "./presentation.css";
import "./live.css";

/** Números da ordem nos cartões: desligados até o criador ligar; a escolha vale para todas as apresentações. */
const ORDER = "libretto.cardOrder";
/** Cartões copiados, com o lugar e as linhas entre eles, e a apresentação de onde vieram. */
type Piece = { card: Card; x: number; y: number };
let clip: { pieces: Piece[]; edges: Edge[]; deck: string } | null = null;
const CLIP = "application/x-libretto-card";

/** Apresentação de verdade (SPEC §4.11): nasce dos Tópicos ou de um Long-form, e fica gravada. */

type Phase = { is: "abrindo" } | { is: "montando" } | { is: "erro"; message: string } | { is: "pronta" };
type Right = "fundo" | "estilo" | "designer" | null;
/** Onde o criador está: capítulo, etapa e passo da cena. */
type Pos = { ch: number; step: number; scene: number };

/** Ferramentas que põem algo no canvas. Ícones e templates ficam só na Biblioteca; cena animada, só no Designer. */
const tools: { id: ToolId; icon: string; label: string }[][] = [
  [{ id: "selecionar", icon: "mouse-pointer-2", label: "Selecionar e mover; arraste o fundo para andar pela tela, ou com o botão direito para selecionar vários (V)" }],
  [
    { id: "texto", icon: "type", label: "Texto solto (T)" }, { id: "forma", icon: "square", label: "Forma (R)" }, { id: "nota", icon: "sticky-note", label: "Cartão de texto (N)" },
    { id: "conector", icon: "spline", label: "Linha entre dois cartões: pôr ou tirar (C)" }, { id: "caneta", icon: "pen-tool", label: "Desenhar à mão (P)" },
    { id: "borracha", icon: "eraser", label: "Borracha: apaga o desenho à mão (E)" },
  ],
  [{ id: "imagem", icon: "image", label: "Imagem ou GIF" }, { id: "video", icon: "film", label: "Vídeo" }],
  [{ id: "comentario", icon: "message-square-plus", label: "Lembrete (só você vê)" }],
];

/** Ferramenta → opções dela (e do item que ela cria). */
const optionTool: Partial<Record<ToolId, OptionKind>> = { forma: "forma", conector: "linha", caneta: "desenho", borracha: "borracha" };
/** Cursor da borracha: um anel do tamanho dela. */
const ring = (d: number) => {
  const c = d / 2 + 2;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${d + 4}' height='${d + 4}'><circle cx='${c}' cy='${c}' r='${d / 2}' fill='#fff3' stroke='#000' stroke-width='3'/><circle cx='${c}' cy='${c}' r='${d / 2}' fill='none' stroke='#fff' stroke-width='1.5'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${Math.round(c)} ${Math.round(c)}, crosshair`;
};
/** Quanto anda, com Shift, cada pixel do mouse. */
const SLOW = 0.2;
const MAX_FILE = 40 * 1024 * 1024;
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
const changed = { topicos: "Os tópicos mudaram depois desta apresentação.", roteiro: "O roteiro mudou depois desta apresentação." };

type LiveProps = {
  id: string; projectId: string;
  /** Voltou ao app durante a montagem: ela segue, sem tela. */
  hidden: boolean; onHide: () => void; onLeave: () => void;
};

export default function Live({ id, projectId, hidden, onHide, onLeave }: LiveProps) {
  const [phase, setPhase] = useState<Phase>({ is: "abrindo" });
  const [deck, setDeckState] = useState<Deck | null>(null);
  const [fresh, setFresh] = useState<Source | null>(null);
  const origin = useRef<Origin>({ kind: "roteiro", projectId });
  const pending = useRef<Source | null>(null);
  const task = useRef<Task<unknown> | null>(null);

  /* ---------- Gravação ---------- */

  const live = useRef<Deck | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const known = useRef(false);
  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    timer.current = undefined;
    if (!live.current) return;
    const isNew = !known.current;
    known.current = true;
    await saveDeck({ ...live.current, updatedAt: Date.now() }, isNew);
  }, []);
  const put = useCallback((d: Deck) => {
    live.current = d;
    setDeckState(d);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 400);
  }, [flush]);

  /** Cada mudança do criador ou do designer entra aqui, para desfazer e refazer. */
  const [past, setPast] = useState<Deck[]>([]);
  const [future, setFuture] = useState<Deck[]>([]);
  /** Cartões que nasceram vazios: enquanto nada foi escrito, o estado não entra no Desfazer. */
  const unwritten = useRef(new Set<string>());
  const waiting = (d: Deck) => unwritten.current.size > 0 && d.chapters.some((c) => c.cards.some((k) => unwritten.current.has(k.id) && isBlank(k)));
  /** O cartão saiu sem nada escrito: some também o passo de quando ele foi criado. */
  const forget = (cid: string) => {
    if (live.current && !waiting(live.current)) setPast((p) => (p.length && !p[p.length - 1].chapters.some((c) => c.cards.some((k) => k.id === cid)) ? p.slice(0, -1) : p));
  };
  const commit = useCallback((change: (d: Deck) => Deck) => {
    const now = live.current;
    if (!now) return;
    const next = change(now);
    if (next === now) return;
    if (!waiting(now)) setPast((p) => [...p.slice(-59), now]);
    setFuture([]);
    put(next);
  }, [put]);
  const undo = () => {
    if (!past.length || !live.current) return;
    setFuture([live.current, ...future]);
    setPast(past.slice(0, -1));
    put(past[past.length - 1]);
  };
  const redo = () => {
    if (!future.length || !live.current) return;
    setPast([...past, live.current]);
    setFuture(future.slice(1));
    put(future[0]);
  };

  /* ---------- Nascer ---------- */

  const adopt = (d: Deck) => {
    if (live.current) setPast((p) => [...p, live.current!]);
    put(d);
    setPhase({ is: "pronta" });
  };

  const build = async (source: Source) => {
    pending.current = source;
    setPhase({ is: "montando" });
    const t = buildDeck(source, id, { spoken: origin.current.kind === "roteiro" });
    task.current = t;
    try {
      const made: Built = await t.done;
      if (task.current !== t) return;
      const old = live.current;
      adopt(newDeck(id, origin.current, made.source, { ...made, ...(old ? { bars: old.bars, bgs: old.bgs.filter((b) => !b.chapter), createdAt: old.createdAt } : {}) }));
      setFresh(null);
    } catch (e) {
      if (task.current === t) setPhase({ is: "erro", message: message(e) });
    }
  };
  const cancelBuild = () => {
    const t = task.current;
    task.current = null;
    t?.cancel();
    if (live.current) setPhase({ is: "pronta" });
    else onLeave();
  };

  const checkSource = useCallback(async () => {
    const d = live.current;
    const p = d && (await loadProject(d.origin.projectId));
    const s = p && sourceOf(p);
    if (d) setFresh(s && !sameSource(s, d.source) ? s : null);
  }, []);

  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      await loadProfiles();
      const saved = await loadDeck(id);
      if (saved) {
        known.current = true;
        live.current = saved;
        origin.current = saved.origin;
        setDeckState(saved);
        setPhase({ is: "pronta" });
        void checkSource();
        return;
      }
      const p = await loadProject(projectId);
      if (p) origin.current = { kind: p.kind === "guia" ? "topicos" : "roteiro", projectId: p.id };
      const source = p && sourceOf(p);
      if (source) void build(source);
      else setPhase({ is: "erro", message: "este projeto ainda não tem conteúdo para mostrar" });
    })().catch((e) => setPhase({ is: "erro", message: message(e) }));
  });

  /** "Voltar": durante a montagem ela continua; pronta (ou com erro), grava e sai. */
  const back = async () => {
    if (phase.is === "montando") return onHide();
    await flush();
    onLeave();
  };
  /** O × é o da janela: fecha o Libretto, com tudo gravado. */
  const quit = async () => {
    task.current?.cancel();
    await flush();
    void appWindow.close();
  };
  // Ficou pronta enquanto o criador estava no resto do app: grava e espera ele abrir.
  const away = useRef(hidden);
  away.current = hidden;
  useEffect(() => {
    if (hidden && phase.is === "pronta") void flush().then(() => away.current && onLeave());
  }, [hidden, phase.is]);
  // Projeto excluído com a montagem em andamento: a IA para e nada é gravado.
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      setTimeout(() => {
        if (alive.current) return; // só a remontagem do modo de desenvolvimento
        const t = task.current;
        task.current = null;
        t?.cancel();
      });
    };
  }, []);

  if (hidden && phase.is === "pronta") return null;
  if (phase.is === "pronta" && deck)
    return (
      <Studio
        deck={deck} commit={commit} undo={undo} redo={redo} fresh={unwritten.current} forget={forget} canUndo={past.length > 0} canRedo={future.length > 0} onBack={() => void back()} onClose={() => void quit()}
        stale={fresh && changed[deck.origin.kind]}
        onRebuild={() => fresh && void build(fresh)}
        onKeep={() => {
          if (fresh) commit((d) => ({ ...d, source: fresh }));
          setFresh(null);
        }}
      />
    );

  const source = pending.current;
  const err = phase.is === "erro" ? describeAiError(phase.message, "A montagem da apresentação") : null;
  return (
    <div className="ap-win pv-gate" onContextMenu={(e) => e.preventDefault()}>
      <header className="ap-top" data-tauri-drag-region>
        <div className="ap-top-left" data-tauri-drag-region>
          <IconButton label="Voltar" onClick={() => void back()}><ArrowLeft size={15} /></IconButton>
          <span className="ap-title" data-tauri-drag-region><span className="project">{source?.title ?? "Apresentação"}</span><span className="context">Apresentação</span></span>
        </div>
        <span className="ap-top-center" data-tauri-drag-region />
        <WindowControls onClose={() => void quit()} />
      </header>
      <div className="pv-gate-body">
        {phase.is === "montando" && (
          <div className="pv-gate-col">
            <Loading title="Montando a apresentação" radius={18}>O designer escolhe o que vai para a tela, a ordem e o visual da apresentação. Leva alguns minutos; você pode voltar e usar o resto do programa enquanto isso.</Loading>
            <div className="pv-row">
              <Button size="head" onClick={cancelBuild}>Cancelar</Button>
            </div>
          </div>
        )}
        {err && (
          <section className="ai-error pv-gate-col" role="alert">
            <p className="ai-error-title">{err.title}</p>
            <p className="ai-error-text">{err.text}</p>
            <div className="ai-error-actions">
              {source && <Button variant="primary" size="head" onClick={() => void build(source)}>Tentar de novo</Button>}
              {live.current && <Button size="head" onClick={() => setPhase({ is: "pronta" })}>Voltar à apresentação</Button>}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function WindowControls({ onClose }: { onClose: () => void }) {
  return (
    <div className="ap-winctl">
      <button type="button" onClick={appWindow.minimize} aria-label="Minimizar"><Minus size={13} /></button>
      <button type="button" onClick={appWindow.toggleMaximize} aria-label="Maximizar"><Square size={13} /></button>
      <button type="button" onClick={onClose} aria-label="Fechar"><X size={13} /></button>
    </div>
  );
}

/* ---------- Edição e gravação ---------- */

type StudioProps = {
  deck: Deck; commit: (f: (d: Deck) => Deck) => void; undo: () => void; redo: () => void; fresh: Set<string>; forget: (cid: string) => void; canUndo: boolean; canRedo: boolean;
  onBack: () => void; onClose: () => void; stale: string | null; onRebuild: () => void; onKeep: () => void;
};

function Studio({ deck, commit, undo, redo, fresh, forget, canUndo, canRedo, onBack, onClose, stale, onRebuild, onKeep }: StudioProps) {
  const [pos, setPos] = useState<Pos>({ ch: 0, step: 1, scene: 1 });
  const [presenting, setPresenting] = useState(false);
  const [tool, setTool] = useState<ToolId>("selecionar");
  const [selected, setSelected] = useState<string | null>(null);
  /** Opções de cada ferramenta, para o próximo item. */
  const [looks, setLooks] = useState<Looks>(readLooks);
  const changeLook = (kind: keyof Looks, patch: Look) =>
    setLooks((l) => {
      const next = { ...l, [kind]: { ...l[kind], ...patch } };
      saveLooks(next);
      return next;
    });
  const [editing, setEditing] = useState<string | null>(null);
  /** Linha selecionada. */
  const [picked, setPicked] = useState<{ a: string; b: string } | null>(null);
  /** Cartão de onde o visual está sendo copiado. */
  const [painter, setPainter] = useState<Card | null>(null);
  /** Recorte em andamento: só grava ao concluir. */
  /** O que o criador está marcando numa cena para o designer mudar. */
  const [mark, setMark] = useState<Mark | null>(null);
  const [cropping, setCropping] = useState<{ id: string; crop: Crop } | null>(null);
  const [linking, setLinking] = useState<string | null>(null);
  const [reach, setReach] = useState<LineScope>("esta");
  // Outra linha ou outra ferramenta: volta a mexer numa só, para não mudar todas sem querer.
  const onLine = picked && `${picked.a}|${picked.b}`;
  useEffect(() => setReach("esta"), [onLine, tool, pos.ch]);
  const [library, setLibrary] = useState<LibTab | null>(null);
  const [right, setRight] = useState<Right>(null);
  const [menu, setMenu] = useState(false);
  const [notice, setNotice] = useState("");
  /** Confirmação da lixeira do cartão. */
  const [asking, setAsking] = useState(false);
  /** Onde o menu do grupo foi aberto: a confirmação de apagar aparece ali. */
  const [askAt, setAskAt] = useState({ x: 0, y: 0 });
  /** Vários cartões selecionados (dois ou mais; um só fica em `selected`). */
  const [many, setMany] = useState<string[]>([]);
  useEffect(() => {
    setAsking(false);
    if (selected) setMany([]);
  }, [selected]);
  useEffect(() => setAsking(false), [many]);
  const group = many.filter((id) => deck.chapters[Math.min(pos.ch, deck.chapters.length - 1)].cards.some((c) => c.id === id));
  const setGroup = (ids: string[]) => {
    const all = [...new Set(ids)];
    setPicked(null);
    setSelected(all.length === 1 ? all[0] : null);
    setMany(all.length > 1 ? all : []);
  };
  const [used, setUsed] = useState<Style[]>([]);
  useEffect(() => {
    void listDecks().then((l) => setUsed(l.filter((d) => d.id !== deck.id).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5).map((d) => d.style)));
  }, [deck.id]);

  const at = Math.min(pos.ch, deck.chapters.length - 1);
  const real = deck.chapters[at];
  const ch = real;
  const groups = stepsOf(ch);
  const steps = Math.max(1, groups.length);
  const step = Math.min(pos.step, steps);
  const layout = useLayout(ch);
  const list = deck.chapters.map((c, i) => ({ n: i + 1, title: c.title, steps: Math.max(1, stepsOf(c).length) }));

  // Clicar em qualquer lugar fora fecha a lista de capítulos.
  useEffect(() => {
    if (!menu) return;
    const out = (e: PointerEvent) => !(e.target as HTMLElement).closest?.(".pv-center") && setMenu(false);
    window.addEventListener("pointerdown", out, true);
    return () => window.removeEventListener("pointerdown", out, true);
  }, [menu]);

  const goTo = useCallback((c: number, s = 1) => {
    setPos({ ch: c, step: s, scene: 1 });
    setSelected(null);
    setEditing(null);
    setMenu(false);
  }, []);
  const goChapter = (dir: 1 | -1) => {
    const next = at + dir;
    if (next >= 0 && next < deck.chapters.length) goTo(next);
  };
  /** → avança um passo da cena, a etapa ou o capítulo; ← desfaz na mesma ordem. */
  const advance = (dir: 1 | -1) => {
    const inScene = sceneSteps(groups[step - 1]);
    if (dir === 1) {
      if (pos.scene < inScene) setPos({ ch: at, step, scene: pos.scene + 1 });
      else if (step < steps) setPos({ ch: at, step: step + 1, scene: 1 });
      else if (at < deck.chapters.length - 1) goTo(at + 1);
      return;
    }
    if (inScene && pos.scene > 1) return setPos({ ch: at, step, scene: pos.scene - 1 });
    const back = (c: number, s: number) => setPos({ ch: c, step: s, scene: sceneSteps(stepsOf(deck.chapters[c])[s - 1]) || 1 });
    if (step > 1) back(at, step - 1);
    else if (at > 0) back(at - 1, Math.max(1, stepsOf(deck.chapters[at - 1]).length));
  };

  /* ---------- Mudanças ---------- */

  const editChapter = (f: (c: DeckChapter) => DeckChapter) => commit((d) => ({ ...d, chapters: d.chapters.map((c) => (c.id === real.id ? f(c) : c)) }));
  /** Antes da primeira mudança à mão, os cartões ficam presos onde estão. */
  const pinned = (c: DeckChapter) => pin(c, layout.rects);
  /** Mesmo estilo em todas as linhas do capítulo ou da apresentação, e nas próximas feitas à mão. */
  const styleLines = (look: Look = {}, everywhere: boolean) => {
    commit((d) => ({ ...d, chapters: d.chapters.map((c) => (everywhere || c.id === real.id ? lineAll(c, look) : c)) }));
    changeLook("linha", { route: undefined, dash: undefined, flow: undefined, arrow: undefined, size: undefined, color: undefined, ...look });
  };
  const patchCard = (cid: string, patch: Partial<Card>) =>
    editChapter((c) => {
      const cards = c.cards.map((k) => (k.id === cid ? { ...k, ...patch } : k));
      const title = c.cards.find((k) => k.id === cid)?.kind === "titulo" && patch.text ? patch.text : c.title;
      return { ...c, title, cards };
    });
  const addCard = (card: Card, point?: { x: number; y: number }, edit = false) => {
    // Cartão da Biblioteca entra na disposição do capítulo, que se arruma e se enquadra de novo.
    const flows = !point && !byHand(card);
    if (flows) setManual(null);
    const w = widthOf(card) ?? 300;
    let p = point ?? { x: (box.w / 2 - cam.x) / cam.k - w / 2, y: (box.h / 2 - cam.y) / cam.k - 80 };
    // Imagem ou ícone sem lugar escolhido não cai em cima de outro cartão: vai para baixo de tudo, e a tela enquadra de novo.
    if (!point && !flows && Object.values(layout.rects).some((r) => p.x < r.x + r.w + 20 && p.x + w + 20 > r.x && p.y < r.y + r.h + 20 && p.y + 220 > r.y)) {
      p = { x: all.x + all.w / 2 - w / 2, y: all.y + all.h + 60 };
      setManual(null);
    }
    if (edit) fresh.add(card.id);
    const put: Card = { ...card, free: true, ...(flows ? {} : { x: Math.round(p.x), y: Math.round(p.y) }) };
    editChapter((c) => {
      const cards = [...(flows ? c : pinned(c)).cards];
      const after = selected ? cards.findIndex((k) => k.id === selected) : -1;
      cards.splice(after < 0 ? cards.length : after + 1, 0, put);
      // Só nasce ligado ao cartão que estiver marcado; sem nenhum marcado, fica solto.
      const from = cards.find((k) => k.id === selected);
      const joined = from && canLink(from) && canLink(put);
      return { ...c, cards, ...(joined ? { links: [...(c.links ?? []), { a: from.id, b: put.id, ...(looks.linha ? { look: looks.linha } : {}) }] } : {}) };
    });
    setTool("selecionar");
    setSelected(put.id);
    setEditing(edit ? put.id : null);
  };
  /** Área com nome em volta dos cartões. */
  const wrap = (ids: string[]) => {
    const r = around(bounds(ids.map((id) => layout.rects[id])));
    setManual((m) => m ?? cam);
    addCard({ id: newId(), kind: "secao", w: r.w, h: r.h, look: { color: "destaque" } }, r, true);
  };
  /** De onde vem a linha do cartão; o cartão novo nasce do lado oposto ao da origem. */
  const parentOf = (cid: string) => layout.edges.find((l) => l.b === cid);
  const sideOf = (cid: string) => {
    const from = parentOf(cid);
    const [r, o] = [layout.rects[cid], from && layout.rects[from.a]];
    return o && r.x + r.w <= o.x ? -1 : 1;
  };
  /** Os "+" do cartão marcado: um cartão que sai dele, ou outro ao lado, saindo da mesma origem. */
  const grow = (c: Card, how: "filho" | "irmao") => {
    const r = layout.rects[c.id];
    const link = how === "irmao" ? parentOf(c.id) : layout.edges.find((l) => l.a === c.id);
    const from = how === "irmao" ? link?.a : c.id;
    if (!r || !from) return;
    const alike = ["texto", "frase", "solto"].includes(c.kind);
    const made: Card = { id: newId(), kind: alike ? c.kind : "texto", text: "", look: alike ? c.look : looks.texto, free: true, ...(alike && c.w ? { w: c.w } : {}) };
    fresh.add(made.id);
    const [w, h] = [widthOf(made) ?? 300, 90];
    const side = sideOf(c.id);
    const spot = how === "irmao" ? { x: r.x, y: r.y + r.h + GAP_Y, w, h } : { x: side > 0 ? r.x + r.w + GAP_X : r.x - GAP_X - w, y: r.y + r.h / 2 - h / 2, w, h };
    // Lugar ocupado: desce até achar vaga. Forma que envolve o cartão é moldura e não conta.
    const taken = Object.values(layout.rects).filter((o) => !(o !== r && o.x <= r.x && o.y <= r.y && o.x + o.w >= r.x + r.w && o.y + o.h >= r.y + r.h)).sort((a, b) => a.y - b.y);
    for (const o of taken) if (spot.x < o.x + o.w + 16 && spot.x + w + 16 > o.x && spot.y < o.y + o.h + 16 && spot.y + h + 16 > o.y) spot.y = o.y + o.h + GAP_Y;
    // Entra na apresentação depois do cartão e do que sai dele.
    const family = new Set([c.id]);
    for (const id of family) for (const l of layout.edges) if (l.a === id) family.add(l.b);
    editChapter((x) => {
      const cards = [...pinned(x).cards];
      cards.splice(cards.reduce((last, k, i) => (family.has(k.id) ? i : last), 0) + 1, 0, { ...made, x: Math.round(spot.x), y: Math.round(spot.y) });
      return { ...x, cards, links: [...(x.links ?? []), { a: from, b: made.id, ...(link?.look ?? looks.linha ? { look: link?.look ?? looks.linha } : {}) }] };
    });
    // A tela só anda se o cartão novo cair fora dela.
    const into = (at: number, size: number, room: number) => (at < 48 ? 48 - at : at + size > room - 48 ? Math.max(48 - at, room - 48 - at - size) : 0);
    setManual({ ...cam, x: cam.x + into(spot.x * cam.k + cam.x, w * cam.k, box.w), y: cam.y + into(spot.y * cam.k + cam.y, h * cam.k, box.h) });
    setSelected(made.id);
    setEditing(made.id);
  };
  /** O cartão do título é o nome do capítulo: não se apaga nem se copia. */
  const notTitle = (cid: string) => real.cards.find((k) => k.id === cid)?.kind !== "titulo";
  const without = (x: DeckChapter, cid: string): DeckChapter => {
    // Quem aparecia junto com ele herda a etapa, em vez de ir parar na anterior.
    const heir = x.cards.find((k) => k.id === cid)?.with ? undefined : stepsOf(x).find((g) => g[0].id === cid)?.[1]?.id;
    return { ...x, cards: x.cards.filter((k) => k.id !== cid).map((k) => (k.id === heir ? { ...k, with: undefined } : k)), links: x.links?.filter((l) => l.a !== cid && l.b !== cid) };
  };
  const removeCards = (ids: string[]) => {
    const gone = ids.filter(notTitle);
    if (!gone.length) return;
    editChapter((x) => gone.reduce(without, pinned(x)));
    setGroup([]);
    setEditing(null);
  };
  const removeCard = (cid: string) => removeCards([cid]);
  /* Copiar, colar e duplicar: um cartão ou vários, com as linhas entre eles. */
  const take = (ids: string[]) => {
    const pieces: Piece[] = real.cards.filter((k) => ids.includes(k.id) && k.kind !== "titulo").map((card) => ({ card, x: layout.rects[card.id].x, y: layout.rects[card.id].y }));
    const has = (id: string) => pieces.some((p) => p.card.id === id);
    return { pieces, edges: layout.edges.filter((l) => has(l.a) && has(l.b)), deck: deck.id };
  };
  const drop = ({ pieces, edges }: { pieces: Piece[]; edges: Edge[] }, dx: number, dy: number) => {
    if (!pieces.length) return;
    const ids = new Map(pieces.map((p) => [p.card.id, newId()]));
    const cards = pieces.map(({ card, x, y }): Card => {
      const { with: joined, from: _from, ...rest } = card;
      return { ...rest, id: ids.get(card.id)!, free: true, ...(byHand(card) && joined ? { with: true } : {}), x: Math.round(x + dx), y: Math.round(y + dy) };
    });
    setManual((m) => m ?? cam);
    editChapter((k) => ({ ...pinned(k), cards: [...pinned(k).cards, ...cards], links: [...(k.links ?? []), ...edges.map((l) => ({ ...l, a: ids.get(l.a)!, b: ids.get(l.b)! }))] }));
    setTool("selecionar");
    setEditing(null);
    setGroup(cards.map((c) => c.id));
  };
  const duplicate = (ids: string[]) => drop(take([...new Set([...ids, ...ids.flatMap(insideOf)])]), 28, 28);
  const pasteClip = async (point?: { x: number; y: number }) => {
    if (!clip) return;
    const { pieces, edges, deck: from } = clip;
    const mine = await Promise.all(pieces.map(async (p) => (p.card.media && from !== deck.id ? { ...p, card: { ...p.card, media: await copyMedia(p.card.media) } } : p)));
    const area = bounds(pieces.map((p) => ({ x: p.x, y: p.y, w: p.card.w ?? 300, h: p.card.h ?? 160 })));
    const p = point ?? { x: (box.w / 2 - cam.x) / cam.k - area.w / 2, y: (box.h / 2 - cam.y) / cam.k - area.h / 2 };
    drop({ pieces: mine, edges }, p.x - area.x, p.y - area.y);
  };
  /** Na frente ou atrás de todos, sem mudar a ordem em que aparecem. */
  const stack = (ids: string[], dir: 1 | -1) => editChapter((c) => {
    const others = c.cards.filter((k) => !ids.includes(k.id)).map((k) => k.z ?? 0);
    const z = dir > 0 ? Math.max(0, ...others) + 1 : Math.min(0, ...others) - 1;
    return { ...c, cards: c.cards.map((k) => (ids.includes(k.id) ? { ...k, z } : k)) };
  });
  /** Põe os selecionados numa fila só, pelo centro. */
  const lineUp = (ids: string[], axis: "x" | "y") => {
    const area = bounds(ids.map((id) => layout.rects[id]));
    const len = axis === "x" ? "w" : "h";
    setManual((m) => m ?? cam);
    editChapter((c) => ({ ...c, cards: pinned(c).cards.map((k) => (ids.includes(k.id) ? { ...k, [axis]: Math.round(area[axis] + (area[len] - layout.rects[k.id][len]) / 2) } : k)) }));
  };

  /** Fim da edição: texto deixado em branco sai do canvas. */
  const endEdit = (cid: string) => {
    setEditing((e) => (e === cid ? null : e));
    const c = live.current.chapters.find((x) => x.id === real.id)?.cards.find((k) => k.id === cid);
    if (!c || !isBlank(c)) return;
    fresh.add(cid);
    editChapter((x) => without(pinned(x), cid));
    forget(cid);
    setSelected((s) => (s === cid ? null : s));
  };

  const files = useRef<HTMLInputElement>(null);
  /** Onde pôr o arquivo escolhido pelo menu do botão direito. */
  const fileAt = useRef<{ x: number; y: number } | undefined>(undefined);
  const [accept, setAccept] = useState("image/*");
  /** Mockup que está recebendo a imagem escolhida. */
  const intoMock = useRef<string | null>(null);
  const changePicture = (c: Card) => {
    if (c.media) return patchCard(c.id, { media: undefined });
    pickTool("imagem");
    intoMock.current = c.id;
  };
  /** Depois da cena: escolher a imagem ou o vídeo que ela revela. */
  const intoScene = useRef<{ id: string; kind: "imagem" | "video" } | null>(null);
  const changeReveal = (c: Card, kind: "imagem" | "video") => {
    pickTool(kind);
    intoScene.current = { id: c.id, kind };
  };
  async function addFile(f: File, point?: { x: number; y: number }) {
    try {
      const kind = f.type.startsWith("video/") ? "video" : f.type.startsWith("image/") ? "imagem" : null;
      const mock = intoMock.current;
      intoMock.current = null;
      const reveal = intoScene.current;
      intoScene.current = null;
      if (reveal && kind === reveal.kind) {
        const media = await saveMedia(await readFile(f));
        const c = live.current.chapters.flatMap((k) => k.cards).find((k) => k.id === reveal.id);
        patchCard(reveal.id, { media, after: { kind } });
        return setScene(sceneLength({ ...c!, after: { kind } }));
      }
      if (mock && kind === "imagem") return patchCard(mock, { media: await saveMedia(await readFile(f)) });
      if (!kind) return setNotice("Só imagem, GIF ou vídeo entram no canvas.");
      addCard({ id: newId(), kind, media: await saveMedia(await readFile(f)) }, point, true); // já abre para escrever em cima e embaixo
    } catch (e) {
      setNotice(message(e));
    }
  }

  /* ---------- Câmera ---------- */

  const { ref: canvasRef, box } = useBox<HTMLDivElement>();
  const [manual, setManual] = useState<Cam | null>(null);
  useEffect(() => setManual(null), [real.id, ch.layout, presenting]);
  useEffect(() => {
    setCropping(null);
    setPicked(null);
    setPainter(null);
    setMany([]);
  }, [real.id, presenting]);
  const startCrop = (cid: string) => {
    const img = document.querySelector<HTMLImageElement>(`.ap-live [data-card="${cid}"] img`);
    const c = real.cards.find((k) => k.id === cid);
    if (!img?.naturalWidth || !c) return;
    setManual((m) => m ?? cam); // a tela não se mexe enquanto a imagem aparece inteira
    setEditing(null);
    setTool("selecionar");
    setSelected(cid);
    setCropping({ id: cid, crop: c.look?.crop ?? { x: 0, y: 0, w: 1, h: 1, n: img.naturalHeight / img.naturalWidth } });
  };
  const endCrop = (keep: boolean) => {
    const c = cropping && real.cards.find((k) => k.id === cropping.id);
    setCropping(null);
    if (!keep || !c) return;
    const crop = cropping.crop.w > 0.995 && cropping.crop.h > 0.995 ? undefined : cropping.crop;
    if (JSON.stringify(crop) !== JSON.stringify(c.look?.crop)) patchCard(c.id, { look: { ...c.look, crop } });
  };
  const inset = { l: library ? 500 : 48, r: right ? (right === "fundo" ? 410 : 380) : 48, t: 56, b: 48 };
  const all = useMemo(() => bounds(Object.values(layout.rects)), [layout.rects]);
  /** Prévia do ajuste sob o mouse, no cartão ou na linha selecionada; não grava. Com uma caixinha aberta fica ao menos vazia. */
  const [trial, setTrial] = useState<Look | null>(null);
  const tryLook = (p: Look | null | undefined) => setTrial(p === undefined ? null : p ?? {});
  useEffect(() => setTrial(null), [selected, picked]);
  // Durante a prévia, a tela e a barra ficam paradas: o que está sob o mouse não pode fugir dele.
  const still = useRef<{ manual: Cam | null; cam: Cam; rect?: Rect }>(undefined);
  const cam = trial && still.current?.manual === manual ? still.current.cam : manual ? leash(manual, all, box) : frame(all, box, inset, 1.15);
  /** Nenhum cartão à vista: aparece o botão que volta a eles. */
  const lost = !!box.w && layout.ready && !Object.values(layout.rects).some((r) => r.x * cam.k + cam.x < box.w && (r.x + r.w) * cam.k + cam.x > 0 && r.y * cam.k + cam.y < box.h && (r.y + r.h) * cam.k + cam.y > 0);
  const toWorld = (e: { clientX: number; clientY: number }) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left - cam.x) / cam.k, y: (e.clientY - r.top - cam.y) / cam.k };
  };
  const zoomAt = (k: number, cx = box.w / 2, cy = box.h / 2) => {
    const next = Math.min(2.5, Math.max(0.15, k));
    setManual({ k: next, x: cx - ((cx - cam.x) / cam.k) * next, y: cy - ((cy - cam.y) / cam.k) * next });
  };
  const camRef = useRef({ cam, zoomAt });
  camRef.current = { cam, zoomAt };
  useEffect(() => {
    const el = canvasRef.current;
    if (!el || presenting) return;
    const wheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest(".pv-spoken")) return; // o quadro rola sozinho
      e.preventDefault();
      const { cam: c, zoomAt: z } = camRef.current;
      const r = el.getBoundingClientRect();
      if (e.ctrlKey) z(c.k * Math.exp(-e.deltaY / 500), e.clientX - r.left, e.clientY - r.top);
      else setManual({ ...c, x: c.x - (e.shiftKey ? e.deltaY : e.deltaX), y: c.y - (e.shiftKey ? 0 : e.deltaY) });
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [presenting, canvasRef]);

  /* ---------- Mouse: arrastar, esticar, desenhar ---------- */

  const [moving, setMoving] = useState<{ id: string; rect: Partial<Rect> } | null>(null);
  /** Guias do alinhamento, com Ctrl. */
  const [guides, setGuides] = useState<Guide[]>([]);
  /** Forma sendo desenhada. */
  const [sketch, setSketch] = useState<Card | null>(null);
  /** Linha sendo puxada pelo Conector. */
  const [wire, setWire] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  /** Desenhos no meio da borracha: como estão agora. */
  const [rubbed, setRubbed] = useState<Record<string, string> | null>(null);
  const [ink, setInk] = useState<[number, number][] | null>(null);
  /** Acompanha o mouse até soltar. Com Shift, `dx` e `dy` andam devagar; apertar ou soltar no meio não dá salto. */
  const track = (e: RPointerEvent, move: (dx: number, dy: number, ev: PointerEvent) => void, end: (moved: boolean) => void) => {
    const [x0, y0] = [e.clientX, e.clientY];
    let moved = false;
    let [px, py, dx, dy] = [x0, y0, 0, 0];
    const onMove = (ev: PointerEvent) => {
      const pace = ev.shiftKey ? SLOW : 1;
      dx += (ev.clientX - px) * pace;
      dy += (ev.clientY - py) * pace;
      [px, py] = [ev.clientX, ev.clientY];
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return;
      moved = true;
      move(dx, dy, ev);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      end(moved);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };
  /** Área de seleção sendo puxada, e quanto o grupo andou. */
  const [marquee, setMarquee] = useState<Rect | null>(null);
  const [shift, setShift] = useState<{ ids: string[]; dx: number; dy: number } | null>(null);
  /** Cópias seguindo o mouse, com Alt; os cartões de partida ficam onde estão. */
  const [copies, setCopies] = useState<{ card: Card; rect: Rect }[]>([]);
  const [panning, setPanning] = useState(false);
  const pan = (e: RPointerEvent) => {
    const from = cam;
    setPanning(true);
    track(e, (dx, dy) => setManual({ ...from, x: from.x + dx, y: from.y + dy }), () => setPanning(false));
  };

  /** Põe a linha entre os dois cartões; se já houver, tira. */
  const link = (a: string, b: string) => {
    const pair = { a, b, ...(looks.linha ? { look: looks.linha } : {}) };
    const others = (list?: { a: string; b: string }[]) => (list ?? []).filter((l) => !samePair(l, pair));
    const linked = layout.edges.some((l) => samePair(l, pair));
    editChapter((x) => ({ ...x, links: linked ? others(x.links) : [...others(x.links), pair], cut: linked ? [...others(x.cut), pair] : others(x.cut) }));
    setLinking(null);
    setTool("selecionar");
  };
  /** Tira a linha; a que veio da disposição não volta sozinha. */
  const cutLine = (l: { a: string; b: string }) => {
    const rest = (list?: { a: string; b: string }[]) => (list ?? []).filter((x) => !samePair(x, l));
    editChapter((x) => ({ ...x, links: rest(x.links), cut: [...rest(x.cut), { a: l.a, b: l.b }] }));
    setPicked(null);
    setAsking(false);
  };
  const edgeDown = (e: RPointerEvent, l: { a: string; b: string }) => {
    if (e.button !== 0 || tool !== "selecionar" || cropping || painter) return;
    e.stopPropagation();
    (document.activeElement as HTMLElement | null)?.blur();
    setGroup([]);
    setAsking(false);
    setPicked({ a: l.a, b: l.b });
  };
  /** O que está dentro da seção; nos outros cartões, nada. */
  const insideOf = (cid: string) => {
    const s = layout.rects[cid];
    return s && real.cards.find((k) => k.id === cid)?.kind === "secao" ? real.cards.filter((k) => k.id !== cid && within(s, layout.rects[k.id])).map((k) => k.id) : [];
  };
  const cardDown = (e: RPointerEvent, c: Card) => {
    if (cropping?.id === c.id) return e.stopPropagation();
    if (cropping) endCrop(true);
    if (editing === c.id) return e.stopPropagation(); // clique dentro do texto só move o cursor
    if (e.button !== 0 || !["selecionar", "conector"].includes(tool)) return;
    e.stopPropagation();
    setPicked(null);
    if (painter) {
      if (painter.id !== c.id) patchCard(c.id, { look: copyLook(painter, c) });
      return setPainter(null);
    }
    if (editing) (document.activeElement as HTMLElement | null)?.blur();
    setEditing(null);
    if (tool === "conector") {
      if (linking === c.id) return setLinking(null);
      if (linking) return link(linking, c.id);
      // Dois cliques, ou arrastar de um cartão ao outro com a linha seguindo o mouse.
      setLinking(c.id);
      const r = layout.rects[c.id];
      const from = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
      let over: string | undefined;
      track(e, (_dx, _dy, ev) => {
        const q = toWorld(ev);
        setWire({ x1: from.x, y1: from.y, x2: q.x, y2: q.y });
        over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>("[data-card]")?.dataset.card;
      }, (moved) => {
        setWire(null);
        if (moved && over && over !== c.id) link(c.id, over);
      });
      return;
    }
    // Cartão de um grupo arrasta o grupo; Shift + clique põe ou tira do grupo.
    const before = group.length ? group : selected ? [selected] : [];
    const together = group.includes(c.id);
    // A seção leva o que está dentro dela.
    const base = together ? group : [c.id];
    const ids = [...new Set([...base, ...base.flatMap(insideOf)])];
    const several = ids.length > 1;
    if (!together) {
      setSelected(c.id);
      const s = groups.findIndex((g) => g.some((k) => k.id === c.id)) + 1;
      if (s && s !== step) setPos({ ch: at, step: s, scene: 1 });
    }
    const adding = e.shiftKey;
    const r = together ? bounds(group.map((id) => layout.rects[id])) : layout.rects[c.id];
    let last = { x: r.x, y: r.y };
    // Ctrl alinha com os cartões que estão à vista.
    const inView = Object.entries(layout.rects).filter(([, o]) => o.x * cam.k + cam.x < box.w && (o.x + o.w) * cam.k + cam.x > 0 && o.y * cam.k + cam.y < box.h && (o.y + o.h) * cam.k + cam.y > 0);
    let free: typeof last | null = null;
    const twins = take(ids);
    let copying = false;
    const put = (align: boolean, copy: boolean) => {
      if (!free) return;
      copying = copy && twins.pieces.length > 0;
      // A cópia também se alinha com o cartão de onde saiu.
      const others = inView.filter(([id]) => copying || !ids.includes(id)).map(([, o]) => o);
      const to = align ? snap({ ...r, ...free }, others, 14 / cam.k) : { ...free, guides: [] };
      last = { x: to.x, y: to.y };
      setGuides(to.guides);
      const [mx, my] = [last.x - r.x, last.y - r.y];
      setCopies(copying ? twins.pieces.map(({ card }) => ({ card, rect: { ...layout.rects[card.id], x: layout.rects[card.id].x + mx, y: layout.rects[card.id].y + my } })) : []);
      if (several) setShift(copying ? { ids, dx: 0, dy: 0 } : { ids, dx: mx, dy: my });
      else setMoving({ id: c.id, rect: copying ? {} : last });
    };
    // Apertar ou soltar Ctrl (alinhar) e Alt (duplicar) com o mouse parado também vale.
    const onHeld = (ev: KeyboardEvent) => (ev.key === "Control" || ev.key === "Alt") && !ev.repeat && put(ev.ctrlKey, ev.altKey);
    window.addEventListener("keydown", onHeld);
    window.addEventListener("keyup", onHeld);
    track(
      e,
      (dx, dy, ev) => {
        free = { x: Math.round(r.x + dx / cam.k), y: Math.round(r.y + dy / cam.k) };
        put(ev.ctrlKey, ev.altKey);
      },
      (moved) => {
        window.removeEventListener("keydown", onHeld);
        window.removeEventListener("keyup", onHeld);
        setGuides([]);
        setCopies([]);
        if (moved && copying) drop(twins, last.x - r.x, last.y - r.y);
        else if (moved) {
          setManual((m) => m ?? cam);
          editChapter((x) => ({ ...x, cards: pinned(x).cards.map((k) => (ids.includes(k.id) ? { ...k, x: k.x! + last.x - r.x, y: k.y! + last.y - r.y } : k)) }));
        } else if (adding) setGroup(before.includes(c.id) ? before.filter((id) => id !== c.id) : [...before, c.id]);
        else if (together) setSelected(c.id);
        setMoving(null);
        setShift(null);
      },
    );
  };
  const resizeDown = (e: RPointerEvent, c: Card) => {
    e.stopPropagation();
    const r = layout.rects[c.id];
    let last: Partial<Card> = {};
    track(
      e,
      (dx, dy) => {
        const least = c.look?.shape === "seta" ? 2 : 40;
        last = { w: Math.max(least === 2 ? 2 : c.kind === "icone" ? 24 : 80, Math.round(r.w + dx / cam.k)), ...(c.kind === "forma" || c.kind === "secao" ? { h: Math.max(least, Math.round((c.h ?? 150) + dy / cam.k)) } : {}) };
        setMoving({ id: c.id, rect: { w: last.w, ...(last.h ? { h: last.h } : {}) } });
      },
      (moved) => {
        if (moved) {
          setManual((m) => m ?? cam);
          editChapter((x) => ({ ...x, cards: pinned(x).cards.map((k) => (k.id === c.id ? { ...k, ...last } : k)) }));
        }
        setMoving(null);
      },
    );
  };
  /** Segurar o botão direito e arrastar seleciona os cartões da área; sem arrastar, abre o menu. Shift soma ao que já está. */
  const swept = useRef(false);
  const sweep = (e: RPointerEvent) => {
    if (cropping) return;
    const p = toWorld(e);
    const kept = !e.shiftKey ? [] : group.length ? group : selected ? [selected] : [];
    track(e, (_dx, _dy, ev) => {
      if (!swept.current) {
        swept.current = true;
        (document.activeElement as HTMLElement | null)?.blur();
        setEditing(null);
        setPicked(null);
        setPainter(null);
        setLinking(null);
        setTool("selecionar");
      }
      const q = toWorld(ev);
      const a = { x: Math.min(p.x, q.x), y: Math.min(p.y, q.y), w: Math.abs(q.x - p.x), h: Math.abs(q.y - p.y) };
      setMarquee(a);
      setGroup([...kept, ...real.cards.filter((k) => {
        const o = layout.rects[k.id];
        return o && !kept.includes(k.id) && o.x < a.x + a.w && o.x + o.w > a.x && o.y < a.y + a.h && o.y + o.h > a.y;
      }).map((k) => k.id)]);
    }, () => {
      setMarquee(null);
      // O menu do botão direito vem logo depois de soltar; aqui ele não abre.
      setTimeout(() => (swept.current = false), 100);
    });
  };
  const canvasDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button === 1) return pan(e);
    if (e.button === 2) return sweep(e);
    if (e.button !== 0) return;
    if (cropping) return endCrop(true);
    setPicked(null);
    setPainter(null);
    (document.activeElement as HTMLElement | null)?.blur();
    const p = toWorld(e);
    if (tool === "forma") {
      const arrow = looks.forma?.shape === "seta";
      const least = arrow ? 2 : 40;
      let made: Card = { id: newId(), kind: "forma", x: p.x, y: p.y, w: 240, h: arrow ? 2 : 150, text: "", with: true, look: looks.forma };
      track(e, (_dx, _dy, ev) => {
        const q = toWorld(ev);
        made = {
          ...made, x: Math.min(p.x, q.x), y: Math.min(p.y, q.y), w: Math.max(least, Math.round(Math.abs(q.x - p.x))), h: Math.max(least, Math.round(Math.abs(q.y - p.y))),
          ...(arrow ? { look: { ...looks.forma, dir: [q.x < p.x ? -1 : 1, q.y < p.y ? -1 : 1] } } : {}),
        };
        setSketch(made);
      }, () => {
        setSketch(null);
        setManual((m) => m ?? cam);
        addCard(made, { x: made.x!, y: made.y! });
      });
      return;
    }
    if (tool === "borracha") {
      const now: Record<string, string> = {};
      let last: [number, number] = [p.x, p.y];
      const erase = (to: [number, number]) => {
        for (const c of real.cards) {
          if (c.kind !== "desenho") continue;
          const r = layout.rects[c.id];
          const next = rub(now[c.id] ?? c.path ?? "", [last[0] - r.x, last[1] - r.y], [to[0] - r.x, to[1] - r.y], (looks.borracha?.size ?? sizes.borracha.start) / 2 / cam.k);
          if (next !== null) now[c.id] = next;
        }
        last = to;
        setRubbed({ ...now });
      };
      erase(last);
      track(e, (_dx, _dy, ev) => {
        const q = toWorld(ev);
        erase([q.x, q.y]);
      }, () => {
        setRubbed(null);
        // Uma passada é uma mudança só para o Desfazer; desenho todo apagado sai do canvas.
        if (Object.keys(now).length) editChapter((x) => ({ ...x, cards: x.cards.flatMap((c) => (now[c.id] === undefined ? [c] : now[c.id] ? [{ ...c, path: now[c.id] }] : [])) }));
      });
      return;
    }
    if (tool === "caneta") {
      const pts: [number, number][] = [[p.x, p.y]];
      setInk(pts);
      track(e, (_dx, _dy, ev) => {
        const q = toWorld(ev);
        pts.push([q.x, q.y]);
        setInk([...pts]);
      }, (moved) => {
        setInk(null);
        if (!moved) return;
        const b = bounds(pts.map(([x, y]) => ({ x, y, w: 0, h: 0 })));
        const [w, h] = [Math.ceil(b.w) + 12, Math.ceil(b.h) + 12];
        const path = pts.map(([x, y], i) => `${i ? "L" : "M"}${(x - b.x + 6).toFixed(1)} ${(y - b.y + 6).toFixed(1)}`).join(" ");
        setManual((m) => m ?? cam);
        addCard({ id: newId(), kind: "desenho", path, w, h, with: true, look: looks.desenho }, { x: b.x - 6, y: b.y - 6 });
        setTool("caneta");
        setSelected(null);
      });
      return;
    }
    const card = blank(tool);
    if (card) {
      e.preventDefault();
      setManual((m) => m ?? cam);
      return addCard(card, p, true);
    }
    setGroup([]);
    setEditing(null);
    setLinking(null);
    pan(e);
  };

  /** Cartão que a ferramenta cria com um clique. */
  function blank(t: ToolId): Card | undefined {
    const make: Partial<Record<ToolId, Card>> = {
      texto: { id: newId(), kind: "solto", text: "", look: looks.solto },
      nota: { id: newId(), kind: "texto", text: "", look: looks.texto },
      comentario: { id: newId(), kind: "anotacao", text: "" },
    };
    return make[t];
  }

  /* ---------- Botão direito ---------- */

  const [ctx, setCtx] = useState<MenuAt | null>(null);
  const openMenu = (e: RMouseEvent) => {
    e.preventDefault();
    if (swept.current) return;
    const field = fieldOf(e);
    const open = (label: string, groups: MenuAt["groups"]) => setCtx({ x: e.clientX, y: e.clientY, label, groups });
    if (field) return open("Texto", textItems(field, setNotice));
    const el = e.target as HTMLElement;
    if (cropping || !el.closest(".ap-canvas") || el.closest(".pv-bar, .pv-notice, .pv-spoken, .pv-back")) return setCtx(null);
    const p = toWorld(e);
    setPainter(null);
    setLinking(null);
    setTool("selecionar");
    setEditing(null);
    const show = { label: "Apresentar daqui", keys: comboText("apresentar"), run: () => present(true) };
    const c = real.cards.find((k) => k.id === el.closest<HTMLElement>("[data-card]")?.dataset.card);
    if (c && group.includes(c.id)) {
      return open("Cartões", [
        [{ label: "Copiar", keys: "Ctrl+C", run: () => void document.execCommand("copy") }, { label: "Duplicar", keys: "Ctrl+D", run: () => duplicate(group) }],
        [{ label: "Trazer para a frente", run: () => stack(group, 1) }, { label: "Enviar para trás", run: () => stack(group, -1) }],
        [{ label: "Alinhar na horizontal", run: () => lineUp(group, "y") }, { label: "Alinhar na vertical", run: () => lineUp(group, "x") }, { label: "Agrupar em uma seção", run: () => wrap(group) }],
        [{ label: "Apagar", keys: "Del", run: () => {
          setAskAt({ x: p.x * cam.k + cam.x, y: p.y * cam.k + cam.y });
          setAsking(true);
        } }],
      ]);
    }
    if (c) {
      setSelected(c.id);
      setPicked(null);
      const s = groups.findIndex((g) => g.some((k) => k.id === c.id)) + 1;
      if (s && s !== step) setPos({ ch: at, step: s, scene: 1 });
      const title = c.kind === "titulo";
      const plain = c.kind === "desenho" || c.look?.shape === "seta";
      return open(c.kind === "secao" ? "Seção" : "Cartão", [
        [
          ...(plain ? [] : [{ label: c.kind === "icone" ? "Pôr ou mudar o nome" : "Editar o texto", run: () => setEditing(c.id) }]),
          ...(c.kind === "imagem" ? [{ label: "Recortar a imagem", run: () => startCrop(c.id) }] : []),
          ...(canLink(c) || c.kind === "secao" ? [{ label: "Ligar a outro cartão", run: () => { setTool("conector"); setLinking(c.id); } }] : []),
        ],
        [
          ...(title ? [] : [{ label: "Copiar", keys: "Ctrl+C", run: () => void document.execCommand("copy") }, { label: "Duplicar", keys: "Ctrl+D", run: () => duplicate([c.id]) }]),
          ...(textStart[c.kind] || c.kind === "icone" ? [{ label: "Copiar o visual", run: () => setPainter(c) }] : []),
        ],
        [{ label: "Trazer para a frente", run: () => stack([c.id], 1) }, { label: "Enviar para trás", run: () => stack([c.id], -1) }],
        [...(byHand(c) ? [] : [{ label: "Pedir uma mudança ao designer", run: () => setRight("designer") }]), show],
        title ? [] : [{ label: "Apagar", keys: "Del", run: () => setAsking(true) }],
      ]);
    }
    setGroup([]);
    const line = el.closest<SVGElement>("[data-edge]")?.dataset.edge?.split("|");
    if (line) {
      setPicked({ a: line[0], b: line[1] });
      return open("Linha", [[{ label: "Apagar a linha", keys: "Del", run: () => setAsking(true) }]]);
    }
    setPicked(null);
    const put = (t: ToolId) => () => {
      setManual((m) => m ?? cam);
      addCard(blank(t)!, p, true);
    };
    open("Canvas", [
      clip ? [{ label: clip.pieces.length > 1 ? "Colar cartões" : "Colar cartão", keys: "Ctrl+V", run: () => void pasteClip(p) }] : [],
      [{ label: "Texto solto", run: put("texto") }, { label: "Cartão de texto", run: put("nota") }, { label: "Imagem…", run: () => pickTool("imagem", p) }, { label: "Vídeo…", run: () => pickTool("video", p) }, { label: "Lembrete só seu", run: put("comentario") }],
      [{ label: "Selecionar tudo", keys: "Ctrl+A", run: () => setGroup(real.cards.map((k) => k.id)) }, { label: "Enquadrar tudo", keys: comboText("enquadrar"), run: () => setManual(null) }, { label: order ? "Esconder a ordem dos cartões" : "Mostrar a ordem dos cartões", run: toggleOrder }],
      [{ label: "Mudar o fundo", run: () => setRight("fundo") }, { label: "Mudar o estilo", run: () => setRight("estilo") }],
      [show],
    ]);
  };

  function pickTool(t: ToolId, point?: { x: number; y: number }) {
    setLinking(null);
    fileAt.current = point;
    intoMock.current = null;
    intoScene.current = null;
    if (t === "imagem" || t === "video") {
      setAccept(t === "imagem" ? "image/*" : "video/*");
      setTimeout(() => files.current?.click());
      return;
    }
    setTool(t);
  }

  /* ---------- Designer ---------- */

  const marking = mark ? real.cards.find((c) => c.id === mark.card) : undefined;
  const markRect = marking && layout.rects[marking.id];
  const startMark = (c: Card) => {
    const s = Math.min(pos.scene, c.scene!.steps.length);
    setPos({ ch: at, step, scene: s });
    setMark({ card: c.id, step: s, parts: [], loops: [] });
  };

  const [draft, setDraft] = useState("");
  const [order, setOrder] = useState(() => localStorage.getItem(ORDER) === "1");
  const toggleOrder = () => {
    localStorage.setItem(ORDER, order ? "0" : "1");
    setOrder(!order);
  };
  const [talk, setTalk] = useState<Talk | null>(null);
  const talking = useRef<Task<unknown> | null>(null);
  async function send(text: string, again = false, marked?: Mark) {
    const t0 = talk;
    // "Tentar outra": o que a resposta anterior mudou volta ao que era; o resto do que o criador fez fica.
    let base = deck;
    const old = before.current;
    if (again && t0?.changed && old) {
      const back = (d: Deck): Deck => ({ ...d, chapters: d.chapters.map((c) => (t0.changed!.includes(c.id) ? (old.chapters.find((o) => o.id === c.id) ?? c) : c)), ...(t0.style ? { style: old.style, styles: old.styles } : {}) });
      base = back(deck);
      commit(() => base);
    }
    before.current = base;
    const animated = !!marked || soundsAnimated(text) || !!real.cards.find((c) => c.id === selected)?.scene;
    let work: Work = { stage: marked ? "pensar" : "ler", at: Date.now(), i: 1, n: 1, quick: !!marked };
    const ended = () => learnTime(work.stage, (Date.now() - work.at) / 1000, work.quick);
    setTalk({ you: text, work, animated, mark: marked });
    setDraft("");
    let t: Task<Revised> | undefined;
    const onStage = (stage: Work["stage"], scene: string, i: number, n: number) => {
      if (talking.current !== t) return;
      ended();
      work = { ...work, stage, scene, i, n, at: Date.now() };
      setTalk({ you: text, work, animated: true, mark: marked });
    };
    const chapter = marked && base.chapters.find((c) => c.cards.some((k) => k.id === marked.card));
    t = marked ? reviseMarked(base, chapter?.id ?? real.id, marked, text, onStage) : reviseDeck(base, real.id, selected, text, onStage);
    talking.current = t;
    try {
      const r = await t.done;
      if (talking.current !== t) return;
      ended();
      // Capítulo que o criador mexeu enquanto o designer trabalhava: vale o dele.
      const kept = r.chapters.filter((n) => live.current.chapters.find((c) => c.id === n.id) !== base.chapters.find((c) => c.id === n.id));
      const lost: string[] = [];
      r.chapters = r.chapters.flatMap((c) => {
        if (!kept.includes(c)) return [c];
        const mine = live.current.chapters.find((x) => x.id === c.id);
        const was = base.chapters.find((x) => x.id === c.id);
        const joined = mine && was && sceneInto(mine, was, c);
        if (!joined || joined.partial) lost.push(`“${c.title}”`);
        return joined ? [joined.chapter] : [];
      });
      if (lost.length) r.reply = `${r.chapters.length ? `${r.reply} ` : ""}Você mudou ${lost.join(", ")} enquanto eu trabalhava: ${r.chapters.length ? "fora a cena, " : ""}deixei como está. “Tentar outra” parte da versão de agora.`;
      const changed = r.chapters.length > 0 || !!r.style;
      if (changed)
        commit((d) => ({
          ...d,
          chapters: d.chapters.map((c) => r.chapters.find((n) => n.id === c.id) ?? c),
          ...(r.style ? { style: r.style, styles: [...d.styles, r.style] } : {}),
        }));
      setTalk({ you: text, reply: r.reply, changed: changed ? r.chapters.map((c) => c.id) : undefined, style: !!r.style, mark: marked });
      const first = r.chapters.find((c) => c.id === real.id) ? -1 : deck.chapters.findIndex((c) => c.id === r.chapters[0]?.id);
      if (first >= 0) goTo(first);
    } catch (e) {
      if (talking.current === t) setTalk({ you: text, error: message(e), mark: marked });
    }
  }
  const before = useRef<Deck | null>(null);
  const live = useRef(deck);
  live.current = deck;

  /* ---------- Fundo ---------- */

  const rule = ruleFor(deck.bgs, real.id, step);
  /** Fundo sob o mouse no painel, antes de escolher. */
  const [bgTry, setBgTry] = useState<BgRule | null>(null);
  const seen = bgTry ?? rule;
  const beat = deck.chapters.slice(0, at).reduce((sum, c) => sum + stepsOf(c).length, 0) + step;
  async function importBg(f: File): Promise<Omit<BgRule, "chapter" | "step">> {
    const mkind = f.type.startsWith("video/") ? "video" : f.type.startsWith("image/") ? "image" : null;
    if (mkind) return { bg: "video", mkind, media: await saveMedia(await readFile(f)), name: f.name };
    return { bg: "video", code: importShader(await f.text()), name: f.name };
  }
  async function askBg(text: string): Promise<Omit<BgRule, "chapter" | "step">> {
    const { name, code } = await shaderFor(deck, text).done;
    if (!shaderCompiles(code)) throw new Error("O fundo que veio não funcionou. Peça de novo.");
    return { bg: "video", code, name };
  }

  /* ---------- Teclado ---------- */

  const present = (on: boolean) => {
    setPresenting(on);
    setSelected(null);
    setEditing(null);
    void appWindow.setFullscreen(on);
  };
  const onKey = (e: KeyboardEvent) => {
    // Alt sozinho levaria o foco para o menu da janela do Windows.
    if (e.key === "Alt") e.preventDefault();
    if (isTyping(e)) return;
    if (mark && e.key === "Escape") return setMark(null);
    if (cropping) {
      if (e.key !== "Enter" && e.key !== "Escape") return;
      e.preventDefault();
      return endCrop(e.key === "Enter");
    }
    if (e.ctrlKey && !e.altKey) {
      const k = e.key.toLowerCase();
      if (k === "z" || k === "y") {
        e.preventDefault();
        if (k === "y" || e.shiftKey) redo();
        else undo();
        return;
      }
    }
    const chosen = group.length ? group : selected ? [selected] : [];
    if (!presenting && e.ctrlKey && !e.altKey && !e.shiftKey) {
      const k = e.key.toLowerCase();
      if (k === "d" || k === "a") e.preventDefault();
      if (k === "d") return duplicate(chosen);
      if (k === "a") {
        setTool("selecionar");
        return setGroup(real.cards.map((c) => c.id));
      }
    }
    if (hit(e, "sair")) {
      if (presenting) present(false);
      else if (painter) setPainter(null);
      else if (picked) setPicked(null);
      else if (linking || tool !== "selecionar") {
        setLinking(null);
        setTool("selecionar");
      } else if (menu) setMenu(false);
      else if (chosen.length) setGroup([]);
      else {
        setRight(null);
        setLibrary(null);
      }
      return;
    }
    if (hit(e, "apresentar")) {
      e.preventDefault();
      return present(true);
    }
    const c = hit(e, "capitulo");
    if (c) {
      e.preventDefault();
      return goChapter(c.index === 0 ? 1 : -1);
    }
    if (!presenting) {
      if (picked && (e.key === "Delete" || e.key === "Backspace")) return cutLine(picked);
      if (chosen.length && (e.key === "Delete" || e.key === "Backspace")) return removeCards(chosen);
      const byKey: [string, ToolId[]][] = [["selecionar", ["selecionar"]], ["texto", ["texto", "forma", "nota"]], ["conector", ["conector", "caneta", "borracha"]]];
      for (const [name, ids] of byKey) {
        const h = hit(e, name);
        if (h && ids[h.index]) return pickTool(ids[h.index]);
      }
      if (hit(e, "biblioteca")) return setLibrary((v) => (v ? null : "templates"));
      if (hit(e, "enquadrar")) {
        e.preventDefault();
        return setManual(null);
      }
    }
    // Espaço ou Enter num botão com foco é do botão.
    if (!presenting && (e.target as HTMLElement).closest?.("button") && (e.key === " " || e.key === "Enter")) return;
    const fwd = hit(e, "avancar");
    if (!fwd && !hit(e, "voltar")) return;
    e.preventDefault();
    advance(fwd ? 1 : -1);
  };
  const keyRef = useRef(onKey);
  keyRef.current = onKey;
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
  const addRef = useRef(addFile);
  addRef.current = addFile;
  const clipRef = useRef({ copy: () => null as typeof clip, paste: pasteClip });
  clipRef.current = { copy: () => {
      const got = take(group.length ? group : selected ? [selected] : []);
      return presenting || !got.pieces.length ? null : got;
    }, paste: pasteClip };
  useEffect(() => {
    const inText = (e: Event) => !!(e.target as HTMLElement).closest?.("input, textarea, [contenteditable]");
    const paste = (e: ClipboardEvent) => {
      if (inText(e)) return;
      const f = e.clipboardData?.files[0];
      const own = !f && clip && e.clipboardData?.types.includes(CLIP);
      if (!f && !own) return;
      e.preventDefault();
      if (f) void addRef.current(f);
      else void clipRef.current.paste();
    };
    const copy = (e: ClipboardEvent) => {
      const c = clipRef.current.copy();
      // Texto marcado na tela tem preferência sobre o cartão.
      if (!c || inText(e) || getSelection()?.toString()) return;
      e.preventDefault();
      clip = c;
      e.clipboardData?.setData(CLIP, "1");
      e.clipboardData?.setData("text/plain", c.pieces.map(({ card: k }) => [k.head, k.value, k.text, k.label].filter(Boolean).join("\n")).filter(Boolean).join("\n\n"));
    };
    window.addEventListener("paste", paste);
    window.addEventListener("copy", copy);
    return () => {
      window.removeEventListener("paste", paste);
      window.removeEventListener("copy", copy);
    };
  }, []);

  /* ---------- Tela ---------- */

  const words = deck.words ?? defaultWords();
  const tone = shaderOf(seen, deck.style)?.tone;
  const vars = { ...styleVars(deck.style), ...(tone ? overBg(deck.style, tone) : {}) };
  const bars = barsOf(deck) === "conteudo" ? barVars(deck.style) : null;
  const backdrop = <Backdrop rule={seen} beat={beat} style={deck.style} />;
  const sceneStep = pos.scene;
  const setScene = (s: number) => {
    setPos({ ch: at, step, scene: s });
    // As partes seguem marcadas no outro passo; o traço era daquele quadro.
    setMark((m) => m && (m.step === s ? m : { ...m, step: s, loops: [] }));
  };

  if (presenting) {
    const focus = groups[step - 1]?.map((c) => layout.rects[c.id]).filter(Boolean) ?? [];
    // Cartão de uma seção: ela inteira fica na tela, com o nome e o valor.
    const areas = ch.cards.flatMap((s) => (s.kind === "secao" && focus.some((r) => within(layout.rects[s.id], r)) ? [layout.rects[s.id]] : []));
    const target = bounds([...focus, ...areas]);
    // A cena é um cenário: ocupa a tela, em vez de ser um cartão no meio dela.
    const wide = !!groups[step - 1]?.some((c) => c.scene);
    const side = box.w * (areas.length || wide ? 0.06 : 0.16);
    const c = frame(target, box, { l: side, r: side, t: Math.max(90, box.h * (wide ? 0.09 : 0.14)), b: box.h * (wide ? 0.05 : 0.12) }, 2.4);
    return (
      <div className={`ap-win ap-live ap-presenting`} style={vars} onContextMenu={(e) => e.preventDefault()}>
        <div className="ap-canvas" ref={canvasRef}>
          {backdrop}
          <div className="ap-world pv-camera" style={{ transform: camera(c) }}>
            <World ch={ch} n={at + 1} words={words} layout={layout} step={step} sceneStep={sceneStep} onSceneStep={setScene} presenting />
          </div>
        </div>
        <ChapterBand list={list} chapter={at} step={step} />
        <PresentHint step={step} steps={steps} />
        <Pointer />
      </div>
    );
  }

  const sel = selected ? real.cards.find((c) => c.id === selected) : undefined;
  const selRect = sel && { ...layout.rects[sel.id], ...(moving?.id === sel.id ? moving.rect : {}) };
  const spoken = (() => {
    const ids = new Set(groups[step - 1]?.flatMap((c) => c.from ?? []));
    return deck.source.chapters.flatMap((c) => c.items).filter((i) => ids.has(i.id)).map((i) => i.text);
  })();
  const note = stale || notice;
  const selOptions = optionsOf(sel);
  if (!trial) still.current = { manual, cam, rect: selRect };
  const barRect = (trial && still.current?.rect) || selRect;
  const twoRows = !!sel && (!!selOptions || !!sel.scene || sel.kind === "icone" || !!textStart[sel.kind]);
  const shown = rubbed ? { ...ch, cards: ch.cards.map((c) => (rubbed[c.id] === undefined ? c : { ...c, path: rubbed[c.id] })) }
    : sel && trial ? { ...ch, cards: ch.cards.map((c) => (c.id === sel.id ? { ...c, look: { ...c.look, ...trial } } : c)) } : ch;
  const edge = picked && layout.edges.find((l) => samePair(l, picked));
  const edgeAt = edge && curve(layout.rects[edge.a], layout.rects[edge.b]);

  return (
    <div className={["ap-win ap-live", bars && "is-content", panning && "panning", copies.length > 0 && "copying"].filter(Boolean).join(" ")} style={{ ...vars, ...bars }} onContextMenu={openMenu}>
      {ctx && <ContextMenu at={ctx} onClose={() => setCtx(null)} />}
      <header className="ap-top" data-tauri-drag-region>
        <div className="ap-top-left" data-tauri-drag-region>
          <IconButton label={{ topicos: "Voltar aos tópicos", roteiro: "Voltar ao roteiro" }[deck.origin.kind]} onClick={onBack}><ArrowLeft size={15} /></IconButton>
          <span className="ap-title" data-tauri-drag-region>
            <span className="project" data-tauri-drag-region title={deck.title}>{deck.title}</span>
            <span className="context" data-tauri-drag-region>Apresentação</span>
          </span>
        </div>
        <div className="ap-top-center pv-center" data-tauri-drag-region>
          <ChapterPill list={list} chapter={at} content={!!bars} onPrev={() => goChapter(-1)} onNext={() => goChapter(1)} onGo={(i) => goTo(i)} onName={() => setMenu(!menu)} />
          {menu && (
            <ChapterMenu
              deck={deck} current={at} onGo={(i) => goTo(i)}
              onMove={(i, by) => {
                commit((d) => {
                  const chapters = [...d.chapters];
                  [chapters[i], chapters[i + by]] = [chapters[i + by], chapters[i]];
                  return { ...d, chapters };
                });
                if (i === at) setPos({ ...pos, ch: at + by });
                else if (i + by === at) setPos({ ...pos, ch: i });
              }}
              onRemove={(i) => {
                commit((d) => ({ ...d, chapters: d.chapters.filter((_, k) => k !== i), bgs: d.bgs.filter((b) => b.chapter !== d.chapters[i].id) }));
                if (i < at || at === deck.chapters.length - 1) setPos({ ch: Math.max(0, at - 1), step: 1, scene: 1 });
              }}
              onAdd={() => {
                const card = titleCard("Novo capítulo");
                commit((d) => ({ ...d, chapters: [...d.chapters, { id: newId("c"), title: "Novo capítulo", layout: "mapa", cards: [card], line: d.chapters.at(-1)?.line }] }));
                goTo(deck.chapters.length);
                setEditing(card.id);
              }}
            />
          )}
        </div>
        <div className="ap-top-right">
          <div className="ap-actions">
            <IconButton label="Desfazer (Ctrl+Z)" onClick={undo} disabled={!canUndo}><Undo2 size={15} /></IconButton>
            <IconButton label="Refazer (Ctrl+Y)" onClick={redo} disabled={!canRedo}><Redo2 size={15} /></IconButton>
            <span className="ap-vsep" />
            <IconButton label="Biblioteca" on={!!library} onClick={() => setLibrary(library ? null : "templates")}><LibraryBig size={15} /></IconButton>
            <IconButton label="Fundo" on={right === "fundo"} onClick={() => setRight(right === "fundo" ? null : "fundo")}><Wallpaper size={15} /></IconButton>
            <IconButton label="Estilo" on={right === "estilo"} onClick={() => setRight(right === "estilo" ? null : "estilo")}><Palette size={15} /></IconButton>
            <IconButton label="Designer" on={right === "designer"} onClick={() => setRight(right === "designer" ? null : "designer")}><Sparkles size={15} /></IconButton>
            <span className="ap-space" />
            <span className="groove ap-g">
              <button type="button" className="btn primary ap-present" title="Apresentar (F5)" onClick={() => present(true)}><Play size={13} />Apresentar</button>
            </span>
          </div>
          <WindowControls onClose={onClose} />
        </div>
      </header>

      <div className="ap-body">
        <div className="ap-toolcol">
          <nav className="ap-rail" aria-label="Ferramentas">
            {tools.map((g, gi) => (
              <Fragment key={gi}>
                {gi > 0 && <span className="ap-rail-sep" />}
                {g.map((t) => (
                  <button key={t.id} type="button" className="ap-tool" aria-pressed={tool === t.id} aria-label={t.label} title={t.label} onClick={() => pickTool(t.id)}>
                    <Icon name={t.icon} size={16} />
                  </button>
                ))}
              </Fragment>
            ))}
          </nav>
        </div>

        <div
          ref={canvasRef}
          className={`ap-canvas t-${tool}${painter ? " painting" : ""}`}
          style={{ "--gx": `${cam.x}px`, "--gy": `${cam.y}px`, "--gs": `${22 * Math.max(0.6, cam.k)}px`, ...(tool === "borracha" ? { cursor: ring(looks.borracha?.size ?? sizes.borracha.start) } : {}) } as CSSProperties}
          onPointerDown={canvasDown}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files[0];
            if (f) void addFile(f, toWorld(e));
          }}
        >
          {backdrop}
          <div className="ap-world" style={{ transform: camera(cam) }}>
            <World
              order={order} ch={shown} n={at + 1} words={words} layout={edge && trial ? { ...layout, edges: layout.edges.map((l) => (l === edge || reach !== "esta" ? { ...l, look: { ...edge.look, ...trial } } : l)) } : layout} step={step} sceneStep={sceneStep} onSceneStep={setScene} selected={selected} editing={editing} linking={linking} moving={moving} many={group} shift={shift} copies={copies}
              onCardDown={cardDown} cropping={cropping} onCrop={(crop) => setCropping((v) => v && { ...v, crop })} onCropStart={startCrop} onPicture={changePicture} onReveal={changeReveal} mark={mark} onMark={setMark} picked={picked} onEdge={edgeDown} onEdit={(c) => !cropping && setEditing(c)} onEditEnd={endEdit} onChange={patchCard} onResize={resizeDown}
            />
            {sketch && <div className="pv-sketch" style={{ ...lookVars(sketch), left: sketch.x, top: sketch.y, width: sketch.w }}><CardShape card={sketch} w={sketch.w ?? 0} h={sketch.h ?? 0} /><CardBody card={sketch} n={0} words={words} editing={false} onChange={() => {}} sceneStep={1} /></div>}
            {guides.length > 0 && <svg className="pv-links pv-guides" aria-hidden="true">{guides.map(({ gap, ...g }, i) => <line key={i} {...g} className={gap ? "gap" : ""} />)}</svg>}
            {marquee && <div className="pv-marquee" style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h, borderWidth: 1.5 / cam.k }} />}
            {wire && <svg className="pv-links pv-wire" aria-hidden="true"><line {...wire} /></svg>}
            {ink && <svg className="pv-links pv-ink" style={lookVars({ id: "", kind: "desenho", look: looks.desenho })}><polyline points={ink.map((p) => p.join(",")).join(" ")} /></svg>}
          </div>

          {mark && markRect && mark.step <= (marking?.scene?.steps.length ?? 0) && (
            <div className="pv-bar pv-markbox" style={{ ...markSpot(markRect.x * cam.k + cam.x, markRect.y * cam.k + cam.y, markRect.w * cam.k, box.w) }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setMark(null); } }}>
              <MarkBox mark={mark} busy={!!talk && !talk.reply && !talk.error} onMark={setMark} onCancel={() => setMark(null)} onSend={(text) => { setMark(null); setRight("designer"); void send(text, false, mark); }} />
            </div>
          )}
          {cropping && selRect && (
            <div className="pv-bar" style={{ left: Math.max(8, selRect.x * cam.k + cam.x), top: barTop(selRect.y * cam.k + cam.y, (selRect.y + selRect.h) * cam.k + cam.y, 46, box.h) }} onPointerDown={(e) => e.stopPropagation()}>
              <button type="button" disabled={cropping.crop.w === 1 && cropping.crop.h === 1} onClick={() => setCropping({ ...cropping, crop: { ...cropping.crop, x: 0, y: 0, w: 1, h: 1 } })}>Imagem inteira</button>
              <button type="button" title="Cancelar (Esc)" onClick={() => endCrop(false)}>Cancelar</button>
              <button type="button" aria-pressed title="Concluir (Enter)" onClick={() => endCrop(true)}>Concluir</button>
            </div>
          )}
          {sel && selRect && canLink(sel) && !cropping && !mark && !editing && !moving && !marquee && !painter && tool === "selecionar" && (
            <>
              <button type="button" className="pv-plus" title="Novo cartão ligado a este" aria-label="Novo cartão ligado a este" onPointerDown={(e) => e.stopPropagation()} onClick={() => grow(sel, "filho")}
                style={{ left: (sideOf(sel.id) > 0 ? selRect.x + selRect.w : selRect.x) * cam.k + cam.x + sideOf(sel.id) * 24, top: (selRect.y + selRect.h / 2) * cam.k + cam.y }}><Plus size={13} /></button>
              {parentOf(sel.id) && (
                <button type="button" className="pv-plus" title="Novo cartão abaixo, ligado à mesma origem" aria-label="Novo cartão abaixo, ligado à mesma origem" onPointerDown={(e) => e.stopPropagation()} onClick={() => grow(sel, "irmao")}
                  style={{ left: (selRect.x + selRect.w / 2) * cam.k + cam.x, top: (selRect.y + selRect.h) * cam.k + cam.y + 24 }}><Plus size={13} /></button>
              )}
            </>
          )}
          {sel && selRect && barRect && !cropping && !mark && !editing && !moving && tool === "selecionar" && (
            <div className={twoRows ? "pv-bar two" : "pv-bar"} style={{ left: Math.max(8, Math.min(barRect.x * cam.k + cam.x, box.w - (textStart[sel.kind] ? 660 : 370))), top: barTop(barRect.y * cam.k + cam.y, (barRect.y + barRect.h) * cam.k + cam.y + (canLink(sel) ? (sel.kind === "icone" ? 48 : 24) : 0), twoRows ? 76 : 46, box.h) }} onPointerDown={(e) => e.stopPropagation()}>
              <div className="row">
              {sel.kind !== "desenho" && sel.look?.shape !== "seta" && <button type="button" title={sel.kind === "icone" ? "Nome embaixo do ícone (duplo clique)" : "Editar o texto (duplo clique)"} onClick={() => setEditing(sel.id)}><PenLine size={14} />{sel.kind === "icone" ? "Nome" : "Editar"}</button>}
              {sel.mock === "grupo" && <GroupIcons card={sel} onChange={(p) => patchCard(sel.id, p)} />}
              {sel.kind !== "titulo" && sel.kind !== "anotacao" && sel.kind !== "secao" && (
                <button type="button" aria-pressed={!!sel.with} title="Aparece ao mesmo tempo que o cartão anterior" onClick={() => patchCard(sel.id, { with: !sel.with || undefined })}><Link2 size={14} />Junto</button>
              )}
              {!byHand(sel) && <button type="button" title="Pedir uma mudança neste cartão" aria-label="Pedir ao designer" onClick={() => setRight("designer")}><Sparkles size={14} /></button>}
              {sel.kind !== "titulo" && (
                <span className="confirm-at">
                  <button type="button" title="Apagar (Del)" aria-label="Apagar" aria-expanded={asking} onClick={() => setAsking(!asking)}><Trash2 size={14} /></button>
                  {asking && <ConfirmBox action="Apagar" onCancel={() => setAsking(false)} onConfirm={() => removeCard(sel.id)}>{sel.kind === "secao" ? "Apagar a seção? Os cartões dela ficam." : "Apagar este cartão?"}</ConfirmBox>}
                </span>
              )}
              </div>
              {selOptions && <ToolOptions kind={selOptions} look={sel.look} onChange={(p) => patchCard(sel.id, { look: { ...sel.look, ...p } })} onTry={tryLook} />}
              {sel.kind === "icone" && (
                <IconOptions
                  card={sel} onChange={(p) => patchCard(sel.id, { look: { ...sel.look, ...p } })} onTry={tryLook} onSwap={(icon) => patchCard(sel.id, { icon, ...(sel.text && sel.text === brandOf(sel.icon)?.name ? { text: brandOf(icon)?.name } : {}) })} onCopy={() => setPainter(sel)}
                  onSize={(w) => {
                    const r = layout.rects[sel.id];
                    patchCard(sel.id, { w, x: Math.round(r.x + (r.w - w) / 2), y: Math.round(r.y + (r.w - w) / 2) });
                  }}
                />
              )}
              {sel.scene && <SceneOptions key={sel.id} card={sel} step={sceneStep} spoken={deck.source.chapters.find((c) => c.id === real.id)?.items ?? []} onChange={(p) => patchCard(sel.id, p)} onMark={() => startMark(sel)} />}
              {textStart[sel.kind] && (
                <TextOptions
                  key={sel.id} card={sel} titled={!!(sel.head || words[sel.kind as keyof typeof words])} styleFont={deck.style.font}
                  onChange={(p) => patchCard(sel.id, { look: { ...sel.look, ...p } })} onTry={tryLook} onTexts={(p) => patchCard(sel.id, p)}
                  onCrop={() => startCrop(sel.id)} onCopy={() => setPainter(sel)}
                />
              )}
            </div>
          )}
          {group.length > 0 && asking && (
            <span className="confirm-at pv-ask" style={{ left: Math.max(8, Math.min(askAt.x, box.w - 288)), top: Math.max(8, Math.min(askAt.y, box.h - 130)) }} onPointerDown={(e) => e.stopPropagation()}>
              <ConfirmBox action="Apagar" onCancel={() => setAsking(false)} onConfirm={() => removeCards(group)}>{group.every(notTitle) ? `Apagar os ${group.length} selecionados?` : "Apagar os selecionados? O título do capítulo fica."}</ConfirmBox>
            </span>
          )}
          {edge && edgeAt && !editing && !moving && tool === "selecionar" && (
            <div className="pv-bar" style={{ left: Math.max(8, Math.min(((edgeAt.p[0] + edgeAt.q[0]) / 2) * cam.k + cam.x - 150, box.w - 520)), top: barTop(((edgeAt.p[1] + edgeAt.q[1]) / 2) * cam.k + cam.y - 12, ((edgeAt.p[1] + edgeAt.q[1]) / 2) * cam.k + cam.y, 46, box.h) }} onPointerDown={(e) => e.stopPropagation()}>
              <ToolOptions kind="linha" look={edge.look} onTry={tryLook} onChange={(p) => reach !== "esta" ? styleLines({ ...edge.look, ...p }, reach === "tudo") : editChapter((x) => ({ ...x, links: [...(x.links ?? []).filter((l) => !samePair(l, edge)), { a: edge.a, b: edge.b, look: { ...edge.look, ...p } }] }))} />
              <i />
              <LineReach scope={reach} first="Apenas esta" onScope={(s) => { setReach(s); if (s !== "esta") styleLines(edge.look, s === "tudo"); }} />
              <span className="confirm-at">
                <button type="button" title="Apagar (Del)" aria-label="Apagar a linha" aria-expanded={asking} onClick={() => setAsking(!asking)}><Trash2 size={14} /></button>
                {asking && <ConfirmBox action="Apagar" onCancel={() => setAsking(false)} onConfirm={() => cutLine(edge)}>Apagar esta linha?</ConfirmBox>}
              </span>
            </div>
          )}
          {lost && (
            <div className="pv-back" onPointerDown={(e) => e.stopPropagation()}>
              <Button size="head" onClick={() => setManual(null)}>Voltar aos cartões</Button>
            </div>
          )}
          {spoken.length > 0 && !right && (
            <div className="pv-spoken" onPointerDown={(e) => e.stopPropagation()}>
              <span>Nesta etapa, você fala de</span>
              {spoken.map((t, i) => <p key={i}>{t}</p>)}
            </div>
          )}
          {painter && <div className="pv-bar pv-tooltop" onPointerDown={(e) => e.stopPropagation()}><span className="tip" role="status">Clique no cartão que vai ficar com este visual. Esc cancela.</span></div>}
          {(tool === "texto" || tool === "nota") && (
            <div className="pv-bar pv-tooltop" onPointerDown={(e) => e.stopPropagation()}>
              <TextOptions card={{ id: "", kind: tool === "texto" ? "solto" : "texto", look: looks[tool === "texto" ? "solto" : "texto"] }} styleFont={deck.style.font} onChange={(p) => changeLook(tool === "texto" ? "solto" : "texto", p)} />
            </div>
          )}
          {optionTool[tool] && (
            <div className="pv-bar pv-tooltop" onPointerDown={(e) => e.stopPropagation()}>
              {tool === "conector" && <span className="tip" role="status">{linking ? "Agora clique no outro cartão. Se já houver uma linha entre os dois, ela sai." : "Arraste de um cartão até o outro, ou clique nos dois."}</span>}
              <ToolOptions kind={optionTool[tool]!} look={looks[optionTool[tool]!]} onChange={(p) => (tool === "conector" && reach !== "esta" ? styleLines({ ...looks.linha, ...p }, reach === "tudo") : changeLook(optionTool[tool]!, p))} />
              {tool === "conector" && <><i /><LineReach scope={reach} first="Só as próximas" onScope={(s) => { setReach(s); if (s !== "esta") styleLines(looks.linha, s === "tudo"); }} /></>}
            </div>
          )}
          {note && (
            <div className="pv-notice" role="status" onPointerDown={(e) => e.stopPropagation()}>
              <span>{note}</span>
              {stale ? (
                <>
                  <button type="button" onClick={onRebuild}>Montar de novo</button>
                  <button type="button" onClick={onKeep}>Manter esta</button>
                </>
              ) : (
                <button type="button" onClick={() => setNotice("")}>Entendi</button>
              )}
            </div>
          )}
        </div>

        <input ref={files} type="file" accept={accept} hidden onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void addFile(f, fileAt.current);
        }} />

        {library && (
          <LiveLibrary
            tab={library} setTab={setLibrary} onClose={() => setLibrary(null)} chapter={ch} onAdd={(c, spot) => {
              const naming = c.kind === "secao"; // já abre para dar o nome
              if (!spot) return naming && group.length ? wrap(group) : addCard(c, undefined, naming);
              const p = toWorld(spot);
              setManual((m) => m ?? cam);
              addCard(c, { x: p.x - (widthOf(c) ?? 300) / 2, y: p.y - (c.kind === "icone" ? 48 : (c.h ?? 150) / 2) }, naming);
            }}
            onLayout={(l) => {
              setManual(null);
              commit((d) => ({ ...d, chapters: d.chapters.map((c) => (c.id !== real.id ? c : l === "secoes" ? intoSections(c, layout.rects, d.style.accent) : { ...c, layout: l, cards: unpin(c.cards) })) }));
            }}
          />
        )}
        {right === "estilo" && (
          <LiveStyle
            deck={deck} used={used}
            onStyle={(s) => commit((d) => ({ ...d, style: s }))}
            onBars={(b) => commit((d) => ({ ...d, bars: b }))}
            onVariation={async () => {
              const s = await styleVariation(deck);
              commit((d) => ({ ...d, style: s, styles: [...d.styles, s] }));
            }}
          />
        )}
        {right === "fundo" && <LiveBackground deck={deck} at={at} step={step} onGo={goTo} onApply={(r, where) => commit((d) => ({ ...d, bgs: placeBg(d.bgs, r, where) }))} onTry={setBgTry} onPatch={(p, where) => commit((d) => ({ ...d, bgs: patchBg(d.bgs, p, where) }))} onImport={importBg} onPaste={async (text) => ({ bg: "video", code: importShader(text), name: shaderName(text) })} onAsk={askBg} onClose={() => setRight(null)} />}
        {right === "designer" && (
          <LiveDesigner
            context={sel ? `Cartão da etapa ${groups.findIndex((g) => g.some((c) => c.id === sel.id)) + 1} · ${real.title}` : `Capítulo ${at + 1} · ${real.title}`}
            talk={talk} ideas={deck.ideas} draft={draft} setDraft={setDraft} onSend={(t, again) => void send(t, again, again ? talk?.mark : undefined)}
            onCancel={() => {
              const t = talking.current;
              talking.current = null;
              t?.cancel();
              setDraft(talk?.you ?? "");
              setTalk(null);
            }}
            onClose={() => setRight(null)}
          />
        )}

        {!right && (
          <div className="ap-zoommap">
            <ZoomPill zoom={Math.round(cam.k * 100)} min={cam.k <= 0.16} max={cam.k >= 2.5} content={!!bars} onOut={() => zoomAt(cam.k / 1.25)} onIn={() => zoomAt(cam.k * 1.25)} onFit={() => setManual(null)} order={order} onOrder={toggleOrder} />
            {!library && <Minimap rects={real.cards.flatMap((c) => (c.kind !== "secao" && layout.rects[c.id]) || [])} all={all} cam={cam} box={box} onGo={(x, y) => setManual({ k: cam.k, x: box.w / 2 - x * cam.k, y: box.h / 2 - y * cam.k })}
              onDrag={(dx, dy) => setManual((m) => {
                const c = leash(m ?? cam, all, box);
                return { ...c, x: c.x - dx * c.k, y: c.y - dy * c.k };
              })}
            />}
          </div>
        )}
      </div>
    </div>
  );
}

/** Barra do cartão: acima dele; sem espaço, abaixo; cartão maior que a tela, no alto. */
/** Caixa da marca: ao lado do cartão, para não cobrir a cena; sem espaço, no alto. */
const markSpot = (x: number, y: number, w: number, box: number) => {
  const wide = 392;
  const side = x > wide + 8 ? x - wide : x + w + wide + 8 < box ? x + w + 12 : null;
  return { left: side ?? Math.max(8, Math.min(box - wide, x)), top: side === null ? 8 : Math.max(8, y) };
};
const barTop = (top: number, bottom: number, h: number, box: number) => (top - h >= 8 ? top - h : bottom + 12 + h < box ? bottom + 12 : 8);

const camera = (c: Cam) => `translate(${c.x}px, ${c.y}px) scale(${c.k})`;

/** Vídeo de fundo: parado, tocando, ou um trecho a cada etapa. */
function VideoBg({ url, motion = "lento", beat }: { url: string; motion?: BgRule["motion"]; beat: number }) {
  const ref = useRef<HTMLVideoElement>(null);
  const first = useRef(true);
  useEffect(() => {
    const v = ref.current!;
    if (motion === "lento") return void v.play().catch(() => {});
    if (motion === "parado" || first.current) return v.pause();
    void v.play().catch(() => {});
    const t = setTimeout(() => v.pause(), 2500);
    return () => clearTimeout(t);
  }, [url, motion, beat]);
  useEffect(() => { first.current = false; }, []);
  return <video ref={ref} className="ap-bg full ap-imported" src={url} preload="auto" muted loop playsInline />;
}

function Backdrop({ rule, beat, style }: { rule: BgRule; beat: number; style: Style }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    setUrl(null);
    let on = true;
    if (rule.media) void mediaUrl(rule.media).then((u) => on && setUrl(u));
    return () => {
      on = false;
    };
  }, [rule.media]);
  if (rule.code) return <ShaderBg code={rule.code} motion={rule.motion} beat={beat} />;
  if (rule.media) return !url ? null : rule.mkind === "video" ? <VideoBg url={url} motion={rule.motion} beat={beat} /> : <img className="ap-bg full ap-imported" src={url} alt="" />;
  const own = shaderOf(rule, style);
  if (own && hasWebgl()) return <ShaderBg code={own.code} motion={rule.motion} beat={beat} />;
  return rule.bg === "padrao" || rule.bg === "video" ? null : <Background id={rule.bg} full />;
}

/** Clicar leva a tela até aquele ponto; arrastar anda a partir dele, devagar com Shift (que também não salta ao clicar). */
function Minimap({ rects, all, cam, box, onGo, onDrag }: { rects: Rect[]; all: Rect; cam: Cam; box: { w: number; h: number }; onGo: (x: number, y: number) => void; onDrag: (dx: number, dy: number) => void }) {
  const last = useRef([0, 0]);
  const k = Math.min(172 / Math.max(1, all.w), 84 / Math.max(1, all.h));
  const [ox, oy] = [(188 - all.w * k) / 2 - all.x * k, (100 - all.h * k) / 2 - all.y * k];
  // A vista fora do mapa encosta na borda, para dar para ver em que lado ela está.
  const span = (from: number, len: number, size: number) => {
    const a = Math.min(size - 8, Math.max(0, from));
    return [a, Math.max(a + 8, Math.min(size, from + len))];
  };
  const [x0, x1] = span((-cam.x / cam.k) * k + ox, (box.w / cam.k) * k, 188);
  const [y0, y1] = span((-cam.y / cam.k) * k + oy, (box.h / cam.k) * k, 100);
  const go = (e: RPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onGo((e.clientX - r.left - ox) / k, (e.clientY - r.top - oy) / k);
  };
  return (
    <div className="ap-minimap" aria-hidden="true">
      <div className="area" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = [e.clientX, e.clientY]; if (!e.shiftKey) go(e); }} onPointerMove={(e) => {
        if (!(e.buttons & 1)) return;
        const pace = (e.shiftKey ? SLOW : 1) / k;
        onDrag((e.clientX - last.current[0]) * pace, (e.clientY - last.current[1]) * pace);
        last.current = [e.clientX, e.clientY];
      }}>
        {rects.map((r, i) => <i key={i} style={{ left: r.x * k + ox, top: r.y * k + oy, width: r.w * k, height: r.h * k, opacity: 0.8 }} />)}
        <b style={{ left: x0, top: y0, width: x1 - x0, height: y1 - y0 }} />
      </div>
    </div>
  );
}

/** Anel no lugar do cursor enquanto grava; some quando o mouse para. */
function Pointer() {
  const [p, setP] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const move = (e: PointerEvent) => {
      setP({ x: e.clientX, y: e.clientY });
      clearTimeout(t);
      t = setTimeout(() => setP(null), 1800);
    };
    window.addEventListener("pointermove", move);
    return () => {
      window.removeEventListener("pointermove", move);
      clearTimeout(t);
    };
  }, []);
  return p && <span className="ap-cursor pv-cursor" style={{ left: p.x - 22, top: p.y - 22 }} />;
}

/** Foto grande é reduzida para a tela; GIF e vídeo entram como estão. */
async function readFile(f: File): Promise<string> {
  if (f.type.startsWith("image/") && !/gif|svg/.test(f.type)) {
    const bmp = await createImageBitmap(f).catch(() => null);
    if (!bmp) throw new Error(`${f.name} não abriu como imagem.`);
    const k = Math.min(1, 1920 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL("image/webp", 0.88);
  }
  if (f.size > MAX_FILE) throw new Error(`${f.name} tem ${Math.round(f.size / 1048576)} MB; o limite é ${MAX_FILE / 1048576} MB. Corte ou comprima o vídeo.`);
  return new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(r.result as string);
    r.onerror = () => no(new Error(`Não deu para ler ${f.name}.`));
    r.readAsDataURL(f);
  });
}
