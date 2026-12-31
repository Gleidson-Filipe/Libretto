import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, LibraryBig, Trash2 } from "lucide-react";
import type { SavedBg } from "../../lib/presentations";
import { Button } from "../../components/Button";
import { ConfirmBox } from "../../components/ConfirmBox";
import { useCarry, type Spot } from "./carry";
import { AskField } from "./AskField";
import type { Mark } from "./marks";
import { leftText, readWork, usualTimes, type Work } from "./progress";
import { Icon } from "./icons";
import { Background } from "./canvases";
import { IconFinder } from "./icones";
import { brandOf } from "./brands";
import { mockThemes } from "./mockups";
import { Themed } from "./Themed";
import { isPage, Sketch, type Drawn, type ReadyKind } from "./Sketch";
import { shaderOf } from "./shaders";
import { shaderShot, type Motion } from "./ShaderBg";
import { BgShelf, useSavedBgs } from "./BgShelf";
import { backgroundTabs, backgrounds, type BackgroundId } from "./data";
import { barsOf, barVars, type Bars, newId, ruleFor, stepsOf, type BgRule, type Where, type Card, type Deck, type DeckChapter, type Layout, type Style } from "./deck";

/** Painéis da apresentação de verdade: o desenho é o do pen; o conteúdo é o deste vídeo. */

const Close = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" className="close" aria-label={label} title={label} onClick={onClick}><Icon name="x" size={14} /></button>
);

/* ---------- Biblioteca ---------- */

/** Desenhos do capítulo inteiro e cartões prontos para preencher. */
const chapterLayouts: { id: Layout; title: string }[] = [
  { id: "secoes", title: "Fluxo com seções" },
  { id: "mapa", title: "Mapa de nós" },
  { id: "centro", title: "Título no centro" },
  { id: "fluxo", title: "Fluxo em linhas" },
  { id: "zigue", title: "Acima e abaixo" },
];
type Ready = { kind: ReadyKind; title: string; make: () => Omit<Card, "id" | "kind"> };
const readyCards: Ready[] = [
  { kind: "frase", title: "Frase em destaque", make: () => ({ text: "A frase" }) },
  { kind: "numero", title: "Número gigante", make: () => ({ value: "0", label: "o que ele mede" }) },
  { kind: "comparacao", title: "Comparação", make: () => ({ left: { label: "Antes", items: ["Como era"] }, right: { label: "Depois", items: ["Como ficou"] } }) },
  { kind: "citacao", title: "Citação", make: () => ({ text: "O que a pessoa disse", who: "Quem disse" }) },
  { kind: "lista", title: "Lista", make: () => ({ head: "Lista", items: [{ a: "Primeiro item" }] }) },
  { kind: "passos", title: "Passo a passo", make: () => ({ items: [{ a: "Primeiro passo", b: "detalhe" }] }) },
  { kind: "linha", title: "Linha do tempo", make: () => ({ items: [{ a: "Antes", b: "o que aconteceu" }, { a: "Depois", b: "o que veio" }] }) },
  { kind: "mensagem", title: "Mensagem de celular", make: () => ({ who: "Quem mandou", label: "agora", text: "A mensagem" }) },
  { kind: "secao", title: "Seção", make: () => ({ w: 700, h: 320, look: { color: "destaque" } }) },
];

export type LibTab = "templates" | "icones" | "mockups";

