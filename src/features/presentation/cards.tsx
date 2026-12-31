import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { icons } from "lucide-react";
import { mediaUrl } from "../../lib/presentations";
import { CropBox } from "./CropBox";
import { Icon } from "./icons";
import { formOf, sizes, type Card, type Crop, type Scene, type ScenePose, type Words } from "./deck";

/** Cartões de uma apresentação de verdade: o mesmo desenho dos nós do pen, com as cores do estilo (`--c-*`). */

const heads: Partial<Record<Card["kind"], string>> = {
  titulo: "list-tree", numero: "chart-no-axes-column", citacao: "message-square", texto: "quote",
  comparacao: "columns-2", linha: "history", lista: "list-checks", passos: "arrow-right", cena: "clapperboard", imagem: "image", video: "film",
};

type TextProps = { v: string | undefined; on: boolean; set: (v: string) => void; className?: string; hint?: string };

/** Texto que vira editável no próprio cartão (duplo clique). */
function T({ v, on, set, className, hint }: TextProps) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (ref.current && document.activeElement !== ref.current && ref.current.textContent !== (v ?? "")) ref.current.textContent = v ?? "";
  }, [v, on]);
  if (!on && !v) return null;
  return (
    <span
      ref={ref}
      className={["pv-t", className].filter(Boolean).join(" ")}
      contentEditable={on ? "plaintext-only" : undefined} spellCheck={false}
      suppressContentEditableWarning
      data-hint={hint}
      onBlur={(e) => {
        const next = (e.currentTarget.textContent ?? "").replace(/\s+/g, " ").trim();
        if (on && next !== (v ?? "")) set(next);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== "Escape") return;
        e.preventDefault();
        e.currentTarget.blur();
      }}
    />
  );
}

export function Media({ id, kind, live, look }: { id: string; kind: "image" | "video"; live?: boolean; look?: Card["look"] }) {
  const [url, setUrl] = useState<string | null | undefined>();
  useEffect(() => {
    let on = true;
    void mediaUrl(id).then((u) => on && setUrl(u));
    return () => {
      on = false;
    };
  }, [id]);
  if (!url) return <span className="pv-media empty">{url === null ? "Arquivo não encontrado" : ""}</span>;
  return kind === "video" ? <video className="pv-media" src={url} muted={!(live && look?.sound)} loop={!look?.once} playsInline autoPlay={live} controls={!live} /> : <img className="pv-media" src={url} alt="" draggable={false} />;
}

/** Imagem com o recorte dela; recortando (`draft`), aparece inteira com a moldura por cima. */
function Picture({ card: c, draft, onCrop }: { card: Card; draft?: Crop; onCrop?: (r: Crop) => void }) {
  const r = c.look?.crop;
  const media = <Media id={c.media!} kind="image" />;
  if (draft) return <div className="pv-cropping">{media}<CropBox value={draft} onChange={(v) => onCrop?.(v)} /></div>;
  if (!r) return media;
  return (
    <div className="pv-cropped" style={{ aspectRatio: `${r.w} / ${r.h * r.n}` }}>
      <div style={{ width: `${100 / r.w}%`, left: `${(-r.x / r.w) * 100}%`, top: `${(-r.y / r.h) * 100}%` }}>{media}</div>
    </div>
  );
}

/** Seta de um canto ao outro da caixa, na direção em que foi arrastada. */
function Arrow({ w, h, dir = [1, 1], size }: { w: number; h: number; dir?: [number, number]; size: number }) {
  const [x1, x2] = dir[0] > 0 ? [0, w] : [w, 0];
  const [y1, y2] = dir[1] > 0 ? [0, h] : [h, 0];
  const len = Math.hypot(w, h) || 1;
  const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len];
  const tip = Math.min(len, 10 + size * 3);
  const side = tip * 0.6;
  const [bx, by] = [x2 - ux * tip, y2 - uy * tip];
  return (
    <svg className="pv-arrow" width={w} height={h}>
      <line className="grab" x1={x1} y1={y1} x2={x2} y2={y2} />
      <line x1={x1} y1={y1} x2={bx} y2={by} strokeWidth={size} />
      <polygon points={`${x2},${y2} ${bx - uy * side},${by + ux * side} ${bx + uy * side},${by - ux * side}`} />
    </svg>
  );
}

