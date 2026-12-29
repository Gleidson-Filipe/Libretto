/** Texto útil do roteiro: só o que vai ser falado (decisão do usuário, 2026-12-24: indicação de tela não entra). */
import type { Block } from "./data";
import { fewerStumbles } from "./stumbles";

/** "(tela: …)", "[on screen: …]", "(b-roll: …)": indicação para edição, em qualquer idioma que a IA use. */
const CUE = /[ \t]*[([]\s*(?:tela|texto na tela|na tela|visual|imagem|c[âa]mera|corte|cena|som|m[úu]sica|efeito|screen|on[- ]screen|on[- ]screen text|text on screen|image|camera|cut|cut to|scene|sound|music|b-?roll|sfx|pantalla|en pantalla|imagen)\s*:[^)\]]*[)\]]/gi;

export const stripCues = (text: string) => text.replace(CUE, "").replace(/^[ \t]+/gm, "").trim();

/** Tira as indicações dos parágrafos; o que era só indicação sai. Devolve a mesma lista se não havia nenhuma. */
export function spokenOnly(blocks: Block[]): Block[] {
  let changed = false;
  const next = blocks.flatMap((b): Block[] => {
    if (b.kind !== "p") return [b];
    const text = stripCues(b.text);
    if (text === b.text.trim()) return [b];
    changed = true;
    return text ? [{ ...b, text }] : [];
  });
  return changed ? next : blocks;
}

/** Tira o excesso de palavra repetida e gaguejo. Devolve a mesma lista se não havia nada a tirar. */
export function calmer(blocks: Block[]): Block[] {
  const paragraphs = blocks.filter((b): b is Extract<Block, { kind: "p" }> => b.kind === "p");
  const texts = fewerStumbles(paragraphs.map((p) => p.text));
  if (texts.every((t, i) => t === paragraphs[i].text)) return blocks;
  const next = new Map(paragraphs.map((p, i) => [p.id, texts[i]]));
  return blocks.map((b) => (b.kind === "p" ? { ...b, text: next.get(b.id) ?? b.text } : b));
}

/** Lacuna para alguém preencher ("[VERIFICAR: horas de uso]", "[insert number]"): a voz leria em voz alta. */
const HOLE = /\[[^\]\n]{3,}\]|\bVERIFICAR\b/;
export const hasHole = (text: string) => HOLE.test(text);

/** Última trava, sem IA: a frase com lacuna que passou pelos reparos sai inteira. */
export function dropHoles(blocks: Block[]): Block[] {
  return blocks.flatMap((b): Block[] => {
    if (b.kind !== "p" || !hasHole(b.text)) return [b];
    // A lacuna pode ter ponto dentro: vira um sinal só antes de separar as frases.
    const text = b.text.replace(/\[[^\]\n]{3,}\]/g, "\u0000").split(/(?<=[.!?…]["”’)]?)\s+/).filter((s) => !s.includes("\u0000") && !hasHole(s)).join(" ").trim();
    return text ? [{ ...b, text }] : [];
  });
}

/** "So, …", "And …", "Então, …" abrindo o vídeo: parece trecho puxado do meio (usuário, 2026-12-28). */
const CARRY = /^(?:so|and|but|well|anyway|então|e|mas|aí|bom)(?:,\s*|\s+)(?=\p{L})/iu;
/** A primeira frase do vídeo é começo: a emenda sai, sem IA. */
export function freshStart(blocks: Block[]): Block[] {
  const at = blocks.findIndex((b) => b.kind === "p");
  const first = blocks[at];
  if (first?.kind !== "p" || !CARRY.test(first.text)) return blocks;
  const text = first.text.replace(CARRY, "").replace(/^\p{L}/u, (c) => c.toUpperCase());
  return blocks.map((b, i) => (i === at ? { ...first, text } : b));
}

/** A narração corrida, sem título, nome de seção nem fonte: pronta para colar na voz de IA. */
export const narration = (blocks: Block[]) =>
  blocks.flatMap((b) => (b.kind === "p" ? [b.text] : b.kind === "diff" ? [b.added] : [])).map(stripCues).filter(Boolean).join("\n\n");