export function LiveLibrary({ tab, setTab, chapter, onLayout, onAdd, onClose }: {
  tab: LibTab; setTab: (t: LibTab) => void; chapter: DeckChapter; onLayout: (l: Layout) => void; /** `at` = onde foi solto; sem ele, foi um clique. */ onAdd: (c: Card, at?: Spot) => void; onClose: () => void;
}) {
  const carry = useCarry();
  const tile = (what: Drawn, title: string, on: boolean | undefined, act: (at?: Spot) => void) => (
    <button key={what} type="button" className={on ? "ap-bgitem on" : "ap-bgitem"} aria-pressed={on} title="Clique ou arraste para o canvas" {...carry(act)}>
      <span className="thumb"><Sketch of={what} /></span>
      <span className="cap"><span className="t">{title}</span></span>
    </button>
  );
  const ready = (c: Ready) => tile(c.kind, c.title, undefined, (at) => onAdd({ id: newId(), kind: c.kind, ...c.make() }, at));
  return (
    <aside className="ap-panel ap-library" aria-label="Biblioteca">
      <div className="ap-phead">
        <LibraryBig size={15} />
        <span className="t">Biblioteca</span>
        <Close label="Fechar a Biblioteca" onClick={onClose} />
      </div>
      <div className="ap-seg warm" role="tablist">
        {([["icones", "Ícones"], ["templates", "Templates"], ["mockups", "Mockups"]] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={id === tab} className={id === tab ? "on" : ""} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      <p className="lead">Clique ou arraste para o canvas.</p>
      {tab === "mockups" ? (
        <Themed key="mockups" themes={mockThemes} what="mockup" cells={(items) => [true, false].map((tall) => {
          const list = items.filter((m) => isPage(m.of) === tall);
          return list.length > 0 && <div key={String(tall)} className={tall ? "pv-bgs tall" : "pv-bgs two"}>{list.map((m) => tile(m.of, m.title, undefined, (at) => onAdd({ id: newId(), ...m.make() }, at)))}</div>;
        })} />
      ) : tab === "templates" ? (
        <>
          <div className="ap-group">
            <span className="label">Arrumar este capítulo</span>
            <div className="pv-bgs wide">{chapterLayouts.map((l) => tile(l.id, l.title, l.id === chapter.layout, () => onLayout(l.id)))}</div>
          </div>
          <div className="ap-group">
            <span className="label">Pôr um cartão</span>
            <div className="pv-bgs wide">{readyCards.map(ready)}</div>
          </div>
        </>
      ) : (
          <IconFinder props={(icon) => carry((at) => onAdd({ id: newId(), kind: "icone", icon, text: brandOf(icon)?.name, w: 96, with: true }, at))} />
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

export function LiveStyle({ deck, used, onStyle, onBars, onVariation }: {
  deck: Deck; /** Estilos dos últimos vídeos. */ used: Style[]; onStyle: (s: Style) => void; onBars: (b: Bars) => void; onVariation: () => Promise<void>;
}) {
  const [themes, setThemes] = useState(readThemes);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const saved = themes.some((t) => same(t, deck.style));
  return (
    <aside className="ap-panel ap-style" aria-label="Estilo da apresentação">
      <h2>Estilo da apresentação</h2>
      <p className="lead">Cada apresentação sai com um visual próprio. O designer varia cores, fontes, cartões e layout.</p>
      <div className="ap-variations">
        {deck.styles.map((s) => {
          const on = s.id === deck.style.id || same(s, deck.style);
          const was = used.some((u) => u.bg === s.bg && u.accent === s.accent);
          return (
            <button key={s.id} type="button" className={["ap-variation", on && "on", !on && was && "used"].filter(Boolean).join(" ")} aria-pressed={on} onClick={() => onStyle(s)}>
              <span className="sample" style={{ background: s.bg }}><i style={{ background: s.card }} /><b style={{ background: s.accent }} /></span>
              <span className="text"><span className="t">{s.name}</span><span className="s">{on ? "esta apresentação" : was ? "usado há pouco" : s.font}</span></span>
            </button>
          );
        })}
      </div>
      <div className="ap-themes">
        <div className="head"><span>Barras nesta apresentação</span></div>
        <div className="ap-seg nv">
          {([["app", "Tema do app"], ["conteudo", "Do conteúdo"]] as const).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={barsOf(deck) === id} className={barsOf(deck) === id ? "on" : ""} onClick={() => onBars(id)}>{label}</button>
          ))}
        </div>
        {barsOf(deck) === "conteudo" && !barVars(deck.style) && <p className="lead">Este fundo deixaria as barras ilegíveis, então elas seguem o tema do app.</p>}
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

const motions: { id: Motion; label: string }[] = [{ id: "parado", label: "Parado" }, { id: "lento", label: "Lento" }, { id: "etapas", label: "Segue os cartões" }];

/** Miniatura: um quadro do próprio fundo. */
function Shot({ id, tint, style }: { id: BackgroundId; tint?: boolean; style: Style }) {
  const code = shaderOf({ bg: id, tint }, style)?.code;
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => code && setUrl(shaderShot(code)));
    return () => clearTimeout(t);
  }, [code]);
  return url ? <img className="ap-bg ap-imported" src={url} alt="" /> : <Background id={id} />;
}

type Bg = Omit<BgRule, "chapter" | "step">;
const bgOf = ({ name, code, media, mkind }: SavedBg): Bg => ({ bg: "video", name, code, media, mkind });
export function LiveBackground({ deck, at, step, onGo, onApply, onTry, onPatch, onImport, onPaste, onAsk, onClose }: {
  /** Fundo sob o mouse; nulo = nenhum. */ onTry: (r: BgRule | null) => void; /** Muda o fundo que está em uso, sem trocar onde ele vale. */ onPatch: (p: Pick<BgRule, "motion" | "tint">, where: Where) => void; deck: Deck; at: number; step: number; onGo: (ch: number, step: number) => void;
  onApply: (rule: Bg, where: Where) => void;
  onImport: (f: File) => Promise<Bg>; onPaste: (text: string) => Promise<Bg>; onAsk: (text: string) => Promise<Bg>; onClose: () => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<(typeof backgroundTabs)[number]>("Biblioteca");
  const here = deck.chapters[at].id;
  const [choosing, setChoosing] = useState(false);
  const [marked, setMarked] = useState<string[]>([]);
  const picks = marked.filter((m) => deck.chapters.some((c) => c.id === m));
  const where: Where = choosing ? picks : "tudo";
  // O painel mostra o fundo do capítulo aberto; se ele não foi marcado, o do primeiro marcado.
  const current = choosing && picks.length && !picks.includes(here) ? ruleFor(deck.bgs, picks[0]) : ruleFor(deck.bgs, here, step);
  const style = deck.style;
  const none = choosing && !picks.length;
  const shelf = useSavedBgs(deck);
  const [ask, setAsk] = useState("");
  const [paste, setPaste] = useState("");
  const [status, setStatus] = useState("");
  async function bring(make: () => Promise<Bg>, wait: string) {
    setStatus(wait);
    try {
      const made = await make();
      onApply({ ...made, motion: current.motion }, where);
      shelf.add({ ...made, name: made.name ?? "Sem nome" });
      setTab("Biblioteca");
      setStatus("");
      return true;
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e));
    }
  }
  const busy = status.endsWith("…");
  const over = useRef("");
  const leave = useRef(onTry);
  leave.current = onTry;
  useEffect(() => () => {
    over.current = "";
    leave.current(null);
  }, [tab]);
  // Só com o mouse em movimento: a lista que aparece debaixo do ponteiro parado (depois de importar) não abre prévia.
  const look = (key: string, r: BgRule | null) => {
    if (over.current === key) return;
    over.current = key;
    onTry(r);
  };
  const motion = current.motion ?? "lento";
  const moves = current.mkind ? current.mkind === "video" : current.bg !== "padrao";
  const library = current.bg !== "padrao" && current.bg !== "video";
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
          {[false, true].map((some) => (
            <button key={String(some)} type="button" aria-pressed={some === choosing} className={some === choosing ? "on" : ""} onClick={() => {
              setChoosing(some);
              if (some && !picks.length) setMarked([here]);
            }}>{some ? "Escolher capítulos" : "Todos os capítulos"}</button>
          ))}
        </div>
        {choosing && (
          <div className="pv-picker" role="group" aria-label="Capítulos que recebem o fundo">
            {deck.chapters.map((c, i) => {
              const on = picks.includes(c.id);
              return (
                <button key={c.id} type="button" role="checkbox" aria-checked={on} className={on ? "on" : ""} title={c.title} onClick={() => {
                  setMarked(on ? picks.filter((p) => p !== c.id) : [...picks, c.id]);
                  if (!on && i !== at) onGo(i, 1);
                }}>
                  <span className="mark" aria-hidden="true">{on && <Check />}</span>
                  <span className="t">{c.title}</span>
                  {i === at && <span className="n">na tela</span>}
                </button>
              );
            })}
          </div>
        )}
        {none && <span className="pv-status">Marque os capítulos que vão receber o fundo.</span>}
      </div>
      <div className="ap-seg warm" role="tablist">
        {backgroundTabs.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={t === tab} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>
      {tab === "Biblioteca" && <BgShelf shelf={shelf} using={current} off={none} onTry={(s) => look(s?.id ?? "", s && { ...bgOf(s), motion: current.motion })} onUse={(s) => onApply({ ...bgOf(s), motion: current.motion }, where)} />}
      {tab === "Biblioteca" && (
        <div className="ap-group">
        {shelf.list.length > 0 && <span className="label">Do app</span>}
        <div className="pv-bgs" onPointerLeave={() => look("", null)}>
          {list.map((b) => {
            const on = current.bg === b.id;
            return (
              <button key={b.id} type="button" disabled={none} className={on ? "ap-bgitem on" : "ap-bgitem"} aria-pressed={on} onPointerMove={() => look(b.id, { bg: b.id, motion: current.motion, tint: current.tint })} onClick={() => onApply({ bg: b.id, motion: current.motion, tint: current.tint }, where)}>
                <span className="thumb">{b.id === "padrao" ? <span className="pv-bg-plain" /> : <Shot id={b.id} tint={current.tint} style={style} />}</span>
                <span className="cap"><span className="t">{b.label}</span></span>
              </button>
            );
          })}
        </div>
        </div>
      )}
      {tab === "Importar" && (
        <>
          <input ref={file} type="file" accept=".glsl,.frag,.tsx,.jsx,.ts,.js,.txt,video/*,image/*" hidden onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void bring(() => onImport(f), "Importando…");
          }} />
          <button type="button" className="ap-import" disabled={busy || none} onClick={() => file.current?.click()}>
            <Icon name="upload" size={14} />
            Escolher arquivo: shader, vídeo ou imagem
          </button>
          <form className="pv-code" onSubmit={(e) => {
            e.preventDefault();
            if (paste.trim() && !busy && !none) void bring(() => onPaste(paste), "Abrindo o shader…").then((went) => went && setPaste(""));
          }}>
            <label className="label" htmlFor="pv-code">Ou cole o código do shader</label>
            <textarea id="pv-code" value={paste} onChange={(e) => setPaste(e.target.value)} spellCheck={false} placeholder="De um .glsl, do Shadertoy ou o componente inteiro, como os do 21st.dev" />
            <Button size="head" type="submit" disabled={!paste.trim() || busy || none}>Usar este shader</Button>
          </form>
        </>
      )}
      {tab === "Pedir ao designer" && (
        <AskField value={ask} onChange={setAsk} onSend={() => void bring(() => onAsk(ask.trim()), "Desenhando o fundo…")} off={!!busy || none} placeholder="Ex.: ASCII que se desfaz devagar" label="Pedir um fundo ao designer" />
      )}
      {status && <p className="pv-status" role="status">{status}</p>}
      {tab === "Biblioteca" && library && (
        <div className="ap-group">
          <span className="label">Cores</span>
          <div className="ap-seg warm small">
            {([[undefined, "Do fundo"], [true, "Da apresentação"]] as const).map(([tint, label]) => (
              <button key={label} type="button" aria-pressed={current.tint === tint} className={current.tint === tint ? "on" : ""} onClick={() => onPatch({ tint }, where)}>{label}</button>
            ))}
          </div>
        </div>
      )}
      {tab === "Biblioteca" && moves && (
        <div className="ap-group">
          <span className="label">Movimento</span>
          <div className="ap-seg warm small">
            {motions.map((m) => (
              <button key={m.id} type="button" aria-pressed={m.id === motion} className={m.id === motion ? "on" : ""} onClick={() => onPatch({ motion: m.id }, where)}>{m.id === "lento" && current.mkind ? "Tocando" : m.label}</button>
            ))}
          </div>
          {motion === "etapas" && <span className="pv-status">Anda um trecho a cada cartão que aparece e para até o próximo.</span>}
        </div>
      )}
    </aside>
  );
}

