/** O documento de uma apresentação (SPEC §4.11): tipos, origem do conteúdo, estilo e disposição. Sem IA. */
import type { CSSProperties } from "react";
import type { ProjectDoc } from "../../lib/projectDoc";
import type { Topic } from "../guide/data";
import type { ResearchDoc } from "../research/api";
import type { Block } from "../script/data";
import type { BackgroundId } from "./data";
import type { Motion } from "./ShaderBg";
import { dashOf, forms, isForm, type DashId, type FormId } from "./shapes";

export type CardKind =
  | "titulo" | "numero" | "frase" | "solto" | "citacao" | "texto" | "comparacao" | "linha" | "lista" | "passos" | "mensagem"
  | "cena" | "imagem" | "video" | "janela" | "celular" | "checkout" | "tela" | "icone" | "forma" | "desenho" | "anotacao" | "secao";

/** Mockups de um tipo só de cartão, `tela`: o desenho de cada um fica em mockups.tsx. */
export type MockId =
  | "notebook" | "bloqueio" | "ligacao" | "terminal" | "assistente" | "busca" | "publicacao" | "comentario" | "player" | "enquete" | "avaliacao" | "podcast"
  | "email" | "agenda" | "painel" | "manchete" | "perfil" | "curto" | "anuncio" | "cupom" | "app" | "popup" | "ingresso" | "bump" | "grupo" | PageId;
/** Páginas de site em pé, com o mesmo contorno. */
export type PageId = "vendas" | "captura" | "obrigado" | "webinar" | "replay" | "oferta" | "produto" | "carrinho" | "membros";
const mockWidths: Record<MockId, number> = {
  notebook: 560, bloqueio: 270, ligacao: 270, terminal: 480, assistente: 420, busca: 480, publicacao: 380, comentario: 400, player: 480, enquete: 380, avaliacao: 340, podcast: 360,
  email: 440, agenda: 340, painel: 460, manchete: 460, perfil: 380, curto: 270, anuncio: 380, cupom: 340, app: 220, popup: 200, ingresso: 280, bump: 230, grupo: 84,
  vendas: 240, captura: 240, obrigado: 240, webinar: 240, replay: 240, oferta: 240, produto: 240, carrinho: 240, membros: 240,
};

/** Formas de uma cena: só atributos conhecidos, nunca marcação vinda da IA. */
export type SceneShape = {
  id: string; t: "rect" | "circle" | "ellipse" | "path" | "text" | "group"; /** Grupo em que está. */ in?: string; x?: number; y?: number; /** Num grupo, com `h`: recorta o que está dentro. */ w?: number; h?: number; r?: number;
  d?: string; text?: string; size?: number; fill?: string; /** Segunda cor do degradê. */ fill2?: string; way?: "baixo" | "lado" | "centro"; stroke?: string; sw?: number; blur?: number;
  /** Ponto em volta do qual gira e cresce. */ ox?: number; oy?: number; /** Presa à tela: a câmera não a leva. */ fixed?: boolean;
};
export type EaseId = "suave" | "chega" | "acelera" | "mola" | "constante";
/** Quando, dentro do passo, a mudança começa (`at`) e quanto dura (`len`), em frações dele. */
type Timed = { at?: number; len?: number; ease?: EaseId };
export type ScenePose = Timed & {
  x?: number; y?: number; sx?: number; sy?: number; rot?: number; op?: number; blur?: number; fill?: string; stroke?: string; d?: string; /** Quanto do traço já foi desenhado, de 0 a 1. */ draw?: number;
  /** Estados por onde passa antes de chegar. */ via?: ScenePose[];
};
/** Ponto do palco que fica no centro da tela, e a aproximação. */
export type SceneCam = Timed & { x?: number; y?: number; k?: number };
export type SceneStep = { label: string; set: Record<string, ScenePose>; cam?: SceneCam; /** Segundos. */ dur?: number; ease?: EaseId };
/** Animação controlada: cada passo diz só o que muda, e → e ← vão e voltam entre eles (motion.ts). */
export type Scene = { bg?: string; shapes: SceneShape[]; steps: SceneStep[] };
/** O que aparece depois da cena; sem nada, segue para o próximo cartão. Imagem e vídeo ficam em `media`. */
export type After = { kind: "palavra" | "imagem" | "video"; text?: string };

/** Opções de um item (ToolOptions.tsx); o que falta segue o estilo do vídeo. */
/** Parte da imagem que aparece, em frações dela; `n` = altura ÷ largura da imagem inteira. */
export type Crop = { x: number; y: number; w: number; h: number; n: number };

/** Letra de uma parte do cartão. `ink` é a cor (ver `paint`). */
export type Format = { size?: number; font?: string; bold?: boolean; italic?: boolean; under?: boolean; strike?: boolean; ink?: string; align?: "left" | "center" | "right" };

/** Os campos de `Format` valem para o texto; o título do cartão tem os seus. */
export type Look = Format & {
  title?: Format; /** Borda em volta do cartão; sem `size`, não há. */ border?: { size?: number; color?: string; dash?: boolean | DashId }; /** Raio dos cantos. */ corner?: number; /** Sem sombra. */ flat?: boolean; color?: string; /** Fundo do texto solto, onde `color` é a letra; "cartao" = a cor de cartão do estilo; sem valor, não há. */ back?: string; fill?: boolean; /** Desenho da ferramenta Forma, ou o formato de um cartão. */ shape?: "ret" | "elipse" | "seta" | FormId; /** Seta: para onde aponta em x e y. */ dir?: [1 | -1, 1 | -1];
  dash?: boolean | DashId; /** Linha em movimento: para onde corre. */ flow?: "vai" | "volta"; /** Linha: sem valor, curva. */ route?: "reta" | "degraus"; arrow?: boolean; sound?: boolean; once?: boolean; crop?: Crop;
};

