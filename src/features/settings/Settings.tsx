import { useEffect, useState, type ReactNode, type SVGProps } from "react";
import { Choice, type Option } from "../../components/Choice";
import {
  UsersRound, Sparkles, Library, SunMoon, Keyboard, Plus, Pencil, Copy, Trash2, Music2, Info, Languages, ChevronDown,
  Link, ArrowRight, Terminal, Sparkle, Route as RouteIcon, CircleCheck, TriangleAlert, CircleDashed, CircleDot, Circle,
  RefreshCw, KeyRound, Lock, ExternalLink, CircleOff, Sun, Moon, Monitor, Search, RotateCcw, ArrowLeft, ArrowUp, ArrowDown,
  X, type LucideIcon,
} from "lucide-react";
import type { ScreenProps, SettingsSection } from "../../app/route";
import { Button } from "../../components/Button";
import { Pill } from "../../components/Pill";
import { YoutubeIcon } from "../../components/YoutubeIcon";
import { EmptyState } from "../../components/EmptyState";
import { UserRound } from "lucide-react";
import {
  appearances, claudeModels, formatsOf, languages, networkName, profilesSeed, providerName, shortcutGroups,
  shortcutOverridesSeed, sourceGroups, tasks, tasksSeed, type Combo, type Network, type Profile, type ProviderId,
  type Source, type TaskChoice, type TaskId,
} from "./data";
import "./settings.css";

/* ---------- Persistência (localStorage por enquanto; o backend vem depois) ---------- */

import { aiStatus, secrets, type Connector } from "../../lib/backend";
import { checkSource, readerLocal, deleteConnector, connectorDocs, tryConnector, listConnectors, saveConnector, sourceUsage, onUsage, googleConnected, googleConnect, type Usage } from "../../lib/connectors";
import { runAi, parseJson } from "../../lib/ai";
import { applyReadingPrefs } from "./prefs";
import { comboOf } from "../../lib/shortcuts";
import { deleteProfile, lastUseLabel, saveProfiles, setActiveProfile, useProfiles } from "../../lib/profile";

function useStored<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);
  return [value, setValue];
}

/* ---------- Ícones de marca que saíram do lucide-react (mesmo traço do lucide) ---------- */

function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function FacebookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function NetworkIcon({ n }: { n: Network }) {
  if (n === "youtube") return <YoutubeIcon />;
  if (n === "tiktok") return <Music2 />;
  if (n === "instagram") return <InstagramIcon />;
  return <FacebookIcon />;
}

/* ---------- Peças compartilhadas da área ---------- */

/** Interruptor do pen ("Chave / Ligada|Desligada"): aro saltado, trilho rebaixado (verde ligado), botão saltado. */
function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={on ? "st-switch on" : "st-switch"} onClick={() => onChange(!on)}>
      <span className="st-switch-track">
        <span className="st-switch-knob" />
      </span>
    </button>
  );
}

/** Botão de ícone com sulco (pen: "Sulco / Editar" > face 34 no claro, 30 no escuro). */
function IconButton({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick?: () => void }) {
  return (
    <span className="groove st-ib">
      <button type="button" className="btn secondary st-ib" aria-label={label} title={label} onClick={onClick}>
        <Icon />
      </button>
    </span>
  );
}

function Header({ title, sub, children }: { title: string; sub: string; children?: ReactNode }) {
  return (
    <header className="st-head">
      <div className="st-head-text">
        <h1 className="st-h1">{title}</h1>
        <p className="st-sub">{sub}</p>
      </div>
      {children}
    </header>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <div className="st-note">
      <Info />
      <p>{children}</p>
    </div>
  );
}

function SelectBox({ value, options, onChange, label, small }: { value: string; options: { v: string; label: string }[]; onChange: (v: string) => void; label: string; small?: boolean }) {
  return (
    <Choice className={small ? "st-select small" : "st-select"} label={label} value={value} options={options.map((o): Option => [o.v, o.label])} onChange={onChange}>
      <span className="st-value">{options.find((o) => o.v === value)?.label}</span>
      <ChevronDown />
    </Choice>
  );
}

/* ---------- Painel ---------- */

const sections: { id: SettingsSection; label: string; icon: LucideIcon }[] = [
  { id: "perfis", label: "Perfis", icon: UsersRound },
  { id: "ia", label: "Inteligência artificial", icon: Sparkles },
  { id: "fontes", label: "Fontes de pesquisa", icon: Library },
  { id: "aparencia", label: "Aparência", icon: SunMoon },
  { id: "atalhos", label: "Atalhos", icon: Keyboard },
];

function SettingsPanel({ section, go, count }: { section: SettingsSection; go: (s: SettingsSection) => void; count: number }) {
  const current = section === "novo-perfil" ? "perfis" : section;
  return (
    <>
      <div className="st-panel-head">Ajustes</div>
      <nav className="st-sections" aria-label="Seções dos Ajustes">
        {sections.map((s) => {
          const on = current === s.id;
          const Icon = s.icon;
          return (
            <button key={s.id} type="button" className={on ? "st-section on" : "st-section"} aria-current={on ? "page" : undefined} onClick={() => go(s.id)}>
              <Icon />
              <span className="st-section-label">{s.label}</span>
              {s.id === "perfis" && <span className="st-section-count">{count}</span>}
            </button>
          );
        })}
      </nav>
    </>
  );
}

/* ---------- Perfis ---------- */

type ProfileSort = "uso" | "nome" | "rede" | "criacao";
const profileSorts: Option[] = [["uso", "último uso"], ["nome", "nome"], ["rede", "rede"], ["criacao", "mais novo"]];

/** Ordem da lista de Perfis. "último uso": o ativo e os usados por último ficam em cima. */
function sortProfiles(list: Profile[], by: ProfileSort) {
  const name = (a: Profile, b: Profile) => a.name.localeCompare(b.name, "pt-BR");
  return [...list].sort((a, b) =>
    by === "nome" ? name(a, b)
    : by === "rede" ? networkName[a.network].localeCompare(networkName[b.network], "pt-BR") || name(a, b)
    : by === "criacao" ? (b.createdAt ?? 0) - (a.createdAt ?? 0)
    : (b.usedAt ?? 0) - (a.usedAt ?? 0),
  );
}