/* ---------- Designer ---------- */

export type Talk = { you: string; /** Em que parte o pedido está. */ work?: Work; /** O pedido é de cena. */ animated?: boolean; reply?: string; error?: string; /** Capítulos que mudaram (vazio: só o estilo). */ changed?: string[]; style?: boolean; /** O pedido veio de uma marca na cena. */ mark?: Mark };

const doing: Record<Work["stage"], string> = { ler: "Lendo o pedido", pensar: "Planejando a cena", desenhar: "Desenhando a cena", corrigir: "Conferindo os quadros da cena" };

/** Uma barra só, a parte em que está e quanto falta. */
function WorkBar({ work, animated }: { work: Work; animated: boolean }) {
  const [, tick] = useState(0);
  const usual = useRef(usualTimes(work.quick));
  const top = useRef(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const { done, left, late } = readWork(work, animated, usual.current);
  top.current = Math.max(top.current, done); // nunca anda para trás
  const pct = Math.round(top.current * 1000) / 10;
  return (
    <div className="pv-work">
      <span className="bar" role="progressbar" aria-label="Pedido ao designer" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}><i style={{ width: `${pct}%` }} /></span>
      <p>{doing[work.stage]}{work.scene ? ` “${work.scene}”` : ""}{work.n > 1 ? ` (${work.i} de ${work.n})` : ""}…</p>
      <span className="left">{late ? "Está demorando mais que o normal, mas ainda sem erro." : `${leftText(left)[0].toUpperCase()}${leftText(left).slice(1)}. Dá para seguir editando.`}</span>
    </div>
  );
}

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
          {working ? talk.work && <WorkBar work={talk.work} animated={!!talk.animated} /> : <p>{talk.reply ?? `Não deu: ${talk.error}`}</p>}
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
      <AskField value={draft} onChange={setDraft} onSend={() => onSend(draft.trim())} off={working} placeholder="Uma mudança, um cenário, uma animação…" label="Pedir ao designer" autoFocus />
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
