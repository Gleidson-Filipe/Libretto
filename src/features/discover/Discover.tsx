import { useEffect, useRef, useState } from "react";
import { Map, Lightbulb } from "lucide-react";
import { Pill } from "../../components/Pill";
import { Outliers } from "./Outliers";
import { Group } from "./Group";
import { Title } from "./Title";
import { Ficha } from "./Ficha";
import { NicheMap, type MapTab } from "./NicheMap";
import { SavedIdeas } from "./SavedIdeas";
import { inTauri } from "../../lib/window";
import { useLive } from "./useLive";
import { exampleFicha } from "./api";
import { candidates as seedCandidates, type Candidate, type VideoType } from "./data";

/** "mapa" e "ideias" são as telas de apoio (fora do funil). */
type Step = "outliers" | "grupo" | "titulo" | "ficha" | "mapa" | "ideias";
type TitleView = "main" | "raiox" | "dobra";

// ?ver=claro-grupo, ?ver=escuro-raiox, ?ver=claro-mapa, ?ver=escuro-formatos, ?ver=claro-ideias etc.
// abre direto numa tela (só para revisar contra o pen).
const view = new URLSearchParams(location.search).get("ver") ?? "";
const supportStep: Step | undefined =
  view.includes("mapa") || view.includes("formatos") ? "mapa" : view.includes("ideias") ? "ideias" : undefined;
const startStep: Step =
  supportStep ??
  (["grupo", "ficha"] as const).find((s) => view.includes(s)) ??
  (["titulo", "raiox", "dobra"].some((s) => view.includes(s)) ? "titulo" : "outliers");
const startTitleView: TitleView = view.includes("raiox") ? "raiox" : view.includes("dobra") ? "dobra" : "main";
const startAhead = startStep !== "outliers" && !supportStep;
const startMapTab: MapTab = view.includes("formatos") ? "formatos" : "ancoras";

export function useDiscover() {
  const [step, setStep] = useState<Step>(startStep);
  const [titleView, setTitleView] = useState<TitleView>(startTitleView);
  const [searched, setSearched] = useState(startAhead || view.includes("nicho"));
  const [source, setSource] = useState<"atual" | "salvos">("atual");
  // Seleção e salvos de exemplo do pen só com ?ver=.
  const [selected, setSelected] = useState<Set<string>>(new Set(view ? ["o1", "o2", "o4", "o6"] : []));
  const [saved, setSaved] = useState<Set<string>>(new Set(view ? ["o1"] : []));
  const [groupIds, setGroupIds] = useState<string[]>(startAhead ? ["o1", "o2", "o4", "o6"] : []);
  const [kept, setKept] = useState<Set<string>>(new Set(startAhead ? ["o1", "o2", "o4"] : []));
  const [titleOpen, setTitleOpen] = useState(startStep === "titulo" || startStep === "ficha");
  const [candidates, setCandidates] = useState<Candidate[]>(view ? seedCandidates : []);
  const [chosenId, setChosenId] = useState(view ? "t1" : "");
  const [mapTab, setMapTab] = useState<MapTab>(startMapTab);

  const live = useLive();

  /** Novo projeto: volta o funil ao começo, sem os dados do projeto anterior. */
  function reset() {
    live.reset();
    setStep("outliers");
    setTitleView("main");
    setSearched(false);
    setSource("atual");
    setSelected(new Set());
    setSaved(new Set());
    setGroupIds([]);
    setKept(new Set());
    setTitleOpen(false);
    setCandidates([]);
    setChosenId("");
    setMapTab("ancoras");
  }

  return {
    live,
    reset,
    step, setStep, titleView, setTitleView, searched, setSearched, source, setSource, selected, setSelected,
    saved, setSaved, groupIds, setGroupIds, kept, setKept, titleOpen, setTitleOpen, candidates, setCandidates,
    chosenId, setChosenId, mapTab, setMapTab,
  };
}

export type DiscoverState = ReturnType<typeof useDiscover>;

