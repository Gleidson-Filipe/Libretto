import { Suspense, lazy, useEffect, useRef, useState, type ComponentType } from "react";
import { hit, isTyping } from "./lib/shortcuts";
import {
  LayoutGrid, Telescope, Lightbulb, Search, PenLine, ListTree, Settings2, ChevronRight, Minus, Square, X, ChevronsLeft, ChevronsRight, type LucideIcon,
} from "lucide-react";
import { Discover, useDiscover } from "./features/discover/Discover";
import { DiscoverPanel } from "./features/discover/DiscoverPanel";
import { channelOf, useProfiles } from "./lib/profile";
import { Projects, ProjectsPanel, type Situation } from "./features/projects/Projects";
import type { Format } from "./features/projects/data";
import { appWindow, inTauri } from "./lib/window";
import { deckIdOf } from "./lib/presentations";
import { applyReadingPrefs } from "./features/settings/prefs";
import { loadProject, patchProject, type ProjectDoc } from "./lib/projectDoc";
import { startRoute, ver, type OpenProject, type ProjectStep, type Route, type ScreenProps, type Theme } from "./app/route";

/* Cada área do projeto e os Ajustes carregam sob demanda: uma falha numa área não derruba as outras. */
const Briefing = lazy(() => import("./features/briefing/Briefing"));
const Research = lazy(() => import("./features/research/Research"));
const Script = lazy(() => import("./features/script/Script"));
const Topics = lazy(() => import("./features/guide/Topics"));
const Settings = lazy(() => import("./features/settings/Settings"));
const Live = lazy(() => import("./features/presentation/Live"));
const AiSetup = lazy(() => import("./features/settings/AiSetup"));

const stepScreens: Record<ProjectStep, ComponentType<ScreenProps>> = {
  briefing: Briefing,
  pesquisa: Research,
  roteiro: Script,
  topicos: Topics,
};

/** Projeto de exemplo do pen: "Parei de responder o chefe às 22h e meu trabalho melhorou". */
const exampleProject: OpenProject = {
  id: "exemplo",
  title: "Parei de responder o chefe às 22h e meu trabalho melhorou",
  kind: ver.includes("topicos") ? "guia" : "long",
};

