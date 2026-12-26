/**
 * Reescrita de um trecho que encaixa no resto: a IA lê o roteiro inteiro e devolve o trecho novo mais os
 * parágrafos que dependiam do antigo. Cada um vira um diff, ligado ao principal por `with`.
 */
import type { Block } from "./data";

export type Revision = { text: string; changes?: { id: string; text: string }[] };

const spoken = (b: Block | undefined) => (b?.kind === "p" ? b.text : b?.kind === "diff" ? b.added : null);

/** `seen`: o roteiro que a IA leu; parágrafo que o criador mudou enquanto isso fica como está. */
export function applyRevision(blocks: Block[], seen: Block[], id: string, before: string, revision: Revision, note: string, request?: string): Block[] {
  const changes = new Map((revision.changes ?? []).filter((c) => c.id !== id && c.text?.trim()).map((c) => [String(c.id), c.text.trim()]));
  const read = new Map(seen.map((b) => [b.id, spoken(b)]));
  return blocks.map((b): Block => {
    if (b.kind === "section") return b;
    if (b.id === id) return b.kind === "diff" ? { ...b, added: revision.text, note, request } : { id, kind: "diff", removed: before, added: revision.text, note, request, source: b.source };
    const text = changes.get(b.id);
    if (!text || text === spoken(b) || read.get(b.id) !== spoken(b)) return b;
    if (b.kind === "diff") return b.with === id ? { ...b, added: text } : b;
    return { id: b.id, kind: "diff", removed: b.text, added: text, note: "Ajustado para encaixar", source: b.source, with: id };
  });
}

/** Mudanças de um pedido sobre o roteiro todo: a primeira é a principal, e as outras se ligam a ela. */
export function applyWhole(blocks: Block[], seen: Block[], changes: { id: string; text: string }[], note: string): { blocks: Block[]; main?: string } {
  const read = new Map(seen.map((b) => [b.id, spoken(b)]));
  const wanted = new Map(changes.map((c) => [c.id, c.text.trim()]));
  let main: string | undefined;
  const next = blocks.map((b): Block => {
    const text = wanted.get(b.id);
    // Parágrafo com mudança esperando decisão, ou mexido pelo criador enquanto isso, fica como está.
    if (b.kind !== "p" || text === undefined || text === b.text || read.get(b.id) !== b.text) return b;
    const link = main;
    main ??= b.id;
    return { id: b.id, kind: "diff", removed: b.text, added: text, note, source: b.source, with: link, whole: true };
  });
  return { blocks: next, main };
}

/** Até aqui, mudança no roteiro todo se decide trecho a trecho; acima disso, é uma versão inteira (uma decisão só). */
const FEW = 5;
/** Parágrafos da versão nova que espera decisão; vazio quando não há ou são poucos. */
export function newVersion(blocks: Block[]): string[] {
  const ids = blocks.filter((b) => b.kind === "diff" && b.whole).map((b) => b.id);
  return ids.length > FEW ? ids : [];
}

/** Os ajustes que dependem deste trecho, direta ou indiretamente, na ordem do texto. */
export function linkedTo(blocks: Block[], id: string): string[] {
  const all = new Set([id]);
  for (let size = 0; size !== all.size; ) {
    size = all.size;
    for (const b of blocks) if (b.kind === "diff" && b.with && all.has(b.with)) all.add(b.id);
  }
  return blocks.filter((b) => b.id !== id && all.has(b.id)).map((b) => b.id);
}

/** Aceitar vale só para este trecho (ou para todos, com `all`); rejeitar desfaz também os ajustes que dependiam dele. */
export function settle(blocks: Block[], id: string, accept: boolean, all = false): Block[] {
  const ids = new Set([id, ...(all || !accept ? linkedTo(blocks, id) : [])]);
  return blocks.flatMap((b): Block[] => {
    if (b.kind !== "diff" || !ids.has(b.id)) return [b];
    if (!accept) return [{ id: b.id, kind: "p", text: b.removed, source: b.source }];
    // Vazio corta o parágrafo; linha em branco divide em mais de um.
    const texts = b.added.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean);
    return texts.map((text, i) => ({ id: i ? `${b.id}-${Date.now().toString(36)}${i}` : b.id, kind: "p", text, source: i === texts.length - 1 ? b.source : undefined }));
  });
}
