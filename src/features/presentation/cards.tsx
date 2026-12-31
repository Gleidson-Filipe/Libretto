import type { ReactNode } from "react";
import { CropBox } from "./CropBox";
import { Media, T } from "./cardParts";
import { Icon } from "./icons";
import { brandOf, brandVars } from "./brands";
import { LibraryIcon } from "./icones";
import { MarkLayer } from "./MarkLayer";
import type { Mark } from "./marks";
import { Mockup } from "./mockups";
import { Reveal, SceneFrame, SceneView } from "./SceneView";
import { formOf, iconBox, sceneLength, sizes, type Card, type Crop, type Scene, type Words } from "./deck";

/** Cartões de uma apresentação de verdade: o mesmo desenho dos nós do pen, com as cores do estilo (`--c-*`). */

const heads: Partial<Record<Card["kind"], string>> = {
  titulo: "list-tree", numero: "chart-no-axes-column", citacao: "message-square", texto: "quote",
  comparacao: "columns-2", linha: "history", lista: "list-checks", passos: "arrow-right", cena: "clapperboard", imagem: "image", video: "film",
};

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

/* ---------- Cena: o desenho, os passos em miniatura e o que vem depois ---------- */

const afters = [["palavra", "type", "Palavra"], ["imagem", "image", "Imagem"], ["video", "film", "Vídeo"], [undefined, "arrow-right", "Próximo cartão"]] as const;

function SceneCard({ card: c, head, on, step, live, onStep, onChange, onReveal, mark, onMark }: { mark?: Mark; onMark?: (m: Mark) => void; card: Card; head: ReactNode; on: boolean; step: number; live?: boolean; onStep?: (s: number) => void; onChange: (patch: Partial<Card>) => void; onReveal?: (kind: "imagem" | "video") => void }) {
  const scene = c.scene!;
  const total = sceneLength(c);
  const now = Math.min(step, total);
  if (live) return <SceneView card={c} step={step} live />;
  const word = scene.shapes.filter((s) => s.t === "text");
  const patch = (p: Partial<Scene>) => onChange({ scene: { ...scene, ...p } });
  const go = (s: number) => onStep?.(Math.max(1, Math.min(total, s)));
  return (
    <div className="ap-node pv-scenecard">
      <div className="pv-scenehead">
        {head}
        <button type="button" className="ap-keycap" title="Voltar um passo (←)" aria-label="Voltar um passo" disabled={now <= 1} onClick={() => go(now - 1)}><Icon name="arrow-left" size={13} /></button>
        <span className="count">passo {now} de {total}</span>
        <button type="button" className="ap-keycap" title="Avançar um passo (→)" aria-label="Avançar um passo" disabled={now >= total} onClick={() => go(now + 1)}><Icon name="arrow-right" size={13} /></button>
      </div>
      <SceneView card={c} step={step}>{mark && onMark && now <= scene.steps.length && <MarkLayer scene={scene} mark={mark} onMark={onMark} />}</SceneView>
      <div className="pv-frames">
        {scene.steps.map((s, i) => (
          <div key={i} className={i + 1 === now ? "frame on" : "frame"}>
            <button type="button" aria-label={`Passo ${i + 1}: ${s.label}`} aria-pressed={i + 1 === now} onClick={() => go(i + 1)}><SceneFrame scene={scene} t={i + 1} /></button>
            <span className="cap"><b>{i + 1}</b><T v={s.label} on={on} set={(label) => label && patch({ steps: scene.steps.map((x, k) => (k === i ? { ...x, label } : x)) })} hint="nome do passo" /></span>
          </div>
        ))}
        {c.after && (
          <div className={now === total ? "frame on" : "frame"}>
            <button type="button" aria-label="Depois da cena" aria-pressed={now === total} onClick={() => go(total)}><span className="pv-stage mini"><Reveal card={c} /></span></button>
            <span className="cap"><b>{total}</b>Revela</span>
          </div>
        )}
      </div>
      <div className="pv-after">
        <span>Depois da cena, mostrar:</span>
        {afters.map(([kind, icon, label]) => (
          <button key={label} type="button" aria-pressed={c.after?.kind === kind} onClick={() => {
            if (kind === "imagem" || kind === "video") return onReveal?.(kind);
            onChange({ after: kind && { kind, text: c.after?.text ?? c.text }, media: undefined });
            if (kind) onStep?.(scene.steps.length + 1);
          }}><Icon name={icon} size={12} />{label}</button>
        ))}
        {c.after?.kind === "palavra" && (
          <input key={c.after.text} defaultValue={c.after.text ?? ""} placeholder="A palavra ou frase" aria-label="Palavra que aparece depois da cena" onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} onBlur={(e) => { const text = e.target.value.trim(); if (text !== (c.after?.text ?? "")) onChange({ after: { kind: "palavra", text } }); }} />
        )}
      </div>
      {on && word.map((s) => (
        <div key={s.id} className="ap-node-row"><span className="label">Texto na cena</span><T className="value" v={s.text} on set={(text) => patch({ shapes: scene.shapes.map((x) => (x.id === s.id ? { ...x, text } : x)) })} hint="vazio" /></div>
      ))}
    </div>
  );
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
  /** Escolher a imagem ou o vídeo que aparece depois da cena. */
  onReveal?: (kind: "imagem" | "video") => void;
  /** O que está marcado nesta cena, enquanto o criador marca. */
  mark?: Mark;
  onMark?: (m: Mark) => void;
};

export function CardBody({ card: c, n, words, editing: on, onChange, sceneStep, onSceneStep, live, draft, onCrop, onCropStart, onPicture, onReveal, mark, onMark }: Props) {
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
      return c.scene ? <SceneCard card={c} head={head} on={on} step={sceneStep} live={live} onStep={onSceneStep} onChange={onChange} onReveal={onReveal} mark={mark} onMark={onMark} /> : null;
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
{
      const box = iconBox(c);
      return (
        <>
          <div className={["pv-icon", formOf(c) && "own", brandOf(c.icon) && "brand"].filter(Boolean).join(" ")} style={{ padding: box.pad, ...brandVars(c.icon) }}><LibraryIcon name={c.icon ?? ""} size={box.size} stroke={c.look?.size ?? sizes.icone.start} /></div>
          {text("pv-under", "nome")}
        </>
      );
    }
    case "tela":
      return <Mockup card={c} on={on} onChange={onChange} picture={picture} />;
    case "forma":
      if (c.look?.shape === "seta") return <Arrow w={c.w ?? 240} h={c.h ?? 2} dir={c.look.dir} size={c.look.size ?? sizes.forma.start} />;
      return <div className={["pv-shape", c.look?.shape === "elipse" && "round", formOf(c) && "own", c.look?.fill && "full"].filter(Boolean).join(" ")} style={{ height: c.h ?? 150 }}>{text("p")}</div>;
    case "desenho":
      return <svg className="pv-draw" width={c.w} height={c.h} viewBox={`0 0 ${c.w} ${c.h}`}><path d={c.path} /></svg>;
    case "anotacao":
      return <div className="ap-note"><span className="label">Só você vê</span>{text("p")}</div>;
  }
}
