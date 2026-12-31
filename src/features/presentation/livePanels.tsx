import { useRef, useState, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "../../components/Button";
import { ConfirmBox } from "../../components/ConfirmBox";
import { Icon } from "./icons";
import { Background } from "./canvases";
import { LibraryIcon, libraryIcons } from "./cards";
import { applyOptions, backgroundTabs, backgrounds, type BackgroundId } from "./data";
import { barVars, newId, stepsOf, type BgRule, type Card, type Deck, type DeckChapter, type Layout, type Style } from "./deck";

/** Painéis da apresentação de verdade: o desenho é o do pen; o conteúdo é o deste vídeo. */

const Close = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" className="close" aria-label={label} title={label} onClick={onClick}><Icon name="x" size={14} /></button>
);

/* ---------- Biblioteca ---------- */

/** Desenhos do capítulo inteiro e cartões prontos para preencher. */
const chapterLayouts: { id: Layout; icon: string; title: string }[] = [
  { id: "mapa", icon: "share-2", title: "Mapa de nós" },
  { id: "centro", icon: "circle-gauge", title: "Título no centro" },
  { id: "fluxo", icon: "workflow", title: "Fluxo em linhas" },
  { id: "zigue", icon: "spline", title: "Acima e abaixo" },
];
const readyCards: { icon: string; title: string; make: () => Card }[] = [
  { icon: "history", title: "Linha do tempo", make: () => ({ id: newId(), kind: "linha", items: [{ a: "Antes", b: "o que aconteceu" }, { a: "Depois", b: "o que veio" }] }) },
  { icon: "scale", title: "Comparação (antes × depois)", make: () => ({ id: newId(), kind: "comparacao", left: { label: "Antes", items: ["Como era"] }, right: { label: "Depois", items: ["Como ficou"] } }) },
  { icon: "hash", title: "Número gigante", make: () => ({ id: newId(), kind: "numero", value: "0", label: "o que ele mede" }) },
  { icon: "list-checks", title: "Lista", make: () => ({ id: newId(), kind: "lista", head: "Lista", items: [{ a: "Primeiro item" }] }) },
  { icon: "arrow-right", title: "Passo a passo", make: () => ({ id: newId(), kind: "passos", items: [{ a: "Primeiro passo", b: "detalhe" }] }) },
  { icon: "quote", title: "Frase em destaque", make: () => ({ id: newId(), kind: "frase", text: "A frase" }) },
  { icon: "smartphone", title: "Mensagem de celular", make: () => ({ id: newId(), kind: "mensagem", who: "Quem mandou", label: "agora", text: "A mensagem" }) },
];

export type LibTab = "templates" | "icones";

export function LiveLibrary({ tab, setTab, chapter, onLayout, onAdd, onIcon }: {
  tab: LibTab; setTab: (t: LibTab) => void; chapter: DeckChapter; onLayout: (l: Layout) => void; onAdd: (c: Card) => void; onIcon: (name: string) => void;
}) {
  const [query, setQuery] = useState("");
  const plain = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const q = plain(query.trim());
  const has = (t: string) => plain(t).includes(q);
  const row = (key: string, icon: string, title: string, sub: string, on: boolean, act: () => void) => (
    <button key={key} type="button" className={on ? "ap-tpl on" : "ap-tpl"} aria-pressed={on} onClick={act}>
      <span className="mini"><Icon name={icon} size={16} /></span>
      <span className="text"><span className="t">{title}</span><span className="s">{sub}</span></span>
    </button>
  );
  return (
    <aside className="ap-panel ap-library" aria-label="Biblioteca">
      <div className="ap-seg nv" role="tablist">
        {([["templates", "Templates"], ["icones", "Ícones"]] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={id === tab} className={id === tab ? "on" : ""} onClick={() => (setTab(id), setQuery(""))}>{label}</button>
        ))}
      </div>
      <label className="ap-search">
        <Icon name="search" size={13} />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tab === "templates" ? "Buscar template" : "Buscar ícone"} aria-label="Buscar na biblioteca" />
      </label>
      {tab === "templates" ? (
        <div className="ap-tpl-list">
          {chapterLayouts.filter((l) => has(l.title)).map((l) => row(l.id, l.icon, l.title, l.id === chapter.layout ? "em uso neste capítulo" : "arruma o capítulo assim", l.id === chapter.layout, () => onLayout(l.id)))}
          {readyCards.filter((c) => has(c.title)).map((c) => row(c.title, c.icon, c.title, "põe no canvas", false, () => onAdd(c.make())))}
        </div>
      ) : (
        <div className="pv-iconlist">
          {libraryIcons.filter(([, words]) => has(words)).map(([name, words]) => (
            <button key={name} type="button" title={words} aria-label={words} onClick={() => onIcon(name)}><LibraryIcon name={name} size={20} /></button>
          ))}
        </div>
      )}
    </aside>
  );
}

