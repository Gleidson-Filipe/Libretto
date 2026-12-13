import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, LibraryBig, Minus, Palette, Play, Plus, Redo2, Scan, Sparkles, Square, Undo2, Wallpaper, X } from "lucide-react";
import { appWindow } from "../../lib/window";
import { Icon } from "./icons";
import { hit } from "../../lib/shortcuts";
import { ShaderBg, shaderCompiles } from "./ShaderBg";
import { chapters, projectTitle, toolGroups, type BackgroundId, type StyleId, type ToolId } from "./data";
import { Background, Cap1, Cap2, Cap3, Cap3Flow, Cap4, Cap5 } from "./canvases";
import { SceneCanvas } from "./scene";
import { BackgroundPanel, DesignerPanel, LibraryPanel, StylePanel } from "./panels";
import { ChapterBand, FocusCap3Dado, PresentHint } from "./present";
import "./presentation.css";

/*
 * Janela de apresentação do modo Guia (SPEC §4.11): janela própria, sem a moldura do app.
 * Barras: versão C aprovada (qMEZQ claro, umjQs escuro). Com "Acompanhar o conteúdo"
 * (localStorage libretto.presentationBars = "conteudo"), as barras usam as cores do estilo
 * do vídeo (EYZeA); se o estilo não tiver paleta para as barras ou faltar contraste, voltam ao tema do app.
 * Conteúdo do canvas: as 8 telas da linha 4 do pen.
 */

type Theme = "light" | "dark";
type RightPanel = "fundo" | "estilo" | "designer" | null;
type Look = "grafite" | "noite" | "granulado" | "concreto";

const params = new URLSearchParams(location.search);
const ver = params.get("ver") ?? "";

