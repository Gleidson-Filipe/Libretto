import { Fragment, useState, type FormEvent } from "react";
import { ArrowUp, Check, CircleCheck, CircleDot, CircleX, Pencil, Star, TriangleAlert, X } from "lucide-react";
import { Button } from "../../components/Button";
import { Loading } from "../../components/Loading";
import { citedSources, points, type Finding, type FindingState, type Point } from "./data";

const stateIcon: Record<FindingState, typeof Star> = { destacar: Star, manter: CircleCheck, decidir: CircleDot, descartar: CircleX };

const actions: { state: FindingState; icon: typeof Check; label: string }[] = [
  { state: "manter", icon: Check, label: "Manter" },
  { state: "destacar", icon: Star, label: "Destacar" },
  { state: "descartar", icon: X, label: "Descartar" },
];

type Props = {
  findings: Finding[];
  onState: (id: string, state: FindingState) => void;
  onEdit: (id: string, text: string) => void;
  onAddRequest: (text: string) => void;
  /** "Pesquisar mais" num ponto sem achados: buscas novas só para ele. */
  onMore?: (point: Point) => void;
  /** Pontos pesquisando agora (busy) ou cuja pesquisa falhou. */
  runs?: Record<string, { text: string; busy: boolean }>;
  real?: { points: Point[]; cited: { n: string; title: string; meta: string }[]; searched: Set<string>; planned: Set<string> };
};

/** Pen: "Colunas" dos Achados (SSu1y). */
export function Findings({ findings, onState, onEdit, onAddRequest, onMore, runs, real }: Props) {
  const all = real?.points ?? points;
  const cited = real?.cited ?? citedSources;
  const [filter, setFilter] = useState<string>("todos");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const shown = filter === "todos" ? all : all.filter((p) => p.id === filter);

  function submit(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onAddRequest(text);
    setDraft("");
  }

  return (
    <div className="rs-columns">
      <div className="rs-briefing">
        <div className="rs-filters" role="group" aria-label="Filtrar por ponto do briefing">
          <button type="button" className="rs-filter" aria-pressed={filter === "todos"} onClick={() => setFilter("todos")}>
            Todos <span className="mono">{findings.length}</span>
          </button>
          {all.map((p) => {
            const n = findings.filter((f) => f.point === p.id).length;
            return (
              <button key={p.id} type="button" className="rs-filter" aria-pressed={filter === p.id} onClick={() => setFilter(p.id)}>
                {p.filter} <span className={n === 0 ? "mono caution" : "mono"}>{n}</span>
              </button>
            );
          })}
        </div>

        <div className="rs-scroll">
          <section className="rs-card rs-points">
            {shown.map((p) => {
              const items = findings.filter((f) => f.point === p.id);
              return (
                <Fragment key={p.id}>
                  <div className="rs-point">
                    <span className="rs-point-label">{p.label}</span>
                    <span className="rs-point-sentence">{p.sentence}</span>
                  </div>
                  {runs?.[p.id]?.busy && (
                    <div className="rs-point-loading">
                      <Loading title="Pesquisando este ponto" radius={11}>{runs[p.id].text}</Loading>
                    </div>
                  )}
                  {items.length === 0 && !runs?.[p.id]?.busy && (p.empty || real) && (
                    <div className="rs-empty">
                      <TriangleAlert />
                      <span className="rs-empty-text">{runs?.[p.id]?.text ?? p.empty ?? (real?.searched.has(p.id) ? "As fontes não trouxeram nada útil para este ponto." : real?.planned.has(p.id) ? "A busca deste ponto ainda não foi feita." : "A triagem achou que este ponto não precisa de busca.")}</span>
                      <span className="rs-more">
                        <Button className="rs-more-btn" onClick={() => (onMore ? onMore(p) : onAddRequest(p.sentence))}>{runs?.[p.id] ? "Tentar de novo" : "Pesquisar mais"}</Button>
                      </span>
                    </div>
                  )}
                  {items.map((f) => {
                    const Icon = stateIcon[f.state];
                    return (
                      <div key={f.id} className={`rs-ev ${f.state}`}>
                        <Icon className="rs-ev-state" />
                        {editing === f.id ? (
                          <textarea
                            className="rs-ev-edit"
                            autoFocus
                            rows={2}
                            defaultValue={f.text}
                            aria-label="Editar evidência"
                            onBlur={(e) => {
                              const text = e.target.value.trim();
                              if (text) onEdit(f.id, text);
                              setEditing(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                e.currentTarget.blur();
                              }
                              if (e.key === "Escape") setEditing(null);
                            }}
                          />
                        ) : (
                          <span className="rs-ev-text">{f.text}</span>
                        )}
                        <span className="rs-ev-src mono">{f.sources}</span>
                        <span className="rs-actions">
                          {actions.map((a) => {
                            const A = a.icon;
                            const on = f.state === a.state;
                            return (
                              <span key={a.state} className="groove rs-act">
                                <button
                                  type="button"
                                  className={on ? "btn secondary rs-act on" : "btn secondary rs-act"}
                                  aria-pressed={on}
                                  aria-label={a.label}
                                  title={a.label}
                                  onClick={() => onState(f.id, on ? "decidir" : a.state)}
                                >
                                  <A />
                                </button>
                              </span>
                            );
                          })}
                        </span>
                        <button type="button" className="rs-ev-editbtn" aria-label="Editar" title="Editar" onClick={() => setEditing(f.id)}>
                          <Pencil />
                        </button>
                      </div>
                    );
                  })}
                </Fragment>
              );
            })}
          </section>
        </div>
      </div>

      <aside className="rs-side rs-cited">
        <h2 className="rs-side-title">Fontes citadas</h2>
        {cited.map((s) => (
          <div key={s.n} className="rs-cite">
            <span className="rs-cite-n mono">{s.n}</span>
            <span className="rs-cite-text">
              <span className="rs-cite-title">{s.title}</span>
              <span className="rs-cite-meta">{s.meta}</span>
            </span>
          </div>
        ))}
        {!real && <span className="rs-cite-more">+ 3 fontes lidas e não citadas</span>}
        <span className="spacer" />
        <form className="rs-ask" onSubmit={submit}>
          <label className="rs-ask-label" htmlFor="rs-ask-achados">
            Aprofundar um ponto
          </label>
          <span className="rs-field">
            <input id="rs-ask-achados" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ex.: mais casos como o de Portugal" />
            <button type="submit" aria-label="Enviar pedido">
              <ArrowUp />
            </button>
          </span>
          <p className="rs-note">Passa pela triagem antes de virar busca.</p>
        </form>
      </aside>
    </div>
  );
}