/* ---------- Estilo ---------- */

export type SavedTheme = Style;
const THEMES = "libretto.presentationThemes";
const readThemes = (): SavedTheme[] => {
  try {
    return JSON.parse(localStorage.getItem(THEMES) ?? "[]") as SavedTheme[];
  } catch {
    return [];
  }
};
const same = (a: Style, b: Style) => a.bg === b.bg && a.card === b.card && a.accent === b.accent && a.font === b.font;

const optionLabels: { id: keyof Deck["opts"]; label: string }[] = [
  { id: "naoRepetir", label: "Não repetir o estilo dos últimos 5 vídeos" },
  { id: "variarLayout", label: "Variar o layout de cada capítulo" },
  { id: "variarFontes", label: "Variar fontes" },
];

export function LiveStyle({ deck, used, onStyle, onOption, onBars, onVariation }: {
  deck: Deck; /** Estilos dos últimos vídeos. */ used: Style[]; onStyle: (s: Style) => void; onOption: (id: keyof Deck["opts"]) => void; onBars: (b: Deck["bars"]) => void; onVariation: () => Promise<void>;
}) {
  const [themes, setThemes] = useState(readThemes);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const saved = themes.some((t) => same(t, deck.style));
  return (
    <aside className="ap-panel ap-style" aria-label="Estilo deste vídeo">
      <h2>Estilo deste vídeo</h2>
      <p className="lead">Cada vídeo sai com um visual próprio. O designer varia cores, fontes, cartões e layout.</p>
      <div className="ap-variations">
        {deck.styles.map((s) => {
          const on = s.id === deck.style.id || same(s, deck.style);
          const was = used.some((u) => u.bg === s.bg && u.accent === s.accent);
          return (
            <button key={s.id} type="button" className={["ap-variation", on && "on", !on && was && "used"].filter(Boolean).join(" ")} aria-pressed={on} onClick={() => onStyle(s)}>
              <span className="sample" style={{ background: s.bg }}><i style={{ background: s.card }} /><b style={{ background: s.accent }} /></span>
              <span className="text"><span className="t">{s.name}</span><span className="s">{on ? "este vídeo" : was ? "usado há pouco" : s.font}</span></span>
            </button>
          );
        })}
      </div>
      {optionLabels.map((o) => (
        <button key={o.id} type="button" className="ap-opt" role="switch" aria-checked={deck.opts[o.id]} onClick={() => onOption(o.id)}>
          <span className="t">{o.label}</span>
          <span className={deck.opts[o.id] ? "ap-switch on" : "ap-switch"}><i /></span>
        </button>
      ))}
      <div className="ap-themes">
        <div className="head"><span>Barras nesta apresentação</span></div>
        <div className="ap-seg nv">
          {([["ajustes", "Dos Ajustes"], ["app", "Tema do app"], ["conteudo", "Do conteúdo"]] as const).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={deck.bars === id} className={deck.bars === id ? "on" : ""} onClick={() => onBars(id)}>{label}</button>
          ))}
        </div>
        {deck.bars === "conteudo" && !barVars(deck.style) && <p className="lead">Este fundo deixaria as barras ilegíveis, então elas seguem o tema do app.</p>}
      </div>
      {themes.length > 0 && (
        <div className="ap-themes">
          <div className="head"><span>Meus temas salvos</span><span className="n">{themes.length}</span></div>
          <div className="row pv-wrap">
            {themes.map((t) => (
              <button key={t.id} type="button" className="ap-theme" title={`Aplicar o tema ${t.name}`} onClick={() => onStyle(t)}>
                <span className="sample" style={{ background: t.bg }}><b style={{ background: t.accent }} /></span>
                <span>{t.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="pv-wide">
      <Button
        size="head"
        icon={<Icon name={saved ? "check-check" : "bookmark-plus"} size={14} />}
        disabled={saved}
        onClick={() => {
          const next = [...themes, deck.style];
          localStorage.setItem(THEMES, JSON.stringify(next));
          setThemes(next);
        }}
      >
        {saved ? "Este estilo já está nos temas" : "Salvar este estilo como tema"}
      </Button>
      </div>
      <div className="pv-wide">
      <Button
        variant="primary"
        size="head"
        icon={<Icon name="shuffle" size={14} />}
        disabled={working}
        onClick={() => {
          setWorking(true);
          setError("");
          onVariation().catch((e) => setError(e instanceof Error ? e.message : String(e))).finally(() => setWorking(false));
        }}
      >
        {working ? "Gerando…" : "Gerar outra variação"}
      </Button>
      </div>
      {error && <p className="lead" role="alert">Não deu: {error}</p>}
    </aside>
  );
}

/* ---------- Fundo ---------- */

export function LiveBackground({ current, step, onApply, onImport, onAsk, onClose }: {
  current: BgRule; step: number; onApply: (rule: Omit<BgRule, "chapter" | "step">, where: "tudo" | "capitulo" | "etapa") => void;
  onImport: (f: File) => Promise<Omit<BgRule, "chapter" | "step">>; onAsk: (text: string) => Promise<Omit<BgRule, "chapter" | "step">>; onClose: () => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<(typeof backgroundTabs)[number]>("Biblioteca");
  const [where, setWhere] = useState<"tudo" | "capitulo" | "etapa">("tudo");
  const [ask, setAsk] = useState("");
  const [status, setStatus] = useState("");
  async function bring(make: () => Promise<Omit<BgRule, "chapter" | "step">>, wait: string) {
    setStatus(wait);
    try {
      onApply(await make(), where);
      setStatus("");
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e));
    }
  }
  const busy = status.endsWith("…");
  const list = backgrounds.filter((b) => b.id !== "video");
  return (
    <aside className="ap-panel ap-fundo" aria-label="Fundo">
      <div className="ap-phead">
        <Icon name="wallpaper" size={15} />
        <span className="t">Fundo</span>
        <Close label="Fechar o painel Fundo" onClick={onClose} />
      </div>
      <div className="ap-group">
        <span className="label">Aplicar em</span>
        <div className="ap-seg warm small">
          {(["tudo", "capitulo", "etapa"] as const).map((id, i) => (
            <button key={id} type="button" aria-pressed={id === where} className={id === where ? "on" : ""} onClick={() => setWhere(id)}>{id === "etapa" ? `Da etapa ${step}` : applyOptions[i]}</button>
          ))}
        </div>
      </div>
      <div className="ap-seg warm" role="tablist">
        {backgroundTabs.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={t === tab} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>
      {tab === "Biblioteca" && (
        <div className="pv-bgs">
          {list.map((b) => {
            const on = current.bg === b.id;
            return (
              <button key={b.id} type="button" className={on ? "ap-bgitem on" : "ap-bgitem"} aria-pressed={on} onClick={() => onApply({ bg: b.id as BackgroundId }, where)}>
                <span className="thumb">{b.id === "padrao" ? <span className="pv-bg-plain" /> : <Background id={b.id} />}</span>
                <span className="cap"><span className="t">{b.label}</span></span>
              </button>
            );
          })}
        </div>
      )}
      {tab === "Importar" && (
        <>
          <input ref={file} type="file" accept=".glsl,.frag,video/*,image/*" hidden onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void bring(() => onImport(f), "Importando…");
          }} />
          <button type="button" className="ap-import" disabled={busy} onClick={() => file.current?.click()}>
            <Icon name="upload" size={14} />
            {current.name ? `Em uso: ${current.name}` : "Importar shader (.glsl), vídeo ou imagem"}
          </button>
        </>
      )}
      {tab === "Pedir ao designer" && (
        <form className="ap-ask warm" onSubmit={(e) => {
          e.preventDefault();
          if (ask.trim() && !busy) void bring(() => onAsk(ask.trim()), "Desenhando o fundo…");
        }}>
          <Icon name="sparkles" size={13} />
          <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Ex.: ASCII que se desfaz devagar" aria-label="Pedir um fundo ao designer" />
          <button type="submit" aria-label="Pedir" disabled={!ask.trim() || busy}><Icon name="arrow-up" size={13} /></button>
        </form>
      )}
      {status && <p className="pv-status" role="status">{status}</p>}
    </aside>
  );
}

/* ---------- Designer ---------- */

export type Talk = { you: string; reply?: string; error?: string; /** Capítulos que mudaram (vazio: só o estilo). */ changed?: string[]; style?: boolean };

export function LiveDesigner({ context, talk, ideas, draft, setDraft, onSend, onCancel, onClose }: {
  context: ReactNode; talk: Talk | null; ideas: string[]; draft: string; setDraft: (t: string) => void; onSend: (text: string, again?: boolean) => void; onCancel: () => void; onClose: () => void;
}) {
  const working = !!talk && !talk.reply && !talk.error;
  return (
    <aside className="ap-panel ap-designer" aria-label="Designer">
      <div className="ap-phead">
        <Icon name="sparkles" size={15} />
        <span className="t">Designer</span>
        <Close label="Fechar o painel Designer" onClick={onClose} />
      </div>
      <div className="ctx"><Icon name="quote" size={13} /><span>{context}</span></div>
      {talk && <div className="you"><span className="who">Você</span><p>{talk.you}</p></div>}
      {talk && (
        <div className="reply" role="status">
          <span className="who">Designer</span>
          <p>{working ? "Desenhando…" : (talk.reply ?? `Não deu: ${talk.error}`)}</p>
          <div className="actions">
            {working ? (
              <Button size="chip" onClick={onCancel}>Cancelar</Button>
            ) : (
              <Button size="chip" onClick={() => onSend(talk.you, true)}>{talk.error ? "Tentar de novo" : "Tentar outra"}</Button>
            )}
          </div>
        </div>
      )}
      {ideas.length > 0 && !working && (
        <div className="sugg">
          <span className="label">Cenas para esta apresentação</span>
          {ideas.map((s) => (
            <button key={s} type="button" onClick={() => setDraft(`Cria esta cena animada: ${s}`)}><Icon name="clapperboard" size={13} /><span>{s}</span></button>
          ))}
        </div>
      )}
      <span className="spacer" />
      <form className="field" onSubmit={(e) => {
        e.preventDefault();
        if (draft.trim() && !working) onSend(draft.trim());
      }}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Uma mudança ou uma cena animada…" aria-label="Pedir ao designer" autoFocus />
        <button type="submit" aria-label="Enviar" disabled={!draft.trim() || working}><Icon name="arrow-up" size={13} /></button>
      </form>
    </aside>
  );
}

/* ---------- Lista de capítulos (abre no nome do capítulo) ---------- */

export function ChapterMenu({ deck, current, onGo, onMove, onRemove, onAdd }: {
  deck: Deck; current: number; onGo: (i: number) => void; onMove: (i: number, by: 1 | -1) => void; onRemove: (i: number) => void; onAdd: () => void;
}) {
  const [asking, setAsking] = useState<string | null>(null);
  const doomed = deck.chapters.findIndex((c) => c.id === asking);
  return (
    <div className="pv-menu" role="menu" aria-label="Capítulos">
      <div className="list">
      {deck.chapters.map((c, i) => (
        <div key={c.id} className={i === current ? "row on" : "row"}>
          <button type="button" className="go" role="menuitem" onClick={() => onGo(i)}>
            <span className="mono">{i + 1}</span><span className="t">{c.title}</span><span className="mono n">{stepsOf(c).length}</span>
          </button>
          <button type="button" aria-label={`Subir ${c.title}`} title="Subir" disabled={i === 0} onClick={() => onMove(i, -1)}><Icon name="arrow-up" size={13} /></button>
          <button type="button" aria-label={`Descer ${c.title}`} title="Descer" disabled={i === deck.chapters.length - 1} onClick={() => onMove(i, 1)}><span className="flip"><Icon name="arrow-up" size={13} /></span></button>
          <button type="button" aria-label={`Apagar ${c.title}`} title="Apagar o capítulo" disabled={deck.chapters.length === 1} onClick={() => setAsking(asking === c.id ? null : c.id)}><Trash2 size={13} /></button>
        </div>
      ))}
      <button type="button" className="new" role="menuitem" onClick={onAdd}>+ Novo capítulo</button>
      </div>
      {doomed >= 0 && <ConfirmBox action="Apagar" onCancel={() => setAsking(null)} onConfirm={() => (setAsking(null), onRemove(doomed))}>{`Apagar “${deck.chapters[doomed].title}” da apresentação?`}</ConfirmBox>}
    </div>
  );
}
