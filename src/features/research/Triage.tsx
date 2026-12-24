import { useState, type KeyboardEvent } from "react";
import { Crosshair, SkipForward, Square, SquareCheck, UserRound, X } from "lucide-react";
import { Pill } from "../../components/Pill";
import { Button } from "../../components/Button";
import { Loading } from "../../components/Loading";
import { plannedSources, searches, triageRead, type Level, type Request } from "./data";

type Props = {
  level: Level;
  onLevel: (l: Level) => void;
  requests: Request[];
  onAddRequest: (text: string) => void;
  onRemoveRequest: (id: string) => void;
  sourcesOff: Set<string>;
  onToggleSource: (id: string) => void;
  onSkip: () => void;
  /** Projeto real: o que a triagem decidiu. Sem isso, os textos de exemplo do pen. */
  real?: { searches: typeof searches; sources: typeof plannedSources; why: string; read: typeof triageRead };
};

/** Pen: "Colunas" da Triagem (H6LZxr). */
export function Triage({ level, onLevel, requests, onAddRequest, onRemoveRequest, sourcesOff, onToggleSource, onSkip, real }: Props) {
  const list = real?.searches ?? searches;
  const planned = real?.sources ?? plannedSources;
  const [draft, setDraft] = useState("");

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const text = draft.trim();
      if (!text) return;
      onAddRequest(text);
      setDraft("");
    }
  }

  if (real?.why === "Lendo o briefing…") {
    return (
      <div className="rs-columns">
        <div className="rs-scroll">
          <Loading title="Lendo o briefing">A triagem liga cada busca a um ponto do briefing e recomenda o nível da pesquisa.</Loading>
        </div>
      </div>
    );
  }

  return (
    <div className="rs-columns">
      <div className="rs-scroll">
        <section className="rs-card rs-reco">
          <div className="rs-reco-head">
            <div className="rs-reco-text">
              <h2 className="rs-h15">Recomendação da triagem</h2>
              <p className="rs-reco-detail">Você pode aceitar, trocar o nível ou pular a pesquisa.</p>
            </div>
            <Pill
              label="Nível da pesquisa"
              value={level}
              onChange={onLevel}
              radius={13}
              pad={[11, 17]}
              fontSize={13}
              stacked
              options={[
                { id: "nenhuma", label: "Nenhuma", sub: "só a opinião" },
                { id: "leve", label: "Leve", sub: "1–3 buscas por ponto" },
                { id: "profunda", label: "Profunda", sub: "recomendada" },
              ]}
            />
          </div>
          <div className="rs-why">
            <span className="rs-why-title">{real ? "Por que" : "Por que profunda"}</span>
            <p className="rs-why-text">
              {real?.why ??
                "O briefing tem 3 argumentos que dependem de números (jornada, mensagens noturnas) e uma oportunidade que pede dados do Brasil. Sua opinião e suas experiências estão claras, mas ainda sem dado que as sustente. Vale também um contraponto honesto de quem rende mais em casa."}
            </p>
          </div>
        </section>

        <section className="rs-card rs-plan">
          <h2 className="rs-h15">O que a pesquisa vai procurar, ponto a ponto</h2>
          {list.map((s, i) => (
            <div key={i} className="rs-plan-item">
              <div className="rs-search">
                <span className="rs-search-type">{s.type || "Pesquisa"}</span>
                <span className="rs-search-q">{s.question}</span>
                <span className="rs-search-why">{s.reason}</span>
              </div>
              {(i < list.length - 1 || requests.length > 0) && <span className="rs-divider" />}
            </div>
          ))}
          {requests.map((r, i) => (
            <div key={r.id} className="rs-plan-item">
              <div className="rs-search">
                <span className="rs-search-type mine">
                  <UserRound />
                  Você
                </span>
                <span className="rs-search-q">{r.text}</span>
                <span className="rs-search-why">{r.link ? "seu link" : "seu pedido"}</span>
                <button type="button" className="rs-remove" aria-label="Remover pedido" onClick={() => onRemoveRequest(r.id)}>
                  <X />
                </button>
              </div>
              {i < requests.length - 1 && <span className="rs-divider" />}
            </div>
          ))}
          <label className="rs-obs">
            <span className="rs-obs-head">
              <Crosshair />
              Observações e pedidos de pesquisa
            </span>
            <textarea
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKey}
              placeholder="Diga o que mais quer que o agente pesquise, cole um link ou um texto. Ex.: “procure se alguma empresa voltou atrás depois de liberar o offline”."
            />
            <span className="rs-obs-note">Cada pedido vira uma busca acima e passa pela triagem.</span>
          </label>
        </section>

        <section className="rs-card rs-planned">
          <div className="rs-planned-head">
            <h2 className="rs-h15">Fontes previstas</h2>
            <span className="rs-quota">{real ? `${(list.length + requests.length) * (planned.length - sourcesOff.size)} chamadas` : "16 chamadas · dentro da cota gratuita"}</span>
          </div>
          {planned.map((s) => {
            const on = !sourcesOff.has(s.id);
            return (
              <div key={s.id} className={on ? "rs-src" : "rs-src off"}>
                <button type="button" className="rs-check" aria-pressed={on} aria-label={`Incluir ${s.name}`} onClick={() => onToggleSource(s.id)}>
                  {on ? <SquareCheck /> : <Square />}
                </button>
                <span className="rs-src-name">{s.name}</span>
                <span className="rs-src-purpose">{s.purpose}</span>
                <span className="rs-src-lang">{s.lang}</span>
                <span className="rs-src-quota mono">{s.quota}</span>
              </div>
            );
          })}
        </section>
      </div>

      <aside className="rs-side">
        <h2 className="rs-side-title">O que a triagem leu</h2>
        {(real?.read ?? triageRead).map((r) => (
          <div key={r.label} className="rs-read">
            <span className="rs-read-label">{r.label}</span>
            <span className="rs-read-value">{r.value}</span>
          </div>
        ))}
        <span className="spacer" />
        <div className="rs-exits">
          <span>
            <Button className="rs-skip" icon={<SkipForward />} onClick={onSkip}>
              Pular e seguir só com a opinião
            </Button>
          </span>
          <p className="rs-note">Nenhuma API é chamada até você clicar em Pesquisar.</p>
        </div>
      </aside>
    </div>
  );
}
