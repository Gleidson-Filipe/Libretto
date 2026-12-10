import { useRef, useState } from "react";
import { Icon } from "./icons";
import { Background } from "./canvases";
import {
  applyOptions, backgroundTabs, backgrounds, designer, libraryTabs, motionOptions, savedThemes, styleOptions, styles,
  templates, type BackgroundId, type LibraryTab, type StyleId,
} from "./data";

/*
 * Painéis laterais da janela. Cores e textos como no pen; cada painel segue o
 * estilo do vídeo em que foi desenhado (Biblioteca e Estilo: Noite + verde;
 * Fundo: Granulado laranja; Designer: Concreto + azul).
 */

/* ---------- Biblioteca (xRlIO › dCAtI) ---------- */

export function LibraryPanel({ applied, onApply }: { applied: string; onApply: (id: string) => void }) {
  const [tab, setTab] = useState<LibraryTab>("Templates");
  const [query, setQuery] = useState("");
  const list = tab === "Templates" ? templates.filter((t) => t.title.toLowerCase().includes(query.toLowerCase())) : [];
  return (
    <aside className="ap-panel ap-library" aria-label="Biblioteca">
      <div className="ap-seg nv" role="tablist">
        {libraryTabs.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={t === tab} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      <label className="ap-search">
        <Icon name="search" size={13} />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar template" aria-label="Buscar template" />
      </label>
      <div className="ap-tpl-list">
        {list.map((t) => {
          const on = t.id === applied;
          return (
            <button key={t.id} type="button" className={on ? "ap-tpl on" : "ap-tpl"} aria-pressed={on} onClick={() => onApply(t.id)}>
              <span className="mini"><Icon name={t.icon} size={16} /></span>
              <span className="text">
                <span className="t">{t.title}</span>
                <span className="s">{on ? "aplicado no cap. 3" : "arrastar para o canvas"}</span>
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}

/* ---------- Estilo deste vídeo (xRlIO › j9LJB) ---------- */

function Toggle({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" className="ap-opt" role="switch" aria-checked={on} onClick={onClick}>
      <span className="t">{label}</span>
      <span className={on ? "ap-switch on" : "ap-switch"}><i /></span>
    </button>
  );
}

/** Tema salvo → estilo que ele aplica (os do pen apontam para o estilo de mesma cor de fundo). */
type SavedTheme = { name: string; bg: string; accent: string; style: StyleId };
const seedThemes: SavedTheme[] = savedThemes.map((t) => ({
  ...t,
  style: styles.find((s) => s.bg === t.bg)?.id ?? (styles.find((s) => s.accent.slice(0, 3) === t.accent.slice(0, 3))?.id ?? "grafite"),
}));

export function StylePanel({ style, setStyle }: { style: StyleId; setStyle: (s: StyleId) => void }) {
  const [opts, setOpts] = useState<Record<string, boolean>>(() => Object.fromEntries(styleOptions.map((o) => [o.id, o.on])));
  const [themes, setThemes] = useState<SavedTheme[]>(seedThemes);
  const current = styles.find((s) => s.id === style)!;
  const alreadySaved = themes.some((t) => t.style === style && t.bg === current.bg && t.accent === current.accent);
  return (
    <aside className="ap-panel ap-style" aria-label="Estilo deste vídeo">
      <h2>Estilo deste vídeo</h2>
      <p className="lead">Cada vídeo sai com um visual próprio. O designer varia cores, fontes, cartões e layout.</p>
      <div className="ap-variations">
        {styles.map((s) => {
          const on = s.id === style;
          return (
            <button
              key={s.id}
              type="button"
              className={["ap-variation", on && "on", !on && s.id === "grafite" && "used"].filter(Boolean).join(" ")}
              aria-pressed={on}
              onClick={() => setStyle(s.id)}
            >
              <span className="sample" style={{ background: s.bg }}>
                <i style={{ background: s.card }} />
                <b style={{ background: s.accent }} />
              </span>
              <span className="text">
                <span className="t">{s.name}</span>
                <span className="s">{on ? "este vídeo" : s.note === "este vídeo" ? "" : s.note}</span>
              </span>
            </button>
          );
        })}
      </div>
      {styleOptions.map((o) => (
        <Toggle key={o.id} on={opts[o.id]} label={o.label} onClick={() => setOpts((v) => ({ ...v, [o.id]: !v[o.id] }))} />
      ))}
      <div className="ap-themes">
        <div className="head">
          <span>Meus temas salvos</span>
          <span className="n">{themes.length}</span>
        </div>
        <div className="row">
          {themes.map((t) => (
            <button key={t.name} type="button" className="ap-theme" title={`Aplicar o tema ${t.name}`} onClick={() => setStyle(t.style)}>
              <span className="sample" style={{ background: t.bg }}><b style={{ background: t.accent }} /></span>
              <span>{t.name}</span>
            </button>
          ))}
        </div>
      </div>
      <button
        type="button"
        className="ap-outline"
        disabled={alreadySaved}
        onClick={() => setThemes((ts) => [...ts, { name: current.name, bg: current.bg, accent: current.accent, style }])}
      >
        <Icon name={alreadySaved ? "check-check" : "bookmark-plus"} size={14} />
        {alreadySaved ? "Este estilo já está nos temas" : "Salvar este estilo como tema"}
      </button>
      <button
        type="button"
        className="ap-solid"
        onClick={() => {
          const i = styles.findIndex((s) => s.id === style);
          setStyle(styles[(i + 1) % styles.length].id);
        }}
      >
        <Icon name="shuffle" size={14} />
        Gerar outra variação
      </button>
    </aside>
  );
}

/* ---------- Fundo (yG2mm › o4nWT) ---------- */

export function BackgroundPanel({ bg, setBg, onClose, imported, onImport }: {
  bg: BackgroundId;
  setBg: (b: BackgroundId) => void;
  onClose: () => void;
  /** Arquivo importado (imagem ou vídeo vira o fundo "Vídeo importado"). */
  imported: { name: string } | null;
  onImport: (file: File) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<(typeof backgroundTabs)[number]>("Biblioteca");
  const [apply, setApply] = useState<(typeof applyOptions)[number]>("Este capítulo");
  const [motion, setMotion] = useState<(typeof motionOptions)[number]>("Segue as etapas");
  const [ask, setAsk] = useState("");
  const pairs: BackgroundId[][] = [];
  for (let i = 0; i < backgrounds.length; i += 2) pairs.push([backgrounds[i].id, backgrounds[i + 1].id]);
  return (
    <aside className="ap-panel ap-fundo" aria-label="Fundo">
      <div className="ap-phead">
        <Icon name="wallpaper" size={15} color="#F7B866" />
        <span className="t">Fundo</span>
        <button type="button" className="close" aria-label="Fechar o painel Fundo" onClick={onClose}><Icon name="x" size={14} /></button>
      </div>
      <div className="ap-seg warm" role="tablist">
        {backgroundTabs.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={t === tab} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      <div className="ap-bglist">
        {pairs.map((p) => (
          <div key={p[0]} className="row">
            {p.map((id) => {
              const b = backgrounds.find((x) => x.id === id)!;
              const on = id === bg;
              return (
                <button key={id} type="button" className={on ? "ap-bgitem on" : "ap-bgitem"} aria-pressed={on} onClick={() => setBg(id)}>
                  <span className="thumb"><Background id={id} /></span>
                  <span className="cap">
                    <span className="t">{b.label}</span>
                    {b.animated && <Icon name="audio-waveform" size={12} className="anim" aria-label="animado" />}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="ap-group">
        <span className="label">Aplicar em</span>
        <div className="ap-seg warm small">
          {applyOptions.map((o) => (
            <button key={o} type="button" aria-pressed={o === apply} className={o === apply ? "on" : ""} onClick={() => setApply(o)}>{o}</button>
          ))}
        </div>
      </div>
      <div className="ap-group">
        <span className="label">Movimento</span>
        <div className="ap-seg warm small">
          {motionOptions.map((o) => (
            <button key={o} type="button" aria-pressed={o === motion} className={o === motion ? "on" : ""} onClick={() => setMotion(o)}>{o}</button>
          ))}
        </div>
      </div>
      <span className="spacer" />
      <input
        ref={fileRef}
        type="file"
        accept=".glsl,.frag,video/*,image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImport(f);
          e.target.value = "";
        }}
      />
      <button type="button" className="ap-import" onClick={() => fileRef.current?.click()} title={imported ? `Importado: ${imported.name}` : undefined}>
        <Icon name="upload" size={14} />
        {imported ? `Importado: ${imported.name}` : "Importar shader (.glsl), vídeo ou imagem"}
      </button>
      <label className="ap-ask warm">
        <Icon name="sparkles" size={13} color="#F7B866" />
        <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Ex.: ASCII que se desfaz quando a porta abre" aria-label="Pedir um fundo ao designer" />
        <Icon name="arrow-up" size={13} />
      </label>
    </aside>
  );
}

/* ---------- Designer (U1Z5AK › wshPF) ---------- */

export function DesignerPanel({ onClose }: { onClose: () => void }) {
  const [decision, setDecision] = useState<"Manter" | "Refazer" | "Desfazer">("Manter");
  const [ask, setAsk] = useState("");
  return (
    <aside className="ap-panel ap-designer" aria-label="Designer">
      <div className="ap-phead">
        <Icon name="sparkles" size={15} color="#2453FF" />
        <span className="t">Designer</span>
        <button type="button" className="close" aria-label="Fechar o painel Designer" onClick={onClose}><Icon name="x" size={14} /></button>
      </div>
      <div className="ctx">
        <Icon name="quote" size={13} />
        <span>{designer.context}</span>
      </div>
      <div className="you">
        <span className="who">Você</span>
        <p>{designer.you}</p>
      </div>
      <div className="reply">
        <span className="who">Designer</span>
        <p>{designer.reply}</p>
        <div className="actions">
          {(["Manter", "Refazer", "Desfazer"] as const).map((a) => (
            <button key={a} type="button" className={a === decision ? "on" : ""} aria-pressed={a === decision} onClick={() => setDecision(a)}>{a}</button>
          ))}
        </div>
      </div>
      <div className="sugg">
        <span className="label">Outras cenas para esta apresentação</span>
        {designer.suggestions.map((s) => (
          <button key={s.label} type="button" onClick={() => setAsk(s.label)}>
            <Icon name={s.icon} size={13} />
            <span>{s.label}</span>
          </button>
        ))}
      </div>
      <span className="spacer" />
      <label className="field">
        <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Pedir ao designer…" aria-label="Pedir ao designer" />
        <Icon name="arrow-up" size={13} />
      </label>
    </aside>
  );
}
