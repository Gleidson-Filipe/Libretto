/** Reparo pontual: a IA devolve só os parágrafos que mudam, e o script troca no roteiro (sem reescrever o resto). */
export type Draft = { sections: { title: string; paragraphs: { text: string; source?: string }[] }[] };
/** id: "2.1" (seção.parágrafo). text vazio apaga; linha em branco divide em mais de um parágrafo. */
export type Repair = { changes?: { id: string; text: string; source?: string }[]; titles?: { n: number; title: string }[] };

export function applyRepair(draft: Draft, repair: Repair): Draft {
  const changes = new Map((repair.changes ?? []).filter((c) => typeof c.text === "string").map((c) => [String(c.id), c]));
  const titles = new Map((repair.titles ?? []).filter((t) => t.title?.trim()).map((t) => [Number(t.n), t.title.trim()]));
  const sections = draft.sections.map((s, i) => ({
    title: titles.get(i + 1) ?? s.title,
    paragraphs: s.paragraphs.flatMap((p, j) => {
      const change = changes.get(`${i + 1}.${j + 1}`);
      if (!change) return [p];
      const texts = change.text.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean);
      // A fonte fica no último pedaço, onde a etiqueta aparece.
      return texts.map((text, k) => ({ text, source: k === texts.length - 1 ? (change.source ?? p.source) : undefined }));
    }),
  }));
  return { sections: sections.filter((s) => s.paragraphs.length) };
}
