import { Fragment, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type PointerEvent as ReactPointerEvent } from "react";
import {
  ArrowLeft,
  AppWindow, ChartNoAxesColumn, CircleDashed, Dot, GripVertical, LayersPlus, MessageSquarePlus, Plus,
  PenLine, RectangleHorizontal, Redo2, Search, Trash2, Undo2, UserRound,
} from "lucide-react";
import type { ScreenProps } from "../../app/route";
import { Button } from "../../components/Button";
import { Pill } from "../../components/Pill";
import { Loading } from "../../components/Loading";
import { ConfirmBox } from "../../components/ConfirmBox";
import { UndoNote } from "../../components/UndoNote";
import { deckIdOf, loadDeck, onDecksChanged } from "../../lib/presentations";
import { intro, seedComment, seedTopics, type Item, type ItemKind, type Topic } from "./data";
import { baseOf, citedIn, seedBase, type Base } from "./sources";
import { ALL, SourcesTab, TopicSide, type Comment } from "./TopicSide";
import { loadProject, patchProject } from "../../lib/projectDoc";
import { applyChange, generateTopics, researchTopic, reviseTopic, reviseTopics } from "./api";
import "./topics.css";

type Tab = "topicos" | "fontes";

let seq = 100;
const newId = (p: string) => `${p}${++seq}`;

/* ---------- Texto editável à mão (tudo o que a IA gera é editável) ---------- */

type EditableProps = {
  value: string;
  onCommit: (text: string) => void;
  className: string;
  label: string;
  focus?: boolean;
  onFocused?: () => void;
  onKeyDown?: (e: KeyboardEvent<HTMLSpanElement>) => void;
};

function Editable({ value, onCommit, className, label, focus, onFocused, onKeyDown }: EditableProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el && document.activeElement !== el && el.textContent !== value) el.textContent = value;
  }, [value]);

  useEffect(() => {
    const el = ref.current;
    if (!focus || !el) return;
    el.focus();
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    onFocused?.();
  }, [focus, onFocused]);

  return (
    <span
      ref={ref}
      className={`gd-edit ${className}`}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      role="textbox"
      aria-label={label}
      spellCheck={false}
      onBlur={(e) => {
        const text = (e.currentTarget.textContent ?? "").replace(/\s+/g, " ").trim();
        if (text !== value) onCommit(text);
      }}
      onKeyDown={onKeyDown}
    />
  );
}

/* ---------- Marcadores por origem ---------- */

function Marker({ kind }: { kind: ItemKind }) {
  if (kind === "dado") return <ChartNoAxesColumn className="gd-marker evidence" aria-label="dado dos achados" />;
  if (kind === "voce") return <UserRound className="gd-marker" aria-label="sua experiência" />;
  return <Dot className="gd-marker" aria-hidden="true" />;
}

function IconBtn({ label, onClick, children, disabled }: { label: string; onClick?: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <Button size="sm" className="gd-icon" aria-label={label} title={label} onClick={onClick} disabled={disabled} icon={children} />
  );
}

/* ---------- Tela ---------- */

/** A lista sem itens em branco nem tópicos vazios (sem título e sem itens), menos onde o cursor está. */
function tidy(list: Topic[], item?: string, topic?: string): Topic[] {
  const out = list.flatMap((t) => {
    // Com o cursor numa linha em branco, as outras em branco do tópico também ficam: ele está abrindo espaço com o Enter.
    const writing = t.items.some((i) => i.id === item && !i.text.trim());
    const items = writing ? t.items : t.items.filter((i) => i.text.trim());
    if (!items.length && !t.title.trim() && t.id !== topic) return [];
    return items.length === t.items.length ? t : { ...t, items };
  });
  return out.length === list.length && out.every((t, i) => t === list[i]) ? list : out;
}

const BUILDING = "Montando os tópicos…";

const same = (a: Topic[], b: Topic[]) => JSON.stringify(tidy(a)) === JSON.stringify(tidy(b));

/** Guarda no histórico sem os campos em branco e sem repetir o último passo. */
function remember(past: Topic[][], list: Topic[]): Topic[][] {
  const last = past[past.length - 1];
  return last && same(last, list) ? past : [...past, tidy(list)];
}

/** Tópico apagado há pouco e quem vinha depois dele. */
type Cut = { topic: Topic; before: string | null };

