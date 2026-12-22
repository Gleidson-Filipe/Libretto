import { useEffect, useRef, useState } from "react";
import { loadProject, patchProject, reachStage, type ProjectDoc } from "../../lib/projectDoc";
import { useReached } from "../../lib/useReached";
import type { BriefingDoc } from "../briefing/api";
import { callResult, channelLanguage, connectors, customSources, distill, enabledSources, runSearches, triage, type ResearchDoc, type Search as Query } from "./api";
import { research } from "../../lib/backend";
import type { Call } from "./data";
import { ArrowRight, CircleCheck, Library, ListChecks, ListFilter, Search, Square } from "lucide-react";
import type { ScreenProps } from "../../app/route";
import { Pill } from "../../components/Pill";
import { Button } from "../../components/Button";
import { ResearchPanel } from "./ResearchPanel";
import { Triage } from "./Triage";
import { Sources } from "./Sources";
import { Findings } from "./Findings";
import { seedFindings, seedRequests, type Finding, type Level, type Request } from "./data";
import "./research.css";

type Tab = "triagem" | "fontes" | "achados";
/** Onde a pesquisa está: triagem pronta, pesquisando ou parada (achados prontos). */
type Phase = "triagem" | "pesquisando" | "pronta";

const isLink = (t: string) => /^(https?:\/\/|www\.)|\.[a-z]{2,}(\/|$)/i.test(t) && !/\s/.test(t);

