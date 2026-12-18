import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  AppWindow, ChartNoAxesColumn, CircleDashed, CornerDownRight, Dot, GripVertical, LayersPlus, MessageSquarePlus, Plus,
  RectangleHorizontal, Redo2, Scissors, Search, TriangleAlert, Undo2, UserRound,
} from "lucide-react";
import type { ScreenProps } from "../../app/route";
import { Button } from "../../components/Button";
import { Pill } from "../../components/Pill";
import { Loading } from "../../components/Loading";
import { openPresentation } from "../../lib/window";
import {
  intro, legend, seedComment, seedSuggestion, seedTopics, sourceCount, type Item, type ItemKind, type Topic,
} from "./data";
import { loadProject, patchProject } from "../../lib/projectDoc";
import { generateTopics, reviseTopic } from "./api";
import "./topics.css";

type Tab = "topicos" | "fontes";

type Comment = { id: string; topicId: string; text: string; reply?: string; moveItemId?: string };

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
      spellCheck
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

export default function Topics(props: ScreenProps) {
  const [tab, setTab] = useState<Tab>(() => (props.ver.includes("fontes") ? "fontes" : "topicos"));
  const [topics, setTopicsState] = useState<Topic[]>(seedTopics);
  const [past, setPast] = useState<Topic[][]>([]);
  const [future, setFuture] = useState<Topic[][]>([]);
  const [selected, setSelected] = useState("t3");
  const [comments, setComments] = useState<Comment[]>([{ id: "c1", ...seedComment }]);
  const [suggestion, setSuggestion] = useState(true);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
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
      setSuggestion(false);
      const stored = p.topics as Topic[] | undefined;
      setTopicsState(stored ?? []);
      setSelected(stored?.[0]?.id ?? "");
      if (stored) return;
      setStatus("Montando os tópicos…");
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

  useEffect(() => {
    if (real && topics.length && topics !== seedTopics) void patchProject(props.project.id, { topics });
  }, [topics, real]);

  /** "Aprofundar" e comentários: a IA reescreve o tópico (dá para desfazer). */
  async function revise(id: string, request: string) {
    const topic = topics.find((t) => t.id === id);
    if (!topic) return;
    setStatus("Reescrevendo o tópico…");
    try {
      const next = await reviseTopic(topic, request);
      setTopicsState((list) => {
        setPast((p) => [...p, list]);
        return list.map((t) => (t.id === id ? next : t));
      });
      setStatus(null);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e));
    }
  }

  /** Toda mudança nos tópicos passa por aqui, para desfazer e refazer. */
  function commit(next: Topic[]) {
    setPast((p) => [...p, topics]);
    setFuture([]);
    setTopicsState(next);
  }

  function undo() {
    if (!past.length) return;
    setFuture((f) => [topics, ...f]);
    setTopicsState(past[past.length - 1]);
    setPast((p) => p.slice(0, -1));
  }

  function redo() {
    if (!future.length) return;
    setPast((p) => [...p, topics]);
    setTopicsState(future[0]);
    setFuture((f) => f.slice(1));
  }

  const mapTopic = (id: string, fn: (t: Topic) => Topic) => topics.map((t) => (t.id === id ? fn(t) : t));
  const numberOf = (id: string) => topics.findIndex((t) => t.id === id) + 1;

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

  function cutTopic(id: string) {
    const idx = topics.findIndex((t) => t.id === id);
    const next = topics.filter((t) => t.id !== id);
    commit(next);
    setSelected(next[Math.min(idx, next.length - 1)]?.id ?? "");
  }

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

  function comment(topicId: string) {
    const c: Comment = { id: newId("c"), topicId, text: "" };
    setComments((cs) => [c, ...cs]);
    setFocusKey(`comment:${c.id}`);
  }

  function applyComment(c: Comment) {
    if (c.moveItemId) {
      commit(
        mapTopic(c.topicId, (t) => {
          const item = t.items.find((i) => i.id === c.moveItemId);
          return item ? { ...t, items: [item, ...t.items.filter((i) => i !== item)] } : t;
        }),
      );
    }
    setComments((cs) => cs.filter((x) => x.id !== c.id));
  }

  function includeSuggestion() {
    commit(mapTopic(seedSuggestion.topicId, (t) => ({ ...t, items: [...t.items, { id: newId("i"), ...seedSuggestion.item }] })));
    setSuggestion(false);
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

  function onDrop(targetId: string, after: boolean) {
    if (!dragId || dragId === targetId) return;
    const without = topics.filter((t) => t.id !== dragId);
    const moving = topics.find((t) => t.id === dragId)!;
    const at = without.findIndex((t) => t.id === targetId) + (after ? 1 : 0);
    without.splice(at, 0, moving);
    commit(without);
    setDragId(null);
  }

  /* Guia Fontes: os itens com fonte, agrupados pela etiqueta. */
  const sourceRows = topics
    .flatMap((t) => t.items.filter((i) => i.tag?.tone === "fonte").map((i) => ({ topicId: t.id, item: i })))
    .sort((a, b) => a.item.tag!.label.localeCompare(b.item.tag!.label, "pt-BR", { numeric: true }));

  return (
    <>
      {props.panelOpen && (
        <aside className="panel gd-panel" aria-label="Painel do projeto">
          <div className="gd-project">
            <p className="gd-project-title">{props.project.title}</p>
            <div className="gd-project-meta">
              <RectangleHorizontal />
              <span>Guia em tópicos  ·  com apresentação</span>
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
          <span className="spacer" />
          <span className="gd-duration">
            {topics.length} tópicos · {itemCount} itens · {real ? new Set(topics.flatMap((t) => t.items.flatMap((i) => (i.tag ? [i.tag.label] : [])))).size : sourceCount} fontes
          </span>
          <div className="gd-history">
            <IconBtn label="Desfazer" onClick={undo} disabled={!past.length}>
              <Undo2 />
            </IconBtn>
            <IconBtn label="Refazer" onClick={redo} disabled={!future.length}>
              <Redo2 />
            </IconBtn>
          </div>
          <Button
            variant="primary"
            size="md"
            className="gd-present"
            iconEnd={<AppWindow />}
            onClick={() => openPresentation(props.theme)}
          >
            Gerar apresentação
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
                {status === "Montando os tópicos…" && <Loading title="Montando os tópicos">Os tópicos saem do briefing e dos achados da pesquisa.</Loading>}
                {status === "Reescrevendo o tópico…" && <Loading title="Reescrevendo o tópico">O tópico muda aqui; dá para desfazer.</Loading>}
                {topics.map((t, ti) => {
                  const on = t.id === selected;
                  return (
                    <article
                      key={t.id}
                      ref={(el) => {
                        if (el) topicRefs.current.set(t.id, el);
                        else topicRefs.current.delete(t.id);
                      }}
                      className={`gd-topic${on ? " on" : ""}${dragId === t.id ? " dragging" : ""}`}
                      onClick={() => setSelected(t.id)}
                      onFocus={() => setSelected(t.id)}
                      onDragOver={(e) => {
                        if (dragId) e.preventDefault();
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const r = e.currentTarget.getBoundingClientRect();
                        onDrop(t.id, e.clientY > r.top + r.height / 2);
                      }}
                    >
                      <div className="gd-topic-head">
                        <button
                          type="button"
                          className="gd-grip"
                          draggable
                          aria-label={`Reordenar tópico ${ti + 1} (setas para cima e para baixo)`}
                          title="Arraste para reordenar"
                          onDragStart={(e) => {
                            setDragId(t.id);
                            e.dataTransfer.effectAllowed = "move";
                            const el = topicRefs.current.get(t.id);
                            if (el) e.dataTransfer.setDragImage(el, 20, 20);
                          }}
                          onDragEnd={() => setDragId(null)}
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
                            <button type="button" className="gd-action" aria-label="Aprofundar" title="Aprofundar" onClick={() => void revise(t.id, "Aprofunde com mais um ou dois lembretes.")}>
                              <LayersPlus />
                            </button>
                            <button type="button" className="gd-action" aria-label="Pesquisar mais" title="Pesquisar mais" onClick={() => props.go({ area: "projeto", step: "pesquisa" })}>
                              <Search />
                            </button>
                            <button type="button" className="gd-action" aria-label="Comentar" title="Comentar" onClick={() => comment(t.id)}>
                              <MessageSquarePlus />
                            </button>
                            <button type="button" className="gd-action" aria-label="Cortar" title="Cortar" onClick={() => cutTopic(t.id)}>
                              <Scissors />
                            </button>
                          </div>
                        )}
                      </div>
                      {t.items.map((item, ii) => (
                        <div key={item.id} className="gd-item">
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
                  );
                })}
                <button type="button" className="gd-add" onClick={addTopic}>
                  <Plus />
                  Adicionar tópico
                </button>
              </>
            ) : (
              <div className="gd-sources">
                {sourceRows.map(({ topicId, item }) => (
                  <div key={item.id} className="gd-item gd-source">
                    <span className="mono gd-tag fonte">{item.tag!.label}</span>
                    <span className="gd-item-text">{item.text}</span>
                    <button type="button" className="gd-where" onClick={() => selectFromPanel(topicId)}>
                      no tópico {numberOf(topicId)}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <aside className="gd-margin" aria-label="Comentários e avisos">
            {comments
              .filter((c) => numberOf(c.topicId) > 0)
              .map((c) => (
                <div key={c.id} className="gd-card">
                  <div className="gd-author">
                    <UserRound />
                    <span className="gd-name">Você</span>
                    <span className="gd-where-label">no tópico {numberOf(c.topicId)}</span>
                  </div>
                  <Editable
                    className="gd-card-text"
                    label="Comentário"
                    value={c.text}
                    onCommit={(text) => {
                      setComments((cs) => (text ? cs.map((x) => (x.id === c.id ? { ...x, text } : x)) : cs.filter((x) => x.id !== c.id)));
                      if (real && text) void revise(c.topicId, text);
                    }}
                    focus={focusKey === `comment:${c.id}`}
                    onFocused={clearFocus}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") e.currentTarget.blur();
                    }}
                  />
                  {c.reply && (
                    <>
                      <div className="gd-reply">
                        <CornerDownRight />
                        <span>{c.reply}</span>
                      </div>
                      <div className="gd-card-actions">
                        <Button variant="primary" size="sm" className="gd-small" onClick={() => applyComment(c)}>
                          Aplicar
                        </Button>
                        <Button size="sm" className="gd-small" onClick={() => setComments((cs) => cs.filter((x) => x.id !== c.id))}>
                          Ignorar
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              ))}

            {suggestion && numberOf(seedSuggestion.topicId) > 0 && (
              <div className="gd-card">
                <div className="gd-author caution">
                  <TriangleAlert />
                  <span className="gd-name">{seedSuggestion.title}</span>
                </div>
                <p className="gd-card-text">{seedSuggestion.text}</p>
                <div className="gd-card-actions">
                  <Button variant="primary" size="sm" className="gd-small" onClick={includeSuggestion}>
                    Incluir
                  </Button>
                  <Button size="sm" className="gd-small" onClick={() => setSuggestion(false)}>
                    Deixar de fora
                  </Button>
                </div>
              </div>
            )}

            <span className="spacer" />

            <div className="gd-legend" aria-label="Legenda">
              {legend.map((l) => (
                <div key={l.kind} className="gd-legend-row">
                  {l.kind === "dado" ? <ChartNoAxesColumn className="evidence" /> : l.kind === "voce" ? <UserRound /> : <GripVertical />}
                  <span>{l.text}</span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
