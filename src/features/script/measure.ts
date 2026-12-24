/**
 * Medidor do roteiro, sem IA: porte de scripts/medir_roteiro.py do roteiro-youtube (paullabs, MIT).
 * Emite alertas, não veredito. As listas de termos são em português, como no original;
 * em outro idioma só valem as medidas que não dependem de palavra (ritmo das frases, percentuais).
 */

import { rhythmAlert } from "./rhythm";

const WORD = /[A-Za-zÀ-ÖØ-öø-ÿ0-9]+(?:[-’'][A-Za-zÀ-ÖØ-öø-ÿ0-9]+)*/g;
const SENTENCE = /[^.!?]+[.!?]+|[^.!?]+$/g;

const LINK = /\b(?:só que|porque|por isso|mas|agora que|com isso|então|aí|e é por isso|acontece que|o problema (?:é|disso)|isso significa|depois disso|a partir daí)\b/i;
const PAYOFF = /\b(?:por exemplo|olha (?:só|aqui|isso)|repara|vou (?:te )?mostrar|na prática|isso significa|a diferença é|funciona assim|pensa (?:num|numa|em)|aqui (?:ó|está|tá)|veja|imagina|não é (?:um|uma|o|a)|ao invés de)\b/gi;
const SUPERLATIVES = ["incr[ií]ve", "absurd", "revolucion[aá]ri", "insan", "inacredit[aá]ve", "impressionant", "sensaciona", "brutal", "gigantesc", "espetacular", "surrea", "bizarr", "explodir", "m[aá]gic"];
const CLICHES = ["você sabia que", "neste vídeo", "nesse vídeo vamos", "prepare-se", "prepara que", "mergulhar", "no mundo de hoje", "nos dias de hoje", "é aqui que a mágica", "sem mais delongas", "fica até o final", "não se esqueça de"];
const CTA: Record<string, RegExp> = {
  inscrição: /\b(?:se inscrev|inscreva-se|inscreva)\w*/gi,
  comentário: /\bcomenta\w*|deixa nos comentários/gi,
  compra: /\b(?:compre|assine|contrate|aproveite)\b/gi,
};
const PERCENT = /\b\d{1,3}\s?%/g;

const words = (t: string) => t.match(WORD) ?? [];

export type Measured = { words: number; alerts: string[] };

/**
 * sections: o texto falado de cada seção, na ordem. sourced: textos dos parágrafos que têm fonte.
 * portuguese: só então valem as medidas por lista de palavras; em outro idioma elas acusariam sempre.
 */
export function measure(sections: string[], sourced: Set<string> = new Set(), portuguese = true): Measured {
  const text = sections.join("\n\n");
  const total = words(text).length;
  const at = (index: number) => words(text.slice(0, index)).length;
  const alerts: string[] = [];

  // O original acusava frase longa; isso achatava o ritmo. Vale a faixa medida em gente falando (`rhythm.ts`).
  const flat = rhythmAlert(text);
  if (flat) alerts.push(flat);

  const low = text.toLowerCase();
  const cliches = CLICHES.filter((c) => low.includes(c));
  if (cliches.length) alerts.push("Frases de anúncio ou de IA: " + cliches.join(", "));

  const pay = [...text.matchAll(PAYOFF)];
  if (!portuguese) {
    // sem lista de marcadores neste idioma
  } else if (!pay.length) alerts.push("Nenhum marcador de pagamento concreto (exemplo, demonstração). O texto pode estar só explicando.");
  else {
    const w = at(pay[0].index ?? 0);
    if (total >= 800 && (w / total) * 100 > 15) alerts.push(`Primeiro pagamento concreto só aos ${Math.round((w / total) * 100)}% do roteiro. Antecipe a primeira demonstração ou exemplo.`);
    else if (total < 800 && w > 120) alerts.push(`Primeiro pagamento concreto na palavra ${w}.`);
  }

  if (portuguese && sections.length >= 4) {
    let loose = 0;
    for (let i = 1; i < sections.length; i++) {
      const prev = (sections[i - 1].match(SENTENCE) ?? []).map((s) => s.trim()).filter(Boolean);
      const first = (sections[i].match(SENTENCE) ?? [""])[0];
      const last = prev[prev.length - 1] ?? "";
      if (!(LINK.test(first) || LINK.test(last) || last.endsWith("?"))) loose++;
    }
    if (loose / (sections.length - 1) >= 0.6) alerts.push(`${loose} de ${sections.length - 1} seções começam sem ligação com a anterior. Candidato a catálogo: confira se a ordem pode ser embaralhada sem perda.`);
  }

  const supers = SUPERLATIVES.flatMap((r) => low.match(new RegExp(`(?<!\\w)${r}\\w*`, "g")) ?? []);
  if (supers.length >= 2) alerts.push("Superlativos empilhados: " + [...new Set(supers)].join(", "));

  const unsourced = sections.flatMap((s) => s.split(/\n+/)).filter((p) => /\b\d{1,3}\s?%/.test(p) && !sourced.has(p.trim()));
  if (unsourced.length) alerts.push("Percentuais em parágrafo sem fonte: " + unsourced.map((p) => (p.match(PERCENT) ?? []).join(" ")).join(", "));

  for (const [name, re] of Object.entries(CTA)) {
    const hit = [...text.matchAll(re)][0];
    if (!hit) continue;
    const w = at(hit.index ?? 0);
    if ((w / Math.max(total, 1)) * 100 < 10 || (name !== "compra" && w <= 160)) alerts.push(`Pedido de ${name} na palavra ${w}, antes de entregar valor. O pedido vai depois do conteúdo.`);
  }
  return { words: total, alerts };
}
