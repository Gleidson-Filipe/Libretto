/** Projetos reais do SQLite; os exemplos do pen só aparecem com ?ver= (revisão). */
import { useEffect, useState } from "react";
import { ver } from "../../app/route";
import { listProjects, onProjectDeleted, type ProjectDoc } from "../../lib/projectDoc";
import { active, counts, months, type Active, type Done, type Format } from "./data";

const labels: Record<Format, string> = { long: "Long-form", short: "Short", guia: "Guia em tópicos" };

function when(ts: number) {
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(ts).setHours(0, 0, 0, 0)) / 86_400_000);
  if (days <= 0) return `hoje, ${new Date(ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
  return days === 1 ? "ontem" : `há ${days} dias`;
}

function build(list: ProjectDoc[]) {
  const sorted = [...list].sort((a, b) => b.updatedAt - a.updatedAt);
  const open: Active[] = sorted
    .filter((p) => !p.done)
    .map((p) => ({
      id: p.id,
      title: p.title,
      format: p.kind,
      meta: labels[p.kind],
      stage: p.stage,
      step: p.stage === "Briefing" ? 0 : p.stage === "Pesquisa" ? 1 : 2,
      edited: when(p.updatedAt),
    }));
  const groups: { id: string; label: string; count: number; items: Done[] }[] = [];
  for (const p of sorted.filter((x) => x.done)) {
    const d = new Date(p.updatedAt);
    const id = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    let g = groups.find((x) => x.id === id);
    if (!g) {
      const label = d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(" de ", " ");
      groups.push((g = { id, label: label[0].toUpperCase() + label.slice(1), count: 0, items: [] }));
    }
    g.count++;
    const date = d.toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(" de ", " ").replace(".", "");
    g.items.push({ id: p.id, title: p.title, format: p.kind, label: labels[p.kind], length: "", date });
  }
  const of = (f: Format) => list.filter((p) => p.kind === f).length;
  return {
    real: true,
    active: open,
    months: groups,
    counts: { all: list.length, active: open.length, done: list.length - open.length, long: of("long"), short: of("short"), guia: of("guia") },
  };
}

export function useProjects() {
  const [data, setData] = useState(() => (ver ? { real: false, active, months, counts } : build([])));
  useEffect(() => {
    if (ver) return;
    const load = () => void listProjects().then((list) => setData(build(list)));
    load();
    return onProjectDeleted(load);
  }, []);
  return data;
}