function ProfilesView({ profiles, activeId, onUse, onEdit, onCopy, onNew, onDelete }: {
  profiles: Profile[];
  activeId: string;
  onUse: (id: string) => void;
  onEdit: (p: Profile) => void;
  onCopy: (p: Profile) => void;
  onNew: () => void;
  onMove: (id: string, by: -1 | 1) => void;
  onDelete: (id: string) => void;
}) {
  const [confirming, setConfirming] = useState<string | null>(null);
  const [sort, setSort] = useState<ProfileSort>(() => (localStorage.getItem("libretto.settings.profileSort") as ProfileSort) || "uso");
  const sorted = sortProfiles(profiles, sort);
  return (
    <>
      <Header title="Perfis" sub="Cada perfil é uma conta em uma rede, com seus projetos, ideias e temas. O perfil ativo aparece no topo do painel lateral.">
        <Button variant="primary" size="create" icon={<Plus />} onClick={onNew}>
          Novo perfil
        </Button>
      </Header>
      {profiles.length > 1 && (
        <div className="st-sortline">
          <Choice
            className="sort"
            label="Ordenar perfis por"
            value={sort}
            options={profileSorts}
            onChange={(v) => {
              setSort(v as ProfileSort);
              localStorage.setItem("libretto.settings.profileSort", v);
            }}
          >
            {"Ordenar por "}
            <strong>{profileSorts.find(([v]) => v === sort)?.[1]}</strong>
            <ChevronDown />
          </Choice>
        </div>
      )}
      <div className="st-list">
        {sorted.map((p) => {
          const active = p.id === activeId;
          return (
            <article key={p.id} className={active ? "st-card st-profile active" : "st-card st-profile"}>
              <span className="st-network">
                <NetworkIcon n={p.network} />
              </span>
              <div className="st-profile-info">
                <div className="st-profile-name">
                  <h2>{p.name}</h2>
                  {active && <span className="st-badge">ativo</span>}
                </div>
                <p className="st-profile-where">{[networkName[p.network], p.link, p.language].filter(Boolean).join(" · ")}</p>
                <p className="st-profile-niche">
                  <span>{p.niche}</span>
                  <span className="st-dot">·</span>
                  <span className="st-profile-look">{p.appearance}</span>
                </p>
                <div className="st-formats">
                  {formatsOf(p.network).map((f) => (
                    <span key={f} className="st-format">
                      {f}
                    </span>
                  ))}
                </div>
              </div>
              <div className="st-numbers">
                <span>{p.numbers}</span>
                <span className="st-last">{lastUseLabel(p, active)}</span>
              </div>
              <div className="st-actions">
                {!active && (
                  <Button size="apply" onClick={() => onUse(p.id)}>
                    Usar este
                  </Button>
                )}
                <IconButton icon={Pencil} label="Editar" onClick={() => onEdit(p)} />
                <IconButton icon={Copy} label="Criar a partir deste" onClick={() => onCopy(p)} />
                {!active && <IconButton icon={Trash2} label={`Excluir ${p.name}`} onClick={() => setConfirming(p.id)} />}
              </div>
              {confirming === p.id && (
                <div className="st-confirm" role="alert">
                  <p>Excluir “{p.name}”? Os projetos dele continuam salvos, mas o perfil some da lista.</p>
                  <Button size="apply" onClick={() => setConfirming(null)}>
                    Cancelar
                  </Button>
                  <Button size="apply" onClick={() => { setConfirming(null); onDelete(p.id); }}>
                    Excluir
                  </Button>
                </div>
              )}
            </article>
          );
        })}
      </div>
      {profiles.length === 0 ? (
        <EmptyState icon={UserRound} title="Nenhum perfil ainda">
          Um perfil é uma conta em uma rede: nicho, público e idioma. Os agentes leem o perfil para buscar assuntos e escrever do seu jeito. Comece por Novo perfil, no alto.
        </EmptyState>
      ) : (
        <Note>“Criar a partir deste” copia nicho, público e gostos para outra rede, como fazer o perfil de cortes no TikTok a partir do canal do YouTube.</Note>
      )}
    </>
  );
}

/* ---------- Novo perfil ---------- */

export type Draft = Omit<Profile, "id" | "numbers" | "lastUse">;

export const blankDraft: Draft = {
  name: "",
  network: "youtube",
  link: "",
  language: "Português (Brasil)",
  niche: "",
  audience: "",
  appearance: "Talking head",
  likes: [],

  avoid: "",
};

function Field({ label, tag, tagTone, hint, children }: { label: string; tag?: string; tagTone?: "caution"; hint?: string; children: ReactNode }) {
  return (
    <div className="st-field">
      <div className="st-label">
        <span>{label}</span>
        {tag && <span className={tagTone === "caution" ? "st-tag caution" : "st-tag"}>{tag}</span>}
      </div>
      {hint && <p className="st-hint">{hint}</p>}
      {children}
    </div>
  );
}

