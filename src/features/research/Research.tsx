import { useEffect, useRef, useState } from "react";
import { loadProject, patchProject, reachStage, type ProjectDoc } from "../../lib/projectDoc";
import { useReached } from "../../lib/useReached";
import { visionSummary, type BriefingDoc } from "../briefing/api";
import { availableSources, basisOf, basisOfStored, callResult, channelLanguage, customSources, distill, mixSources, moreSearches, REQUEST, runSearches, searchesFor, sourcesFor, triage, wanted, type Raw, type ResearchDoc, type Search as Query, type SourceInfo } from "./api";
import { research } from "../../lib/backend";
import type { Call } from "./data";
import { ArrowRight, CircleCheck, Library, ListChecks, ListFilter, RotateCw, Search, Square } from "lucide-react";
import type { ScreenProps } from "../../app/route";
import { Pill } from "../../components/Pill";
import { Button } from "../../components/Button";
import { ResearchPanel } from "./ResearchPanel";
import { Triage } from "./Triage";
import { Sources } from "./Sources";
import { Findings } from "./Findings";
import { seedFindings, seedRequests, type Finding, type Level, type Point, type Request } from "./data";
import "./research.css";

type Tab = "triagem" | "fontes" | "achados";
/** Onde a pesquisa está: triagem pronta, pesquisando ou parada (achados prontos). */
type Phase = "triagem" | "pesquisando" | "pronta";

const isLink = (t: string) => /^(https?:\/\/|www\.)|\.[a-z]{2,}(\/|$)/i.test(t) && !/\s/.test(t);

const READING = "Lendo o briefing…";

