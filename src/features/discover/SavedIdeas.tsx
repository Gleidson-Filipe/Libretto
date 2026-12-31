import { useState } from "react";
import { ChevronDown, FolderPlus, GitFork, Map, MessageSquareText, Search, Trash2, Lightbulb, type LucideIcon } from "lucide-react";
import { deleteIdea, restoreIdea, useIdeas, type StoredIdea } from "../../lib/ideas";
import { ver } from "../../app/route";
import { EmptyState } from "../../components/EmptyState";
import { ConfirmBox } from "../../components/ConfirmBox";
import { UndoNote } from "../../components/UndoNote";
import { Button } from "../../components/Button";
import { Pill } from "../../components/Pill";
import { Choice, type Option } from "../../components/Choice";
import { ideaCounts, savedIdeas, type Origin } from "./supportData";
import "./support.css";

type Filter = "todas" | "salvas" | "projeto";

const originIcon: Record<Origin, LucideIcon> = { dobra: GitFork, mapa: Map, raiox: MessageSquareText, candidato: Search };
const origins: Option[] = [["todas", "Qualquer origem"], ["dobra", "Dobra de nicho"], ["mapa", "Mapa do nicho"], ["raiox", "Raio-x"], ["candidato", "Candidato não usado"]];
const refLabels = ["Formato", "Âncora", "Aposta"];

/** Pen: "Descobrir / Ideias salvas" (SsRKm/A8OBgI). */
export function SavedIdeas({ onContinue }: { onContinue: (title: string) => void }) {
  const [filter, setFilter] = useState<Filter>("todas");
  const [query, setQuery] = useState("");
  const stored = useIdeas();
  /* Exemplos do pen só na revisão (?ver=); no uso real, só as ideias gravadas. */
  const real = !ver;
  const bank = real ? (stored ?? []) : savedIdeas;
  const counts = real
    ? { todas: bank.length, salvas: bank.filter((i) => i.situation === "Salva").length, projeto: bank.filter((i) => i.situation === "Em projeto").length }
    : ideaCounts;
  const [openId, setOpenId] = useState("s1");
  const [origin, setOrigin] = useState("todas");
  const [confirming, setConfirming] = useState<string | null>(null);
  /** A que acabou de ser apagada, enquanto dá para desfazer. */
  const [gone, setGone] = useState<StoredIdea | null>(null);
  function remove(id: string) {
    setConfirming(null);
    setGone(stored?.find((i) => i.id === id) ?? null);
    void deleteIdea(id);
  }

  const q = query.trim().toLowerCase();
  const rows = bank.filter(
    (i) =>
      (origin === "todas" || i.origin === origin) &&
      (filter === "todas" || (filter === "salvas" ? i.situation === "Salva" : i.situation === "Em projeto")) &&
      (!q || [i.title, i.anchor, i.bet].some((t) => t.toLowerCase().includes(q))),
  );

  return (
    <>
      <div className="sp-head">
        <div className="sp-text">
          <h1>Ideias salvas</h1>
          <p>O que sobrou de outros roteiros, do mapa e da dobra de nicho. Escolha uma para continuar no título.</p>
        </div>
        <div className="sp-idea-pill">
          <Pill
            label="Situação das ideias"
            value={filter}
            onChange={setFilter}
            radius={14}
            pad={[11, 18]}
            fontSize={12.5}
            options={[
              { id: "todas", label: "Todas", count: counts.todas },
              { id: "salvas", label: "Salvas", count: counts.salvas },
              { id: "projeto", label: "Em projeto", count: counts.projeto },
            ]}
          />
        </div>
      </div>

      {gone && (
        <UndoNote key={gone.id} onUndo={() => (setGone(null), void restoreIdea(gone))} onGone={() => setGone(null)}>{`Ideia apagada: ${gone.title}`}</UndoNote>
      )}

      {real && bank.length === 0 ? (
        <EmptyState icon={Lightbulb} title="Nenhuma ideia salva">
          Uma ideia entra aqui quando você salva um assunto no Mapa do nicho ou um candidato no Título. Depois, Continuar no título leva a ideia direto aos candidatos.
        </EmptyState>
      ) : (
      <>
      <div className="sp-bank-actions">
        <label className="sp-search">
          <Search />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar ideia" aria-label="Buscar ideia" />
        </label>
        <Choice className="sp-origin" label="Origem" value={origin} options={origins} onChange={setOrigin}>
          {origins.find(([v]) => v === origin)?.[1]}
          <ChevronDown />
        </Choice>
      </div>

      <div className="sp-table" role="table" aria-label="Banco de ideias">
        <div className="sp-row sp-th sp-idea" role="row">
          <span className="c-idea">
            <span className="sp-ref-labels">
              {refLabels.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </span>
            <span>Ideia</span>
          </span>
          <span className="c-checks">Verificações</span>
          <span className="c-situation">Situação</span>
        </div>
        <div className="sp-rows">
          {rows.map((i) => {
            const open = i.id === openId;
            const Icon = originIcon[i.origin];
            return (
              <div key={i.id} className={open ? "sp-line sp-idea open" : "sp-line sp-idea"} role="row" onClick={() => setOpenId(i.id)}>
                <div className="sp-cells">
                  <span className="sp-refs">
                    {i.refs.map((r, n) => (
                      <span key={n} className="sp-ref" style={{ backgroundImage: `url(${r.thumb})` }} title={refLabels[n]}>
                        <span className="sp-mult mono">{r.mult}</span>
                      </span>
                    ))}
                  </span>
                  <span className="sp-idea-text">
                    <span className="sp-name">{i.title}</span>
                    <span className="sp-anchor-bet">
                      <span className="lbl">Âncora</span>
                      <span className="val">{i.anchor}</span>
                      <span className="lbl">·</span>
                      <span className="lbl">Aposta</span>
                      <span className="val">{i.bet}</span>
                    </span>
                    <span className="sp-origin-line">
                      <Icon />
                      {i.originText}
                    </span>
                  </span>
                  <span className="c-checks sp-checks" aria-label="Verificações">
                    {i.checks.map((c, n) => (
                      <span key={n} className={`sp-dot ${c}`} />
                    ))}
                  </span>
                  <span className={i.strong ? "c-situation sp-situation strong" : "c-situation sp-situation"}>{i.situation}</span>
                </div>
                {open && (
                  <div className="sp-idea-actions" onClick={(e) => e.stopPropagation()}>
                    {i.note && <span className="sp-note">{i.note}</span>}
                    <span className="sp-grow" />
                    {real && (
                      <span className="confirm-at">
                        <Button icon={<Trash2 />} aria-expanded={confirming === i.id} onClick={() => setConfirming(confirming === i.id ? null : i.id)}>
                          Apagar
                        </Button>
                        {confirming === i.id && (
                          <ConfirmBox action="Apagar" onCancel={() => setConfirming(null)} onConfirm={() => remove(i.id)}>
                            Apagar esta ideia?
                          </ConfirmBox>
                        )}
                      </span>
                    )}
                    <Button variant="primary" icon={<FolderPlus />} onClick={() => onContinue(i.title)}>
                      Continuar no título
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="sp-legend">
        <span className="sp-legend-item">
          <span className="sp-dot ok small" />
          passou
        </span>
        <span className="sp-legend-item">
          <span className="sp-dot rev small" />
          pede revisão
        </span>
        <span className="sp-legend-item">
          <span className="sp-dot none small" />
          não verificada
        </span>
        <span className="sp-legend-detail">As quatro verificações: específica · eu assistiria · valor óbvio · novo para o público</span>
      </div>
      </>
      )}
    </>
  );
}