function ProfileForm({ initial, editing, onCancel, onSave }: { initial: Draft; editing: boolean; onCancel: () => void; onSave: (d: Draft) => void }) {
  const [d, setD] = useState<Draft>(initial);
  const [extraLooks, setExtraLooks] = useState<string[]>([]);
  const [addingLike, setAddingLike] = useState(false);
  const [addingLook, setAddingLook] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  /** Idiomas favoritados (estrela no menu): sobem para o topo, em todos os perfis. */
  const [favLangs, setFavLangs] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("libretto.settings.favLanguages") ?? "[]");
    } catch {
      return [];
    }
  });
  const looks = [...appearances, ...extraLooks.filter((l) => !appearances.includes(l))];
  if (d.appearance && !looks.includes(d.appearance)) looks.push(d.appearance);

  const lookChip = (l: string) => (
    <button key={l} type="button" className={d.appearance === l ? "st-chip on" : "st-chip"} aria-pressed={d.appearance === l} onClick={() => set("appearance", l)}>
      {l}
    </button>
  );

  return (
    <>
      <Header title={editing ? "Editar perfil" : "Novo perfil"} sub="Um perfil é uma conta em uma rede. Os agentes leem o perfil para buscar assuntos, pesquisar e escrever do seu jeito." />
      <div className="st-cols">
        <div className="st-col">
          <section className="st-card">
            <h2 className="st-h2">Canal</h2>
            <Field label="Rede">
              <div className="st-redes">
                <Pill<Network>
                  label="Rede"
                  options={(["youtube", "tiktok", "instagram", "facebook"] as Network[]).map((n) => ({
                    id: n,
                    label: (
                      <>
                        <NetworkIcon n={n} />
                        {networkName[n]}
                      </>
                    ),
                  }))}
                  value={d.network}
                  onChange={(n) => set("network", n)}
                  radius={12}
                  pad={[12, 4]}
                  fontSize={12.5}
                  block
                />
              </div>
              <p className="st-hint">No YouTube: Long-form, Short e Guia em tópicos. Nas outras redes, só Short.</p>
            </Field>
            <div className="st-row">
              <Field label="Nome do perfil">
                <label className="st-input">
                  <input value={d.name} placeholder="ex.: Mente em Foco" onChange={(e) => set("name", e.target.value)} />
                </label>
              </Field>
              <Field label="Idioma do canal">
                <Choice
                  className="st-input"
                  label="Idioma do canal"
                  value={d.language}
                  options={(languages.includes(initial.language) || !initial.language ? languages : [initial.language, ...languages]).map((l): Option => [l, l])}
                  onChange={(v) => set("language", String(v))}
                  favorites={favLangs}
                  onFavorite={(v) => {
                    const next = favLangs.includes(v) ? favLangs.filter((x) => x !== v) : [...favLangs, v];
                    setFavLangs(next);
                    localStorage.setItem("libretto.settings.favLanguages", JSON.stringify(next));
                  }}
                >
                  <Languages className="st-in-icon" />
                  <span className="st-value">{d.language}</span>
                  <ChevronDown className="st-in-icon" />
                </Choice>
              </Field>
            </div>
            <Field label="Link do canal" tag="opcional" hint="Usado para comparar seus vídeos com os outliers (a coluna Lacuna).">
              <label className="st-input">
                <Link className="st-in-icon" />
                <input value={d.link} placeholder="ex.: youtube.com/@mentemfoco" onChange={(e) => set("link", e.target.value)} />
              </label>
            </Field>
          </section>

          <section className="st-card">
            <h2 className="st-h2">Como você aparece nos vídeos</h2>
            <div className="st-chip-rows">
            <div className="st-chips">
              {looks.slice(0, 3).map((l) => lookChip(l))}
            </div>
            <div className="st-chips">
              {looks.slice(3).map((l) => (
                <button key={l} type="button" className={d.appearance === l ? "st-chip on" : "st-chip"} aria-pressed={d.appearance === l} onClick={() => set("appearance", l)}>
                  {l}
                </button>
              ))}
              {addingLook ? (
                <AddInput
                  placeholder="Outro"
                  onDone={(v) => {
                    setAddingLook(false);
                    if (v) {
                      setExtraLooks((p) => [...p, v]);
                      set("appearance", v);
                    }
                  }}
                />
              ) : (
                <button type="button" className="st-add" onClick={() => setAddingLook(true)}>
                  <Plus />
                  Outro
                </button>
              )}
            </div>
            </div>
            <p className="st-hint">Muda como o roteiro é escrito: falas para câmera, narração sobre imagens, roteiro curto de UGC…</p>
          </section>
        </div>

        <div className="st-col">
          <section className="st-card">
            <h2 className="st-h2">Nicho e público</h2>
            <Field label="Nicho" tag="obrigatório" tagTone="caution" hint="É o território principal de toda busca. Nada desvia o perfil dele.">
              <label className="st-input">
                <input value={d.niche} placeholder="ex.: produtividade e saúde mental no trabalho remoto" onChange={(e) => set("niche", e.target.value)} />
              </label>
            </Field>
            <Field label="Público-alvo" tag="opcional" hint="Ajuda os agentes a acertar o tom e os exemplos do roteiro. Sem ele, seguem só o nicho.">
              <label className="st-input area">
                <textarea
                  rows={2}
                  value={d.audience}
                  placeholder="ex.: profissionais de 25 a 40 anos em trabalho remoto ou híbrido, cansados de estar sempre disponíveis."
                  onChange={(e) => set("audience", e.target.value)}
                />
              </label>
            </Field>
          </section>

          <section className="st-card">
            <div className="st-card-head">
              <h2 className="st-h2">Seu jeito</h2>
              <span className="st-tag">opcional</span>
            </div>
            <Field label="Gostos e posições" hint="Tudo o que vai além do nicho entra aqui. Ajudam a achar ângulos e conexões, sem mudar o nicho.">
              <div className="st-chips">
                {d.likes.map((l) => (
                  <button key={l} type="button" className="st-chip on" title="Tirar" onClick={() => set("likes", d.likes.filter((x) => x !== l))}>
                    {l}
                  </button>
                ))}
                {addingLike ? (
                  <AddInput
                    placeholder="Gosto"
                    onDone={(v) => {
                      setAddingLike(false);
                      if (v && !d.likes.includes(v)) set("likes", [...d.likes, v]);
                    }}
                  />
                ) : (
                  <button type="button" className="st-add" onClick={() => setAddingLike(true)}>
                    <Plus />
                    Gosto
                  </button>
                )}
              </div>
            </Field>
            <Field label="Evitar" hint="Assuntos que os agentes não sugerem nem usam nos roteiros.">
              <label className="st-input">
                <input value={d.avoid} placeholder="ex.: política partidária" onChange={(e) => set("avoid", e.target.value)} />
              </label>
            </Field>
          </section>
        </div>
      </div>
      <footer className="st-foot">
        <button type="button" className="st-ghost" onClick={onCancel}>
          Cancelar
        </button>
        <span className="spacer" />
        {(() => {
          const missing = [!d.name.trim() && "o nome do perfil", !d.language.trim() && "o idioma do canal", !d.niche.trim() && "o nicho"].filter(Boolean) as string[];
          return missing.length ? (
            <span className="st-foot-hint" role="status">
              Falta {missing.length > 1 ? `${missing.slice(0, -1).join(", ")} e ${missing[missing.length - 1]}` : missing[0]}
            </span>
          ) : null;
        })()}
        <Button variant="primary" size="create" iconEnd={<ArrowRight />} disabled={!d.niche.trim() || !d.name.trim() || !d.language.trim()} onClick={() => onSave({ ...d, language: d.language.trim() })}>
          {editing ? "Salvar perfil" : "Criar perfil"}
        </Button>
      </footer>
    </>
  );
}

function AddInput({ placeholder, onDone }: { placeholder: string; onDone: (v: string) => void }) {
  const [v, setV] = useState("");
  return (
    <input
      className="st-add-input"
      autoFocus
      value={v}
      placeholder={placeholder}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => onDone(v.trim())}
      onKeyDown={(e) => {
        if (e.key === "Enter") onDone(v.trim());
        if (e.key === "Escape") onDone("");
      }}
    />
  );
}

/* ---------- Inteligência artificial ---------- */

