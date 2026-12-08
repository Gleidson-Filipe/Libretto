import { useState } from "react";
import {
  ChevronsUpDown, Layers, CircleDashed, CircleCheck, RectangleHorizontal, RectangleVertical, Presentation, Smartphone,
  Search, Plus, ChevronRight, ChevronDown, type LucideIcon,
} from "lucide-react";
import { Button } from "../../components/Button";
import { YoutubeIcon } from "../../components/YoutubeIcon";
import { channelOf, useProfiles as useChannels } from "../../lib/profile";
import type { Format } from "./data";
import { useProjects } from "./useProjects";

export type Situation = "todos" | "andamento" | "feito";

const activeIcon: Record<Format, LucideIcon> = { long: RectangleHorizontal, short: RectangleVertical, guia: Presentation };
const doneIcon: Record<Format, LucideIcon> = { long: RectangleHorizontal, short: Smartphone, guia: Presentation };

type Filters = {
  situation: Situation;
  onSituation: (s: Situation) => void;
  format: Format | null;
  onFormat: (f: Format | null) => void;
};

/** Pen: "Painel" de "Projetos — claro (50 roteiros)" (U7YvDd). */
export function ProjectsPanel({ situation, onSituation, format, onFormat }: Filters) {
  const { counts } = useProjects();
  const channel = channelOf(useChannels().active);
  const situations: { id: Situation; label: string; icon: LucideIcon; n: number }[] = [
    { id: "todos", label: "Todos", icon: Layers, n: counts.all },
    { id: "andamento", label: "Em andamento", icon: CircleDashed, n: counts.active },
    { id: "feito", label: "Feito", icon: CircleCheck, n: counts.done },
  ];
  const formats: { id: Format; label: string; icon: LucideIcon; n: number }[] = [
    { id: "long", label: "Long-form", icon: RectangleHorizontal, n: counts.long },
    { id: "short", label: "Short", icon: RectangleVertical, n: counts.short },
    { id: "guia", label: "Guia em tópicos", icon: Presentation, n: counts.guia },
  ];

  return (
    <>
      <button type="button" className="channel">
        <span className="avatar">{channel.initials}</span>
        <span className="names g3">
          <span className="name">{channel.name}</span>
          <span className="detail net">
            <YoutubeIcon />
            {channel.network} · {channel.language}
          </span>
        </span>
        <ChevronsUpDown />
      </button>

      <section className="panel-group">
        <div className="panel-head">Situação</div>
        {situations.map((s) => {
          const on = situation === s.id;
          const Icon = s.icon;
          return (
            <button key={s.id} type="button" className={on ? "panel-item filter-item on" : "panel-item filter-item"} aria-pressed={on} onClick={() => onSituation(s.id)}>
              <Icon />
              <span className="title">{s.label}</span>
              <span className="meta mono">{s.n}</span>
            </button>
          );
        })}
      </section>

      <section className="panel-group">
        <div className="panel-head">Formato</div>
        {formats.map((f) => {
          const on = format === f.id;
          const Icon = f.icon;
          return (
            <button key={f.id} type="button" className={on ? "panel-item filter-item on" : "panel-item filter-item"} aria-pressed={on} onClick={() => onFormat(on ? null : f.id)}>
              <Icon />
              <span className="title">{f.label}</span>
              <span className="meta mono">{f.n}</span>
            </button>
          );
        })}
      </section>
    </>
  );
}

/** Pen: "Área principal" de "Projetos — claro (50 roteiros)" (U7YvDd). */
type OpenArgs = { id: string; title: string; format: Format; stage?: string };

export function Projects({
  situation,
  format,
  onNewProject,
  onOpen,
}: {
  situation: Situation;
  format: Format | null;
  onNewProject: () => void;
  onOpen: (p: OpenArgs) => void;
}) {
  const { real, active, months, counts } = useProjects();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Set<string>>(new Set(["2026-11"]));
  const q = query.trim().toLowerCase();
  const match = (title: string, f: Format) => (!q || title.toLowerCase().includes(q)) && (!format || format === f);

  const activeRows = active.filter((p) => match(p.title, p.format));

  return (
    <div className="projects">
      <div className="projects-head">
        <h1>Projetos</h1>
        <span className="spacer" />
        <label className="project-search">
          <Search />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar projeto" />
        </label>
        <Button variant="primary" size="create" icon={<Plus />} onClick={onNewProject}>
          Novo projeto
        </Button>
      </div>

      <div className="projects-scroll">
        {situation !== "feito" && (
          <section className="p-section">
            <div className="p-section-head">
              <h2>Em andamento</h2>
              <span className="mono">{counts.active}</span>
            </div>
            <div className="p-list">
              {activeRows.map((p) => {
                const Icon = activeIcon[p.format];
                return (
                  <div key={p.id} className="p-row" role="button" tabIndex={0} onClick={() => onOpen({ id: p.id, title: p.title, format: p.format, stage: p.stage })} onKeyDown={(e) => e.key === "Enter" && onOpen({ id: p.id, title: p.title, format: p.format, stage: p.stage })}>
                    <span className="p-title">
                      <span className="t">{p.title}</span>
                      <span className="m">
                        <Icon />
                        {p.meta}
                      </span>
                    </span>
                    <span className="p-stage">
                      <span className="s">{p.stage}</span>
                      <span className="dots">
                        {[0, 1, 2].map((i) => (
                          <span key={i} className={i < p.step ? "done" : i === p.step ? "now" : ""} />
                        ))}
                      </span>
                    </span>
                    <span className="p-edited">{p.edited}</span>
                    <ChevronRight className="open" />
                  </div>
                );
              })}
              {!real && !q && !format && (
                <span className="show-more">
                  Mostrar mais 4 <ChevronDown />
                </span>
              )}
            </div>
          </section>
        )}

        {situation !== "andamento" && (
          <section className="p-section">
            <div className="p-section-head">
              <h2>Feito</h2>
              <span className="mono">{counts.done}</span>
              <span className="spacer" />
              <span className="group-by">
                Agrupar por mês <ChevronsUpDown />
              </span>
            </div>
            <div className="p-list done">
              {months.map((m, i) => {
                const isOpen = open.has(m.id) || (real && i === 0);
                const items = m.items.filter((d) => match(d.title, d.format));
                return (
                  <div key={m.id} className="month">
                    {i > 0 && <hr />}
                    <button
                      type="button"
                      className={isOpen ? "month-head open" : "month-head"}
                      aria-expanded={isOpen}
                      disabled={m.items.length === 0}
                      onClick={() => {
                        const next = new Set(open);
                        if (isOpen) next.delete(m.id);
                        else next.add(m.id);
                        setOpen(next);
                      }}
                    >
                      {isOpen ? <ChevronDown /> : <ChevronRight />}
                      <span className="l">{m.label}</span>
                      <span className="mono">{m.count}</span>
                    </button>
                    {isOpen &&
                      items.map((d) => {
                        const Icon = doneIcon[d.format];
                        return (
                          <div key={d.id} className="d-row" role="button" tabIndex={0} onClick={() => onOpen({ id: d.id, title: d.title, format: d.format })} onKeyDown={(e) => e.key === "Enter" && onOpen({ id: d.id, title: d.title, format: d.format })}>
                            <span className="t">{d.title}</span>
                            <span className="f">
                              <Icon />
                              {d.label}
                            </span>
                            <span className="len">{d.length}</span>
                            <span className="date">{d.date}</span>
                            <ChevronRight className="open" />
                          </div>
                        );
                      })}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