function toggleIn(set: Set<string>, id: string) {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

export function Discover({ s, onCreateProject }: { s: DiscoverState; onCreateProject: (title: string, type: VideoType, ficha?: unknown) => void }) {
  const { step, setStep } = s;
  const { live } = s;
  const chosen = s.candidates.find((c) => c.id === s.chosenId) ?? s.candidates[0] ?? { id: "", title: "", tags: [], notes: [] };
  const [pulled, setPulled] = useState<string[]>([]);
  // Filtro vindo do Mapa do nicho ("Ver os X outliers"); some ao sair dos Outliers ou buscar de novo.
  const [focus, setFocus] = useState<{ territory?: string; ids?: string[]; label: string } | null>(null);
  useEffect(() => {
    if (step !== "outliers") setFocus(null);
  }, [step]);
  useEffect(() => setFocus(null), [live.videos]);
  const keptVideos = live.videos.filter((v) => s.groupIds.includes(v.id) && s.kept.has(v.id));

  const addAll = (list: typeof s.candidates) => {
    s.setCandidates((prev) => [...prev, ...list]);
    if (list[0]) s.setChosenId((id) => id || list[0].id);
  };

  function search(theme: string) {
    s.setSearched(true);
    if (!inTauri) return;
    s.setSelected(new Set());
    s.setSaved(new Set());
    s.setGroupIds([]);
    s.setTitleOpen(false);
    s.setCandidates([]);
    s.setChosenId("");
    live.search(theme);
  }

  function openTitle() {
    s.setTitleOpen(true);
    s.setTitleView("main");
    setStep("titulo");
    if (live.live) live.title(keptVideos, addAll);
  }

  function compare() {
    const picked = live.videos.filter((o) => s.selected.has(o.id));
    const ids = picked.map((o) => o.id);
    if (live.live) live.read(picked);
    readKey.current = ids.join(",");
    setPulled([]);
    s.setGroupIds(ids);
    s.setKept(new Set(ids));
    setStep("grupo");
  }

  function pullSimilar() {
    const next = live.videos.find((o) => !s.groupIds.includes(o.id));
    if (!next) return;
    setPulled((p) => [...p, next.id]);
    s.setGroupIds([...s.groupIds, next.id]);
    s.setKept(new Set([...s.kept, next.id]));
  }

  function removeFromGroup(id: string) {
    setPulled((p) => p.filter((x) => x !== id));
    s.setGroupIds(s.groupIds.filter((x) => x !== id));
    const next = new Set(s.kept);
    next.delete(id);
    s.setKept(next);
  }

  // O grupo mudou (puxou, tirou, manteve ou removeu): a leitura "em comum" é refeita sobre os mantidos.
  const keptKey = keptVideos.map((v) => v.id).join(",");
  const readKey = useRef("");
  useEffect(() => {
    if (step !== "grupo" || !live.live || !keptKey) return;
    if (!readKey.current) {
      readKey.current = keptKey;
      return;
    }
    if (readKey.current === keptKey) return;
    const t = setTimeout(() => {
      readKey.current = keptKey;
      live.read(keptVideos);
    }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keptKey, step]);

  function goStep(id: "outliers" | "grupo" | "titulo") {
    if (id === "titulo") s.setTitleView("main");
    setStep(id);
  }

  return (
    <>
      <div className="top">
        <Pill
          label="Funil do Descobrir"
          value={step === "ficha" ? "titulo" : step === "mapa" || step === "ideias" ? null : step}
          onChange={goStep}
          radius={16}
          pad={[13, 21]}
          fontSize={13}
          options={[
            { id: "outliers", label: "Outliers" },
            { id: "grupo", label: "Grupo", disabled: s.groupIds.length === 0 },
            { id: "titulo", label: "Título", disabled: !s.titleOpen },
          ]}
        />
        <span className="spacer" />
        {step === "outliers" && s.searched && (
          <Pill
            label="Fonte"
            value={s.source}
            onChange={s.setSource}
            radius={14}
            pad={[11, 18]}
            fontSize={12.5}
            options={[
              { id: "atual", label: "Busca atual" },
              { id: "salvos", label: "Salvos", count: view ? 12 : s.saved.size },
            ]}
          />
        )}
        <div className="support">
          <button
            type="button"
            className={step === "mapa" ? "sp-on" : undefined}
            aria-current={step === "mapa" ? "page" : undefined}
            onClick={() => setStep("mapa")}
          >
            <Map /> Mapa do nicho
          </button>
          <button
            type="button"
            className={step === "ideias" ? "sp-on" : undefined}
            aria-current={step === "ideias" ? "page" : undefined}
            onClick={() => setStep("ideias")}
          >
            <Lightbulb /> Ideias salvas
          </button>
        </div>
      </div>

      {step === "outliers" && (
        <Outliers
          searched={s.searched}
          onSearch={search}
          live={live.live ? live : null}
          filters={live.filters}
          onFilters={live.setFilters}
          onShowLast={() => s.setSearched(true)}
          onReset={() => s.setSearched(false)}
          source={s.source}
          selected={s.selected}
          onToggle={(id) => s.setSelected(toggleIn(s.selected, id))}
          onClear={() => s.setSelected(new Set())}
          onCompare={compare}
          saved={s.saved}
          onToggleSaved={(id) => s.setSaved(toggleIn(s.saved, id))}
          focus={focus}
          onClearFocus={() => setFocus(null)}
        />
      )}
      {step === "grupo" && (
        <Group
          groupIds={s.groupIds}
          kept={s.kept}
          onKeep={(id, keep) => {
            const next = new Set(s.kept);
            if (keep) next.add(id);
            else next.delete(id);
            s.setKept(next);
          }}
          onPullSimilar={pullSimilar}
          pulled={pulled}
          onRemove={removeFromGroup}
          live={live.live ? live : null}
          onCreateTitle={openTitle}
        />
      )}
      {/* O Título fica montado enquanto a Ficha está aberta: voltar não apaga os sinais marcados. */}
      {(step === "titulo" || step === "ficha") && (
        <div style={{ display: step === "titulo" ? "contents" : "none" }}>
        <Title
          view={s.titleView}
          onView={s.setTitleView}
          candidates={s.candidates}
          chosenId={chosen.id}
          onChoose={s.setChosenId}
          onRename={(id, title) => s.setCandidates(s.candidates.map((c) => (c.id === id ? { ...c, title } : c)))}
          onAdd={(c) => {
            const existing = s.candidates.find((x) => x.title === c.title);
            if (!existing) s.setCandidates((prev) => [...prev, c]);
            s.setChosenId(existing ? existing.id : c.id);
          }}
          live={live.live ? live : null}
          videos={keptVideos}
          onGenerate={(signals) => live.more(keptVideos, signals, s.candidates.map((c) => c.title), addAll)}
          fichaReady={live.live && live.hasFicha(chosen.title, keptVideos)}
          onBuildFicha={() => {
            if (!chosen.id) return;
            setStep("ficha");
            if (live.live) live.buildFicha(chosen, keptVideos);
          }}
        />
        </div>
      )}
      {step === "mapa" && (
        <NicheMap
          tab={s.mapTab}
          onTab={s.setMapTab}
          live={live.live ? live : null}
          onSeeOutliers={(f) => {
            s.setSearched(true);
            s.setSource("atual");
            setFocus(f);
            setStep("outliers");
          }}
        />
      )}
      {step === "ideias" && (
        <SavedIdeas
          onContinue={(title) => {
            // A ideia entra como candidato escolhido no Título.
            const existing = s.candidates.find((c) => c.title === title);
            const id = existing?.id ?? `ideia-${Date.now()}`;
            if (!existing) s.setCandidates((prev) => [...prev, { id, title, tags: [], notes: [] }]);
            s.setChosenId(id);
            s.setTitleOpen(true);
            s.setTitleView("main");
            setStep("titulo");
          }}
        />
      )}
      {step === "ficha" && (
        <Ficha
          title={chosen.title}
          onRename={(title) => {
            s.setCandidates(s.candidates.map((c) => (c.id === chosen.id ? { ...c, title } : c)));
            if (live.live) live.renameFicha(title, keptVideos);
          }}
          onBack={() => {
            s.setTitleView("main");
            setStep("titulo");
          }}
          onRedo={live.live ? () => live.buildFicha(chosen, keptVideos, true) : undefined}
          data={live.live ? live.ficha : null}
          status={live.live ? live.status : null}
          onCreateProject={(title, type) => onCreateProject(title, type, live.live ? { ...live.ficha, title, type } : exampleFicha(title, type))}
        />
      )}
    </>
  );
}
