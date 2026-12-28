import { Fragment, useState, type FormEvent } from "react";
import { ArrowUp, CircleCheck, CircleDashed, FileText, Loader, TriangleAlert, UserRound } from "lucide-react";
import { callGroups, liveFindings, type Call, type CallGroup, type CallStatus, type Request } from "./data";

const statusIcon: Record<CallStatus, typeof CircleCheck> = { ok: CircleCheck, buscando: Loader, fila: CircleDashed, falhou: TriangleAlert, cota: TriangleAlert };

/** Página sem título chega como endereço: mostra só o site. */
function titled(text: string) {
  try {
    return /^https?:\/\/\S+$/.test(text.trim()) ? `Página de ${new URL(text.trim()).hostname.replace(/^www\./, "")}` : text;
  } catch {
    return text;
  }
}

type Props = {
  /** Fonte que não respondeu: repete só aquela busca, naquela fonte. */
  onRetry?: (groupId: string, sourceId: string) => void;
  /** Cota esgotada ou chave recusada: abre Ajustes › Fontes de pesquisa. */
  onOpenSources?: () => void;
  /** Pedidos feitos depois da triagem (Faltou algo? / Aprofundar um ponto): entram em "Seus pedidos", na fila. */
  lateRequests: Request[];
  onAddRequest: (text: string) => void;
  /** running: a busca está em andamento (senão, mostra a pesquisa concluída). */
  real?: { groups: CallGroup[]; live: { text: string; source: string }[]; status: string; done: number; total: number; running: boolean; failed?: boolean };
};

/** Pen: "Colunas" das Fontes (aTNai). */
export function Sources({ lateRequests, onAddRequest, real, onRetry, onOpenSources }: Props) {
  const done = real?.done ?? 12;
  const total = real?.total ?? 16;
  const [draft, setDraft] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onAddRequest(text);
    setDraft("");
  }

  return (
    <div className="rs-columns">
      <div className="rs-col">
        {/* Fora da rolagem: o andamento fica sempre à vista. */}
        <section className="rs-card rs-progress">
          <div className="rs-progress-line">
            {real?.failed ? <TriangleAlert className="rs-ico15 rs-call-falhou" /> : real && !real.running ? <CircleCheck className="rs-ico15 evidence" /> : <Loader className="rs-ico15" />}
            <span className="rs-h15" role="status">{real && !real.running ? "Pesquisa concluída" : real?.status ?? "Pesquisando"}</span>
            <span className="rs-progress-detail">
              {real ? (real.running ? `${done} de ${total} buscas` : `${real.groups.length} ${real.groups.length === 1 ? "busca feita" : "buscas feitas"}`) : "12 de 16 chamadas · cerca de 40 s"}
            </span>
            <span className="rs-progress-level">{real ? "" : "profunda"}</span>
          </div>
          <div className="rs-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
            <span style={{ width: `${real && !real.running ? 100 : total ? (done / total) * 100 : 0}%` }} />
          </div>
        </section>

        <div className="rs-scroll">
        {(real?.groups ?? callGroups).map((g) => {
          const calls: Call[] = g.mine
            ? [
                ...g.calls,
                ...lateRequests.map((r) => ({
                  source: r.link ? "Seu link" : "Seu pedido",
                  brought: r.text,
                  lang: "PT",
                  count: "na fila",
                  status: "fila" as CallStatus,
                })),
              ]
            : g.calls;
          return (
            <section key={g.id} className="rs-group">
              <div className="rs-group-head">
                {g.mine && <UserRound className="rs-ico13" />}
                <span className="rs-group-point">{g.point}</span>
                <span className="rs-group-search">{g.search}</span>
              </div>
              {calls.map((c, i) => {
                const Icon = statusIcon[c.status];
                return (
                  <Fragment key={i}>
                    {i > 0 && <span className="rs-divider" />}
                    <div className={`rs-call ${c.status}`}>
                      <Icon className={`rs-ico15 rs-call-${c.status}`} />
                      <span className="rs-call-source">{c.source}</span>
                      <span className="rs-call-brought">{c.brought}</span>
                      <span className="rs-call-lang">{c.lang}</span>
                      <span className="rs-call-count mono" title={c.reason}>{c.count}</span>
                      {c.status === "falhou" && c.sourceId && (
                        <button type="button" className="rs-call-action" onClick={() => onRetry?.(g.id, c.sourceId!)}>
                          Tentar de novo
                        </button>
                      )}
                      {c.status === "cota" && (
                        <button type="button" className="rs-call-action" onClick={onOpenSources}>
                          Ver em Ajustes
                        </button>
                      )}
                    </div>
                    {c.docs && (
                      <div className="rs-docs">
                        {c.docs.map((d) => (
                          <div key={d.title} className={d.kept ? "rs-doc" : "rs-doc out"}>
                            <FileText />
                            <span className="rs-doc-title">{d.title}</span>
                            <span className="rs-doc-meta mono">{d.meta}</span>
                            <span className="rs-doc-use">{d.use}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </Fragment>
                );
              })}
            </section>
          );
        })}
        </div>
      </div>

      <aside className="rs-side">
        <h2 className="rs-side-title">O que já apareceu</h2>
        <p className="rs-side-detail">
          {!real ? "Achados em tempo real. O briefing organiza tudo no fim." : real.running ? "O que as fontes trouxeram. No fim, a IA separa os achados por ponto do briefing." : "O que esta pesquisa trouxe."}
        </p>
        {(real?.live ?? liveFindings).map((f, i) => (
          <div key={i} className="rs-live">
            <span className="rs-live-text" title={f.text}>{titled(f.text)}</span>
            <span className="rs-live-source">{f.source}</span>
          </div>
        ))}
        <span className="spacer" />
        <form className="rs-ask" onSubmit={submit}>
          <label className="rs-ask-label" htmlFor="rs-ask-fontes">
            Faltou algo?
          </label>
          <span className="rs-field">
            <input id="rs-ask-fontes" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ex.: dados sobre burnout em devs" />
            <button type="submit" aria-label="Enviar pedido">
              <ArrowUp />
            </button>
          </span>
          <p className="rs-note">O pedido passa pela triagem antes de virar busca.</p>
        </form>
      </aside>
    </div>
  );
}