function AiView() {
  const [main, setMain] = useStored<ProviderId>("libretto.settings.aiMain", "claude");
  const [model, setModel] = useStored("libretto.settings.claudeModel", claudeModels[0]);
  const [taskAi, setTaskAi] = useStored<Record<TaskId, TaskChoice>>("libretto.settings.aiTasks", tasksSeed);
  /* Detecção real das CLIs; fora do app (navegador) fica o estado de exemplo do pen. */
  const [found, setFound] = useState<Awaited<ReturnType<typeof aiStatus>>>([]);
  const detect = () => void aiStatus().then(setFound);
  useEffect(detect, []);
  const provider = (id: ProviderId) => found.find((x) => x.id === id);
  const claudeOk = provider("claude")?.installed ?? true;
  const geminiOk = provider("gemini")?.installed ?? false;
  const [hasKey, setHasKey] = useState(false);
  useEffect(() => void secrets.has("openrouter").then(setHasKey), []);
  /* A chave fica só na memória desta tela; no backend vai para o cofre do Windows. Nunca vai para o localStorage. */
  const [orKey, setOrKey] = useState("");

  const ready: Record<ProviderId, boolean> = { claude: claudeOk, gemini: geminiOk, openrouter: hasKey };
  const saveKey = () => {
    if (!orKey.trim()) return;
    void secrets.set("openrouter", orKey.trim()).then(() => {
      setHasKey(true);
      setOrKey("");
    });
  };
  const taskOptions = [
    { v: "principal", label: `Principal (${providerName[main]})` },
    ...(["claude", "gemini", "openrouter"] as ProviderId[]).map((p) => ({ v: p, label: providerName[p] })),
  ];

  function principal(p: ProviderId) {
    const on = main === p;
    return (
      <button type="button" className={on ? "st-principal on" : "st-principal"} aria-pressed={on} onClick={() => setMain(p)}>
        {on ? <CircleDot /> : <Circle />}
        {on ? "IA principal" : "Usar como principal"}
      </button>
    );
  }

  return (
    <>
      <Header title="Inteligência artificial" sub="O Libretto usa a IA que você já tem. As chaves ficam guardadas no cofre do Windows, nunca em arquivo." />
      <div className="st-providers">
        <section className={main === "claude" ? "st-card st-provider active" : "st-card st-provider"}>
          <ProviderHead icon={Terminal} name="Claude Code" sub="usa a sua assinatura do Claude" />
          {claudeOk ? <Status tone="ok" text="Instalado" /> : <Status tone="off" text="Não encontrado" />}
          <span className="st-small-label">Modelo padrão</span>
          <SelectBox value={model} label="Modelo padrão" options={claudeModels.map((m) => ({ v: m, label: m }))} onChange={setModel} />
          <span className="st-detected">{provider("claude")?.version ?? "Detectado em C:\\Users\\…\\claude.exe"}</span>
          <span className="spacer" />
          {principal("claude")}
        </section>

        <section className={main === "gemini" ? "st-card st-provider active" : "st-card st-provider"}>
          <ProviderHead icon={Sparkle} name="Gemini CLI" sub="usa a sua conta Google" />
          {geminiOk ? (
            <Status tone="ok" text="Instalado" />
          ) : (
            <>
              <Status tone="warn" text="Não encontrado" />
              <span className="st-run">Abra o terminal e rode:</span>
              <div className="st-command">
                <code>gemini auth login</code>
                <button type="button" aria-label="Copiar comando" title="Copiar" onClick={() => navigator.clipboard?.writeText("gemini auth login")}>
                  <Copy />
                </button>
              </div>
              <div>
                <Button size="head" icon={<RefreshCw />} onClick={detect}>
                  Já entrei, verificar
                </Button>
              </div>
            </>
          )}
          <span className="spacer" />
          {principal("gemini")}
        </section>

        <section className={main === "openrouter" ? "st-card st-provider active" : "st-card st-provider"}>
          <ProviderHead icon={RouteIcon} name="OpenRouter" sub="vários modelos, com a sua chave" />
          {ready.openrouter ? <Status tone="ok" text="Chave no cofre" /> : <Status tone="off" text="Não configurado" />}
          <span className="st-small-label">Chave da API</span>
          <label className="st-select key">
            <KeyRound />
            <input type="password" autoComplete="off" spellCheck={false} value={orKey} placeholder="sk-or-…" aria-label="Chave da API do OpenRouter" onChange={(e) => setOrKey(e.target.value)} onBlur={saveKey} onKeyDown={(e) => e.key === "Enter" && saveKey()} />
          </label>
          <span className="st-vault">
            <Lock />
            guardada no cofre do Windows
          </span>
          <a className="st-ext" href="https://openrouter.ai/keys" target="_blank" rel="noreferrer">
            Criar uma chave no OpenRouter
            <ExternalLink />
          </a>
          <span className="spacer" />
          {principal("openrouter")}
        </section>
      </div>

      <Note>A IA principal faz tudo por padrão. Abaixo dá para escolher uma IA diferente por tarefa (pesquisa, escrita, revisão, design da apresentação).</Note>

      <section className="st-card st-tasks">
        <div className="st-tasks-head">
          <h2 className="st-h2">IA por tarefa</h2>
          <span className="st-tag">opcional</span>
        </div>
        {tasks.map((t) => {
          const choice = taskAi[t.id];
          const provider = choice === "principal" ? main : choice;
          return (
            <div key={t.id} className="st-task">
              <span className="st-task-label">{t.label}</span>
              {!ready[provider] && (
                <span className="st-task-warn">
                  <TriangleAlert />
                  {provider === "gemini" ? "falta entrar no Gemini" : "falta a chave do OpenRouter"}
                </span>
              )}
              <SelectBox small value={choice} label={t.label} options={taskOptions} onChange={(v) => setTaskAi((p) => ({ ...p, [t.id]: v as TaskChoice }))} />
            </div>
          );
        })}
      </section>

      <span className="spacer" />
      <footer className="st-foot">
        <button type="button" className="st-ghost" onClick={detect}>
          <RefreshCw />
          Verificar de novo
        </button>
      </footer>
    </>
  );
}

function ProviderHead({ icon: Icon, name, sub }: { icon: LucideIcon; name: string; sub: string }) {
  return (
    <div className="st-provider-head">
      <span className="st-logo">
        <Icon />
      </span>
      <div>
        <h2 className="st-h2">{name}</h2>
        <span className="st-provider-sub">{sub}</span>
      </div>
    </div>
  );
}

function Status({ tone, text }: { tone: "ok" | "warn" | "off"; text: string }) {
  const Icon = tone === "ok" ? CircleCheck : tone === "warn" ? TriangleAlert : CircleDashed;
  return (
    <div className={`st-status ${tone}`}>
      <Icon />
      {text}
    </div>
  );
}

/* ---------- Fontes de pesquisa ---------- */