/* ---------- Cena: cada passo soma ao anterior; a transição anima nos dois sentidos ---------- */

export function SceneView({ scene, step }: { scene: Scene; step: number }) {
  const pose: Record<string, ScenePose> = {};
  for (const s of scene.steps.slice(0, step)) for (const [id, p] of Object.entries(s.set)) pose[id] = { ...pose[id], ...p };
  return (
    <svg className="pv-scene" viewBox="0 0 680 380" role="img" aria-label={scene.steps[step - 1]?.label}>
      <rect width={680} height={380} fill={scene.bg ?? "var(--c-row)"} />
      {scene.shapes.map((s) => {
        const p = pose[s.id] ?? {};
        const cx = s.ox ?? (s.t === "rect" ? (s.x ?? 0) + (s.w ?? 0) / 2 : s.t === "path" ? 340 : (s.x ?? 0));
        const cy = s.oy ?? (s.t === "rect" ? (s.y ?? 0) + (s.h ?? 0) / 2 : s.t === "path" ? 190 : (s.y ?? 0));
        const style: CSSProperties = {
          transform: `translate(${p.x ?? 0}px, ${p.y ?? 0}px) rotate(${p.rot ?? 0}deg) scale(${p.sx ?? 1}, ${p.sy ?? p.sx ?? 1})`,
          transformOrigin: `${cx}px ${cy}px`,
          opacity: p.op ?? 1,
        };
        const paint = { fill: s.fill ?? (s.t === "path" && s.stroke ? "none" : "var(--c-ink)"), stroke: s.stroke, strokeWidth: s.stroke ? (s.sw ?? 2) : undefined, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
        return (
          <g key={s.id} style={style}>
            {s.t === "rect" && <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} {...paint} />}
            {s.t === "circle" && <circle cx={s.x} cy={s.y} r={s.r} {...paint} />}
            {s.t === "path" && <path d={s.d} {...paint} />}
            {s.t === "text" && <text x={s.x} y={s.y} fontSize={s.size ?? 40} fontWeight={700} textAnchor="middle" dominantBaseline="central" {...paint}>{s.text}</text>}
          </g>
        );
      })}
    </svg>
  );
}

/** Ícones da biblioteca: nomes do lucide que servem a qualquer assunto. */
export const libraryIcons: [name: keyof typeof icons, words: string][] = [
  ["User", "pessoa"], ["Users", "pessoas grupo"], ["Brain", "cérebro mente"], ["Heart", "coração amor saúde"], ["Eye", "olho ver"], ["Ear", "ouvir"], ["Smartphone", "celular telefone"],
  ["Laptop", "computador"], ["Bell", "sino notificação"], ["Mail", "email carta"], ["MessageCircle", "mensagem conversa"], ["Clock", "relógio tempo hora"], ["Calendar", "calendário data"],
  ["Hourglass", "ampulheta tempo"], ["Bed", "cama sono"], ["Coffee", "café"], ["Dumbbell", "academia exercício"], ["Book", "livro leitura"], ["GraduationCap", "estudo escola"], ["Briefcase", "trabalho"],
  ["Building", "empresa prédio"], ["House", "casa"], ["DoorOpen", "porta"], ["Key", "chave"], ["Lock", "cadeado"], ["DollarSign", "dinheiro"], ["PiggyBank", "poupança dinheiro"], ["ShoppingCart", "compra carrinho"],
  ["TrendingUp", "subir crescer"], ["TrendingDown", "cair queda"], ["Scale", "balança lei justiça"], ["Target", "alvo meta"], ["Flag", "bandeira"], ["Trophy", "troféu"], ["Lightbulb", "ideia lâmpada"],
  ["TriangleAlert", "alerta perigo"], ["Check", "certo"], ["X", "errado"], ["CircleHelp", "pergunta"], ["Flame", "fogo"], ["Zap", "raio energia"], ["Sun", "sol dia"], ["Moon", "lua noite"], ["Cloud", "nuvem"],
  ["Leaf", "folha natureza"], ["Globe", "mundo"], ["MapPin", "lugar mapa"], ["Car", "carro"], ["Plane", "avião viagem"], ["Rocket", "foguete"], ["Camera", "câmera foto"], ["Music", "música"], ["Gamepad2", "jogo"], ["ArrowRight", "seta"],
].filter(([n]) => n in icons) as [keyof typeof icons, string][];

