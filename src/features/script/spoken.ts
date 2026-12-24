/** Texto útil do roteiro: só o que vai ser falado (decisão do usuário, 2026-12-24: indicação de tela não entra). */
import type { Block } from "./data";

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

/** A narração corrida, sem título, nome de seção nem fonte: pronta para colar na voz de IA. */
export const narration = (blocks: Block[]) =>
  blocks.flatMap((b) => (b.kind === "p" ? [b.text] : b.kind === "diff" ? [b.added] : [])).map(stripCues).filter(Boolean).join("\n\n");