function SourcesView() {
  const [onMap, setOnMap] = useStored<Record<string, boolean>>(
    "libretto.settings.sources",
    Object.fromEntries(sourceGroups.flatMap((g) => g.sources.map((s) => [s.id, s.on]))),
  );
  /* Chave colada: só nesta tela (vai para o cofre no backend). */
  const [keys, setKeys] = useState<Record<string, string>>({});
  const [stored, setStored] = useState<Set<string>>(new Set());
  /* Fontes do catálogo: substituem o exemplo do pen em "SUAS FONTES". */
  const [custom, setCustom] = useState<Connector[]>([]);
  const [adding, setAdding] = useState(false);
  /* Verificação automática: "testando", número de resultados ou o motivo da falha. */
  /* O último resultado fica guardado: abrir a tela não testa de novo (cada teste gasta cota). */
  type Check = { state: "testando" | "ok" | "falhou"; text: string; quiet?: boolean };
  const [checks, setChecksRaw] = useState<Record<string, Check>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("libretto.settings.sourceChecks") ?? "{}") as Record<string, Check>;
      return Object.fromEntries(Object.entries(saved).map(([k, v]) => [k, { ...v, quiet: true }]));
    } catch {
      return {};
    }
  });
  const setChecks = (fn: (p: Record<string, Check>) => Record<string, Check>) =>
    setChecksRaw((p) => {
      const next = fn(p);
      const done = Object.fromEntries(Object.entries(next).filter(([, v]) => v.state !== "testando"));
      localStorage.setItem("libretto.settings.sourceChecks", JSON.stringify(done));
      return next;
    });

  /* Créditos: recarrega ao abrir e a cada gasto (evento do backend), com um respiro entre gastos seguidos. */
  const [credits, setCredits] = useState<Record<string, Usage>>({});
  const loadCredits = () => void sourceUsage().then((l) => setCredits(Object.fromEntries(l.map((u) => [u.id, u])))).catch(() => {});
  useEffect(() => {
    const load = loadCredits;
    load();
    let t: ReturnType<typeof setTimeout> | undefined;
    const off = onUsage(() => {
      clearTimeout(t);
      t = setTimeout(load, 1200);
    });
    return () => {
      clearTimeout(t);
      void off.then((f) => f());
    };
  }, []);
  const creditText = (u: Usage) => {
    const f = (n: number) => (u.unit === "US$" ? `US$ ${n.toFixed(2).replace(".", ",")}` : Math.round(n).toLocaleString("pt-BR"));
    return `${f(u.used)} de ${f(u.limit)}${u.unit === "US$" ? "" : ` ${u.unit}`} · ${u.renews}`;
  };

  /* Firecrawl Local instalado: a linha Firecrawl lê páginas sem chave; a chave só libera a busca na nuvem. */
  const [local, setLocal] = useState(false);
  const isLocal = (s: Source) => s.id === "firecrawl" && local;
  const customOf = (id: string) => custom.find((c) => c.id === id);
  const vaultName = (id: string) => (customOf(id) ? `fonte-${id}` : id);
  const needsKey = (s: Source) => s.key === "cofre" || s.key === "falta";

  /* As mensagens do teste somem sozinhas; a falha fica só no ícone âmbar da linha (o motivo no tooltip). */
  function verify(id: string, c?: Connector) {
    if (id === "youtube-api") askGoogle();
    setChecks((p) => ({ ...p, [id]: { state: "testando", text: "testando a conexão…" } }));
    const quiet = () => setTimeout(() => setChecks((p) => (p[id] ? { ...p, [id]: { ...p[id], quiet: true } } : p)), 8000);
    checkSource(id, c ?? customOf(id))
      .then((n) => setChecks((p) => ({ ...p, [id]: { state: "ok", text: n ? `funcionando · ${n} resultados no teste` : "conectada, mas o teste não trouxe resultados" } })))
      .catch((e) => setChecks((p) => ({ ...p, [id]: { state: "falhou", text: String(e instanceof Error ? e.message : e) } })))
      .finally(quiet);
  }

  useEffect(() => {
    void (async () => {
      const list = await listConnectors().catch(() => [] as Connector[]);
      setCustom(list);
      const fixed = sourceGroups.flatMap((g) => g.sources).filter((s) => s.id !== "yt-dlp");
      const has = new Set<string>();
      await Promise.all([
        ...fixed.map((s) => secrets.has(s.id).then((h) => h && has.add(s.id)).catch(() => {})),
        ...list.map((c) => secrets.has(`fonte-${c.id}`).then((h) => h && has.add(`fonte-${c.id}`)).catch(() => {})),
      ]);
      setStored(has);
      const loc = await readerLocal().catch(() => false);
      setLocal(loc);
      // Sem teste automático ao abrir: só ao colar a chave, ao ligar a fonte ou no ↻.
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveKey = (id: string) => {
    const value = keys[id]?.trim();
    if (!value) return;
    void secrets.set(vaultName(id), value).then(() => {
      setStored((p) => new Set(p).add(vaultName(id)));
      setKeys((p) => ({ ...p, [id]: "" }));
      setOnMap((p) => ({ ...p, [id]: true }));
      verify(id);
      if (id === "youtube-api") askGoogle();
    }).catch((e) => setChecks((p) => ({ ...p, [id]: { state: "falhou", text: String(e) } })));
  };

  /* Chave do YouTube: abre a permissão do Google para ler a cota oficial do projeto. */
  const askGoogle = () => {
    void googleConnected().then((ok) => {
      if (ok) return;
      googleConnect()
        .then(() => {
          localStorage.setItem("libretto.googlePermission", "1");
          loadCredits();
        })
        // Sem permissão (recusada ou bloqueada): o ↻ da linha do YouTube pede de novo.
        .catch(() => {});
    });
  };
  // Chave já colada antes desta versão: pede a permissão uma vez.
  useEffect(() => {
    if (localStorage.getItem("libretto.googlePermission")) return;
    void secrets.has("youtube-api").then((h) => h && askGoogle());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const customRows: Source[] = custom.map((c) => ({
    id: c.id,
    name: c.name,
    purpose: c.purpose,
    origin: "adicionada por você",
    usage: "",
    key: c.needs_key ? "cofre" : "sem chave",
    on: true,
  }));
  const groups = sourceGroups.map((g) => (g.name === "SUAS FONTES" ? { ...g, sources: customRows } : g)).filter((g) => g.sources.length);

  const all = groups.flatMap((g) => g.sources);
  const hasKey = (s: Source) => !needsKey(s) || stored.has(vaultName(s.id)) || isLocal(s);
  const isOn = (s: Source) => (onMap[s.id] ?? s.on) && hasKey(s);
  const missingKey = (s: Source) => !hasKey(s);
  const failed = all.filter((s) => isOn(s) && checks[s.id]?.state === "falhou" && !checks[s.id].quiet);
  const ready = all.filter((s) => isOn(s) && checks[s.id]?.state !== "falhou").length;
  const missing = all.filter((s) => missingKey(s)).length;
  const off = all.filter((s) => !isOn(s) && !missingKey(s)).length;

  return (
    <>
      <Header title="Fontes de pesquisa" sub="Todas gratuitas ou com cota gratuita. A triagem escolhe entre as ligadas; as desligadas nunca são usadas.">
        <div className="st-summary">
          <span className="st-seal ok">{ready} prontas</span>
          <span className="st-seal warn">{missing} falta chave</span>
          <span className="st-seal off">{off} desligadas</span>
        </div>
        <span className="st-add-wrap">
          <Button variant="primary" size="md" className="st-add-source" icon={<Plus />} onClick={() => setAdding(!adding)}>
            Adicionar fonte
          </Button>
          {adding && (
            <AddSource
              have={custom.map((c) => c.id)}
              onClose={() => setAdding(false)}
              onAdded={(c, key) => {
                void (async () => {
                  await saveConnector(c);
                  if (key) {
                    await secrets.set(`fonte-${c.id}`, key);
                    setStored((p) => new Set(p).add(`fonte-${c.id}`));
                  }
                  setCustom((p) => [...p.filter((x) => x.id !== c.id), c]);
                  setOnMap((p) => ({ ...p, [c.id]: true }));
                  setAdding(false);
                  verify(c.id, c);
                })();
              }}
            />
          )}
        </span>
      </Header>
      {failed.length > 0 && (
        <div className="st-warning">
          <TriangleAlert />
          <p>
            {failed.length === 1 ? "Uma fonte falhou no teste" : `${failed.length} fontes falharam no teste`}: {failed.map((s) => `${s.name} (${checks[s.id].text})`).join("; ")}. A pesquisa segue com as outras.
          </p>
        </div>
      )}
      <section className="st-card st-sources">
        <div className="st-src-row st-src-cols">
          <span className="c-name">Fonte</span>
          <span className="c-purpose">Para que serve</span>
          <span className="c-usage">Uso do mês</span>
          <span className="c-key">Chave</span>
          <span className="c-switch" />
        </div>
        {groups.map((g) => (
          <div key={g.name} className="st-src-group">
            <div className="st-src-group-head">{g.name}</div>
            {g.sources.map((s) => {
              const on = isOn(s);
              const check = checks[s.id];
              const credit = on ? credits[s.id] : undefined;
              const bad = on && check?.state === "falhou";
              const StatusIcon = !on ? (missingKey(s) ? KeyRound : CircleOff) : bad ? TriangleAlert : CircleCheck;
              const tone = !on ? (missingKey(s) ? "warn" : "off") : bad ? "warn" : "ok";
              const usage = s.id === "yt-dlp" ? s.usage : check && !check.quiet ? check.text : missingKey(s) ? "cole a chave para conectar" : bad ? "falhou no último teste" : credit ? creditText(credit) : isLocal(s) ? (stored.has("firecrawl") ? "lê nesta máquina · busca na nuvem só no fim" : "lê nesta máquina, sem custo") : "";
              return (
                <div key={s.id} className={on ? "st-src-row" : "st-src-row dim"}>
                  <span className="c-name">
                    <StatusIcon className={`st-src-status ${tone}`} aria-label={bad ? check.text : undefined}>{bad && <title>{check.text}</title>}</StatusIcon>
                    <strong>{s.name}</strong>
                  </span>
                  <span className="c-purpose">
                    {s.purpose}
                    {s.origin && <span className="st-origin">{s.origin}</span>}
                  </span>
                  <span className="c-usage">
                    <span
                      className={bad || (credit && credit.used >= credit.limit * 0.8) ? "st-usage warn" : "st-usage"}
                      title={credit ? (credit.real ? "saldo informado pela própria API" : "custo informado pela API em cada busca, somado pelo app") : undefined}
                    >
                      {usage}
                    </span>
                    {on && check && check.state !== "testando" && (
                      <button type="button" className="st-recheck" aria-label={`Testar ${s.name} de novo`} onClick={() => verify(s.id)}>
                        <RotateCcw />
                      </button>
                    )}
                    {customOf(s.id) && (
                      <button type="button" className="st-recheck" aria-label={`Remover ${s.name}`} onClick={() => void deleteConnector(s.id).then(() => setCustom((p) => p.filter((c) => c.id !== s.id)))}>
                        <X />
                      </button>
                    )}
                  </span>
                  <span className="c-key">
                    {missingKey(s) || (isLocal(s) && !stored.has("firecrawl")) ? (
                      <label className="st-key-input" title={isLocal(s) ? "Opcional: a chave libera a busca na nuvem (gasta crédito), usada só quando as outras fontes não trazem nada." : undefined}>
                        <KeyRound />
                        <input
                          type="password"
                          autoComplete="off"
                          value={keys[s.id] ?? ""}
                          placeholder={isLocal(s) ? "chave (opcional)" : "colar chave"}
                          aria-label={`Chave da ${s.name}`}
                          onChange={(e) => setKeys((p) => ({ ...p, [s.id]: e.target.value }))}
                          onBlur={() => saveKey(s.id)}
                          onKeyDown={(e) => e.key === "Enter" && saveKey(s.id)}
                        />
                      </label>
                    ) : needsKey(s) ? (
                      <span className="st-key vault">
                        <Lock />
                        •••• no cofre
                      </span>
                    ) : (
                      <span className="st-key">{s.key}</span>
                    )}
                  </span>
                  <span className="c-switch">
                    <Switch
                      on={on}
                      label={`Usar ${s.name}`}
                      disabled={!on && missingKey(s)}
                      onChange={(v) => {
                        setOnMap((p) => ({ ...p, [s.id]: v }));
                        if (v && s.id !== "yt-dlp") verify(s.id);
                      }}
                    />
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </section>
    </>
  );
}

/** "Adicionar fonte": um campo para qualquer API de busca; o algoritmo reconhece sozinho (sem IA). */
const CONNECTOR_SYSTEM = `Você monta conectores de busca a partir da documentação de uma API.
Responda só com um JSON, sem texto em volta:
{"name": "...", "purpose": "para que serve, em até 6 palavras, em português", "url": "...", "key_header": null, "needs_key": true, "results": "...", "title": "...", "snippet": "...", "link": "..."}
Regras:
- "url": endereço GET completo da busca, que responda em JSON. Use {q} no lugar do termo buscado e {key} onde vai a chave, se ela for na URL. Peça até 5 resultados se a API permitir.
- "key_header": se a chave vai num cabeçalho, ex.: "Authorization: Bearer {key}" ou "x-api-key: {key}"; senão null.
- "needs_key": true se a busca exige chave.
- "results": caminho com ponto até a lista de resultados na resposta (ex.: "response.results"); "" se a resposta já é a lista.
- "title", "snippet": caminhos dentro de cada item (ex.: "webTitle", "author.0.name").
- "link": caminho do link no item, ou modelo com {campo} (ex.: "https://site.com/item/{id}").
Só GET e JSON. Se a API só aceita POST ou não responde em JSON, devolva {"erro": "motivo curto em português"}.`;

type Found = { connector: Connector; key: string | null; sample: { title: string }[] };

function AddSource({ have, onClose, onAdded }: { have: string[]; onClose: () => void; onAdded: (c: Connector, key: string | null) => void }) {
  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [found, setFound] = useState<Found | null>(null);

  async function build() {
    setError("");
    setFound(null);
    try {
      setBusy("Lendo a documentação…");
      const docs = await connectorDocs(name, link);
      let feedback = "";
      for (let attempt = 0; attempt < 2; attempt++) {
        setBusy(attempt ? "Corrigindo o conector…" : "Montando o conector…");
        const prompt = `API: ${name}${link ? ` (${link})` : ""}\nO usuário ${key.trim() ? "tem" : "não tem"} chave.${feedback}\n\nDocumentação:\n${docs}`;
        const raw = parseJson<Partial<Connector> & { erro?: string }>(await runAi("busca", { system: CONNECTOR_SYSTEM, prompt }).done);
        if (raw.erro) throw new Error(raw.erro);
        const c: Connector = {
          id: (raw.name || name).toLowerCase().replace(/[^a-z0-9]/g, "") || "fonte",
          name: raw.name || name,
          purpose: raw.purpose || "busca adicionada por você",
          url: raw.url ?? "",
          results: raw.results ?? "",
          title: raw.title ?? "title",
          snippet: raw.snippet || undefined,
          link: raw.link ?? "",
          key_header: raw.key_header || undefined,
          needs_key: !!raw.needs_key,
        };
        setBusy("Testando…");
        try {
          const sample = await tryConnector(c, key, "sleep");
          if (!sample.length) throw new Error("a busca de teste não trouxe resultados");
          setFound({ connector: c, key: c.needs_key ? key.trim() : null, sample });
          setBusy("");
          return;
        } catch (e) {
          const msg = String(e instanceof Error ? e.message : e);
          if (attempt === 1) throw new Error(msg);
          feedback = `\n\nSua tentativa anterior foi ${JSON.stringify(c)} e falhou com: ${msg}. Corrija.`;
        }
      }
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    }
    setBusy("");
  }

  function add() {
    if (!found) return;
    let id = found.connector.id;
    for (let n = 2; have.includes(id); n++) id = `${found.connector.id}${n}`;
    onAdded({ ...found.connector, id }, found.key);
  }

  const ready = name.trim() && !busy;
  return (
    <div className="st-addsrc" role="dialog" aria-label="Adicionar fonte" onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <p className="st-addsrc-sub">Diga qual API você quer. O app lê a documentação, monta a busca e testa.</p>
      <input autoFocus className="st-addsrc-input" value={name} placeholder="nome da API (ex.: The Guardian)" aria-label="Nome da API" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && ready && void build()} />
      <input className="st-addsrc-input" value={link} placeholder="link da documentação (opcional)" aria-label="Link da documentação" spellCheck={false} onChange={(e) => setLink(e.target.value)} />
      <input className="st-addsrc-input" type="password" autoComplete="off" value={key} placeholder="chave da API, se ela pedir (opcional)" aria-label="Chave da API" onChange={(e) => setKey(e.target.value)} />
      {busy && <p className="st-addsrc-note">{busy}</p>}
      {error && <p className="st-addsrc-note warn">{error}</p>}
      {found && (
        <div className="st-addsrc-result">
          <p className="st-addsrc-note">
            <strong>{found.connector.name}</strong> · {found.sample.length} resultados no teste{found.key ? " · a chave vai para o cofre" : ""}
          </p>
          <ul>
            {found.sample.slice(0, 3).map((s, i) => (
              <li key={i}>{s.title}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="st-addsrc-actions">
        <Button size="sm" onClick={onClose}>Cancelar</Button>
        {found ? (
          <Button variant="primary" size="sm" onClick={add}>Adicionar</Button>
        ) : (
          <Button variant="primary" size="sm" disabled={!ready} onClick={() => void build()}>Montar e testar</Button>
        )}
      </div>
    </div>
  );
}

/* ---------- Aparência ---------- */

type ThemeMode = "claro" | "escuro" | "sistema";

function AppearanceView({ theme, setTheme }: Pick<ScreenProps, "theme" | "setTheme">) {
  const [mode, setMode] = useStored<ThemeMode>("libretto.settings.themeMode", theme === "dark" ? "escuro" : "claro");
  const [size, setSize] = useStored<"pequeno" | "medio" | "grande">("libretto.textSize", "medio");
  const [font, setFont] = useStored<"geist" | "serifada" | "mono">("libretto.editorFont", "geist");
  useEffect(applyReadingPrefs, [size, font]);
  const [bars, setBarsState] = useState<"app" | "conteudo">(() => (localStorage.getItem("libretto.presentationBars") === "conteudo" ? "conteudo" : "app"));

  // Mantém o modo coerente com o tema atual (ex.: aberto por ?ver=escuro).
  useEffect(() => {
    if (mode === "claro" && theme === "dark") setMode("escuro");
    if (mode === "escuro" && theme === "light") setMode("claro");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mode !== "sistema") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => setTheme(mq.matches ? "dark" : "light");
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [mode, setTheme]);

  function choose(m: ThemeMode) {
    setMode(m);
    if (m === "claro") setTheme("light");
    if (m === "escuro") setTheme("dark");
  }

  function setBars(v: "app" | "conteudo") {
    setBarsState(v);
    localStorage.setItem("libretto.presentationBars", v);
  }

  const themes: { id: ThemeMode; label: string; icon: LucideIcon }[] = [
    { id: "claro", label: "Claro", icon: Sun },
    { id: "escuro", label: "Escuro", icon: Moon },
    { id: "sistema", label: "Seguir o sistema", icon: Monitor },
  ];

  return (
    <>
      <Header title="Aparência" sub="Vale para o app. O conteúdo de cada apresentação segue o estilo escolhido no painel Estilo dela." />
      <section className="st-card">
        <h2 className="st-h2">Tema</h2>
        <div className="st-themes" role="radiogroup" aria-label="Tema">
          {themes.map((t) => {
            const on = mode === t.id;
            const Icon = t.icon;
            return (
              <button key={t.id} type="button" role="radio" aria-checked={on} className={on ? "st-theme on" : "st-theme"} onClick={() => choose(t.id)}>
                <span className={`st-preview ${t.id}`} aria-hidden="true">
                  <span className="p-rail" />
                  <span className="p-card c1" />
                  <span className="p-card c2" />
                  <span className="p-card c3" />
                  <span className="p-text" />
                </span>
                <span className="st-theme-label">
                  {on ? <CircleDot className="radio" /> : <Circle className="radio" />}
                  <Icon className="kind" />
                  {t.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="st-card">
        <h2 className="st-h2">Leitura</h2>
        <div className="st-pref">
          <div className="st-pref-text">
            <span className="st-pref-title">Tamanho do texto</span>
            <span className="st-pref-sub">afeta o app todo, inclusive o editor de roteiro</span>
          </div>
          <Pill
            label="Tamanho do texto"
            options={[
              { id: "pequeno", label: "Pequeno" },
              { id: "medio", label: "Médio" },
              { id: "grande", label: "Grande" },
            ]}
            value={size}
            onChange={setSize}
            radius={11}
            pad={[9, 15]}
            fontSize={12.5}
          />
        </div>
        <div className="st-divider" />
        <div className="st-pref">
          <div className="st-pref-text">
            <span className="st-pref-title">Fonte do editor</span>
            <span className="st-pref-sub">só no texto do roteiro e do briefing</span>
          </div>
          <Pill
            label="Fonte do editor"
            options={[
              { id: "geist", label: "Geist" },
              { id: "serifada", label: "Serifada" },
              { id: "mono", label: "Mono" },
            ]}
            value={font}
            onChange={setFont}
            radius={11}
            pad={[9, 15]}
            fontSize={12.5}
          />
        </div>
      </section>

      <section className="st-card">
        <h2 className="st-h2">Apresentação</h2>
        <div className="st-pref">
          <div className="st-pref-text">
            <span className="st-pref-title">Barras da apresentação</span>
            <span className="st-pref-sub">topo, ferramentas e zoom; cada apresentação pode trocar no painel Estilo</span>
          </div>
          <Pill
            label="Barras da apresentação"
            options={[
              { id: "app", label: "Tema do app" },
              { id: "conteudo", label: "Acompanhar o conteúdo" },
            ]}
            value={bars}
            onChange={setBars}
            radius={11}
            pad={[9, 15]}
            fontSize={12.5}
          />
        </div>
      </section>
    </>
  );
}

/* ---------- Atalhos ---------- */

const keyIcon: Record<string, LucideIcon> = { "→": ArrowRight, "←": ArrowLeft, "↑": ArrowUp, "↓": ArrowDown };

const sameCombos = (a: Combo[], b: Combo[]) => JSON.stringify(a) === JSON.stringify(b);

function ShortcutsView() {
  const [overrides, setOverrides] = useStored<Record<string, Combo[]>>("libretto.settings.shortcuts", shortcutOverridesSeed);
  const [query, setQuery] = useState("");
  const [capturing, setCapturing] = useState<string | null>(null);

  useEffect(() => {
    if (!capturing) return;
    function onKey(e: KeyboardEvent) {
      e.preventDefault();
      e.stopPropagation();
      const c = comboOf(e);
      if (!c) return;
      setOverrides((p) => ({ ...p, [capturing!]: [c] }));
      setCapturing(null);
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [capturing, setOverrides]);

  const q = query.trim().toLowerCase();

  function group(col: "left" | "right") {
    return shortcutGroups
      .filter((g) => g.column === col)
      .map((g) => {
        const items = g.items.filter((i) => !q || i.label.toLowerCase().includes(q) || g.name.toLowerCase().includes(q));
        if (!items.length) return null;
        return (
          <section key={g.name} className="st-card st-shortcuts">
            <h2 className="st-h2">{g.name}</h2>
            <div className="st-sc-space" />
            {items.map((i, n) => {
              const combos = overrides[i.id] ?? i.combos;
              const changed = !sameCombos(combos, i.combos);
              const cap = capturing === i.id;
              return (
                <div key={i.id}>
                  {n > 0 && <div className="st-divider" />}
                  <div className="st-sc">
                    <span className="st-sc-label">{i.label}</span>
                    {changed && <span className="st-changed">alterado</span>}
                    <button
                      type="button"
                      className={cap ? "st-keys capturing" : "st-keys"}
                      aria-label={`Trocar atalho: ${i.label}`}
                      onClick={() => setCapturing(cap ? null : i.id)}
                      onBlur={() => cap && setCapturing(null)}
                    >
                      {cap ? (
                        <span className="st-capture">Pressione as teclas…</span>
                      ) : (
                        combos.map((c, ci) => (
                          <span key={ci} className="st-combo">
                            {ci > 0 && <span className="st-sep">ou</span>}
                            {c.map((k, ki) => {
                              const Icon = keyIcon[k];
                              return (
                                <span key={ki} className="st-combo">
                                  {ki > 0 && <span className="st-sep">+</span>}
                                  <kbd className="st-kbd">{Icon ? <Icon aria-label={k} /> : k}</kbd>
                                </span>
                              );
                            })}
                          </span>
                        ))
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        );
      });
  }

  return (
    <>
      <Header title="Atalhos" sub="Clique numa combinação para trocar. Na apresentação, um passador de slides (clicker) também funciona.">
        <label className="st-search">
          <Search />
          <input value={query} placeholder="Buscar atalho" aria-label="Buscar atalho" onChange={(e) => setQuery(e.target.value)} />
        </label>
        <Button size="head" className="st-restore" icon={<RotateCcw />} onClick={() => setOverrides({})}>
          Restaurar padrão
        </Button>
      </Header>
      <div className="st-cols">
        <div className="st-col">{group("left")}</div>
        <div className="st-col">{group("right")}</div>
      </div>
    </>
  );
}

/* ---------- Tela ---------- */

export default function Settings(props: ScreenProps) {
  const { route, go, panelOpen, theme, setTheme, ver } = props;
  const section: SettingsSection = route.area === "ajustes" ? route.section : "perfis";
  const goSection = (s: SettingsSection) => go({ area: "ajustes", section: s });

  /* startRoute acha "ia" dentro de "aparencia" (?ver=…-ajustes-aparencia abre a IA); corrige uma vez ao abrir. */
  useEffect(() => {
    if (ver.includes("aparencia") && section === "ia") goSection("aparencia");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { profiles, activeId } = useProfiles();
  const setProfiles = (update: (current: Profile[]) => Profile[]) => void saveProfiles(update);
  /* Formulário: novo (vazio), editar ou criar a partir de outro. Aberto por ?ver=…novo-perfil, vem com os textos do pen. */
  const [form, setForm] = useState<{ draft: Draft; editId: string | null; key: number }>(() => ({
    draft: ver.includes("novo-perfil") ? toDraft(profilesSeed[0]) : blankDraft,
    editId: null,
    key: 0,
  }));

  function openForm(draft: Draft, editId: string | null) {
    setForm((f) => ({ draft, editId, key: f.key + 1 }));
    goSection("novo-perfil");
  }

  function save(d: Draft) {
    if (form.editId) {
      setProfiles((ps) => ps.map((p) => (p.id === form.editId ? { ...p, ...d } : p)));
    } else {
      const id = `${d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`;
      if (!profiles.length) setActiveProfile(id); // o primeiro perfil já entra como ativo
      setProfiles((ps) => [...ps, { ...d, id, numbers: "0 projetos · 0 ideias", lastUse: "", createdAt: Date.now(), usedAt: Date.now() }]);
    }
    goSection("perfis");
  }

  return (
    <>
      {panelOpen && (
        <aside className="panel st-panel" aria-label="Seções dos Ajustes">
          <SettingsPanel section={section} go={(s) => (s === "perfis" ? goSection("perfis") : goSection(s))} count={profiles.length} />
        </aside>
      )}
      <main className={`main st-main st-${section}`}>
        {section === "perfis" && (
          <ProfilesView
            profiles={profiles}
            activeId={activeId}
            onUse={setActiveProfile}
            onEdit={(p) => openForm(toDraft(p), p.id)}
            onCopy={(p) => openForm({ ...toDraft(p), name: "", link: "", network: p.network === "youtube" ? "tiktok" : "youtube" }, null)}
            onNew={() => openForm(blankDraft, null)}
            onMove={(id, by) =>
              setProfiles((ps) => {
                const i = ps.findIndex((p) => p.id === id);
                const j = i + by;
                if (i < 0 || j < 0 || j >= ps.length) return ps;
                const next = [...ps];
                [next[i], next[j]] = [next[j], next[i]];
                return next;
              })
            }
            onDelete={(id) => void deleteProfile(id)}
          />
        )}
        {section === "novo-perfil" && <ProfileForm key={form.key} initial={form.draft} editing={form.editId !== null} onCancel={() => goSection("perfis")} onSave={save} />}
        {section === "ia" && <AiView />}
        {section === "fontes" && <SourcesView />}
        {section === "aparencia" && <AppearanceView theme={theme} setTheme={setTheme} />}
        {section === "atalhos" && <ShortcutsView />}
      </main>
    </>
  );
}

function toDraft(p: Profile): Draft {
  const { id: _i, numbers: _n, lastUse: _l, ...d } = p;
  return d;
}