/** Etapa Pesquisa do projeto: guias Triagem › Fontes › Achados (pen lIIVs/TL8uM, OGc0X/wo1cq, D6RcA/e02vbn). */
export default function Research(props: ScreenProps) {
  const { ver, project, go, panelOpen } = props;
  const startTab: Tab = ver.includes("achados") ? "achados" : ver.includes("fontes") ? "fontes" : "triagem";
  const [tab, setTab] = useState<Tab>(startTab);
  const [phase, setPhase] = useState<Phase>(startTab === "achados" ? "pronta" : startTab === "fontes" ? "pesquisando" : "triagem");
  const [level, setLevel] = useState<Level>("profunda");
  const [requests, setRequests] = useState<Request[]>(seedRequests);
  const [lateRequests, setLateRequests] = useState<Request[]>([]);
  const [sourcesOff, setSourcesOff] = useState<Set<string>>(new Set());
  const [findings, setFindings] = useState<Finding[]>(seedFindings);

  const guide = project.kind === "guia";
  const [saved, setSaved] = useState<ProjectDoc | null>(null);
  const [data, setData] = useState<ResearchDoc | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const stop = useRef(false);

  useEffect(() => {
    let job: { cancel: () => void } | null = null;
    void loadProject(project.id).then(async (p) => {
      if (!p) return;
      setSaved(p);
      const stored = p.research as ResearchDoc | undefined;
      const empty: ResearchDoc = { level: "leve", why: "", searches: [], requests: [], sourcesOff: [], points: [], groups: [], findings: [], cited: [], ran: false };
      const show = (d: ResearchDoc) => {
        setData(d);
        setLevel(d.level);
        setRequests(d.requests);
        setFindings(d.findings);
        setSourcesOff(new Set(d.sourcesOff));
        setPhase(d.ran ? "pronta" : "triagem");
        setTab(d.ran ? "achados" : "triagem");
      };
      // Triagem montada em outro idioma (ou antes de a pesquisa seguir o canal) e ainda não pesquisada: refaz.
      if (stored && (stored.ran || stored.lang === channelLanguage().code)) return show(stored);
      show({ ...empty, why: "Lendo o briefing…" });
      const task = triage(p);
      job = task;
      try {
        show(await task.done);
      } catch (e) {
        show({ ...empty, why: e instanceof Error ? e.message : String(e) });
      }
    });
    return () => {
      stop.current = true;
      job?.cancel();
    };
  }, [project.id]);

  // Grava a pesquisa a cada mudança (só projetos reais, depois da triagem).
  useEffect(() => {
    if (saved && data?.points.length) {
      void patchProject(saved.id, { research: { ...data, level, requests, findings, sourcesOff: [...sourcesOff] } });
    }
  }, [data, level, requests, findings, sourcesOff]);

  /** Busca nas fontes marcadas e junta os achados. */
  async function search(queries: Query[]) {
    if (!data) return;
    const custom = await customSources();
    const sources = [...enabledSources(), ...custom.map((c) => c.id)].filter((id) => !sourcesOff.has(id));
    stop.current = false;
    setPhase("pesquisando");
    setTab("fontes");
    setProgress({ done: 0, total: queries.length });
    setStatus("Pesquisando");
    try {
      let done = 0;
      const raw = await runSearches(queries, sources, () => stop.current, (g) => {
        if (g.calls.every((c) => c.status !== "buscando")) setProgress({ done: ++done, total: queries.length });
        setData((d) => d && { ...d, groups: [...d.groups.filter((x) => x.id !== g.id), g] });
      }, custom);
      setStatus("Organizando os achados");
      const out = raw.length ? await distill(project.title, data.points, raw, data.cited.length) : { findings: [], cited: [] };
      setFindings((f) => [...f, ...out.findings]);
      setData((d) => d && { ...d, cited: [...d.cited, ...out.cited], ran: true });
      setPhase("pronta");
      setTab("achados");
      setStatus(null);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e));
    }
  }

  /** "Tentar de novo" numa fonte que não respondeu: repete só aquela busca naquela fonte. */
  async function retry(groupId: string, sourceId: string) {
    const group = data?.groups.find((g) => g.id === groupId);
    if (!data || !group?.query) return;
    const setCall = (fn: (c: Call) => Call) =>
      setData((d) => d && { ...d, groups: d.groups.map((g) => (g.id === groupId ? { ...g, calls: g.calls.map((c) => (c.sourceId === sourceId ? fn(c) : c)) } : g)) });
    setCall((c) => ({ ...c, status: "buscando", count: "buscando", reason: undefined }));
    const custom = await customSources();
    try {
      const res = await research.search(group.query, [sourceId], channelLanguage().code, custom);
      const found = res.findings.map((f) => ({ ...f, point: group.pointId ?? "" }));
      setCall((c) => callResult(sourceId, c.source, group.query!, found.length, res.errors[0]?.message));
      if (found.length) {
        const out = await distill(project.title, data.points, found, data.cited.length);
        setFindings((f) => [...f, ...out.findings]);
        setData((d) => d && { ...d, cited: [...d.cited, ...out.cited] });
      }
    } catch (e) {
      setCall((c) => callResult(sourceId, c.source, group.query!, 0, e instanceof Error ? e.message : String(e)));
    }
  }

  const asQuery = (r: Request): Query => ({ id: "op", type: "Seu pedido", question: r.text, query: r.text, reason: "seu pedido" });

  /** "Faltou algo?" e "Aprofundar um ponto". */
  function ask(text: string) {
    const r = newRequest(text);
    setLateRequests((rs) => [...rs, r]);
    if (data) void search([asQuery(r)]).then(() => setLateRequests([]));
  }
  const goNext = () => go({ area: "projeto", step: guide ? "topicos" : "roteiro" });
  /** Avançar ("Seguir…"): grava a etapa alcançada e abre a próxima. */
  const next = () => {
    void reachStage(project.id, guide ? "Tópicos" : "Roteiro").then(goNext);
  };
  const reached = useReached(project.id);

  function newRequest(text: string): Request {
    return { id: `r${Date.now()}`, text, link: isLink(text) };
  }

  function startSearch() {
    if (data) {
      if (level === "nenhuma") return next();
      const queries = level === "leve" ? data.searches.slice(0, 3) : data.searches;
      return void search([...queries, ...requests.map(asQuery)]);
    }
    setPhase("pesquisando");
    setTab("fontes");
  }

  function stopSearch() {
    stop.current = true;
    setPhase("pronta");
    setTab("achados");
  }

  const kept = findings.filter((f) => f.state === "manter" || f.state === "destacar").length;
  const starred = findings.filter((f) => f.state === "destacar").length;
  const undecided = findings.filter((f) => f.state === "decidir").length;
  const researchDetail =
    phase === "triagem"
      ? "triagem: recomendação pronta"
      : phase === "pesquisando"
        ? data ? `pesquisando · ${progress.done} de ${progress.total}` : "pesquisando · 12 de 16 chamadas"
        : `${kept} mantidos · ${starred} destacados · ${undecided} a decidir`;

  const doneIcon = <CircleCheck className="rs-tab-done" />;
  const header = {
    triagem: { title: "Pesquisa", detail: "A triagem lê o briefing e decide quanto pesquisar. Nada é buscado sem você aceitar." },
    fontes: { title: "Pesquisa", detail: "Cada busca responde a um ponto do briefing. Veja o que cada fonte trouxe." },
    achados: { title: "Achados", detail: "Evidências encaixadas nos pontos do briefing. Escolha o que entra no roteiro." },
  }[tab];

  return (
    <>
      {panelOpen && (
        <aside className="panel rs-panel" aria-label="Painel do projeto">
          <ResearchPanel
            project={project}
            researchDetail={researchDetail}
            researchDone={phase === "pronta"}
            onBriefing={() => go({ area: "projeto", step: "briefing" })}
            onNext={reached >= 2 ? goNext : undefined}
          />
        </aside>
      )}
      <main className="main rs-main">
        <header className="rs-head">
          <div className="rs-head-text">
            <h1>{header.title}</h1>
            <p>{header.detail}</p>
          </div>
          <div className="rs-tabs">
            <Pill
              label="Guias da pesquisa"
              value={tab}
              onChange={setTab}
              radius={13}
              pad={[12, 17]}
              fontSize={13}
              options={[
                { id: "triagem", label: <>{tab !== "triagem" && phase !== "triagem" ? doneIcon : <ListFilter />}Triagem</> },
                // Avançar só depois de pesquisar: Fontes e Achados ficam bloqueadas na triagem.
                { id: "fontes", label: <>{tab !== "fontes" && phase === "pronta" ? doneIcon : <Library />}Fontes</>, disabled: phase === "triagem" },
                // Achados só quando a busca terminou (ou foi parada).
                { id: "achados", label: <><ListChecks />Achados</>, disabled: phase !== "pronta" },
              ]}
            />
          </div>
          {tab === "triagem" && (
            <Button variant="primary" size="lg" className="rs-cta" icon={<Search />} onClick={startSearch}>
              Pesquisar
            </Button>
          )}
          {tab === "fontes" && phase === "pesquisando" && (
            <Button size="lg" className="rs-cta" icon={<Square />} onClick={stopSearch}>
              Parar e ver os achados
            </Button>
          )}
          {tab === "fontes" && phase === "pronta" && (
            <Button variant="primary" size="lg" className="rs-cta" icon={<ListChecks />} onClick={() => setTab("achados")}>
              Ver os achados
            </Button>
          )}
          {tab === "achados" && (
            <Button variant="primary" size="lg" className="rs-cta" icon={<ArrowRight />} onClick={next}>
              {guide ? "Seguir para os Tópicos" : "Seguir para o Roteiro"}
            </Button>
          )}
        </header>

        {tab === "triagem" && (
          <Triage
            level={level}
            onLevel={setLevel}
            requests={requests}
            onAddRequest={(t) => setRequests((rs) => [...rs, newRequest(t)])}
            onRemoveRequest={(id) => setRequests((rs) => rs.filter((r) => r.id !== id))}
            sourcesOff={sourcesOff}
            onToggleSource={(id) =>
              setSourcesOff((s) => {
                const n = new Set(s);
                if (n.has(id)) n.delete(id);
                else n.add(id);
                return n;
              })
            }
            onSkip={next}
            real={
              data
                ? {
                    searches: data.searches,
                    sources: connectors,
                    why: data.why,
                    read: [
                      { label: "Briefing", value: `${(saved?.briefing as BriefingDoc | undefined)?.argumentos.length ?? 0} argumentos` },
                      { label: "Opinião", value: (saved?.briefing as BriefingDoc | undefined)?.opinion || "sem opinião" },
                      { label: "Experiências", value: `${(saved?.briefing as BriefingDoc | undefined)?.experiences.length ?? 0} relatos seus` },
                    ],
                  }
                : undefined
            }
          />
        )}
        {tab === "fontes" && (
          <Sources
            lateRequests={lateRequests}
            onAddRequest={ask}
            real={data ? { groups: data.groups, live: [], status: status ?? "Pesquisando", ...progress, running: phase === "pesquisando" } : undefined}
            onRetry={(g, s) => void retry(g, s)}
            onOpenSources={() => go({ area: "ajustes", section: "fontes" })}
          />
        )}
        {tab === "achados" && (
          <Findings
            findings={findings}
            onState={(id, state) => setFindings((fs) => fs.map((f) => (f.id === id ? { ...f, state } : f)))}
            onEdit={(id, text) => setFindings((fs) => fs.map((f) => (f.id === id ? { ...f, text } : f)))}
            onAddRequest={ask}
            real={data ? { points: data.points, cited: data.cited } : undefined}
          />
        )}
      </main>
    </>
  );
}