const EMPTY: ResearchDoc = { level: "leve", why: "", searches: [], requests: [], sourcesOff: [], points: [], groups: [], findings: [], cited: [], ran: false };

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
  /** Fontes ligadas em Ajustes. */
  const [available, setAvailable] = useState<SourceInfo[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const stop = useRef(false);
  /** O que a pesquisa faz agora; null quando terminou ou falhou. */
  const [run, setRun] = useState<"buscando" | "parando" | "organizando" | null>(null);
  /** Resultados brutos, conforme chegam ("O que já apareceu"). */
  const [live, setLive] = useState<{ text: string; source: string }[]>([]);
  /** Se a IA falhar ao organizar, o que já foi buscado fica aqui para tentar de novo. */
  const pending = useRef<Raw[]>([]);
  /** Pontos com "Pesquisar mais" em andamento, ou com o motivo da falha (busy: false). */
  const [pointRuns, setPointRuns] = useState<Record<string, { text: string; busy: boolean }>>({});
  /** A triagem de "Refazer a pesquisa" falhou: a pesquisa que estava aberta continua. */
  const [redoError, setRedoError] = useState<string | null>(null);
  /** Quantas fontes já foram citadas: a numeração continua daqui, mesmo com buscas de pontos em paralelo. */
  const citedCount = useRef(0);
  /** A tela foi fechada. */
  const gone = useRef(false);

  /** Triagem em andamento. */
  const triaging = useRef<{ cancel: () => void } | null>(null);

  /** Abre uma pesquisa na tela. */
  function show(doc: ResearchDoc, p: ProjectDoc) {
    // Pesquisa feita antes do julgamento por ponto: o que ela previu buscar conta como principal.
    const plan = doc.plan ?? doc.points.map((x) => ({ id: x.id, need: doc.searches.some((s) => s.id === x.id) ? ("principal" as const) : ("nenhuma" as const), why: "" }));
    setData({ ...doc, plan, basis: doc.points.length ? basisOfStored(doc, p) : undefined });
    citedCount.current = doc.cited.length;
    setLevel(doc.level);
    setRequests(doc.requests);
    setFindings(doc.findings);
    setSourcesOff(new Set(doc.sourcesOff));
    setLive([]);
    setPhase(doc.ran ? "pronta" : "triagem");
    setTab(doc.ran ? "achados" : "triagem");
  }

  /** Lê o briefing de agora e monta a triagem. `old`: a pesquisa que ela substitui, que só sai se a triagem der certo. */
  async function runTriage(p: ProjectDoc, on: SourceInfo[], old?: ResearchDoc) {
    show({ ...EMPTY, why: READING }, p);
    const task = triage(p, on);
    triaging.current = task;
    try {
      const fresh = await task.done;
      if (gone.current) return;
      const { previous, ...rest } = old ?? EMPTY;
      show({ ...fresh, requests: rest.requests, sourcesOff: rest.sourcesOff, previous: rest.ran ? rest : previous }, p);
    } catch (e) {
      if (gone.current) return;
      const why = e instanceof Error ? e.message : String(e);
      if (old?.ran) {
        show(old, p);
        setRedoError(why);
      } else show({ ...EMPTY, why }, p);
    }
  }

  useEffect(() => {
    gone.current = false;
    setPointRuns({});
    void loadProject(project.id).then(async (p) => {
      if (!p) return;
      setSaved(p);
      const on = await availableSources();
      if (gone.current) return;
      setAvailable(on);
      const stored = p.research as ResearchDoc | undefined;
      // Ainda não pesquisada: a triagem é refeita se o briefing ou o idioma mudou, ou se é do tempo em que não julgava ponto a ponto.
      // Já pesquisada: abre como está, e a tela avisa se o briefing mudou.
      const current = stored?.plan && stored.lang === channelLanguage().code && basisOfStored(stored, p) === basisOf(p);
      if (stored && (stored.ran || current)) return show(stored, p);
      await runTriage(p, on, stored);
    });
    return () => {
      stop.current = true;
      gone.current = true;
      triaging.current?.cancel();
    };
  }, [project.id]);

  /** A pesquisa como está na tela. */
  const onScreen = (): ResearchDoc => ({ ...data!, level, requests, findings, sourcesOff: [...sourcesOff] });

  /** "Refazer a pesquisa": volta à triagem com o briefing de agora; a atual fica guardada. */
  function redo() {
    if (!saved || !data) return;
    setRedoError(null);
    setPointRuns({});
    void runTriage(saved, available, onScreen());
  }

  /** "Voltar à pesquisa anterior": as duas trocam de lugar; uma triagem que não chegou a pesquisar não fica guardada. */
  function goBack() {
    if (!saved || !data?.previous) return;
    const { previous, ...now } = onScreen();
    setPointRuns({});
    show({ ...previous!, previous: now.ran ? now : undefined }, saved);
  }

  // Grava a pesquisa a cada mudança (só projetos reais, depois da triagem).
  useEffect(() => {
    if (saved && data?.points.length) {
      void patchProject(saved.id, { research: { ...data, level, requests, findings, sourcesOff: [...sourcesOff] } });
    }
  }, [data, level, requests, findings, sourcesOff]);

  /** Junta os achados novos, com as fontes numeradas depois das que já existem. */
  function addFindings(out: Awaited<ReturnType<typeof distill>>) {
    const from = citedCount.current;
    citedCount.current += out.cited.length;
    const shift = (n: string) => String(Number(n) + from);
    setFindings((f) => [...f, ...out.findings.map((x) => ({ ...x, sources: shift(x.sources) }))]);
    setData((d) => d && { ...d, cited: [...d.cited, ...out.cited.map((c) => ({ ...c, n: shift(c.n) }))], ran: true });
  }

  /** Busca nas fontes marcadas e junta os achados. Pontos que ficarem vazios ganham uma segunda tentativa. */
  async function search(queries: Query[], extra: Point[] = []) {
    if (!data) return;
    stop.current = false;
    pending.current = [];
    setLive([]);
    setPhase("pesquisando");
    setTab("fontes");
    try {
      // Pontos que o criador incluiu e a triagem não tinha previsto: as buscas são montadas agora.
      if (extra.length) {
        setRun("buscando");
        setStatus("Montando as buscas dos pontos que você incluiu");
        setProgress({ done: 0, total: queries.length });
        const added = await moreSearches(project.title, extra, queries.map((q) => q.query), available).catch((e) => {
          // Se há outras buscas a fazer, elas seguem; o ponto continua com "Pesquisar" nos Achados.
          if (!queries.length) throw e;
          return [];
        });
        queries = [...queries, ...added];
        setData((d) => d && { ...d, searches: [...d.searches, ...added] });
      }
      await collect(queries, "Pesquisando");
      // Segunda tentativa só onde a falta pesa: pontos principais e os que o criador incluiu.
      const matters = (id: string) => !data.plan || data.choice?.[id] || data.plan.some((p) => p.id === id && p.need === "principal");
      await organize([...data.groups.map((g) => g.query ?? ""), ...queries.map((q) => q.query)], new Set(queries.map((q) => q.id).filter(matters)));
    } catch (e) {
      setRun(null);
      setStatus(e instanceof Error ? e.message : String(e));
    }
  }

  /** Roda as buscas e guarda os resultados brutos em `pending`. */
  async function collect(queries: Query[], label: string) {
    const custom = await customSources();
    const sources = available.map((s) => s.id).filter((id) => !sourcesOff.has(id));
    let done = 0;
    setRun("buscando");
    setStatus(label);
    setProgress({ done: 0, total: queries.length });
    await runSearches(
      queries,
      sources,
      () => stop.current,
      (g) => {
        if (g.calls.every((c) => c.status !== "buscando")) setProgress({ done: ++done, total: queries.length });
        setData((d) => d && { ...d, groups: [...d.groups.filter((x) => x.id !== g.id), g] });
      },
      custom,
      (found) => {
        pending.current.push(...found);
        setLive((l) => [...mixSources(found, 3).map((r) => ({ text: r.title, source: r.source })), ...l]);
      },
    );
  }

  /** A IA separa os achados de `pending`; `searched` são os pontos desta rodada (vazio: sem segunda tentativa). */
  async function organize(tried: string[], searched: Set<string>) {
    if (!data) return;
    const { points } = data;
    const distillPending = async () => {
      setRun("organizando");
      setStatus("Organizando os achados");
      const raw = pending.current;
      const out = raw.length ? await distill(project.title, points, raw, 0, { briefing: saved?.briefing, searches: data.searches }) : { findings: [], cited: [] };
      pending.current = [];
      addFindings(out);
      return out.findings;
    };
    const got = await distillPending();
    const empty = points.filter((p) => searched.has(p.id) && ![...findings, ...got].some((f) => f.point === p.id));
    if (empty.length && !stop.current) {
      // A segunda tentativa é um extra: se falhar, os achados da primeira continuam valendo.
      try {
        setRun("buscando");
        setStatus("Tentando outro caminho nos pontos sem achados");
        const again = await moreSearches(project.title, empty, tried, available);
        if (again.length && !stop.current) {
          await collect(again, "Tentando outro caminho nos pontos sem achados");
          await distillPending();
        }
      } catch {
        pending.current = [];
      }
    }
    setPhase("pronta");
    setRun(null);
    setStatus(null);
    // Quem parou a busca continua em Fontes e abre os achados quando quiser.
    if (!stop.current) setTab("achados");
  }

  /** A IA falhou ao organizar: tenta de novo com o que já foi buscado. */
  function organizeAgain() {
    void organize([], new Set()).catch((e) => {
      setRun(null);
      setStatus(e instanceof Error ? e.message : String(e));
    });
  }

  /** "Pesquisar mais" num ponto: roda sem sair dos Achados; só o ponto mostra o carregando. Vários podem rodar juntos. */
  async function searchPoint(p: Point) {
    if (!data || pointRuns[p.id]?.busy) return;
    const mark = (text: string, busy = true) => setPointRuns((r) => ({ ...r, [p.id]: { text, busy } }));
    try {
      const tried = data.groups.map((g) => g.query ?? "").filter(Boolean);
      // Primeiro as buscas que a triagem previu e não rodaram (nível leve ou busca parada); só depois a IA monta outras.
      const left = data.searches.filter((s) => s.id === p.id && !tried.includes(s.query));
      mark("Montando as buscas");
      const queries = left.length ? left : await moreSearches(project.title, [p], tried, available);
      const custom = await customSources();
      const sources = available.map((s) => s.id).filter((id) => !sourcesOff.has(id));
      let done = 0;
      const label = () => `Busca ${Math.min(done + 1, queries.length)} de ${queries.length}: ${queries[Math.min(done, queries.length - 1)]?.question ?? ""}`;
      if (queries.length) mark(label());
      const raw = await runSearches(
        queries,
        sources,
        () => gone.current,
        (g) => {
          setData((d) => d && { ...d, groups: [...d.groups.filter((x) => x.id !== g.id), g] });
          if (g.calls.every((c) => c.status !== "buscando")) {
            done++;
            mark(label());
          }
        },
        custom,
      );
      if (gone.current) return;
      if (raw.length) {
        mark("Organizando os achados");
        addFindings(await distill(project.title, [p], raw, 0, { briefing: saved?.briefing, searches: queries }));
      }
      setPointRuns(({ [p.id]: _, ...rest }) => rest);
    } catch (e) {
      mark(e instanceof Error ? e.message : String(e), false);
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
        addFindings(await distill(project.title, data.points, found, 0, { briefing: saved?.briefing, searches: data.searches }));
      }
    } catch (e) {
      setCall((c) => callResult(sourceId, c.source, group.query!, 0, e instanceof Error ? e.message : String(e)));
    }
  }

  const asQuery = (r: Request): Query => ({ id: REQUEST, type: "Seu pedido", question: r.text, query: r.text, reason: "seu pedido" });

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

  /** O que falta buscar: o que já rodou não se repete quando o criador volta à triagem e inclui um ponto. */
  const tried = new Set(data?.groups.map((g) => g.query));
  const queue = data ? [...searchesFor(data, level), ...requests.map(asQuery)].filter((q) => !tried.has(q.query)) : [];
  const extra = data ? data.points.filter((p) => wanted(data, level, p.id) && !data.searches.some((s) => s.id === p.id)) : [];
  // A triagem falhou: sem pontos não há o que pesquisar, mas o projeto não pode travar aqui.
  const failed = !!data && !data.points.length && data.why !== READING;
  const nothing = failed || (!!data?.points.length && !queue.length && !extra.length);
  const told = visionSummary(saved?.briefing);

  /** Fontes que as buscas na fila vão usar; a desligada na triagem continua na lista, para religar. */
  const allIds = available.map((s) => s.id);
  const uses = (id: string) => queue.filter((q) => sourcesFor(q, allIds).includes(id)).length;
  const planned = available
    .filter((s) => uses(s.id) > 0)
    .map((s) => ({ ...s, lang: "", quota: s.id === "firecrawl" ? "lê as páginas" : uses(s.id) === 1 ? "1 busca" : `${uses(s.id)} buscas` }));
  const calls = queue.reduce((n, q) => n + sourcesFor(q, allIds.filter((id) => !sourcesOff.has(id))).filter((id) => id !== "firecrawl").length, 0);

  const idle = phase !== "pesquisando" && !Object.values(pointRuns).some((r) => r.busy);
  /** O briefing mudou depois da pesquisa aberta. */
  const outdated = !!data && !!saved && phase === "pronta" && idle && data.basis !== basisOf(saved);

  function startSearch() {
    if (data) {
      if (nothing) return next();
      return void search(queue, extra);
    }
    setPhase("pesquisando");
    setTab("fontes");
  }

  function stopSearch() {
    stop.current = true;
    if (!data) return setPhase("pronta");
    setRun("parando");
    setStatus("Parando depois da busca atual");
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
            <Button variant="primary" size="lg" className="rs-cta" icon={nothing ? <ArrowRight /> : <Search />} disabled={data?.why === READING && !data.points.length} onClick={startSearch}>
              {nothing ? (phase === "pronta" ? "Seguir" : "Seguir sem pesquisar") : "Pesquisar"}
            </Button>
          )}
          {tab === "fontes" && phase === "pesquisando" && (!data || run === "buscando" || run === "parando") && (
            <Button size="lg" className="rs-cta" icon={<Square />} disabled={run === "parando"} onClick={stopSearch}>
              {run === "parando" ? "Parando…" : "Parar busca"}
            </Button>
          )}
          {tab === "fontes" && phase === "pesquisando" && data && run === null && (
            <Button size="lg" className="rs-cta" icon={<RotateCw />} onClick={organizeAgain}>
              Tentar de novo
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

        {/* Só quando o briefing mudou ou a triagem falhou. Com a pesquisa em dia, refazer fica no cartão da Triagem (usuário, 2026-12-29). */}
        {data && idle && (outdated || redoError) && (
          <div className="rs-card rs-redo" role="status">
            <p>
              {redoError
                ? `Não deu para refazer a triagem: ${redoError}`
                : "O briefing mudou depois desta pesquisa. Os achados ainda respondem ao texto antigo."}
            </p>
            {outdated && <Button onClick={() => { setRedoError(null); setData((d) => d && { ...d, basis: basisOf(saved!) }); }}>Manter esta</Button>}
            <Button icon={<RotateCw />} onClick={redo}>Refazer a pesquisa</Button>
          </div>
        )}

        {tab === "triagem" && (
          <Triage
            level={level}
            onLevel={(l) => {
              setLevel(l);
              // Trocar o nível refaz a seleção; os ajustes à mão eram sobre o nível anterior.
              setData((d) => d && { ...d, choice: {} });
            }}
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
            real={
              data
                ? {
                    searches: data.searches,
                    recommended: data.recommended,
                    plan: (data.plan ?? []).map((p) => ({ ...p, point: data.points.find((x) => x.id === p.id)!, on: wanted(data, level, p.id) })),
                    onPoint: (id, on) => setData((d) => d && { ...d, choice: { ...d.choice, [id]: on } }),
                    sources: planned,
                    calls,
                    why: data.why,
                    onRedo: phase === "pronta" && idle && !outdated && !redoError ? redo : undefined,
                    onBack: data.previous && idle ? goBack : undefined,
                    inUse: data.ran ? findings.length : undefined,
                    kept: data.previous?.findings.length ?? 0,
                    read: [
                      { label: "Briefing", value: `${(saved?.briefing as BriefingDoc | undefined)?.argumentos.length ?? 0} argumentos` },
                      { label: "Opinião", value: (saved?.briefing as BriefingDoc | undefined)?.opinion || "sem opinião" },
                      ...(told.lived ? [{ label: "Experiências", value: told.lived > 1 ? `${told.lived} contadas por você` : "1 contada por você" }] : []),
                      ...(told.answered ? [{ label: "Suas respostas", value: told.answered > 1 ? `${told.answered} perguntas respondidas` : "1 pergunta respondida" }] : []),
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
            real={data ? { groups: data.groups, live: live.length ? live : findings.map((f) => ({ text: f.text, source: data.points.find((p) => p.id === f.point)?.filter ?? "" })), failed: phase === "pesquisando" && run === null, status: status ?? "Pesquisando", ...progress, running: phase === "pesquisando" } : undefined}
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
            runs={pointRuns}
            onMore={data ? (p) => void searchPoint(p) : undefined}
            real={data ? { points: data.points, cited: data.cited, count: (id) => data.groups.filter((g) => g.pointId === id).length, plan: data.plan } : undefined}
          />
        )}
      </main>
    </>
  );
}