export type Card = {
  id: string;
  kind: CardKind;
  /** Cabeçalho do cartão. */
  head?: string;
  text?: string;
  value?: string;
  label?: string;
  who?: string;
  source?: string;
  left?: { label: string; items: string[] };
  right?: { label: string; items: string[] };
  /** linha: quando + o quê; passos: passo + detalhe; lista: só `a`. */
  items?: { a: string; b?: string }[];
  icon?: string;
  mock?: MockId;
  media?: string;
  path?: string;
  /** O que o criador ajustou nas opções da ferramenta. */
  look?: Look;
  scene?: Scene;
  after?: After;
  /** Aparece junto com o cartão anterior, em vez de abrir uma etapa. */
  with?: boolean;
  /** Posto pelo criador: só tem as linhas que ele fizer, sem ligação automática. */
  free?: boolean;
  /** Itens da origem que este cartão mostra. */
  from?: string[];
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  /** Na frente (maior) ou atrás (menor) dos outros; não mexe na ordem em que aparecem. */
  z?: number;
};

/** "secoes" agrupa os cartões em áreas (ver `intoSections`); só o criador escolhe, por isso fica fora de `layouts`. */
export type Layout = "mapa" | "centro" | "fluxo" | "zigue" | "secoes";
export const layouts: Layout[] = ["mapa", "centro", "fluxo", "zigue"];

export type DeckChapter = { id: string; title: string; layout: Layout; cards: Card[]; links?: Edge[]; /** Estilo das ligações automáticas. */ line?: Look; /** Ligações que o desenho faria e o criador tirou com o Conector. */ cut?: Edge[] };

export type Style = { id: string; name: string; bg: string; card: string; ink: string; accent: string; font: string };

/** Onde um fundo vale: tudo, um capítulo, ou um capítulo a partir de uma etapa. */
export type Bars = "app" | "conteudo";
export const barsOf = (d: Pick<Deck, "bars">): Bars => (d.bars !== "ajustes" ? d.bars : localStorage.getItem("libretto.presentationBars") === "conteudo" ? "conteudo" : "app");
export type BgRule = { bg: BackgroundId; chapter?: string; step?: number; media?: string; mkind?: "image" | "video"; code?: string; name?: string; /** Sem nada = lento. */ motion?: Motion; /** Fundo da biblioteca nas cores da apresentação. */ tint?: boolean; };
/** Onde o criador quer pôr o fundo: em tudo ou nos capítulos marcados. */
export type Where = "tudo" | string[];

export type Origin = { kind: "topicos" | "roteiro"; projectId: string };

export type Deck = {
  id: string;
  title: string;
  origin: Origin;
  /** O conteúdo de onde saiu, para avisar quando ele muda. */
  source: Source;
  chapters: DeckChapter[];
  style: Style;
  styles: Style[];
  /** "ajustes" = ainda não escolhido aqui: vale o de Ajustes › Aparência. */
  bars: "ajustes" | Bars;
  bgs: BgRule[];
  /** Ideias de cena do designer. */
  ideas: string[];
  /** Rótulos dos cartões no idioma do conteúdo. */
  words?: Words;
  createdAt: number;
  updatedAt: number;
};

/** Rótulos que o app escreve nos cartões. */
export const wordKeys = ["titulo", "numero", "citacao", "comparacao", "linha", "passos", "fonte"] as const;
export type Words = Partial<Record<(typeof wordKeys)[number], string>>;
export const ptWords: Words = { titulo: "Capítulo", numero: "Dado", citacao: "Citação", comparacao: "Comparação", linha: "Linha do tempo", passos: "Passo a passo", fonte: "fonte" };

export type Source = { title: string; chapters: { id: string; title: string; items: { id: string; text: string; source?: string }[] }[] };

let seq = 0;
export const newId = (p = "k") => `${p}${Date.now().toString(36)}${(++seq).toString(36)}`;

/* ---------- Origem do conteúdo ---------- */

/** "2" ou "fonte 2" → o nome da fonte na Pesquisa; número sem fonte conhecida não vai para a tela. */
function sourceName(p: ProjectDoc) {
  const cited = (p.research as ResearchDoc | undefined)?.cited ?? [];
  return (label?: string) => {
    if (!label || !/^(fontes?\s*)?\d+([\s,;e]+\d+)*$/i.test(label.trim())) return label;
    const names = (label.match(/\d+/g) ?? []).flatMap((n) => {
      const c = cited.find((x) => x.n === n);
      const site = c?.url?.replace(/^https?:\/\/(www\.)?/i, "").split("/")[0];
      return c ? [[/^https?:/.test(c.title) ? "" : c.title, site].filter(Boolean).join(" · ")] : [];
    });
    return names.join("; ") || undefined;
  };
}

export function sourceOf(p: ProjectDoc): Source | null {
  const named = sourceName(p);
  if (p.kind === "guia") {
    const topics = (p.topics as Topic[] | undefined)?.filter((t) => t.title || t.items.length);
    if (!topics?.length) return null;
    return { title: p.title, chapters: topics.map((t) => ({ id: t.id, title: t.title, items: t.items.map((i) => ({ id: i.id, text: i.text, source: named(i.tag?.label) })) })) };
  }
  if (p.kind !== "long") return null;
  const doc = (p.script as { doc?: { sections: { n: number; title: string }[]; blocks: Block[] } } | undefined)?.doc;
  if (!doc?.blocks.length) return null;
  const chapters: Source["chapters"] = [];
  for (const b of doc.blocks) {
    if (b.kind === "section") {
      chapters.push({ id: b.id, title: doc.sections.find((s) => s.n === b.n)?.title ?? "", items: [] });
      continue;
    }
    // Mudança ainda não aceita: vale o texto que está no roteiro.
    const text = b.kind === "p" ? b.text : b.removed;
    if (!text) continue;
    if (!chapters.length) chapters.push({ id: "s0", title: p.title, items: [] });
    chapters[chapters.length - 1].items.push({ id: b.id, text, source: named(b.source) });
  }
  const filled = chapters.filter((c) => c.items.length);
  return filled.length ? { title: p.title, chapters: filled } : null;
}