function initialTheme(): Theme {
  // ?ver=claro... / ?ver=escuro... força o tema (só para revisar contra o pen).
  if (ver.includes("claro")) return "light";
  if (ver.includes("escuro")) return "dark";
  const saved = localStorage.getItem("libretto.theme");
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

const stageToStep: Record<string, ProjectStep> = { Briefing: "briefing", Pesquisa: "pesquisa", Roteiro: "roteiro", "Tópicos": "topicos" };
const stepToStage: Record<ProjectStep, ProjectDoc["stage"]> = { briefing: "Briefing", pesquisa: "Pesquisa", roteiro: "Roteiro", topicos: "Tópicos" };
const stageOrder = ["Briefing", "Pesquisa", "Roteiro", "Tópicos"];
const formatToKind = { long: "long", short: "short", guia: "guia" } as const;

/** Moldura: "Barra de título" + "Corpo" (Navegação, Painel da etapa, Área principal). */
export function App() {
  const [theme, setThemeState] = useState<Theme>(initialTheme);
  const [route, setRoute] = useState<Route>(() => startRoute(ver));
  const [panelOpen, setPanelOpen] = useState(true);
  const [situation, setSituation] = useState<Situation>("todos");
  const [format, setFormat] = useState<Format | null>(null);
  const [project, setProject] = useState<OpenProject>(exampleProject);
  /** Há um projeto aberto: o trilho mantém as etapas mesmo em Descobrir ou Ajustes. */
  const [projectOpen, setProjectOpen] = useState(startRoute(ver).area === "projeto");
  /** Muda a cada projeto aberto: as etapas começam do zero em vez de herdar o estado do anterior. */
  const [projectKey, setProjectKey] = useState(0);
  /** Etapas já visitadas ficam montadas (só escondidas), para não perder o que foi editado. */
  const [visited, setVisited] = useState<Set<ProjectStep>>(() => {
    const r = startRoute(ver);
    return new Set(r.area === "projeto" ? [r.step] : []);
  });
  const discover = useDiscover();
  const profileState = useProfiles();
  const channel = channelOf(profileState.active);

  /** Sem nenhum perfil criado (fora do modo de revisão ?ver=), Projetos e Descobrir ficam bloqueados. */
  const noProfile = profileState.loaded && !profileState.profiles.length && !ver;
  useEffect(() => {
    if (noProfile) setRoute((r) => (r.area === "ajustes" ? r : { area: "ajustes", section: "novo-perfil" }));
    else setLocked(null);
  }, [noProfile]);

  /** Primeira abertura: antes do primeiro perfil, conectar uma IA (`?ver=…conectar` abre para revisar). */
  const [aiSetupDone, setAiSetupDone] = useState(() => localStorage.getItem("libretto.aiSetupDone") === "1");
  const aiSetup = !aiSetupDone && (noProfile || ver.includes("conectar"));

  /** Aviso flutuante ao lado da tecla bloqueada: some sozinho em 5 s. */
  const [locked, setLocked] = useState<{ top: number } | null>(null);
  const lockTimer = useRef(0);
  /* Já em Novo perfil, o aviso não oferece "Criar perfil" (redundante) e não intercepta cliques. */
  const onNewProfile = route.area === "ajustes" && route.section === "novo-perfil";
  // Qualquer clique fora do aviso (ou Esc) o fecha na hora: ele nunca fica na frente esperando sumir.
  useEffect(() => {
    if (!locked) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as Element).closest?.(".lock-note, .rail-key")) setLocked(null);
    };
    window.addEventListener("pointerdown", close, true);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("pointerdown", close, true);
      window.removeEventListener("keydown", close);
    };
  }, [locked]);
  function warnLocked(el: HTMLElement) {
    const r = el.getBoundingClientRect();
    setLocked({ top: r.top + r.height / 2 });
    window.clearTimeout(lockTimer.current);
    lockTimer.current = window.setTimeout(() => setLocked(null), 5000);
  }

  /** Apresentações abertas. Quem volta durante a montagem deixa a dela seguindo, escondida; `showing` é a que está na tela. */
  const [decks, setDecks] = useState<string[]>([]);
  const [showing, setShowing] = useState<string | null>(null);
  const present = () => {
    const { id } = project;
    setDecks((d) => (d.includes(id) ? d : [...d, id]));
    setShowing(id);
  };
  const dropDeck = (id: string) => {
    setDecks((d) => d.filter((x) => x !== id));
    setShowing((s) => (s === id ? null : s));
  };

  function openProject(next: OpenProject, step: ProjectStep) {
    setProject(next);
    setProjectKey((k) => k + 1);
    setVisited(new Set([step]));
    setProjectOpen(true);
    setRoute({ area: "projeto", step });
  }

  function setTheme(t: Theme) {
    setThemeState(t);
    localStorage.setItem("libretto.theme", t);
  }

  useEffect(applyReadingPrefs, []);

  /* App montado e pintado: mostra a janela principal e fecha a de abertura (splash.html). */
  useEffect(() => {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (inTauri) void import("@tauri-apps/api/core").then(({ invoke }) => invoke("finish_loading")).catch(() => {});
      }),
    );
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  /* Atalhos gerais (Ajustes › Atalhos). A ref guarda o estado atual para o ouvinte único. */
  const keysRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keysRef.current = (e: KeyboardEvent) => {
    if (aiSetup || showing) return;
    if (route.area === "ajustes" && route.section === "atalhos") return; // capturando combinações
    const typing = isTyping(e);
    if (!typing && hit(e, "painel")) {
      e.preventDefault();
      setPanelOpen((v) => !v);
    } else if (hit(e, "novo")) {
      e.preventDefault();
      discover.reset();
      setProjectOpen(false);
      go({ area: "descobrir" });
    } else if (hit(e, "ajustes")) {
      e.preventDefault();
      go({ area: "ajustes", section: "perfis" });
    } else {
      const s = hit(e, "etapas");
      if (s?.digit && projectOpen) {
        e.preventDefault();
        const steps: ProjectStep[] = ["briefing", "pesquisa", project.kind === "guia" ? "topicos" : "roteiro"];
        go({ area: "projeto", step: steps[s.digit - 1] });
      }
    }
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keysRef.current(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function openTitle(view: "main" | "raiox" | "dobra") {
    discover.setTitleOpen(true);
    discover.setTitleView(view);
    discover.setStep("titulo");
  }

  const go = (r: Route) => {
    // Sem perfil, só Ajustes fica aberto: projeto e Descobrir dependem do nicho do perfil.
    if (noProfile && r.area !== "ajustes") r = { area: "ajustes", section: "novo-perfil" };
    if (r.area === "projeto") {
      // Etapa à frente só abre depois do "Seguir para…" (reachStage); o trilho e os atalhos não avançam sozinhos.
      const target = r;
      void loadProject(project.id).then((p) => {
        const at = p ? Math.min(stageOrder.indexOf(p.stage), 2) : 2;
        if (p) setReached(at);
        if (Math.min(stageOrder.indexOf(stepToStage[target.step]), 2) > at) return;
        setVisited((v) => (v.has(target.step) ? v : new Set(v).add(target.step)));
        setRoute(target);
      });
      return;
    }
    setRoute(r);
  };
  /** Roteiro ou Apresentação (escolha de "Antes de escrever"). A troca não apaga nada: roteiro e tópicos ficam em campos separados. */
  const follow = (to: "roteiro" | "topicos") => {
    const { id } = project;
    const kind = to === "topicos" ? "guia" : project.kind === "guia" ? "long" : project.kind;
    void loadProject(id)
      .then((p) => p && patchProject(id, { kind, stage: stepToStage[to] }))
      .then(() => {
        setProject((p) => (p.id === id ? { ...p, kind } : p));
        setReached(2);
        setVisited((v) => new Set(v).add(to));
        setRoute({ area: "projeto", step: to });
      });
  };
  /** Até que etapa o projeto aberto chegou (0 Briefing, 1 Pesquisa, 2 Roteiro/Tópicos). */
  const [reached, setReached] = useState(2);
  useEffect(() => {
    let alive = true;
    void loadProject(project.id).then((p) => {
      if (alive) setReached(p ? Math.min(stageOrder.indexOf(p.stage), 2) : 2);
    });
    return () => {
      alive = false;
    };
  }, [project.id, route]);
  const inProject = route.area === "projeto";
  const guide = project.kind === "guia";

  const steps: { id: ProjectStep; label: string; icon: LucideIcon }[] = [
    { id: "briefing", label: "Briefing", icon: Lightbulb },
    { id: "pesquisa", label: "Pesquisa", icon: Search },
    guide ? { id: "topicos", label: "Tópicos", icon: ListTree } : { id: "roteiro", label: "Roteiro", icon: PenLine },
  ];

  const props: ScreenProps = { route, go, follow, panelOpen, setPanelOpen, theme, setTheme, project, ver, present, presenting: decks.includes(project.id) };

  return (
    <>
    {/* Escondido, e não desmontado: as telas voltam como estavam, na mesma posição. */}
    <div className="app" inert={!!showing} style={showing ? { visibility: "hidden" } : undefined}>
      {/* Mexer na janela (minimizar, arrastar) não é clicar fora do texto: a seleção fica. */}
      <header className="titlebar" data-tauri-drag-region onMouseDown={(e) => e.preventDefault()}>
        <span className="brand" data-tauri-drag-region>
          libretto
        </span>
        {!aiSetup && <ChevronRight className="sep" />}
        {aiSetup ? null : route.area === "projetos" || route.area === "ajustes" ? (
          <span className="here" data-tauri-drag-region>
            {channel.name}
          </span>
        ) : (
          <>
            <span data-tauri-drag-region>{channel.name}</span>
            <ChevronRight className="sep" />
            <span className="here" data-tauri-drag-region>
              {inProject ? project.title : "Descobrir"}
            </span>
          </>
        )}
        <button type="button" className="win" onClick={appWindow.minimize} aria-label="Minimizar">
          <Minus size={15} />
        </button>
        <button type="button" className="win" onClick={appWindow.toggleMaximize} aria-label="Maximizar">
          <Square size={12} />
        </button>
        <button type="button" className="win" onClick={appWindow.close} aria-label="Fechar">
          <X size={15} />
        </button>
      </header>

      {aiSetup && (
        <div className="body">
          <Suspense fallback={<main className="main" />}>
            <AiSetup
              onDone={() => {
                if (!ver) localStorage.setItem("libretto.aiSetupDone", "1");
                setAiSetupDone(true);
              }}
            />
          </Suspense>
        </div>
      )}

      <div className="body" style={aiSetup ? { display: "none" } : undefined}>
        <nav className="nav" aria-label="Etapas">
          <div className="rail-block home">
            <button type="button" className="rail-key" aria-disabled={noProfile || undefined} aria-current={route.area === "projetos" ? "page" : undefined} onClick={(e) => (noProfile ? warnLocked(e.currentTarget) : go({ area: "projetos" }))}>
              <LayoutGrid />
              Projetos
            </button>
          </div>
          <div className="rail-block steps">
            <button type="button" className="rail-key" aria-disabled={noProfile || undefined} aria-current={route.area === "descobrir" ? "page" : undefined} onClick={(e) => (noProfile ? warnLocked(e.currentTarget) : go({ area: "descobrir" }))}>
              <Telescope />
              Descobrir
            </button>
            {projectOpen &&
              steps.slice(0, reached + 1).map((s) => {
                const Icon = s.icon;
                return (
                  <button
                    key={s.id}
                    type="button"
                    className="rail-key"
                    aria-current={route.area === "projeto" && route.step === s.id ? "page" : undefined}
                    onClick={() => go({ area: "projeto", step: s.id })}
                  >
                    <Icon />
                    {s.label}
                  </button>
                );
              })}
            <span className="spacer" />
            <button
              type="button"
              className="rail-reopen"
              aria-expanded={panelOpen}
              aria-label={panelOpen ? "Recolher painel (Ctrl+B)" : "Abrir painel (Ctrl+B)"}
              title={panelOpen ? "Recolher painel (Ctrl+B)" : "Abrir painel (Ctrl+B)"}
              onClick={() => setPanelOpen((v) => !v)}
            >
              {panelOpen ? <ChevronsLeft /> : <ChevronsRight />}
            </button>
            <button type="button" className="rail-key" aria-current={route.area === "ajustes" ? "page" : undefined} onClick={() => go({ area: "ajustes", section: "perfis" })}>
              <Settings2 />
              Ajustes
            </button>
          </div>
        </nav>

        <div className="lock-note-live" role="status" aria-live="polite">
          {locked && (
            <div className={onNewProfile ? "lock-note passive" : "lock-note"} style={{ top: locked.top }}>
              <p className="lock-note-title">Crie um perfil primeiro</p>
              <p className="lock-note-text">Projetos e Descobrir usam o nicho, o público e o idioma do perfil.</p>
              {!onNewProfile && (
              <button
                type="button"
                className="lock-note-go"
                onClick={() => {
                  setLocked(null);
                  go({ area: "ajustes", section: "novo-perfil" });
                }}
              >
                Criar perfil
              </button>
              )}
            </div>
          )}
        </div>

        {route.area === "descobrir" && (
          <>
            {panelOpen && (
              <aside className="panel" aria-label="Painel do Descobrir">
                <DiscoverPanel
                  onContinueIdea={() => openTitle("main")}
                  onDobra={() => openTitle("dobra")}
                  onRaioX={() => openTitle("raiox")}
                  onSeeIdeas={() => discover.setStep("ideias")}
                  onSeeSaved={() => {
                    discover.setSearched(true);
                    discover.setSource("salvos");
                    discover.setStep("outliers");
                  }}
                />
              </aside>
            )}
            <main className="main">
              <Discover
                s={discover}
                onCreateProject={async (title, type, ficha) => {
                  const id = crypto.randomUUID();
                  // Grava antes de abrir: o Briefing lê o documento para se montar.
                  await patchProject(id, { title, kind: type, stage: "Briefing", ficha });
                  openProject({ id, title, kind: type }, "briefing");
                  discover.reset();
                }}
              />
            </main>
          </>
        )}

        {route.area === "projetos" && (
          <>
            {panelOpen && (
              <aside className="panel" aria-label="Filtros de Projetos">
                <ProjectsPanel situation={situation} onSituation={setSituation} format={format} onFormat={setFormat} />
              </aside>
            )}
            <main className="main">
              <Projects
                situation={situation}
                format={format}
                onNewProject={() => {
                  discover.reset();
                  setProjectOpen(false);
                  go({ area: "descobrir" });
                }}
                onOpen={(p) => {
                  const kind = formatToKind[p.format];
                  const step = (p.stage && stageToStep[p.stage]) || (kind === "guia" ? "topicos" : "roteiro");
                  openProject({ id: p.id, title: p.title, kind }, step);
                }}
                onDeleted={(id) => {
                  // Roteiro ainda sendo escrito para ele: cancela.
                  void import("./features/script/jobs").then((m) => m.clearJob(id));
                  dropDeck(id);
                  if (id !== project.id) return;
                  setProjectOpen(false);
                  setVisited(new Set());
                  setProject(exampleProject);
                }}
              />
            </main>
          </>
        )}

        <Suspense fallback={<main className="main" />}>
          {(Object.keys(stepScreens) as ProjectStep[])
            .filter((id) => visited.has(id))
            .map((id) => {
              const Screen = stepScreens[id];
              const active = route.area === "projeto" && route.step === id;
              return (
                <div key={`${projectKey}-${id}`} style={{ display: active ? "contents" : "none" }}>
                  <Screen {...props} />
                </div>
              );
            })}
          {route.area === "ajustes" && <Settings {...props} />}
        </Suspense>
      </div>
    </div>
    {decks.map((id) => (
      <div key={id} className="over-app" style={showing === id ? undefined : { display: "none" }}>
        <Suspense fallback={null}>
          <Live id={deckIdOf(id)} projectId={id} hidden={showing !== id} onHide={() => setShowing(null)} onLeave={() => dropDeck(id)} />
        </Suspense>
      </div>
    ))}
    </>
  );
}