export default function Topics(props: ScreenProps) {
  const [tab, setTab] = useState<Tab>(() => (props.ver.includes("fontes") ? "fontes" : "topicos"));
  const [topics, setTopicsState] = useState<Topic[]>(seedTopics);
  const [past, setPast] = useState<Topic[][]>([]);
  const [future, setFuture] = useState<Topic[][]>([]);
  const [selected, setSelected] = useState("t3");
  const [comments, setComments] = useState<Comment[]>(() => {
    const { moveItemId, ...c } = seedComment;
    const topic = seedTopics.find((t) => t.id === c.topicId)!;
    const item = topic.items.find((i) => i.id === moveItemId)!;
    return [{ id: "c1", ...c, next: { ...topic, items: [item, ...topic.items.filter((i) => i !== item)] } }];
  });
  const [base, setBase] = useState<Base>(seedBase);
  /** Tópico que "Aprofundar" está reescrevendo, ou o motivo da falha. */
  const [working, setWorking] = useState<{ id: string; error?: string } | null>(null);
  const [searches, setSearches] = useState<Record<string, { text: string; busy: boolean }>>({});
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  /** Tópico esperando a confirmação de apagar, e os que acabaram de sair. */
  const [confirming, setConfirming] = useState<string | null>(null);
  const [rebuilding, setRebuilding] = useState(false);
  const [cut, setCut] = useState<Cut[]>([]);
  /** Onde o tópico arrastado cairia: antes deste, no fim (`null`) ou no mesmo lugar (`undefined`). */
  const [dropAt, setDropAt] = useState<string | null | undefined>(undefined);
  const topicRefs = useRef(new Map<string, HTMLElement>());
  const clearFocus = useRef(() => setFocusKey(null)).current;
  const [real, setReal] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    let job: { cancel: () => void } | null = null;
    void loadProject(props.project.id).then(async (p) => {
      if (!p) return;
      setReal(true);
      setComments([]);
      setBase(baseOf(p.research));
      const stored = p.topics as Topic[] | undefined;
      setTopicsState(tidy(stored ?? []));
      setSelected(stored?.[0]?.id ?? "");
      if (stored) return;
      setStatus(BUILDING);
      const task = generateTopics(p);
      job = task;
      try {
        const list = await task.done;
        setTopicsState(list);
        setSelected(list[0]?.id ?? "");
        setStatus(null);
      } catch (e) {
        setStatus(e instanceof Error ? e.message : String(e));
      }
    });
    return () => job?.cancel();
  }, [props.project.id]);

  /** Já existe apresentação deste projeto: o botão abre, em vez de gerar. */
  const [hasDeck, setHasDeck] = useState(false);
  useEffect(() => {
    const look = () => void loadDeck(deckIdOf(props.project.id)).then((d) => setHasDeck(!!d));
    look();
    return onDecksChanged(look);
  }, [props.project.id]);

  /** Os tópicos são gravados antes, para a apresentação ler o que está na tela. */
  async function present() {
    if (!real) return void window.open("/?janela=apresentacao", "_blank");
    await patchProject(props.project.id, { topics: tidy(topics) });
    props.present();
  }

  useEffect(() => {
    if (real && topics.length && topics !== seedTopics) void patchProject(props.project.id, { topics: tidy(topics) });
  }, [topics, real]);

  const reason = (e: unknown) => (e instanceof Error ? e.message : String(e));

  /** Troca um tópico pelo que a IA devolveu, sobre a lista de agora (dá para desfazer). */
  function swap(next: Topic) {
    setTopicsState((list) => {
      if (!list.some((t) => t.id === next.id)) return list;
      setPast((p) => remember(p, list));
      setFuture([]);
      return list.map((t) => (t.id === next.id ? next : t));
    });
  }

  async function deepen(id: string) {
    const topic = topics.find((t) => t.id === id);
    if (!topic || (working && !working.error)) return;
    setWorking({ id });
    try {
      swap((await reviseTopic(topic, "Aprofunde o tópico com o que falta para o criador conduzir bem esta parte.", base)).topic);
      setWorking(null);
    } catch (e) {
      setWorking({ id, error: reason(e) });
    }
  }

  /** "Pesquisar mais": busca sobre este tópico e encaixa nele o que servir. O que não serve não fica guardado. */
  const latest = useRef(topics);
  latest.current = topics;
  async function search(topic: Topic) {
    if (searches[topic.id]?.busy) return;
    const mark = (text: string, busy = true) => setSearches((s) => ({ ...s, [topic.id]: { text, busy } }));
    try {
      const out = await researchTopic(props.project.id, topic, () => latest.current.find((t) => t.id === topic.id), mark);
      if (!out) return mark("Nada do que apareceu melhoraria este tópico.", false);
      setBase(baseOf((await loadProject(props.project.id))?.research));
      swap(out.topic);
      mark(out.reply, false);
    } catch (e) {
      mark(reason(e), false);
    }
  }

  const building = status === BUILDING;

  function commit(next: Topic[]) {
    setPast((p) => remember(p, topics));
    setFuture([]);
    setTopicsState(next);
  }

  const canUndo = !building && past.some((p) => !same(p, topics));

  function undo() {
    // Pula o que não mudaria nada na tela (ex.: item aberto e deixado em branco).
    let i = past.length - 1;
    while (i >= 0 && same(past[i], topics)) i--;
    if (i < 0) return;
    setFuture((f) => [tidy(topics), ...f]);
    setTopicsState(past[i]);
    setPast(past.slice(0, i));
  }

  function redo() {
    if (!future.length) return;
    setPast((p) => remember(p, topics));
    setTopicsState(future[0]);
    setFuture((f) => f.slice(1));
  }

  /** O que ficou em branco sai sozinho, menos onde o cursor está. */
  function sweep() {
    const at = document.activeElement;
    const item = at?.closest<HTMLElement>("[data-item]")?.dataset.item;
    const topic = at?.closest<HTMLElement>("[data-topic]")?.dataset.topic;
    setTopicsState((list) => tidy(list, item, topic));
  }

  /** Ao sair de um campo. Com o botão do mouse apertado, espera soltar: a lista não pode mexer debaixo do clique. */
  const pressed = useRef(false);
  useEffect(() => {
    const down = () => (pressed.current = true);
    const up = () => (pressed.current = false);
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", up, true);
    return () => {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
    };
  }, []);
  function leave() {
    if (!pressed.current) return void setTimeout(sweep);
    window.addEventListener("pointerup", () => setTimeout(sweep), { once: true });
  }

  const mapTopic = (id: string, fn: (t: Topic) => Topic) => topics.map((t) => (t.id === id ? fn(t) : t));

  function setTitle(id: string, title: string) {
    commit(mapTopic(id, (t) => ({ ...t, title })));
  }

  function setItemText(topicId: string, itemId: string, text: string) {
    commit(mapTopic(topicId, (t) => ({ ...t, items: t.items.map((i) => (i.id === itemId ? { ...i, text } : i)) })));
  }

  /** Enter num item ou no título abre um item novo logo abaixo. */
  function addItemAfter(topicId: string, index: number, current?: { itemId?: string; text: string }) {
    const item: Item = { id: newId("i"), kind: "livre", text: "" };
    commit(
      mapTopic(topicId, (t) => {
        const items = t.items.map((i) => (current?.itemId === i.id ? { ...i, text: current.text } : i));
        items.splice(index, 0, item);
        return { ...t, title: current && !current.itemId ? current.text : t.title, items };
      }),
    );
    setFocusKey(`item:${item.id}`);
  }

  function removeItem(topicId: string, itemId: string) {
    const topic = topics.find((t) => t.id === topicId);
    const idx = topic?.items.findIndex((i) => i.id === itemId) ?? -1;
    commit(mapTopic(topicId, (t) => ({ ...t, items: t.items.filter((i) => i.id !== itemId) })));
    const prev = topic && idx > 0 ? topic.items[idx - 1] : null;
    setFocusKey(prev ? `item:${prev.id}` : `title:${topicId}`);
  }

  function addTopic() {
    const topic: Topic = { id: newId("t"), title: "", items: [] };
    commit([...topics, topic]);
    setSelected(topic.id);
    setFocusKey(`title:${topic.id}`);
  }

  /** "Montar de novo": outros tópicos, com o mesmo briefing e a mesma pesquisa. Os de agora voltam no Desfazer. */
  const again = useRef<{ cancel: () => void } | null>(null);
  useEffect(() => () => again.current?.cancel(), [props.project.id]);
  async function rebuild() {
    setRebuilding(false);
    const p = await loadProject(props.project.id);
    if (!p) return;
    const before = tidy(topics);
    setStatus(BUILDING);
    const task = generateTopics(p, before);
    again.current = task;
    try {
      const list = await task.done;
      if (again.current !== task) return;
      commit(list);
      setComments([]);
      setCut([]);
      setSearches({});
      setSelected(list[0]?.id ?? "");
      setStatus(null);
    } catch (e) {
      setStatus(`Não deu para montar de novo; os tópicos continuam como estavam. ${reason(e)}`);
    }
  }

  /** Só depois da confirmação. O lugar fica guardado, para o "Desfazer" devolver o tópico onde estava. */
  function cutTopic(id: string) {
    const idx = topics.findIndex((t) => t.id === id);
    const before = topics[idx + 1]?.id ?? null;
    const next = topics.filter((t) => t.id !== id);
    setConfirming(null);
    setCut((cs) => [...cs.filter((c) => c.topic.id !== id).map((c) => (c.before === id ? { ...c, before } : c)), { topic: topics[idx], before }]);
    commit(next);
    setSelected(next[Math.min(idx, next.length - 1)]?.id ?? "");
  }

  const forgetCut = (id: string) => setCut((cs) => cs.filter((c) => c.topic.id !== id));

  function restoreTopic({ topic, before }: Cut) {
    forgetCut(topic.id);
    const at = topics.findIndex((t) => t.id === before);
    commit(at < 0 ? [...topics, topic] : [...topics.slice(0, at), topic, ...topics.slice(at)]);
    setSelected(topic.id);
  }

  /** Linhas de "Tópico apagado" no lugar de onde ele saiu. */
  const cutNotes = (before: string | null) =>
    cut
      .filter((c) => !topics.some((t) => t.id === c.topic.id) && (c.before === before || (before === null && !topics.some((t) => t.id === c.before))))
      .map((c) => (
        <div key={c.topic.id} className="gd-cut">
          <UndoNote onUndo={() => restoreTopic(c)} onGone={() => forgetCut(c.topic.id)}>{`Tópico apagado: ${c.topic.title || "sem título"}`}</UndoNote>
        </div>
      ));

  function moveTopic(id: string, to: number) {
    const from = topics.findIndex((t) => t.id === id);
    if (from < 0 || to < 0 || to >= topics.length || from === to) return;
    const next = [...topics];
    const [t] = next.splice(from, 1);
    next.splice(to, 0, t);
    commit(next);
  }

  function selectFromPanel(id: string) {
    setSelected(id);
    setTab("topicos");
    requestAnimationFrame(() => topicRefs.current.get(id)?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }

  const patchComment = (id: string, patch: Partial<Comment>) => setComments((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  /** Abre a caixa; nada é enviado antes de "Enviar". */
  function comment(topicId: string) {
    setComments((cs) => {
      const open = cs.find((c) => c.draft && c.topicId === topicId) ?? { id: newId("c"), topicId, text: "", draft: true };
      return [{ ...open, focus: (open.focus ?? 0) + 1 }, ...cs.filter((c) => c.id !== open.id && (!c.draft || c.text.trim()))];
    });
  }

  /** A IA lê o comentário e propõe a mudança; o tópico só muda em "Aplicar". */
  async function sendComment(id: string) {
    const c = comments.find((x) => x.id === id);
    const topic = topics.find((t) => t.id === c?.topicId);
    if (!c?.text.trim() || (!topic && c.topicId !== ALL)) return;
    patchComment(id, { draft: false, busy: true, error: undefined });
    try {
      if (!topic) {
        const { change, reply } = await reviseTopics(topics, c.text.trim(), base);
        patchComment(id, { busy: false, reply, change });
        return;
      }
      const { topic: next, reply } = await reviseTopic(topic, c.text.trim(), base);
      patchComment(id, { busy: false, reply, next });
    } catch (e) {
      patchComment(id, { busy: false, error: reason(e) });
    }
  }

  /** Caixa vazia não fica para trás ao mudar de tópico; a que tem texto fica. */
  useEffect(() => {
    setComments((cs) => cs.filter((c) => !c.draft || c.topicId === selected || c.text.trim()));
  }, [selected]);

  const removeComment = (id: string) => setComments((cs) => cs.filter((c) => c.id !== id));

  function applyComment(id: string) {
    const c = comments.find((x) => x.id === id);
    if (c?.next) swap(c.next);
    if (c?.change) {
      const list = applyChange(topics, c.change);
      commit(list);
      if (!list.some((t) => t.id === selected)) setSelected(list[0]?.id ?? "");
    }
    removeComment(id);
  }

  const itemCount = topics.reduce((n, t) => n + t.items.length, 0);

  function itemKeys(topicId: string, index: number, item: Item) {
    return (e: KeyboardEvent<HTMLSpanElement>) => {
      const text = (e.currentTarget.textContent ?? "").trim();
      if (e.key === "Enter") {
        e.preventDefault();
        addItemAfter(topicId, index + 1, { itemId: item.id, text });
      } else if (e.key === "Backspace" && text === "") {
        e.preventDefault();
        removeItem(topicId, item.id);
      } else if (e.key === "Escape") {
        e.currentTarget.blur();
      }
    };
  }

  function titleKeys(topicId: string) {
    return (e: KeyboardEvent<HTMLSpanElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addItemAfter(topicId, 0, { text: (e.currentTarget.textContent ?? "").trim() });
      } else if (e.key === "Escape") {
        e.currentTarget.blur();
      }
    };
  }

  /**
   * Arrastar pela alça, com eventos de ponteiro: no Windows, a janela do app fica com o "arrastar e soltar" do
   * navegador, e a lista nunca recebia o movimento. Esc desiste; perto das bordas a lista rola sozinha.
   */
  function startDrag(e: ReactPointerEvent<HTMLButtonElement>, id: string) {
    if (e.button !== 0) return;
    const startY = e.clientY;
    let y = startY;
    let to: string | null | undefined;
    let frame = 0;
    const others = topics.filter((t) => t.id !== id).map((t) => t.id);
    const at = topics.findIndex((t) => t.id === id);
    let scroller = topicRefs.current.get(id)?.parentElement ?? null;
    while (scroller && !(scroller.scrollHeight > scroller.clientHeight && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;

    const place = () => {
      const under = others.find((o) => {
        const r = topicRefs.current.get(o)?.getBoundingClientRect();
        if (!r) return false;
        // Troca assim que o mouse entra no vizinho, e não só depois da metade: tópico alto pedia arrastar demais.
        const enter = Math.min(24, r.height / 3);
        return y < (topics.findIndex((t) => t.id === o) > at ? r.top + enter : r.bottom - enter);
      });
      to = under ?? null;
      // Solto aqui, nada muda: sem linha.
      setDropAt(to === (topics[at + 1]?.id ?? null) ? undefined : to);
    };
    const roll = () => {
      if (scroller) {
        const r = scroller.getBoundingClientRect();
        const speed = y < r.top + 48 ? y - r.top - 48 : y > r.bottom - 48 ? y - r.bottom + 48 : 0;
        if (speed) {
          scroller.scrollTop += Math.max(-14, Math.min(14, speed / 3));
          place();
        }
      }
      frame = requestAnimationFrame(roll);
    };
    const move = (ev: PointerEvent) => {
      y = ev.clientY;
      if (!frame) {
        if (Math.abs(y - startY) < 4) return;
        setDragId(id);
        frame = requestAnimationFrame(roll);
      }
      place();
    };
    const stop = (save: boolean) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", key, true);
      cancelAnimationFrame(frame);
      setDragId(null);
      setDropAt(undefined);
      if (save && to !== undefined) placeTopic(id, to);
    };
    const up = () => stop(true);
    const cancel = () => stop(false);
    const key = (ev: globalThis.KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.stopPropagation();
      stop(false);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key, true);
  }

  /** Põe o tópico antes de `before` (`null` = no fim), sobre a lista de agora. */
  function placeTopic(id: string, before: string | null) {
    setTopicsState((list) => {
      const moving = list.find((t) => t.id === id);
      if (!moving) return list;
      const next = list.filter((t) => t.id !== id);
      const at = before ? next.findIndex((t) => t.id === before) : -1;
      next.splice(at < 0 ? next.length : at, 0, moving);
      if (next.every((t, i) => t === list[i])) return list;
      setPast((p) => remember(p, list));
      setFuture([]);
      return next;
    });
  }

  return (
    <>
      {props.panelOpen && (
        <aside className="panel gd-panel" aria-label="Painel do projeto">
          <div className="gd-project">
            <p className="gd-project-title">{props.project.title}</p>
            <div className="gd-project-meta">
              <RectangleHorizontal />
              <span>Apresentação  ·  por tópicos</span>
            </div>
            <div className="gd-project-state">
              <CircleDashed />
              <span>Em andamento</span>
            </div>
          </div>

          <nav className="gd-sections" aria-label="Tópicos">
            <div className="gd-sections-head">
              <span>Tópicos</span>
              <span className="mono gd-count">{topics.length}</span>
              <span className="spacer" />
              <span className="gd-total">{itemCount} itens</span>
            </div>
            {topics.map((t, i) => (
              <button
                key={t.id}
                type="button"
                className={`gd-section${t.id === selected ? " on" : ""}`}
                aria-current={t.id === selected ? "true" : undefined}
                onClick={() => selectFromPanel(t.id)}
              >
                <span className="mono gd-section-n">{i + 1}</span>
                <span className="gd-section-label">{t.title}</span>
              </button>
            ))}
          </nav>
        </aside>
      )}

      <main className="main gd-main">
        <div className="gd-top">
          <Pill
            label="Guias da etapa"
            value={tab}
            onChange={setTab}
            radius={16}
            pad={[13, 21]}
            fontSize={13}
            options={[
              { id: "topicos", label: "Tópicos" },
              { id: "fontes", label: "Fontes" },
            ]}
          />
          <Button size="md" className="gd-back" icon={<ArrowLeft />} title="Antes de escrever: voltar à escolha entre roteiro e apresentação" onClick={() => props.follow("roteiro")}>
            Antes de escrever
          </Button>
          <span className="spacer" />
          {/* O painel já diz quantos tópicos e itens há */}
          {!props.panelOpen && (
            <span className="gd-duration">
              {topics.length} tópicos · {itemCount} itens · {new Set(topics.flatMap(citedIn)).size} fontes
            </span>
          )}
          <div className="gd-history">
            <IconBtn label="Desfazer" onClick={undo} disabled={!canUndo}>
              <Undo2 />
            </IconBtn>
            <IconBtn label="Refazer" onClick={redo} disabled={building || !future.length}>
              <Redo2 />
            </IconBtn>
          </div>
          <Button
            size="md"
            className="gd-all"
            icon={<MessageSquarePlus />}
            disabled={!topics.length || !!status?.endsWith("…")}
            title="Comentar: diga o que mudar nos tópicos como um todo, e a IA propõe a mudança"
            onClick={() => {
              setTab("topicos");
              comment(ALL);
            }}
          >
            Comentar
          </Button>
          {real && (
            <span className="confirm-at">
              <Button size="md" className="gd-all" icon={<PenLine />} disabled={!topics.length || building} aria-expanded={rebuilding} title="Montar de novo: outros tópicos, com o mesmo briefing e a mesma pesquisa" onClick={() => setRebuilding(!rebuilding)}>
                Montar de novo
              </Button>
              {rebuilding && (
                <ConfirmBox action="Montar de novo" onCancel={() => setRebuilding(false)} onConfirm={() => void rebuild()}>
                  Saem outros tópicos do zero, com o mesmo briefing e a mesma pesquisa. Se preferir os de agora, use Desfazer antes de sair desta tela.
                </ConfirmBox>
              )}
            </span>
          )}
          <Button
            variant="primary"
            size="md"
            className="gd-present"
            iconEnd={<AppWindow />}
            disabled={real && (!topics.length || !!status?.endsWith("…"))}
            onClick={() => void present()}
          >
            {hasDeck || props.presenting ? "Abrir apresentação" : "Gerar apresentação"}
          </Button>
        </div>

        <div className="gd-columns">
          <section className="gd-doc" aria-label={tab === "topicos" ? "Tópicos" : "Fontes"}>
            <header className="gd-intro">
              <h1>{props.project.title}</h1>
              <p role="status">{status ?? intro}</p>
            </header>

            {tab === "topicos" ? (
              <>
                {building && <Loading title="Montando os tópicos">Os tópicos saem do briefing e dos achados da pesquisa.</Loading>}
                {!building && topics.map((t, ti) => {
                  const on = t.id === selected;
                  return (
                    <Fragment key={t.id}>
                    {cutNotes(t.id)}
                    <article
                      data-topic={t.id}
                      onBlur={leave}
                      ref={(el) => {
                        if (el) topicRefs.current.set(t.id, el);
                        else topicRefs.current.delete(t.id);
                      }}
                      className={`gd-topic${on ? " on" : ""}${dragId === t.id ? " dragging" : ""}${dropAt === t.id ? " drop-before" : dropAt === null && ti === topics.length - 1 ? " drop-after" : ""}`}
                      onClick={() => setSelected(t.id)}
                      onFocus={() => setSelected(t.id)}
                    >
                      <div className="gd-topic-head">
                        <button
                          type="button"
                          className="gd-grip"
                          aria-label={`Reordenar tópico ${ti + 1} (setas para cima e para baixo)`}
                          title="Arraste para reordenar"
                          onPointerDown={(e) => startDrag(e, t.id)}
                          onKeyDown={(e) => {
                            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                              e.preventDefault();
                              moveTopic(t.id, ti + (e.key === "ArrowUp" ? -1 : 1));
                            }
                          }}
                        >
                          <GripVertical />
                        </button>
                        <span className="mono gd-topic-n">{ti + 1}</span>
                        <Editable
                          className="gd-topic-title"
                          label={`Título do tópico ${ti + 1}`}
                          value={t.title}
                          onCommit={(text) => setTitle(t.id, text)}
                          focus={focusKey === `title:${t.id}`}
                          onFocused={clearFocus}
                          onKeyDown={titleKeys(t.id)}
                        />
                        {on && (
                          <div className="gd-actions">
                            <button type="button" className="gd-action" aria-label="Aprofundar" title="Aprofundar" onClick={() => void deepen(t.id)}>
                              <LayersPlus />
                            </button>
                            <button type="button" className="gd-action" aria-label="Pesquisar mais" title="Pesquisar mais" onClick={() => void search(t)}>
                              <Search />
                            </button>
                            <button type="button" className="gd-action" aria-label="Comentar" title="Comentar" onClick={() => comment(t.id)}>
                              <MessageSquarePlus />
                            </button>
                            <span className="confirm-at">
                              <button type="button" className="gd-action" aria-label="Apagar tópico" title="Apagar tópico" aria-expanded={confirming === t.id} onClick={() => setConfirming(confirming === t.id ? null : t.id)}>
                                <Trash2 />
                              </button>
                              {confirming === t.id && (
                                <ConfirmBox action="Apagar" onCancel={() => setConfirming(null)} onConfirm={() => cutTopic(t.id)}>
                                  {t.items.length ? `Apagar este tópico e ${t.items.length === 1 ? "o item" : `os ${t.items.length} itens`} dele?` : "Apagar este tópico?"}
                                </ConfirmBox>
                              )}
                            </span>
                          </div>
                        )}
                      </div>
                      {searches[t.id] && (
                        <p className={searches[t.id].busy ? "gd-busy in-topic" : "gd-note in-topic"} role="status">
                          {searches[t.id].text}
                        </p>
                      )}
                      {working?.id === t.id &&
                        (working.error ? (
                          <p className="gd-error in-topic" role="alert">
                            {working.error}
                          </p>
                        ) : (
                          <p className="gd-busy in-topic" role="status">
                            Aprofundando o tópico…
                          </p>
                        ))}
                      {t.items.map((item, ii) => (
                        <div key={item.id} className="gd-item" data-item={item.id}>
                          <Marker kind={item.kind} />
                          <Editable
                            className="gd-item-text"
                            label={`Item ${ii + 1} do tópico ${ti + 1}`}
                            value={item.text}
                            onCommit={(text) => setItemText(t.id, item.id, text)}
                            focus={focusKey === `item:${item.id}`}
                            onFocused={clearFocus}
                            onKeyDown={itemKeys(t.id, ii, item)}
                          />
                          {item.tag && <span className={`mono gd-tag ${item.tag.tone}`}>{item.tag.label}</span>}
                        </div>
                      ))}
                    </article>
                    </Fragment>
                  );
                })}
                {cutNotes(null)}
                <button type="button" className="gd-add" hidden={building} onClick={addTopic}>
                  <Plus />
                  Adicionar tópico
                </button>
              </>
            ) : (
              <SourcesTab topics={topics} base={base} onTopic={selectFromPanel} />
            )}
          </section>

          {tab === "topicos" && !building && (
            <TopicSide
              topics={topics}
              selected={selected}
              base={base}
              comments={comments}
              on={{ write: (id, text) => patchComment(id, { text }), send: (id) => void sendComment(id), apply: applyComment, remove: removeComment }}
            />
          )}
        </div>
      </main>
    </>
  );
}
