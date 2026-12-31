/** Fontes dos Tópicos: o que cada tópico usa. Só contas sobre a pesquisa gravada, sem IA. */
import type { Cited, ResearchDoc } from "../research/api";
import { citedSources, seedFindings, type Finding } from "../research/data";
import type { Topic } from "./data";

export type Base = { findings: Finding[]; cited: Cited[] };

export const seedBase: Base = { findings: seedFindings, cited: citedSources };
export const baseOf = (research: unknown): Base => {
  const r = research as Partial<ResearchDoc> | undefined;
  return { findings: r?.findings ?? [], cited: r?.cited ?? [] };
};

const numbers = (text?: string): string[] => (text ?? "").match(/\d+/g) ?? [];

/** Números das fontes citadas no tópico, na ordem em que aparecem. */
export const citedIn = (t: Topic) => [...new Set(t.items.flatMap((i) => (i.tag?.tone === "fonte" ? numbers(i.tag.label) : [])))];

const kept = (b: Base) => b.findings.filter((f) => f.state !== "descartar");

/** Uma fonte e o que a pesquisa achou nela. */
export function sourceOf(b: Base, n: string) {
  return { source: b.cited.find((c) => c.n === n) ?? { n, title: `Fonte ${n}`, meta: "" }, said: kept(b).filter((f) => numbers(f.sources).includes(n)) };
}
