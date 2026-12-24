import { useState, type ReactNode } from "react";
import {
  ChevronsUpDown, Layers, CircleDashed, CircleCheck, RectangleHorizontal, RectangleVertical, Presentation, Smartphone,
  Search, Plus, ChevronRight, ChevronDown, FolderOpen, Trash2, type LucideIcon,
} from "lucide-react";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { ChannelSwitch } from "../../components/ChannelSwitch";
import type { Format } from "./data";
import { useProjects } from "./useProjects";
import { deleteProject } from "../../lib/projectDoc";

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
      <ChannelSwitch netIcon />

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

function DeleteButton({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <span className="groove p-delete">
      <button
        type="button"
        className="btn secondary p-delete-face"
        aria-label={`Excluir ${title}`}
        title="Excluir projeto"
        onClick={(e) => {
          e.stopPropagation(); // a linha inteira abre o projeto
          onClick();
        }}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <Trash2 />
      </button>
    </span>
  );
}

/** Confirmação na própria linha: título e etapa ficam onde estavam; mudam só a segunda linha e as ações. */
function ConfirmDelete({ row, title, error, onCancel, onConfirm, children }: { row: "p-row" | "d-row"; title: string; error: string | null; onCancel: () => void; onConfirm: () => void; children?: ReactNode }) {
  return (
    <div className={`${row} p-confirm`} role="alertdialog" aria-label={`Excluir ${title}?`} onKeyDown={(e) => e.key === "Escape" && onCancel()}>
      <span className="p-title">
        <span className="t">{title}</span>
        <span className="m">{error ? `Não deu para excluir: ${error}` : "Excluir de vez? Não dá para desfazer."}</span>
      </span>
      {children}
      <span className="p-confirm-actions">
        <Button size="apply" autoFocus onClick={onCancel}>
          Cancelar
        </Button>
        <Button size="apply" onClick={onConfirm}>
          Excluir
        </Button>
      </span>
    </div>
  );
}

function Stage({ stage, step }: { stage: string; step: number }) {
  return (
    <span className="p-stage">
      <span className="s">{stage}</span>
      <span className="dots">
        {[0, 1, 2].map((i) => (
          <span key={i} className={i < step ? "done" : i === step ? "now" : ""} />
        ))}
      </span>
    </span>
  );
}

export function Projects({
  situation,
  format,
  onNewProject,
  onOpen,
  onDeleted,
}: {
  situation: Situation;
  format: Format | null;
  onNewProject: () => void;
  onOpen: (p: OpenArgs) => void;
  onDeleted: (id: string) => void;
}) {
  const { real, active, months, counts } = useProjects();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Set<string>>(new Set(["2026-11"]));
  const [confirming, setConfirming] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const ask = (id: string | null) => {
    setFailed(null);
    setConfirming(id);
  };
  async function remove(id: string) {
    try {
      await deleteProject(id);
      onDeleted(id);
      ask(null);
    } catch (e) {
      setFailed(e instanceof Error ? e.message : String(e));
    }
  }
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

      {counts.all === 0 ? (
        <EmptyState icon={FolderOpen} title="Nenhum projeto ainda" radius={18}>
          Cada projeto nasce no Descobrir: você acha o assunto nos outliers, escolhe o título e cria o projeto na ficha. Comece por Novo projeto, no alto.
        </EmptyState>
      ) : (
      <div className="projects-scroll">
        {situation === "feito" && counts.done === 0 && (
          <EmptyState icon={CircleCheck} title="Nenhum projeto feito ainda" radius={18}>
            Ao exportar um roteiro, o projeto passa para cá.
          </EmptyState>
        )}
        {situation !== "feito" && counts.active > 0 && (
          <section className="p-section">
            <div className="p-section-head">
              <h2>Em andamento</h2>
              <span className="mono">{counts.active}</span>
            </div>
            <div className="p-list">
              {activeRows.map((p) => {
                const Icon = activeIcon[p.format];
                if (confirming === p.id)
                  return (
                    <ConfirmDelete key={p.id} row="p-row" title={p.title} error={failed} onCancel={() => ask(null)} onConfirm={() => void remove(p.id)}>
                      <Stage stage={p.stage} step={p.step} />
                    </ConfirmDelete>
                  );
                return (
                  <div key={p.id} className="p-row" role="button" tabIndex={0} onClick={() => onOpen({ id: p.id, title: p.title, format: p.format, stage: p.stage })} onKeyDown={(e) => e.key === "Enter" && onOpen({ id: p.id, title: p.title, format: p.format, stage: p.stage })}>
                    <span className="p-title">
                      <span className="t">{p.title}</span>
                      <span className="m">
                        <Icon />
                        {p.meta}
                      </span>
                    </span>
                    <Stage stage={p.stage} step={p.step} />
                    <span className="p-edited">{p.edited}</span>
                    {real && <DeleteButton title={p.title} onClick={() => ask(p.id)} />}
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

        {situation !== "andamento" && counts.done > 0 && (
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
                        if (confirming === d.id)
                          return <ConfirmDelete key={d.id} row="d-row" title={d.title} error={failed} onCancel={() => ask(null)} onConfirm={() => void remove(d.id)} />;
                        return (
                          <div key={d.id} className="d-row" role="button" tabIndex={0} onClick={() => onOpen({ id: d.id, title: d.title, format: d.format })} onKeyDown={(e) => e.key === "Enter" && onOpen({ id: d.id, title: d.title, format: d.format })}>
                            <span className="t">{d.title}</span>
                            <span className="f">
                              <Icon />
                              {d.label}
                            </span>
                            <span className="len">{d.length}</span>
                            <span className="date">{d.date}</span>
                            {real && <DeleteButton title={d.title} onClick={() => ask(d.id)} />}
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
      )}
    </div>
  );
}
