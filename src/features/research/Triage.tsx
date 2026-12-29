import { useState, type KeyboardEvent } from "react";
import { ChevronRight, CircleCheck, CircleDashed, Crosshair, History, RotateCw, Search, Square, SquareCheck, UserRound, X } from "lucide-react";
import { Pill } from "../../components/Pill";
import { Button } from "../../components/Button";
import { Loading } from "../../components/Loading";
import type { PointPlan } from "./api";
import { plannedSources, searches, triageRead, type Level, type Point, type Request } from "./data";

const needLabel = { principal: "Essencial", apoio: "Opcional", nenhuma: "Não precisa" };
const levelName: Record<Level, string> = { nenhuma: "nenhuma", leve: "leve", profunda: "profunda" };

type Props = {
  level: Level;
  onLevel: (l: Level) => void;
  requests: Request[];
  onAddRequest: (text: string) => void;
  onRemoveRequest: (id: string) => void;
  sourcesOff: Set<string>;
  onToggleSource: (id: string) => void;
  /** Projeto real: o que a triagem decidiu. Sem isso, os textos de exemplo do pen. */
  real?: { searches: typeof searches; sources: typeof plannedSources; calls: number; why: string; read: typeof triageRead;
    recommended?: Level;
    /** Cada ponto com o julgamento da triagem, por importância, e se vai ser pesquisado. */
    plan: (PointPlan & { point: Point; on: boolean })[];
    onPoint: (id: string, on: boolean) => void;
    /** Ler o briefing de novo e refazer a pesquisa (só depois de pesquisar). */
    onRedo?: () => void;
    /** Reabrir a pesquisa que esta substituiu. */
    onBack?: () => void;
    /** Achados da pesquisa em uso (sem valor: ainda não pesquisou) e da guardada. */
    inUse?: number;
    kept?: number;
  };
};

const plural = (n: number) => `${n} ${n === 1 ? "achado" : "achados"}`;

/** Pen: "Colunas" da Triagem (H6LZxr). */
export function Triage({ level, onLevel, requests, onAddRequest, onRemoveRequest, sourcesOff, onToggleSource, real }: Props) {
  const list = real?.searches ?? searches;
  const planned = real?.sources ?? plannedSources;
  const chosen = real?.plan.filter((p) => p.on).length ?? 0;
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
              <p className="rs-reco-detail">
                {!real || !real.plan.length
                  ? "Você pode aceitar, trocar o nível ou pular a pesquisa."
                  : chosen === 0
                    ? "Nenhum ponto será pesquisado: o roteiro sai com o briefing e a sua opinião."
                    : `${chosen === 1 ? "Será pesquisado" : "Serão pesquisados"} ${chosen} de ${real.plan.length} pontos do briefing. Você pode mudar na lista abaixo.`}
              </p>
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
                { id: "nenhuma", label: "Nenhuma", sub: "não pesquisar" },
                { id: "leve", label: "Leve", sub: "só o essencial" },
                { id: "profunda", label: "Profunda", sub: real ? "mais completa" : "recomendada" },
              ]}
            />
          </div>
          <div className="rs-why">
            <span className="rs-why-title">{real ? (real.recommended ? `A triagem recomendou a pesquisa ${levelName[real.recommended]}${real.recommended !== level ? `, e você escolheu ${level === "nenhuma" ? "não pesquisar" : `a ${levelName[level]}`}` : ""}` : "Por quê") : "Por que profunda"}</span>
            <p className="rs-why-text">
              {real?.why ??
                "O briefing tem 3 argumentos que dependem de números (jornada, mensagens noturnas) e uma oportunidade que pede dados do Brasil. Sua opinião e suas experiências estão claras, mas ainda sem dado que as sustente. Vale também um contraponto honesto de quem rende mais em casa."}
            </p>
          </div>
        </section>

        <section className="rs-card rs-plan">
          <h2 className="rs-h15">O que a pesquisa vai procurar, ponto a ponto</h2>
          {real?.plan.map((p, i) => (
            <div key={p.id} className="rs-plan-item">
              <div className={p.on ? "rs-judged" : "rs-judged off"}>
                <button type="button" className="rs-check" aria-pressed={p.on} aria-label={`Pesquisar ${p.point.filter}`} title={p.on ? "Não pesquisar este ponto" : "Pesquisar este ponto"} onClick={() => real.onPoint(p.id, !p.on)}>
                  {p.on ? <SquareCheck /> : <Square />}
                </button>
                <span className="rs-search-type">{p.point.filter}</span>
                <span className="rs-judged-text">
                  <span className="rs-judged-title">{p.point.sentence}</span>
                  {p.why && <span className="rs-judged-why">{p.why}</span>}
                  {p.on &&
                    list.filter((s) => s.id === p.id).map((s, n) => (
                      <span key={n} className="rs-judged-q" title={s.reason}>
                        <Search />
                        {s.question}
                      </span>
                    ))}
                  {p.on && !list.some((s) => s.id === p.id) && (
                    <span className="rs-judged-q">
                      <Search />
                      As buscas deste ponto são montadas ao pesquisar.
                    </span>
                  )}
                </span>
                <span className="rs-judged-need">{needLabel[p.need]}</span>
              </div>
              {(i < real.plan.length - 1 || requests.length > 0) && <span className="rs-divider" />}
            </div>
          ))}
          {!real && list.map((s, i) => (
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

        {planned.length > 0 && <section className="rs-card rs-planned">
          <div className="rs-planned-head">
            <h2 className="rs-h15">Fontes previstas</h2>
            <span className="rs-quota">{real ? `${real.calls} ${real.calls === 1 ? "chamada" : "chamadas"}` : "16 chamadas · dentro da cota gratuita"}</span>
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
        </section>}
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
        {!real?.onRedo && <p className="rs-note">Nada é buscado até você clicar em Pesquisar. Para seguir sem pesquisa, escolha “Nenhuma”.</p>}
        {(real?.onRedo || real?.onBack) && (
          <div className="rs-again">
            <div className="rs-version">
              {real.inUse === undefined ? <CircleDashed /> : <CircleCheck className="on" />}
              <span className="rs-version-name">{real.inUse === undefined ? "Pesquisa nova" : "Pesquisa em uso"}</span>
              <span className="rs-version-n">{real.inUse === undefined ? "ainda sem busca" : plural(real.inUse)}</span>
            </div>
            {real.onBack && (
              <button type="button" className="rs-version" title="Trocar pela pesquisa guardada" onClick={real.onBack}>
                <History />
                <span className="rs-version-name">Guardada</span>
                <span className="rs-version-n">{plural(real.kept ?? 0)}</span>
                <ChevronRight />
              </button>
            )}
            {real.onRedo && (
              <Button size="md" icon={<RotateCw />} title="Lê o briefing de novo; a pesquisa em uso fica guardada" onClick={real.onRedo}>
                Refazer a pesquisa
              </Button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