function initialTheme(): Theme {
  const t = params.get("tema");
  if (t === "claro") return "light";
  if (t === "escuro") return "dark";
  const saved = localStorage.getItem("libretto.theme");
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** Paleta das barras por estilo do vídeo. Só o Grafite + laranja tem barras desenhadas no pen (EYZeA). */
const contentPalettes: Partial<Record<Look, { bg: string; text: string }>> = {
  grafite: { bg: "#1F2321", text: "#ECEBE7" },
};

function luminance(hex: string) {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}
function contrast(a: string, b: string) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Estado inicial de cada `?ver=` (revisão contra o pen). */
function start() {
  const has = (k: string) => ver.split("-").includes(k);
  const s = {
    chapter: 2,
    presenting: false,
    left: false,
    right: null as RightPanel,
    template: "mapa",
    cap5View: "passos" as "passos" | "cena",
  };
  if (has("imagens")) s.chapter = 0;
  if (has("cards")) s.chapter = 1;
  if (has("video")) s.chapter = 3;
  if (has("apresentar")) s.presenting = true;
  if (has("biblioteca")) Object.assign(s, { left: true, right: "estilo", template: "fluxo" });
  if (has("fundos")) Object.assign(s, { chapter: 4, right: "fundo" });
  if (has("cena")) Object.assign(s, { chapter: 4, right: "designer", cap5View: "cena" });
  return s;
}

const ZOOMS = [50, 65, 80, 100, 125, 150];

export default function PresentationWindow() {
  const init = useRef(start()).current;
  const [theme] = useState<Theme>(initialTheme);
  const [barsSetting] = useState(() => (ver.split("-").includes("conteudo") ? "conteudo" : localStorage.getItem("libretto.presentationBars") ?? "app"));
  const [chapter, setChapter] = useState(init.chapter);
  const [step, setStep] = useState(2);
  const [presenting, setPresenting] = useState(init.presenting);
  const [tool, setTool] = useState<ToolId>("selecionar");
  const [zoom, setZoom] = useState(80);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [left, setLeft] = useState(init.left);
  const [right, setRight] = useState<RightPanel>(init.right);
  const [template, setTemplate] = useState(init.template);
  const [cap5View] = useState(init.cap5View);
  const [bg, setBg] = useState<BackgroundId>("granulado");
  const [style, setStyle] = useState<StyleId>("noite");
  const [sceneStep, setSceneStep] = useState(3);
  const [after, setAfter] = useState<string>("palavra");
  const [imported, setImported] = useState<{ name: string; url: string; kind: "image" | "video" | "shader"; code?: string } | null>(null);

  /* Desfazer/Refazer: valem para as escolhas de template, fundo e estilo. */
  type Snap = { template: string; bg: BackgroundId; style: StyleId };
  const [past, setPast] = useState<Snap[]>([]);
  const [future, setFuture] = useState<Snap[]>([]);
  const snap = (): Snap => ({ template, bg, style });
  const restore = (s: Snap) => {
    setTemplate(s.template);
    setBg(s.bg);
    setStyle(s.style);
  };
  function record(patch: Partial<Snap>) {
    const now = snap();
    const next = { ...now, ...patch };
    if (next.template === now.template && next.bg === now.bg && next.style === now.style) return;
    setPast((p) => [...p, now]);
    setFuture([]);
    restore(next);
  }
  function undo() {
    const prev = past[past.length - 1];
    if (!prev) return;
    setFuture((f) => [snap(), ...f]);
    setPast((p) => p.slice(0, -1));
    restore(prev);
  }
  function redo() {
    const next = future[0];
    if (!next) return;
    setPast((p) => [...p, snap()]);
    setFuture((f) => f.slice(1));
    restore(next);
  }
  const undoRef = useRef({ undo, redo });
  undoRef.current = { undo, redo };
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!e.ctrlKey || (e.target as HTMLElement).closest("input, textarea, [contenteditable]")) return;
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) {
        e.preventDefault();
        undoRef.current.undo();
      } else if (k === "y" || (k === "z" && e.shiftKey)) {
        e.preventDefault();
        undoRef.current.redo();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function importFile(file: File) {
    const kind = file.type.startsWith("video/") ? "video" : file.type.startsWith("image/") ? "image" : "shader";
    if (imported) URL.revokeObjectURL(imported.url);
    if (kind === "shader") {
      void file.text().then((code) => {
        if (!shaderCompiles(code)) {
          setImported({ name: `${file.name} não compilou`, url: "", kind });
          return;
        }
        setImported({ name: file.name, url: URL.createObjectURL(file), kind, code });
        record({ bg: "video" });
      });
      return;
    }
    setImported({ name: file.name, url: URL.createObjectURL(file), kind });
    record({ bg: "video" });
  }

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.title = "Libretto · apresentação";
  }, [theme]);

  const steps = chapters[chapter].steps;
  const inScene = chapter === 4 && cap5View === "cena";
  const look: Look = chapter === 2 && template === "fluxo" ? "noite" : chapter === 4 ? (inScene ? "concreto" : bg === "padrao" ? "grafite" : "granulado") : "grafite";

  const palette = barsSetting === "conteudo" ? contentPalettes[look] : undefined;
  const contentBars = !!palette && contrast(palette.text, palette.bg) >= 4.5;

  const goStep = useCallback(
    (dir: 1 | -1) => {
      if (dir === 1) {
        if (step < steps) setStep(step + 1);
        else if (chapter < chapters.length - 1) {
          setChapter(chapter + 1);
          setStep(1);
        }
      } else if (step > 1) setStep(step - 1);
      else if (chapter > 0) {
        setChapter(chapter - 1);
        setStep(chapters[chapter - 1].steps);
      }
    },
    [step, steps, chapter],
  );

  const goChapter = (dir: 1 | -1) => {
    const next = chapter + dir;
    if (next < 0 || next >= chapters.length) return;
    setChapter(next);
    setStep(1);
    setPan({ x: 0, y: 0 });
  };
  const goChapterRef = useRef(goChapter);
  goChapterRef.current = goChapter;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, [contenteditable]")) return;
      // Atalhos de Ajustes › Atalhos (inclui as teclas de um passador de slides).
      if (hit(e, "sair")) {
        if (presenting) setPresenting(false);
        else {
          setRight(null);
          setLeft(false);
        }
        return;
      }
      if (hit(e, "apresentar")) {
        e.preventDefault();
        setPresenting(true);
        return;
      }
      const ch = hit(e, "capitulo");
      if (ch) {
        e.preventDefault();
        goChapterRef.current(ch.index === 0 ? 1 : -1);
        return;
      }
      if (!presenting) {
        const tools: [string, ToolId[]][] = [["selecionar", ["selecionar", "mao"]], ["texto", ["texto", "forma", "nota"]], ["conector", ["conector", "caneta"]]];
        for (const [id, list] of tools) {
          const h = hit(e, id);
          if (h && list[h.index]) {
            setTool(list[h.index]);
            return;
          }
        }
        if (hit(e, "biblioteca")) {
          setLeft((v) => !v);
          return;
        }
        if (hit(e, "enquadrar")) {
          e.preventDefault();
          setPan({ x: 0, y: 0 });
          setZoom(80);
          return;
        }
      }
      const fwd = hit(e, "avancar");
      if (!fwd && !hit(e, "voltar")) return;
      e.preventDefault();
      const dir = fwd ? 1 : -1;
      // Na cena animada, → avança um passo e ← retrai; nas pontas, segue para a etapa vizinha.
      if (inScene && ((dir === 1 && sceneStep < 5) || (dir === -1 && sceneStep > 1))) {
        setSceneStep(sceneStep + dir);
        return;
      }
      goStep(dir);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [presenting, inScene, sceneStep, goStep]);

  const anyPanel = left || right !== null;
  /* Os capítulos 1, 2 e 4 vêm das telas da linha 4, desenhadas com a janela inteira de
     canvas; o recuo (-76, -14) põe cada nó na mesma posição de janela do pen. */
  const rowFour = chapter === 0 || chapter === 1 || chapter === 3;

  const canvasContent = (() => {
    if (chapter === 0) return <Cap1 />;
    if (chapter === 1) return <Cap2 />;
    if (chapter === 2) return template === "fluxo" ? <Cap3Flow /> : <Cap3 />;
    if (chapter === 3) return <Cap4 />;
    return inScene ? <SceneCanvas step={sceneStep} setStep={setSceneStep} after={after} setAfter={setAfter} /> : <Cap5 />;
  })();

  const winClass = ["ap-win", contentBars && "is-content"].filter(Boolean).join(" ");

  if (presenting) {
    const exact = chapter === 2 && step === 2 && template === "mapa";
    return (
      <div className={`${winClass} ap-presenting`} data-look={look}>
        {exact ? <FocusCap3Dado /> : <FocusWorld look={look} bg={bg} media={imported} step={step} chapter={chapter}>{canvasContent}</FocusWorld>}
        <ChapterBand chapter={chapter} step={step} />
        <PresentHint step={step} steps={steps} />
      </div>
    );
  }

  return (
    <div className={winClass} data-look={look}>
      <header className="ap-top" data-tauri-drag-region>
        <div className="ap-top-left" data-tauri-drag-region>
          <IconButton label="Voltar aos tópicos" onClick={appWindow.close}><ArrowLeft size={15} /></IconButton>
          <span className="ap-title" data-tauri-drag-region>
            <span className="project" data-tauri-drag-region>{projectTitle}</span>
            <span className="context" data-tauri-drag-region>Apresentação</span>
          </span>
        </div>
        <div className="ap-top-center" data-tauri-drag-region>
          <ChapterPill
            chapter={chapter}
            step={step}
            content={contentBars}
            onPrev={() => goChapter(-1)}
            onNext={() => goChapter(1)}
            onStep={setStep}
          />
        </div>
        <div className="ap-top-right">
          <div className="ap-actions">
            <IconButton label="Desfazer (Ctrl+Z)" onClick={undo} disabled={!past.length}><Undo2 size={15} /></IconButton>
            <IconButton label="Refazer (Ctrl+Y)" onClick={redo} disabled={!future.length}><Redo2 size={15} /></IconButton>
            <span className="ap-vsep" />
            <IconButton label="Biblioteca" on={left} onClick={() => setLeft(!left)}><LibraryBig size={15} /></IconButton>
            <IconButton label="Fundo" on={right === "fundo"} onClick={() => setRight(right === "fundo" ? null : "fundo")}><Wallpaper size={15} /></IconButton>
            <IconButton label="Estilo" on={right === "estilo"} onClick={() => setRight(right === "estilo" ? null : "estilo")}><Palette size={15} /></IconButton>
            <IconButton label="Designer" on={right === "designer"} onClick={() => setRight(right === "designer" ? null : "designer")}><Sparkles size={15} /></IconButton>
            <span className="ap-space" />
            <span className="groove ap-g">
              <button type="button" className="btn primary ap-present" onClick={() => setPresenting(true)}>
                <Play size={13} />
                Apresentar
              </button>
            </span>
          </div>
          <div className="ap-winctl">
            <button type="button" onClick={appWindow.minimize} aria-label="Minimizar"><Minus size={13} /></button>
            <button type="button" onClick={appWindow.toggleMaximize} aria-label="Maximizar"><Square size={13} /></button>
            <button type="button" onClick={appWindow.close} aria-label="Fechar"><X size={13} /></button>
          </div>
        </div>
      </header>

      <div className="ap-body">
        <div className="ap-toolcol">
          <nav className="ap-rail" aria-label="Ferramentas">
            {toolGroups.map((g, gi) => (
              <Fragment key={gi}>
                {gi > 0 && <span className="ap-rail-sep" />}
                {g.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className="ap-tool"
                    aria-pressed={tool === t.id}
                    aria-label={t.label}
                    title={t.label}
                    onClick={() => setTool(t.id)}
                  >
                    <Icon name={t.icon} size={16} />
                  </button>
                ))}
              </Fragment>
            ))}
          </nav>
        </div>

        <Canvas
          look={look}
          bg={bg}
          media={imported}
          zoom={zoom}
          pan={pan}
          setPan={setPan}
          hand={tool === "mao"}
          shift={(right ? (inScene ? -90 : -60) : inScene ? -90 : 0) + (rowFour ? -76 : 0)}
          shiftY={rowFour ? -14 : 0}
        >
          {canvasContent}
        </Canvas>

        {left && <LibraryPanel applied={template} onApply={(id) => (id === "fluxo" || id === "mapa") && record({ template: id })} />}
        {right === "estilo" && <StylePanel style={style} setStyle={(s) => record({ style: s })} />}
        {right === "fundo" && (
          <BackgroundPanel bg={bg} setBg={(b) => record({ bg: b })} onClose={() => setRight(null)} imported={imported} onImport={importFile} />
        )}
        {right === "designer" && <DesignerPanel onClose={() => setRight(null)} />}

        {!right && (
          <div className="ap-zoommap">
            <ZoomPill
              zoom={zoom}
              content={contentBars}
              onOut={() => setZoom(ZOOMS[Math.max(0, ZOOMS.indexOf(zoom) - 1)])}
              onIn={() => setZoom(ZOOMS[Math.min(ZOOMS.length - 1, ZOOMS.indexOf(zoom) + 1)])}
              onFit={() => {
                setZoom(80);
                setPan({ x: 0, y: 0 });
              }}
            />
            {!anyPanel && <Minimap pan={pan} zoom={zoom} />}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Botão de ícone com sulco (Sulco / X: r12, padding 2; face 32×30, r10) ---------- */

function IconButton({ label, on, onClick, disabled, children }: { label: string; on?: boolean; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <span className={on ? "groove ap-g is-on" : "groove ap-g"}>
      <button type="button" className="btn secondary ap-ib" aria-label={label} title={label} aria-pressed={on} onClick={onClick} disabled={disabled}>
        {children}
      </button>
    </span>
  );
}

/* ---------- Capítulos e etapas (pílula com sombra por tecla, i7z4A) ---------- */

function ChapterPill({ chapter, step, content, onPrev, onNext, onStep }: {
  chapter: number; step: number; content: boolean; onPrev: () => void; onNext: () => void; onStep: (s: number) => void;
}) {
  const ch = chapters[chapter];
  const trackRef = useRef<HTMLDivElement>(null);
  const [rects, setRects] = useState<{ left: number; width: number; down: boolean }[]>([]);
  const nums = Array.from({ length: ch.steps }, (_, i) => i + 1);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => {
      const keys = Array.from(track.querySelectorAll<HTMLElement>(":scope > .ap-k"));
      const total = track.offsetWidth + 3;
      setRects(
        keys.map((k, i) => {
          const start = i === 0 ? 0 : keys[i - 1].offsetLeft + keys[i - 1].offsetWidth + 1.5;
          const end = i === keys.length - 1 ? total : k.offsetLeft + k.offsetWidth + 1.5;
          return { left: start, width: end - start, down: k.classList.contains("on") };
        }),
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    return () => ro.disconnect();
  }, [chapter, step, ch.steps]);

  const last = rects.length - 1;
  return (
    <div className="pill ap-chpill" style={{ "--r": "14px" } as CSSProperties} role="group" aria-label="Capítulos e etapas">
      {!content && (
        <div className="pill-shadows" aria-hidden="true">
          {rects.map((r, i) => (
            <span key={i} className={[r.down && "down", i === 0 && "first", i === last && "last"].filter(Boolean).join(" ")} style={{ left: r.left, width: r.width }} />
          ))}
        </div>
      )}
      <div className="pill-aro">
        <div className="pill-track" ref={trackRef}>
          <button type="button" className="ap-k chev" aria-label="Capítulo anterior" disabled={chapter === 0} onClick={onPrev}>
            <ChevronLeft size={15} />
          </button>
          <span className="divider" />
          <span className="ap-k chname" title={`Cap. ${ch.n} · ${ch.title}`}>
            <span>Cap. {ch.n} · {ch.title}</span>
          </span>
          <span className="divider" />
          <button type="button" className="ap-k chev" aria-label="Próximo capítulo" disabled={chapter === chapters.length - 1} onClick={onNext}>
            <ChevronRight size={15} />
          </button>
          {nums.map((n) => {
            const on = n === step;
            const wall = !content && (n === step || n - 1 === step);
            return (
              <Fragment key={n}>
                <span className={wall ? "divider wall" : "divider"} />
                <button
                  type="button"
                  className={["ap-k", "num", on && "on", n < step && "past"].filter(Boolean).join(" ")}
                  aria-label={`Etapa ${n}`}
                  aria-pressed={on}
                  onClick={() => onStep(n)}
                >
                  <span className="face">{n}</span>
                </button>
              </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------- Zoom (AHJeE) e minimapa (zhMOS) ---------- */

function ZoomPill({ zoom, content, onOut, onIn, onFit }: { zoom: number; content: boolean; onOut: () => void; onIn: () => void; onFit: () => void }) {
  return (
    <div className={content ? "ap-zoom content" : "ap-zoom"} role="group" aria-label="Zoom">
      <div className="pill-track">
        <button type="button" className="ap-zk" aria-label="Diminuir o zoom" disabled={zoom === ZOOMS[0]} onClick={onOut}><Minus size={15} /></button>
        <span className="divider" />
        <button type="button" className="ap-zk" aria-label="Aumentar o zoom" disabled={zoom === ZOOMS[ZOOMS.length - 1]} onClick={onIn}><Plus size={15} /></button>
        <span className="divider" />
        <span className="ap-zpct mono">{zoom}%</span>
        <span className="divider" />
        <button type="button" className="ap-zk" aria-label="Enquadrar tudo" onClick={onFit}><Scan size={15} /></button>
      </div>
    </div>
  );
}

const miniNodes = [
  { x: 16, y: 20, w: 30, h: 16, o: 0.35 },
  { x: 62, y: 38, w: 40, h: 22, o: 0.8 },
  { x: 116, y: 22, w: 34, h: 18, o: 0.8 },
  { x: 116, y: 60, w: 34, h: 16, o: 0.8 },
  { x: 68, y: 72, w: 30, h: 14, o: 0.8 },
  { x: 156, y: 78, w: 22, h: 14, o: 0.35 },
];

function Minimap({ pan, zoom }: { pan: { x: number; y: number }; zoom: number }) {
  const k = 80 / zoom;
  return (
    <div className="ap-minimap" aria-hidden="true">
      <div className="area">
        {miniNodes.map((n, i) => (
          <i key={i} style={{ left: n.x, top: n.y, width: n.w, height: n.h, opacity: n.o }} />
        ))}
        <b style={{ left: 50 - pan.x / 12, top: 14 - pan.y / 12, width: 110 * k, height: 76 * k }} />
      </div>
    </div>
  );
}

/* ---------- Canvas (RuhGu: r18, rebaixado) ---------- */

type Media = { url: string; kind: "image" | "video" | "shader"; code?: string } | null;

/** Fundo do canvas: o importado (imagem, vídeo ou shader) entra no lugar de "Vídeo importado". */
function Backdrop({ bg, media }: { bg: BackgroundId; media: Media }) {
  if (bg === "video" && media?.kind === "shader" && media.code) return <ShaderBg code={media.code} />;
  if (bg === "video" && media?.kind === "video") return <video className="ap-bg full ap-imported" src={media.url} autoPlay muted loop playsInline />;
  if (bg === "video" && media?.kind === "image") return <img className="ap-bg full ap-imported" src={media.url} alt="" />;
  return <Background id={bg} full />;
}

function Canvas({ look, bg, media, zoom, pan, setPan, hand, shift, shiftY = 0, children }: {
  look: Look; bg: BackgroundId; media: Media; zoom: number; pan: { x: number; y: number }; setPan: (p: { x: number; y: number }) => void;
  hand: boolean; shift: number; shiftY?: number; children: React.ReactNode;
}) {
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const s = zoom / 80;
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (!hand) return;
    drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    setPan({ x: d.px + e.clientX - d.x, y: d.py + e.clientY - d.y });
  };
  const onUp = () => {
    drag.current = null;
  };
  const tx = pan.x + shift;
  const ty = pan.y + shiftY;
  return (
    <div
      className={hand ? "ap-canvas hand" : "ap-canvas"}
      data-look={look}
      style={{ "--gx": `${tx}px`, "--gy": `${ty}px`, "--gs": `${22 * s}px` } as CSSProperties}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      {look === "granulado" && <Backdrop bg={bg} media={media} />}
      <div className="ap-world" style={{ transform: `translate(${tx}px, ${ty}px) scale(${s})` }}>
        {children}
      </div>
    </div>
  );
}

/* ---------- Modo Apresentar genérico: a etapa atual em foco ---------- */

function FocusWorld({ look, bg, media, step, chapter, children }: { look: Look; bg: BackgroundId; media: Media; step: number; chapter: number; children: React.ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const [t, setT] = useState("translate(0px, 0px) scale(1)");
  useLayoutEffect(() => {
    const w = wrap.current;
    const el = world.current;
    if (!w || !el) return;
    const fit = () => {
      el.querySelectorAll(".is-current").forEach((n) => n.classList.remove("is-current"));
      const node = el.querySelector<HTMLElement>(`[data-step="${step}"]`);
      el.classList.toggle("focusing", !!node);
      if (!node) {
        const k = Math.min(w.clientWidth / 1440, w.clientHeight / 866);
        setT(`translate(${(w.clientWidth - 1440 * k) / 2}px, ${(w.clientHeight - 866 * k) / 2}px) scale(${k})`);
        return;
      }
      node.classList.add("is-current");
      const nw = node.offsetWidth;
      const nh = node.offsetHeight;
      const k = Math.min(1.9, (w.clientWidth * 0.55) / nw, (w.clientHeight * 0.6) / nh);
      const cx = node.offsetLeft + nw / 2;
      const cy = node.offsetTop + nh / 2;
      setT(`translate(${w.clientWidth / 2 - cx * k}px, ${w.clientHeight / 2 + 20 - cy * k}px) scale(${k})`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(w);
    return () => ro.disconnect();
  }, [step, chapter]);
  return (
    <div className="ap-canvas ap-focus" data-look={look} ref={wrap}>
      {look === "granulado" && <Backdrop bg={bg} media={media} />}
      <div className="ap-world" ref={world} style={{ transform: t }}>
        {children}
      </div>
    </div>
  );
}