export const sameSource = (a: Source, b: Source) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- Estilo ---------- */

/** Fontes que o Windows já traz, para a apresentação não depender de internet. */
export const fonts = ["Geist", "Georgia", "Constantia", "Palatino Linotype", "Bahnschrift", "Franklin Gothic Medium", "Trebuchet MS", "Candara", "Consolas"];

const HEX = /^#[0-9a-f]{6}$/i;
export const isHex = (c: unknown): c is string => typeof c === "string" && HEX.test(c);

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => {
  const [x, y] = [rgb(a), rgb(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
};
function luminance(hex: string) {
  const v = rgb(hex).map((c) => c / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}
export function contrast(a: string, b: string) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
/** A mais legível das duas pontas sobre `bg`. */
export const readable = (bg: string) => (contrast(bg, "#f5f4f0") > contrast(bg, "#16181a") ? "#f5f4f0" : "#16181a");
/** Leva `c` na direção do legível até alcançar o contraste. */
function push(c: string, bg: string, min: number) {
  const end = readable(bg);
  for (let t = 0; t <= 1; t += 0.1) if (contrast(mix(c, end, t), bg) >= min) return mix(c, end, t);
  return end;
}

export const fallbackStyle: Style = { id: "grafite", name: "Grafite + laranja", bg: "#2a2e2c", card: "#ecebe7", ink: "#1e2120", accent: "#e8572b", font: "Geist" };

/** Distância entre dois estilos, pelo fundo, pelo cartão e pelo acento. */
const apart = (a: Style, b: Style) =>
  (["bg", "card", "accent"] as const).reduce((n, k) => n + Math.hypot(...rgb(a[k]).map((v, i) => v - rgb(b[k])[i])), 0);

/** O estilo do vídeo: sorteado, ou sorteado entre os mais distantes dos vídeos recentes. A IA, sozinha, cai sempre nas mesmas cores. */
export function pickStyle(options: Style[], recent: Style[]): Style {
  const far = (s: Style) => Math.min(...recent.map((r) => apart(s, r)));
  const pool = recent.length ? [...options].sort((a, b) => far(b) - far(a)).slice(0, Math.ceil(options.length / 2)) : options;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Aceita o estilo da IA só com cores válidas, e corrige o que ficaria ilegível. */
export function toStyle(raw: unknown): Style | null {
  const s = raw as Partial<Style> | null;
  if (!s || ![s.bg, s.card, s.ink, s.accent].every(isHex)) return null;
  return {
    id: newId("e"),
    name: String(s.name ?? "Estilo").slice(0, 40),
    bg: s.bg!,
    card: s.card!,
    ink: push(s.ink!, s.card!, 7),
    accent: s.accent!,
    font: fonts.includes(String(s.font)) ? String(s.font) : "Geist",
  };
}

/** Letra solta e linhas legíveis sobre um fundo da biblioteca. */
export function overBg(s: Style, tone: string): CSSProperties {
  const v = styleVars({ ...s, bg: tone }) as Record<string, string>;
  return { "--c-loose": v["--c-loose"], "--c-loose-2": v["--c-loose-2"], "--c-line": v["--c-line"] } as CSSProperties;
}
export function styleVars(s: Style): CSSProperties {
  const loose = push(s.card, s.bg, 7);
  return {
    "--c-bg": s.bg,
    "--c-dot": mix(s.bg, readable(s.bg), 0.1),
    "--c-line": mix(s.bg, readable(s.bg), 0.7),
    "--c-loose": loose,
    "--c-loose-2": mix(loose, s.bg, 0.3),
    "--c-card": s.card,
    "--c-ink": s.ink,
    // Medido contra a faixa (`--c-row`), o fundo mais próximo em que ele aparece.
    "--c-soft": push(mix(s.ink, s.card, 0.3), mix(s.card, s.ink, 0.07), 4.5),
    "--c-row": mix(s.card, s.ink, 0.07),
    "--c-inv": s.ink,
    "--c-inv-ink": push(s.card, s.ink, 7),
    "--c-inv-accent": push(s.accent, s.ink, 4.5),
    "--c-accent": s.accent,
    "--c-accent-ink": push(s.accent, s.card, 3),
    "--c-on-accent": readable(s.accent),
    "--c-font": s.font !== "Geist" ? `"${s.font}", var(--font-ui)` : "var(--font-ui)",
  } as CSSProperties;
}

/** Cores das opções. A primeira é a de sempre do item; destaque e texto acompanham o estilo do vídeo. */
export const colors = [
  { id: "", label: "do estilo", css: "", on: "" },
  { id: "destaque", label: "destaque", css: "var(--c-accent)", on: "var(--c-on-accent)" },
  { id: "texto", label: "do texto", css: "var(--c-loose)", on: "var(--c-bg)" },
  { id: "vermelho", label: "vermelho", css: "#e5484d", on: "#ffffff" },
  { id: "amarelo", label: "amarelo", css: "#f2b233", on: "#1b1b1b" },
  { id: "verde", label: "verde", css: "#3fb868", on: "#10150f" },
  { id: "azul", label: "azul", css: "#4c8dff", on: "#0b1220" },
];
/** Cor guardada num ajuste: id de `colors`, #rrggbb, `grad:#a,#b` ou `nenhum` (cartão sem fundo). `on` = cor legível por cima. */
export function paint(id: string | undefined): { css: string; on: string } | undefined {
  if (!id) return;
  if (id === "nenhum") return { css: "transparent", on: "var(--c-loose)" };
  const [a, b] = id.startsWith("grad:") ? id.slice(5).split(",") : [];
  if (isHex(a) && isHex(b)) return { css: `linear-gradient(135deg, ${a}, ${b})`, on: readable(mix(a, b, 0.5)) };
  if (isHex(id)) return { css: id, on: readable(id) };
  return colors.find((x) => x.id === id);
}

/** Tamanho (px no canvas; a borracha, na tela): onde começa e até onde vai. */
export const sizes = {
  forma: { start: 3, min: 1, max: 40 }, secao: { start: 2, min: 1, max: 20 },
  icone: { start: 2, min: 1, max: 4 }, desenho: { start: 4, min: 1, max: 60 }, linha: { start: 2, min: 1, max: 20 }, borracha: { start: 24, min: 6, max: 120 },
};

/** Cartões com letra ajustável: tamanho da parte principal do texto; o resto do cartão acompanha na proporção. */
export const textStart: Partial<Record<CardKind, number>> = {
  titulo: 30, numero: 64, citacao: 17, texto: 16, comparacao: 15, linha: 15, lista: 15, passos: 16, mensagem: 16, frase: 27, solto: 44, imagem: 16, video: 16, janela: 18, celular: 15, checkout: 15, tela: 15,
};
export const titleStart = (k: CardKind) => (k === "imagem" || k === "video" ? 20 : 13);
/** Raio dos cantos de cada cartão, antes de mexer. */
export const cornerStart = ({ kind: k, mock }: Card) => (k === "icone" ? 999 : k === "celular" || mock === "bloqueio" || mock === "ligacao" || mock === "app" ? 34 : k === "mensagem" ? 22 : 16);
/** Texto que já nasce em negrito. */
export const boldText = (k: CardKind) => ["titulo", "numero", "frase", "solto"].includes(k);

/** Visual de um cartão aplicado em outro; tamanhos só entre cartões do mesmo tipo, e o que é de cada um (recorte, som) fica. */
export function copyLook(from: Card, to: Card): Look {
  const { size, font, bold, italic, under, strike, ink, title, color, back, border, corner, flat, align, shape } = from.look ?? {};
  const alike = from.kind === to.kind;
  const { size: headSize, ...head } = title ?? {};
  // No texto solto, `color` é a cor da letra; nos outros, a do cartão.
  const loose = (c: Card) => c.kind === "solto";
  return {
    ...to.look, shape: canShape(to.kind) || (alike && to.kind === "icone") ? shape : to.look?.shape, border, corner, flat, align, font, italic, under, strike, bold,
    size: alike ? size : to.look?.size,
    title: { ...head, size: alike ? headSize : to.look?.title?.size },
    ...(loose(from) === loose(to) ? { color, ink, back } : loose(from)
      ? { ink: color === "texto" ? undefined : color, ...(back ? { color: back === "cartao" ? undefined : back } : {}) }
      : { color: ink, back: color === "nenhum" ? undefined : (color ?? "cartao") }),
  };
}

/** Letra do título (`h-`) e do texto (`b-`): só o que foi mudado vira classe. */
export function lookClass(c: Card): string {
  const one = (p: string, f: Format | undefined, wasBold: boolean) => f ? [
    f.bold !== undefined && f.bold !== wasBold && (f.bold ? "bold" : "light"), f.italic && "italic", f.under && "under", f.strike && "strike", f.ink && "ink", f.font && "font", f.align && "align",
  ].filter(Boolean).map((x) => p + x) : [];
  const bare = c.kind !== "solto" && c.look?.color === "nenhum" ? ["bare"] : [];
  return [...bare, ...(canShape(c.kind) && formOf(c) ? ["shaped"] : []), ...(c.look?.border?.size ? ["bordered"] : []), ...(backOf(c) ? ["backed"] : []), ...(c.look?.corner !== undefined ? ["cornered"] : []), ...(c.look?.flat ? ["flat"] : []), ...one("b-", c.look, boldText(c.kind)), ...one("h-", c.look?.title, true)].join(" ");
}

/** Fundo do texto solto, com a cor de letra que se lê em cima dele. */
export const backOf = (c: Card) => (c.kind !== "solto" || !c.look?.back ? undefined : c.look.back === "cartao" ? { css: "var(--c-card)", on: "var(--c-ink)" } : paint(c.look.back));

/** O ajuste do item vira variável de CSS no próprio cartão. */
export function lookVars(c: Card): CSSProperties {
  const l = c.look;
  if (!l) return {};
  const color = paint(l.color);
  const back = backOf(c);
  const edge = dashOf(l.border?.dash); // tracejada, quem desenha é o CardShape; aqui fica só o espaço dela
  return {
    ...(back ? { "--l-back": back.css, ...(color ? {} : { "--l-color": back.on }) } : {}),
    ...(l.size ? { "--l-size": `${l.size}px` } : {}),
    ...(l.size && textStart[c.kind] ? { "--l-k": l.size / textStart[c.kind]! } : {}),
    ...(l.title?.size ? { "--h-size": `${l.title.size}px` } : {}),
    ...(l.border?.size ? { "--bd": `${l.border.size}px ${edge === "dupla" ? "double" : "solid"} ${edge && edge !== "dupla" ? "transparent" : (paint(l.border.color)?.css ?? "var(--c-accent)")}` } : {}),
    ...(l.corner !== undefined ? { "--corner": `${l.corner}px` } : {}),
    ...(l.align ? { "--b-align": l.align } : {}),
    ...(l.title?.align ? { "--h-align": l.title.align } : {}),
    ...(l.font ? { "--b-font": `"${l.font}"` } : {}),
    ...(l.title?.font ? { "--h-font": `"${l.title.font}"` } : {}),
    ...(l.ink ? { "--b-ink": paint(l.ink)?.css } : {}),
    ...(l.title?.ink ? { "--h-ink": paint(l.title.ink)?.css } : {}),
    ...(color ? { "--l-color": color.css, "--l-on": color.on } : {}),
    ...(color && textStart[c.kind] && c.kind !== "solto" ? { "--c-card": color.css, "--c-ink": color.on, "--c-soft": color.on, "--c-accent-ink": color.on, ...(c.kind === "frase" ? { "--c-inv": color.css, "--c-inv-ink": color.on } : {}), "--c-row": `color-mix(in srgb, ${color.on} 14%, transparent)` } : {}),
  } as CSSProperties;
}

/** Barras com as cores do conteúdo; nulo quando os textos ficariam ilegíveis (as barras voltam ao tema do app). */
export function barVars(s: Style): CSSProperties | null {
  const bg = s.bg;
  const text = readable(bg);
  if (contrast(bg, text) < 7) return null;
  const up = (t: number) => mix(bg, "#ffffff", t);
  const down = (t: number) => mix(bg, "#000000", t);
  const signal = push(s.accent, bg, 4.5);
  return {
    "--bg": bg, "--sunken": down(0.12), "--sh-light": `${up(0.12)}80`, "--sh-dark": `${down(0.55)}99`,
    "--text-1": text, "--text-2": mix(text, bg, 0.25), "--text-3": push(mix(text, bg, 0.45), bg, 4.5), "--line": mix(bg, text, 0.16),
    "--rail": down(0.25), "--rail-sh-light": mix(down(0.25), "#ffffff", 0.08), "--rail-sh-dark": down(0.6),
    "--rail-text": push(mix(text, bg, 0.4), down(0.25), 4.5), "--rail-text-on": push(s.accent, down(0.25), 4.5),
    "--evidence": signal, "--evidence-tint": `${s.accent}1f`, "--signal": signal,
    "--groove": down(0.45), "--face-2-top": up(0.12), "--face-2-bottom": up(0.03), "--face-2-glint": "#ffffff2e",
    "--face-1-top": mix(s.accent, "#ffffff", 0.1), "--face-1-bottom": s.accent, "--on-primary": readable(s.accent),
    "--aro": down(0.45), "--track-top": up(0.1), "--track-bottom": up(0.02), "--divider": down(0.45),
  } as CSSProperties;
}

/** O que só o criador põe: o designer não apaga, e a troca de desenho não move. */
/** Cartão de escrever que ficou sem nada escrito. */
export const isBlank = (c: Card) => ["solto", "texto", "frase", "anotacao"].includes(c.kind) && !c.text && !c.head && !c.source;

export const byHand = (c: Card) => ["imagem", "video", "janela", "celular", "checkout", "tela", "icone", "forma", "desenho", "anotacao", "secao"].includes(c.kind);

/** Borracha: tira do risco o que está a menos de `rad` do trecho a→b (coordenadas do risco). Devolve null se não encostou. */
export function rub(path: string, a: [number, number], b: [number, number], rad: number): string | null {
  const len2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
  const near = (x: number, y: number) => {
    const t = len2 ? Math.min(1, Math.max(0, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / len2)) : 0;
    return Math.hypot(x - a[0] - t * (b[0] - a[0]), y - a[1] - t * (b[1] - a[1])) < rad;
  };
  let hit = false;
  const out: string[] = [];
  for (const line of path.split("M").filter((l) => l.trim())) {
    const pts = line.split("L").map((p) => p.trim().split(/\s+/).map(Number) as [number, number]);
    let run: [number, number][] = [];
    const close = () => {
      if (run.length > 1) out.push(run.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" "));
      run = [];
    };
    pts.forEach((p, i) => {
      // Mouse rápido deixa pontos distantes: o meio do trecho também conta.
      const prev = pts[i - 1] ?? p;
      const n = Math.max(1, Math.ceil(Math.hypot(p[0] - prev[0], p[1] - prev[1]) / Math.max(1, rad / 3)));
      const steps = Array.from({ length: n }, (_, k) => [prev[0] + ((p[0] - prev[0]) * (k + 1)) / n, prev[1] + ((p[1] - prev[1]) * (k + 1)) / n] as [number, number]);
      if (!steps.some(([x, y]) => near(x, y))) return void run.push(p);
      hit = true;
      for (const q of steps) near(q[0], q[1]) ? close() : run.push(q);
    });
    close();
  }
  return hit ? out.join(" ") : null;
}

/* ---------- Etapas ---------- */

export const samePair = (l: Edge, m: Edge) => (l.a === m.a && l.b === m.b) || (l.a === m.b && l.b === m.a);

/** Os cartões agrupados pelas etapas de revelação; anotação nunca é etapa, e a seção aparece com o primeiro cartão dela. */
export function stepsOf(ch: DeckChapter): Card[][] {
  const groups: Card[][] = [];
  for (const c of ch.cards) {
    if (c.kind === "anotacao" || c.kind === "secao") continue;
    if (c.with && groups.length) groups[groups.length - 1].push(c);
    else groups.push([c]);
  }
  return groups;
}

/* ---------- Onde cada fundo vale ---------- */

/** Vale o mais específico: a etapa mais avançada já alcançada (só apresentações antigas), o capítulo, tudo. */
export function ruleFor(rules: BgRule[], chapter: string, step = 1): BgRule {
  const here = rules.filter((r) => r.chapter === chapter);
  const byStep = here.filter((r) => r.step !== undefined && r.step <= step).sort((a, b) => b.step! - a.step!)[0];
  return byStep ?? here.find((r) => r.step === undefined) ?? rules.find((r) => !r.chapter) ?? { bg: "padrao" };
}

export function placeBg(rules: BgRule[], rule: BgRule, where: Where): BgRule[] {
  const { chapter: _c, step: _s, ...bg } = rule;
  if (where === "tudo") return [bg];
  return [...rules.filter((r) => !r.chapter || !where.includes(r.chapter)), ...where.map((chapter) => ({ ...bg, chapter }))];
}

/** Cores e movimento dos fundos que já estão naquele lugar, sem trocar um pelo outro. */
export function patchBg(rules: BgRule[], patch: Pick<BgRule, "motion" | "tint">, where: Where): BgRule[] {
  if (where === "tudo") return rules.map((r) => ({ ...r, ...patch }));
  const own = where.filter((id) => rules.some((r) => r.chapter === id));
  const kept = rules.map((r) => (r.chapter && own.includes(r.chapter) ? { ...r, ...patch } : r));
  return where.filter((id) => !own.includes(id)).reduce((all, id) => placeBg(all, { ...ruleFor(all, id), ...patch }, [id]), kept);
}

/** Passos da cena de uma etapa, com a revelação do fim. */
export const sceneLength = (c: Card) => (c.scene ? c.scene.steps.length + (c.after ? 1 : 0) : 0);
export const sceneSteps = (group: Card[] | undefined) => Math.max(0, ...(group ?? []).map(sceneLength));

/* ---------- Disposição ---------- */

export type Size = { w: number; h: number };
export type Rect = Size & { x: number; y: number };
export type Edge = { a: string; b: string; look?: Look };
/** O mesmo estilo em todas as linhas do capítulo, feitas à mão ou automáticas. */
export const lineAll = (ch: DeckChapter, look: Look): DeckChapter => ({ ...ch, line: look, links: ch.links?.map((l) => ({ ...l, look })) });

const widths: Partial<Record<CardKind, number>> = {
  titulo: 340, numero: 330, frase: 420, solto: 440, citacao: 360, texto: 330, comparacao: 500, linha: 560, lista: 380, passos: 380,
  mensagem: 310, cena: 680, imagem: 420, video: 520, janela: 480, celular: 250, checkout: 340, icone: 96, forma: 240, anotacao: 200, secao: 700,
};
/** Cartões que aceitam formato; os de colunas, imagem e vídeo precisam da largura toda. */
const shapeable: CardKind[] = ["titulo", "numero", "frase", "solto", "citacao", "texto", "lista", "passos", "mensagem"];
export const canShape = (k: CardKind) => shapeable.includes(k);
export const formOf = (c: Card): FormId | undefined => (canShape(c.kind) || c.kind === "forma" || c.kind === "icone") && isForm(c.look?.shape) ? c.look.shape : undefined;
/** Largura do grupo de ícones, em ícones: cada um cobre um pouco do anterior. */
export const groupSpan = (c: Card) => 1 + 0.76 * Math.max(0, (c.items?.length ?? 1) - 1);
/** Num formato, o texto perde os lados: a largura de partida compensa. */
export const widthOf = (c: Card) => {
  const form = canShape(c.kind) ? formOf(c) : undefined;
  const w = c.mock === "grupo" ? Math.round(mockWidths.grupo * groupSpan(c)) : c.mock ? mockWidths[c.mock] : widths[c.kind];
  return c.w ?? (form && w ? Math.round(w * Math.min(1.5, 100 / (100 - forms[form].inner[1] - forms[form].inner[3]))) : w);
};

/** O desenho do ícone dentro do fundo dele: num formato, ocupa só a parte de dentro do contorno. */
export function iconBox(c: Card): { size: number; pad?: string } {
  const w = widthOf(c)!;
  const form = formOf(c);
  if (!form) return { size: Math.round(w * 0.46) };
  const [t, r, b, l] = forms[form].inner;
  return { size: Math.round(w * Math.min(0.46, Math.min(100 - t - b, 100 - l - r) / 95)), pad: `${t}% ${r}% ${b}% ${l}%` };
}

export const GAP_X = 96;
export const GAP_Y = 52;

/**
 * Posição de cada cartão. O que tem lugar fixo (arrastado) fica onde está; o resto é disposto pelo
 * desenho do capítulo, com o tamanho real medido na tela, para nada se sobrepor.
 */
export function place(ch: DeckChapter, sizes: Record<string, Size>): { rects: Record<string, Rect>; edges: Edge[] } {
  const rects: Record<string, Rect> = {};
  const edges: Edge[] = [...(ch.links ?? [])];
  const size = (c: Card): Size => sizes[c.id] ?? { w: widthOf(c) ?? 300, h: 160 };
  const put = (c: Card, x: number, y: number) => (rects[c.id] = { x: Math.round(x), y: Math.round(y), ...size(c) });

  const linked = ch.cards.filter((c) => linkable(c) && !c.free);
  const free = ch.cards.filter((c) => c.x === undefined);
  for (const c of ch.cards) if (c.x !== undefined) put(c, c.x, c.y ?? 0);

  // Imagem, forma e afins não contam: podem ter lugar fixo sem prender o resto.
  const pinned = ch.cards.some((c) => c.x !== undefined && !byHand(c));
  if (free.length && pinned) {
    // Cartão novo num capítulo já arrumado: entra numa coluna à direita do que existe.
    const done = Object.values(rects);
    const x = Math.max(...done.map((r) => r.x + r.w)) + GAP_X;
    let y = Math.min(...done.map((r) => r.y));
    for (const c of free) y += put(c, x, y).h + GAP_Y;
  } else if (free.length) {
    const notes = free.filter((c) => c.kind === "anotacao");
    const [first, ...rest] = free.filter((c) => c.kind !== "anotacao");
    const column = (cards: Card[], x: number, right = false) => {
      const total = cards.reduce((n, c) => n + size(c).h, 0) + GAP_Y * (cards.length - 1);
      const w = Math.max(0, ...cards.map((c) => size(c).w));
      let y = -total / 2;
      for (const c of cards) y += put(c, right ? x - size(c).w : x, y).h + GAP_Y;
      return w;
    };
    if (first) {
      if (ch.layout === "centro") {
        const s = size(first);
        put(first, -s.w / 2, -s.h / 2);
        const half = Math.ceil(rest.length / 2);
        column(rest.slice(0, half), s.w / 2 + GAP_X);
        column(rest.slice(half), -s.w / 2 - GAP_X, true);
      } else if (ch.layout === "zigue") {
        // Duas faixas, uma acima e outra abaixo da linha do meio.
        const next = [0, 0];
        let x = 0;
        [first, ...rest].forEach((c, i) => {
          const s = size(c);
          const side = i % 2;
          x = Math.max(x, next[side]);
          put(c, x, side ? GAP_Y / 2 : -GAP_Y / 2 - s.h);
          next[side] = x + s.w + GAP_X;
          x += s.w * 0.55;
        });
      } else if (ch.layout === "fluxo") {
        const all = [first, ...rest];
        const per = Math.max(2, Math.ceil(Math.sqrt(all.length * 1.4)));
        const rows = Array.from({ length: Math.ceil(all.length / per) }, (_, i) => all.slice(i * per, i * per + per));
        const wide = (row: Card[]) => row.reduce((n, c) => n + size(c).w, 0) + GAP_X * (row.length - 1);
        const full = Math.max(...rows.map(wide));
        let y = 0;
        // Vai e volta: a fila de baixo começa sob o fim da de cima, para a ligação não cruzar cartão.
        for (const [i, line] of rows.entries()) {
          const row = i % 2 ? [...line].reverse() : line;
          const h = Math.max(...row.map((c) => size(c).h));
          let x = i % 2 ? full - wide(row) : 0;
          for (const c of row) x += put(c, x, y + (h - size(c).h) / 2).w + GAP_X;
          y += h + GAP_Y * 1.4;
        }
      } else {
        const s = size(first);
        put(first, 0, -s.h / 2);
        const cols = rest.length > 4 ? 3 : rest.length > 2 ? 2 : 1;
        const per = Math.ceil(rest.length / cols);
        let x = s.w + GAP_X;
        for (let i = 0; i < rest.length; i += per) x += column(rest.slice(i, i + per), x) + GAP_X;
      }
    }
    let ny = Math.max(0, ...Object.values(rects).map((r) => r.y + r.h)) + GAP_Y;
    const nx = Math.min(0, ...Object.values(rects).map((r) => r.x));
    for (const n of notes) ny += put(n, nx, ny).h + 16;
  }

  // Seções: tracejado entre os cartões da mesma área e de uma área para a outra.
  const areas = ch.layout === "secoes" ? ch.cards.filter((c) => c.kind === "secao" && rects[c.id]) : [];
  const auto = (a: string, b: string, own?: Look) => {
    const look = ch.line ?? own;
    const e = { a, b, ...(look && { look }) };
    if (![...edges, ...(ch.cut ?? [])].some((l) => samePair(l, e))) edges.push(e);
  };
  if (areas.length) {
    const areaOf = (c: Card) => areas.find((s) => within(rects[s.id], rects[c.id]));
    const dash = { dash: true };
    linked.slice(1).forEach((c, i) => areaOf(c) && areaOf(c) === areaOf(linked[i]) && auto(linked[i].id, c.id, dash));
    if (linked[0] && !areaOf(linked[0])) auto(linked[0].id, areas[0].id, dash);
    areas.slice(1).forEach((s, i) => auto(areas[i].id, s.id, dash));
    return { rects, edges: edges.filter((e) => rects[e.a] && rects[e.b]) };
  }

  // Ligações: no mapa e no centro, do título aos vizinhos; nos outros, na ordem das etapas.
  const [head, ...others] = linked;
  others.forEach((c, i) => {
    let from = linked[i];
    if (ch.layout === "centro") from = head;
    else if (ch.layout === "mapa") {
      const cols = others.length > 4 ? 3 : others.length > 2 ? 2 : 1;
      const per = Math.ceil(others.length / cols);
      from = i < per ? head : others[i - per];
    }
    auto(from.id, c.id);
  });
  return { rects, edges: edges.filter((e) => rects[e.a] && rects[e.b]) };
}

export function bounds(list: Rect[]): Rect {
  if (!list.length) return { x: 0, y: 0, w: 800, h: 500 };
  const x = Math.min(...list.map((r) => r.x));
  const y = Math.min(...list.map((r) => r.y));
  return { x, y, w: Math.max(...list.map((r) => r.x + r.w)) - x, h: Math.max(...list.map((r) => r.y + r.h)) - y };
}

/** Recebe linha sem ser pelo Conector. */
/** Aceita linha feita à mão; o ícone não entra nas ligações automáticas. */
export const canLink = (c: Card) => c.kind === "icone" || linkable(c);
export const linkable = (c: Card) => !["anotacao", "forma", "desenho", "icone", "secao"].includes(c.kind);

/** Para o desenho do capítulo arrumar tudo de novo. Enfeite solto (ícone, forma, risco, anotação) fica onde o criador pôs; as seções saem, porque os cartões deixam de estar nelas. */
export const unpin = (cards: Card[]): Card[] => cards.filter((c) => c.kind !== "secao").map((c) => (linkable(c) ? { ...c, x: undefined, y: undefined } : c));

/* ---------- Seções: áreas tracejadas com nome e valor ---------- */

const PAD = 32, TOP = 68;
/** O cartão está na área quando o centro dele está. */
export const within = (s: Rect, r: Rect | undefined) => !!r && r.x + r.w / 2 > s.x && r.x + r.w / 2 < s.x + s.w && r.y + r.h / 2 > s.y && r.y + r.h / 2 < s.y + s.h;
/** A área que envolve estes cartões, com lugar para o nome. */
export const around = (r: Rect): Rect => ({ x: r.x - PAD, y: r.y - TOP, w: r.w + PAD * 2, h: r.h + TOP + PAD });

const hue = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [hi, lo] = [Math.max(r, g, b), Math.min(r, g, b)];
  const d = hi - lo || 1;
  return ((hi === r ? (g - b) / d : hi === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360;
};
/** Uma cor por seção: a de destaque e, depois, as que não se confundem com ela. */
export function sectionColor(i: number, accent: string): string {
  const far = ["#a37bf0", "#5b8bd9", "#2fbf71", "#f2b233", "#e5709b"].filter((c) => Math.abs(((hue(c) - hue(accent) + 540) % 360) - 180) > 30);
  const list = ["destaque", ...far];
  return list[i % list.length];
}

/** Template "Fluxo com seções": reparte os cartões, na ordem, em áreas empilhadas, na divisão que melhor enche a tela. */
export function intoSections(ch: DeckChapter, rects: Record<string, Rect>, accent: string): DeckChapter {
  const old = ch.cards.filter((c) => c.kind === "secao");
  const title = ch.cards.find((c) => c.kind === "titulo");
  const cards = ch.cards.filter((c) => c !== title && linkable(c) && rects[c.id]);
  const split = (n: number) => {
    const rows: Card[][] = [];
    for (let i = 0, left = n; left; left--) rows.push(cards.slice(i, (i += Math.ceil((cards.length - i) / left))));
    const wide = (row: Card[]) => row.reduce((sum, c) => sum + rects[c.id].w, 0) + GAP_X * (row.length - 1);
    const tall = (row: Card[]) => Math.max(180, ...row.map((c) => rects[c.id].h));
    const w = Math.max(640, ...rows.map(wide)) + PAD * 2;
    const h = rows.reduce((sum, r) => sum + tall(r) + TOP + PAD + GAP_Y, 0) + (title ? rects[title.id].h : 0);
    return { rows, wide, tall, w, k: Math.min(16 / w, 9 / h) };
  };
  // Uma seção sozinha não separa nada: com três cartões ou mais, são ao menos duas.
  const least = cards.length > 2 ? 2 : 1;
  const best = Array.from({ length: Math.max(1, Math.ceil(cards.length / 2) - least + 1) }, (_, i) => split(least + i)).reduce((a, b) => (b.k > a.k ? b : a));
  const at: Record<string, { x: number; y: number }> = {};
  let y = 0;
  if (title) {
    at[title.id] = { x: Math.round((best.w - rects[title.id].w) / 2), y };
    y += rects[title.id].h + GAP_Y;
  }
  const areas = best.rows.map((row, i): Card => {
    const h = best.tall(row);
    let x = (best.w - best.wide(row)) / 2;
    for (const c of row) {
      at[c.id] = { x: Math.round(x), y: Math.round(y + TOP + (h - rects[c.id].h) / 2) };
      x += rects[c.id].w + GAP_X;
    }
    const area: Card = {
      look: { color: sectionColor(i, accent) }, ...old[i], id: old[i]?.id ?? newId(), kind: "secao", free: true,
      head: old[i]?.head ?? row.find((c) => c.head)?.head, value: old[i]?.value ?? row.find((c) => c.kind === "numero")?.value,
      x: 0, y: Math.round(y), w: Math.round(best.w), h: Math.round(h + TOP + PAD),
    };
    y += area.h! + GAP_Y;
    return area;
  });
  return { ...ch, layout: "secoes", cards: [...ch.cards.filter((c) => c.kind !== "secao").map((c) => (at[c.id] ? { ...c, ...at[c.id] } : c)), ...areas] };
}

/** Prende todos os cartões onde estão, antes da primeira mudança à mão no capítulo. */
export const pin = (ch: DeckChapter, rects: Record<string, Rect>): DeckChapter => ({
  ...ch,
  cards: ch.cards.map((c) => (rects[c.id] ? { ...c, x: rects[c.id].x, y: rects[c.id].y } : c)),
});

/* ---------- À mão ---------- */

export const titleCard = (title: string): Card => ({ id: newId(), kind: "titulo", text: title });

/** Capítulos só com o título: ponto de partida até o designer preencher. */
export const blankChapters = (source: Source): DeckChapter[] =>
  source.chapters.map((c, i) => ({ id: c.id, title: c.title, layout: layouts[i % layouts.length], cards: [titleCard(c.title)] }));

export function newDeck(id: string, origin: Origin, source: Source, patch: Partial<Deck> = {}): Deck {
  const now = Date.now();
  return {
    id, origin, source, title: source.title, chapters: blankChapters(source), style: fallbackStyle, styles: [fallbackStyle],
    bars: "ajustes", bgs: [], ideas: [], createdAt: now, updatedAt: now, ...patch,
  };
}