export function LibraryIcon({ name, size }: { name: string; size: number }) {
  const C = icons[name as keyof typeof icons];
  return C ? <C size={size} aria-hidden="true" /> : null;
}

/* ---------- Cartão ---------- */

type Props = {
  card: Card;
  /** Número do capítulo, no cartão do título. */
  n: number;
  words: Words;
  editing: boolean;
  onChange: (patch: Partial<Card>) => void;
  sceneStep: number;
  onSceneStep?: (s: number) => void;
  live?: boolean;
  /** Recorte em andamento nesta imagem. */
  draft?: Crop;
  onCrop?: (r: Crop) => void;
  onCropStart?: () => void;
  /** Pôr ou tirar a imagem de um mockup. */
  onPicture?: () => void;
};

export function CardBody({ card: c, n, words, editing: on, onChange, sceneStep, onSceneStep, live, draft, onCrop, onCropStart, onPicture }: Props) {
  const items = c.items ?? [];
  const setItem = (i: number, patch: Partial<{ a: string; b: string }>) => {
    const next = items.map((x, k) => (k === i ? { ...x, ...patch } : x)).filter((x) => x.a || x.b);
    onChange({ items: next });
  };
  const add = on && <button type="button" className="pv-add" onClick={() => onChange({ items: [...items, { a: "Novo item" }] })}>+ item</button>;
  const icon = heads[c.kind];
  const label = words[c.kind as keyof Words];
  const head = icon && (label || c.head || on) && (
    <div className="ap-node-head">
      <Icon name={icon} size={15} />
      {c.kind === "titulo" ? <span className="label">{[label, n].filter(Boolean).join(" ")}</span> : <T className="label" v={c.head ?? label} on={on} set={(head) => onChange({ head: head || undefined })} hint="título" />}
    </div>
  );
  const source = (c.source || (on && c.kind === "numero")) && (
    <div className="ap-node-row">
      {words.fonte && <span className="label">{words.fonte}</span>}
      <T className="value" v={c.source} on={on} set={(v) => onChange({ source: v || undefined })} hint="de onde veio" />
    </div>
  );
  const text = (className: string, hint?: string) => <T className={className} v={c.text} on={on} set={(v) => onChange({ text: v })} hint={hint} />;

  const picture = on && onPicture && (
    <button type="button" className="pv-add" onClick={onPicture}>{c.media ? "Tirar a imagem" : "Pôr uma imagem"}</button>
  );

  switch (c.kind) {
    case "titulo":
      return <div className="ap-node">{head}{text("ap-node-title big", "nome do capítulo")}</div>;
    case "numero":
      return (
        <div className="ap-node">
          {head}
          <T className={`ap-node-num${(c.value?.length ?? 0) > 7 ? " mid" : ""}`} v={c.value} on={on} set={(v) => onChange({ value: v })} hint="0" />
          <T className="ap-node-text" v={c.label} on={on} set={(v) => onChange({ label: v })} hint="o que ele mede" />
          {source}
        </div>
      );
    case "frase":
      return <div className="ap-quote">{text("p")}</div>;
    case "solto":
      return <div className="ap-loose">{text("p")}</div>;
    case "citacao":
      return (
        <div className="ap-node">
          {head}
          {text("ap-node-quote")}
          {(c.who || on) && <div className="ap-node-row said"><T className="label" v={c.who} on={on} set={(who) => onChange({ who })} hint="quem disse" /></div>}
          {source}
        </div>
      );
    case "texto":
      return <div className="ap-node">{head}{text("ap-node-text")}{source}</div>;
    case "comparacao": {
      const col = (k: "left" | "right", cls: string) => {
        const s = c[k] ?? { label: "", items: [] };
        const set = (patch: Partial<typeof s>) => onChange({ [k]: { ...s, ...patch } });
        return (
          <div className={cls}>
            <T className="label" v={s.label} on={on} set={(label) => set({ label })} hint="lado" />
            {s.items.map((x, i) => <T key={i} v={x} on={on} set={(v) => set({ items: s.items.map((y, j) => (j === i ? v : y)).filter(Boolean) })} />)}
            {on && <button type="button" className="pv-add" onClick={() => set({ items: [...s.items, "Novo item"] })}>+ item</button>}
          </div>
        );
      };
      return <div className="ap-node">{head}<div className="ap-cols">{col("left", "before")}{col("right", "after")}</div>{source}</div>;
    }
    case "linha":
      return (
        <div className="ap-node">
          {head}
          <div className="pv-line">
            {items.map((x, i) => (
              <div key={i} className="mark">
                <T className="hour" v={x.a} on={on} set={(a) => setItem(i, { a })} hint="quando" />
                <span className="ring" />
                <T className="event" v={x.b} on={on} set={(b) => setItem(i, { b })} hint="o quê" />
              </div>
            ))}
          </div>
          {add}
          {source}
        </div>
      );
    case "lista":
      return (
        <div className="ap-node">
          {head}
          {items.map((x, i) => (
            <div key={i} className="ap-check on"><Icon name="square-check" size={16} /><T v={x.a} on={on} set={(a) => setItem(i, { a })} /></div>
          ))}
          {add}
        </div>
      );
    case "passos":
      return (
        <div className="ap-node">
          {head}
          {items.map((x, i) => (
            <div key={i} className="pv-step">
              <span className="n">{i + 1}</span>
              <span className="text">
                <T className="t" v={x.a} on={on} set={(a) => setItem(i, { a })} />
                <T className="s" v={x.b} on={on} set={(b) => setItem(i, { b })} hint="detalhe" />
              </span>
            </div>
          ))}
          {add}
        </div>
      );
    case "mensagem":
      return (
        <div className="ap-notif">
          <div className="head">
            <span className="app"><Icon name="message-circle" size={12} /></span>
            <T className="app-name" v={c.who} on={on} set={(who) => onChange({ who })} hint="de quem" />
            <T className="time" v={c.label} on={on} set={(label) => onChange({ label })} hint="hora" />
          </div>
          {text("p")}
        </div>
      );
    case "cena":
      return c.scene ? (
        <div className="ap-node">
          {!live && head}
          <SceneView scene={c.scene} step={sceneStep} />
          {!live && (
            <div className="pv-frames">
              {c.scene.steps.map((s, i) => (
                <button key={i} type="button" className={i + 1 === sceneStep ? "on" : ""} aria-pressed={i + 1 === sceneStep} onClick={() => onSceneStep?.(i + 1)}>{i + 1} · {s.label}</button>
              ))}
            </div>
          )}
        </div>
      ) : null;
    case "imagem":
    case "video":
      return (
        <div className="ap-node captioned">
          {head}
          {c.media && (c.kind === "video" ? <Media id={c.media} kind="video" live={live} look={c.look} /> : <Picture card={c} draft={draft} onCrop={onCrop} />)}
          {(c.text || on) && (
            <div className="ap-node-row said">
              {text("label")}
              {onCropStart && !draft && <button type="button" className="crop" title="Recortar a imagem" aria-label="Recortar a imagem" onPointerDown={(e) => e.stopPropagation()} onClick={onCropStart}><Icon name="crop" size={15} /></button>}
            </div>
          )}
        </div>
      );
    case "janela":
      return (
        <div className="ap-node pv-window">
          <div className="chrome">
            <span className="lights"><i /><i /><i /></span>
            <T className="addr value" v={c.head} on={on} set={(head) => onChange({ head: head || undefined })} hint="endereço ou nome do app" />
          </div>
          {c.media ? <Media id={c.media} kind="image" /> : <div className="screen">{text("p", "o que aparece na tela")}</div>}
          {picture}
        </div>
      );
    case "celular":
      return (
        <div className="ap-node pv-phone">
          <span className="ear" />
          {c.media ? <Media id={c.media} kind="image" /> : (
            <>
              <T className="who value" v={c.who} on={on} set={(who) => onChange({ who: who || undefined })} hint="com quem é a conversa" />
              {items.map((x, i) => (
                <div key={i} className={x.b ? "bubble mine" : "bubble"}>
                  <T className="p" v={x.a} on={on} set={(a) => onChange({ items: items.map((y, k) => (k === i ? { ...y, a } : y)).filter((y) => y.a) })} />
                  {on && <button type="button" title="Passar para o outro lado" aria-label="Passar para o outro lado" onClick={() => onChange({ items: items.map((y, k) => (k === i ? { a: y.a, ...(y.b ? {} : { b: "eu" }) } : y)) })}><Icon name="arrow-left-right" size={12} /></button>}
                </div>
              ))}
              {on && <button type="button" className="pv-add" onClick={() => onChange({ items: [...items, { a: "Nova mensagem", ...(items.at(-1)?.b ? {} : { b: "eu" }) }] })}>+ mensagem</button>}
            </>
          )}
          {picture}
        </div>
      );
    case "checkout":
      return (
        <div className="ap-node pv-checkout">
          <T className="name" v={c.head} on={on} set={(head) => onChange({ head: head || undefined })} hint="nome da compra" />
          {items.map((x, i) => (
            <div key={i} className="line">
              <T className="what" v={x.a} on={on} set={(a) => setItem(i, { a })} hint="o que é" />
              <T className="price" v={x.b} on={on} set={(b) => setItem(i, { b })} hint="preço" />
            </div>
          ))}
          {add}
          <div className="line sum">
            <T className="what" v={c.label} on={on} set={(label) => onChange({ label })} hint="total" />
            <T className="price" v={c.value} on={on} set={(value) => onChange({ value })} hint="valor" />
          </div>
          {(c.text || on) && <div className="pay">{text("go", "botão")}</div>}
        </div>
      );
    case "secao":
      return (
        <div className="pv-section" style={{ height: c.h ?? 300 }}>
          <div className="top">
            {!on && !live && !c.head ? <span className="name empty">Nome da seção</span> : <T className="name" v={c.head} on={on} set={(head) => onChange({ head: head || undefined })} hint="nome da seção" />}
            <T className="val" v={c.value} on={on} set={(value) => onChange({ value: value || undefined })} hint="valor" />
          </div>
          <i /><i /><i /><i />
        </div>
      );
    case "icone":
      return <div className="pv-icon"><LibraryIcon name={c.icon ?? ""} size={Math.round((c.w ?? 96) * 0.46)} /></div>;
    case "forma":
      if (c.look?.shape === "seta") return <Arrow w={c.w ?? 240} h={c.h ?? 2} dir={c.look.dir} size={c.look.size ?? sizes.forma.start} />;
      return <div className={["pv-shape", c.look?.shape === "elipse" && "round", formOf(c) && "own", c.look?.fill && "full"].filter(Boolean).join(" ")} style={{ height: c.h ?? 150 }}>{text("p")}</div>;
    case "desenho":
      return <svg className="pv-draw" width={c.w} height={c.h} viewBox={`0 0 ${c.w} ${c.h}`}><path d={c.path} /></svg>;
    case "anotacao":
      return <div className="ap-note"><span className="label">Só você vê</span>{text("p")}</div>;
  }
}
