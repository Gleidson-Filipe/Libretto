import { useMemo, useState, type ReactNode } from "react";
import {
  Search, X, Radar, ChevronDown, RefreshCw, Bookmark, BookmarkCheck, ArrowRight, Square, SquareCheck, History, SearchX,
  MonitorPlay, Timer, Eye, TrendingUp, Users, BarChart3, Globe,
} from "lucide-react";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { Choice, type Option } from "../../components/Choice";
import { outliers as examples, territories as exampleTerritories } from "./data";
import type { Live } from "./useLive";
import {
  channelViewRanges, countryOptions, describe, durations, formats, multFloors, passes, subsRanges, valueText, viewFloors,
  type Filters,
} from "./filters";
import { DatesFilter } from "./DatesFilter";
import { activeProfile } from "../../lib/profile";
import { ver } from "../../app/route";

const sorts: Option[] = [["mult", "multiplicador"], ["views", "views"], ["days", "mais recentes"]];

/** Pen: "Teste filtros — A" › "Filtro / …": ícone, nome e valor atual. */
function FilterChip({ icon, name, value, current, options, onChange }: {
  icon: ReactNode; name: string; value: string; current: number | string; options: Option[]; onChange: (v: string) => void;
}) {
  return (
    <Choice className="filter" label={name} value={current} options={options} onChange={onChange}>
      {icon}
      <span className="f-name">{name}</span>
      <strong>{value}</strong>
      <ChevronDown />
    </Choice>
  );
}

type Props = {
  searched: boolean;
  onSearch: (theme: string) => void;
  live: Live | null;
  filters: Filters;
  onFilters: (f: Filters) => void;
  onShowLast: () => void;
  onReset: () => void;
  source: "atual" | "salvos";
  selected: Set<string>;
  onToggle: (id: string) => void;
  onClear: () => void;
  onCompare: () => void;
  saved: Set<string>;
  onToggleSaved: (id: string) => void;
  /** Vindo do Mapa do nicho: abre já no território do grupo, ou só nos vídeos de um formato. */
  focus?: { territory?: string; ids?: string[]; label: string } | null;
  onClearFocus?: () => void;
};

/** Pen: "Descobrir / Outliers — sem tema" (pNhnF) e "— nicho todo" (JcCJG). */
export function Outliers({ searched, onSearch, onReset, source, selected, onToggle, onClear, onCompare, saved, onToggleSaved, live, onShowLast, filters, onFilters, focus, onClearFocus }: Props) {
  // Exemplos do pen só com ?ver=; no app real, sem busca feita, a lista fica vazia.
  const all = live?.videos ?? (ver ? examples : []);
  const outliers = useMemo(() => all.filter((o) => passes(o, filters)), [all, filters]);
  const v = valueText(filters);
  const set = (patch: Partial<Filters>) => onFilters({ ...filters, ...patch });
  // Formato (Longo/Short) só no YouTube, que aceita os dois.
  const youtubeProfile = activeProfile().network === "youtube";
  const empty = (!!live || !ver) && !live?.status && outliers.length === 0;
  const [sort, setSort] = useState("mult");
  const [territory, setTerritory] = useState(focus?.territory ?? "todos");
  const focusIds = focus?.ids ? new Set(focus.ids) : null;
  // Tema da última busca ("" = nicho todo); fica guardado no useLive para sobreviver à troca de tela.
  const searchedTheme = live?.theme ?? "";
  const [query, setQuery] = useState(searchedTheme);
  const run = () => onSearch(query.trim());

  const rows = useMemo(
    () =>
      outliers
        .filter(
          (o) =>
            (territory === "todos" || o.territory === territory) &&
            (source === "atual" || saved.has(o.id)) &&
            (!focusIds || focusIds.has(o.id)),
        )
        .sort((a, b) =>
          sort === "views" ? (b.viewCount ?? 0) - (a.viewCount ?? 0) : sort === "days" ? (a.days ?? 0) - (b.days ?? 0) : b.mult - a.mult,
        ),
    [outliers, territory, source, saved, sort, focus],
  );

  const territories = live || !ver
    ? [
        { id: "todos", label: "Todos", count: outliers.length, filter: true },
        ...[...new Set(outliers.map((o) => o.territory))].map((t) => ({ id: t, label: t, count: outliers.filter((o) => o.territory === t).length, filter: true })),
      ]
    : exampleTerritories;
  const picked = all.filter((o) => selected.has(o.id));
  const mults = picked.map((o) => o.mult);
  const pickedTerritories = new Set(picked.map((o) => o.territory)).size;

  return (
    <>
      <div className="query">
        <div className="query-line">
        <label className="theme-field">
          <Search />
          {/* Busca feita sem tema: o token "Nicho todo"; o campo continua aberto para digitar um tema. */}
          {searched && !searchedTheme && !query && (
            <span className="token">
              <Radar />
              Nicho todo
              <button type="button" onClick={onReset} aria-label="Remover Nicho todo">
                <X />
              </button>
            </span>
          )}
          <input spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && run()}
            placeholder={searched && !searchedTheme ? "" : "Digite um tema"}
            aria-label="Tema"
          />
          {query && (
            <button type="button" className="clear-theme" onClick={() => setQuery("")} aria-label="Limpar o tema">
              <X />
            </button>
          )}
        </label>
        <Button variant="primary" size="lg" icon={query.trim() ? <Search /> : searched ? <RefreshCw /> : <Radar />} onClick={run}>
          {query.trim() ? (searched && query.trim() === searchedTheme ? "Buscar de novo" : "Buscar este tema") : searched ? "Buscar de novo" : "Buscar no nicho todo"}
        </Button>
        </div>
        <div className="filters" role="group" aria-label="Filtros">
          <DatesFilter filters={filters} onFilters={onFilters} value={v.dates} />
          {youtubeProfile && (
            <FilterChip icon={<MonitorPlay />} name="Formato" value={v.format} current={filters.format} options={formats} onChange={(x) => set({ format: x as Filters["format"] })} />
          )}
          <FilterChip icon={<Timer />} name="Duração" value={v.duration} current={filters.duration} options={durations} onChange={(x) => set({ duration: x })} />
          <FilterChip icon={<Eye />} name="Views do vídeo" value={v.views} current={filters.minViews} options={viewFloors} onChange={(x) => set({ minViews: Number(x) })} />
          <FilterChip icon={<TrendingUp />} name="Multiplicador" value={v.mult} current={filters.minMult} options={multFloors} onChange={(x) => set({ minMult: Number(x) })} />
          <FilterChip icon={<Users />} name="Inscritos" value={v.subs} current={filters.subs} options={subsRanges} onChange={(x) => set({ subs: x })} />
          <FilterChip icon={<BarChart3 />} name="Views do canal" value={v.channelViews} current={filters.channelViews} options={channelViewRanges} onChange={(x) => set({ channelViews: x })} />
          <FilterChip icon={<Globe />} name="País" value={v.country} current={filters.country} options={countryOptions} onChange={(x) => set({ country: x })} />
        </div>
      </div>

      {!searched ? (
        <div className="no-theme">
          <section className="invite">
            <span className="icon">
              <Radar />
            </span>
            <div className="text">
              <h1>O que está funcionando no seu nicho</h1>
              <p>
                Sem tema, o Libretto varre o nicho inteiro: o agente monta as buscas a partir do perfil, roda todas e mostra os
                outliers num lugar só, separados por território. É só clicar em Buscar no nicho todo.
              </p>
            </div>
            {/* "Última varredura" só existe como exemplo do pen: a busca ainda não é gravada entre sessões. */}
            {ver && (
              <div className="last-run">
                <History />
                Última varredura há 3 dias: 52 outliers.
                <button type="button" onClick={onShowLast}>
                  Ver resultados
                </button>
              </div>
            )}
          </section>
        </div>
      ) : (
        <>
          <div className="summary">
            {live?.status ? (
              <span />
            ) : (
              <>
                <span className="n">{live || !ver ? outliers.length : 52}</span>
                {" outliers em "}
                <span className="n">{live?.scanned ?? (ver ? 486 : 0)}</span>
                {" vídeos de "}
                <span className="n">{live?.channels ?? (ver ? 61 : 0)}</span>
                {empty ? " canais" : ` canais · ${live || !ver ? territories.length - 1 : 9} territórios`}
              </>
            )}
            <Choice className="sort" label="Ordenar por" value={sort} options={sorts} onChange={setSort}>
              {"Ordenar por "}
              <strong>{sorts.find(([v]) => v === sort)?.[1]}</strong>
              <ChevronDown />
            </Choice>
          </div>

          {live?.status ? (
            /* Busca em andamento: o mesmo cartão do estado vazio, com a barra correndo e a etapa atual. */
            <div className="empty-state loading-state" role="status" aria-live="polite" style={{ borderRadius: 20 }}>
              <span className="load-bar" aria-hidden="true" />
              <h3>Buscando outliers no nicho</h3>
              <p>{live.status}</p>
            </div>
          ) : empty ? (
            <EmptyState icon={SearchX} title="Nenhum outlier com esses filtros">
              {live?.scanned
                ? `Dos ${live.scanned} vídeos encontrados, nenhum passou nos filtros (${describe(filters)}). Afrouxe um dos filtros acima e a lista aparece na hora; para outro período ou país, busque de novo.`
                : "A busca não trouxe nenhum vídeo. Busque de novo com outras palavras."}
            </EmptyState>
          ) : (
          <>
          <div className="territories" role="group" aria-label="Território">
            {territories.map((t) => (
              <button
                key={t.id}
                type="button"
                className="territory"
                aria-pressed={territory === t.id}
                onClick={() => t.filter && setTerritory(t.id)}
              >
                {t.label}
                <span className="mono">{t.count}</span>
              </button>
            ))}
            {focusIds && (
              <button type="button" className="territory" aria-pressed="true" onClick={onClearFocus} title="Mostrar todos de novo">
                {focus!.label}
                <X />
              </button>
            )}
          </div>

          <div className="outliers" role="grid" aria-label="Outliers">
            <div className="o-row o-head" role="row">
              <span className="c-sel" />
              <span className="c-video">Vídeo</span>
              <span className="c-mult">Multiplicador</span>
              <span className="c-views">Views</span>
              <span className="c-median">Mediana do canal</span>
              <span className="c-pub">Publicado</span>
              <span className="c-act" />
            </div>
            <div className="rows">
              {rows.map((o) => {
                const isSel = selected.has(o.id);
                const isSaved = saved.has(o.id);
                return (
                  <div key={o.id} className="o-row o-line" role="row" aria-selected={isSel} onClick={() => onToggle(o.id)}>
                    <span className="c-sel">{isSel ? <SquareCheck /> : <Square />}</span>
                    <span className="c-video">
                      <img className="thumb" src={o.thumb} alt="" loading="lazy" />
                      <span className="names">
                        <span className="v-title">{o.title}</span>
                        <span className="v-channel">
                          {o.channel}  ·  {o.territory}
                        </span>
                      </span>
                    </span>
                    <span className="c-mult">
                      <span className={o.mult >= 20 ? "seal hot" : "seal"}>{o.mult}×</span>
                    </span>
                    <span className="c-views">{o.views}</span>
                    <span className="c-median">{o.median}</span>
                    <span className="c-pub">{o.published}</span>
                    <span className="c-act">
                      <button
                        type="button"
                        aria-pressed={isSaved}
                        aria-label={isSaved ? "Tirar dos salvos" : "Salvar vídeo"}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSaved(o.id);
                        }}
                      >
                        {isSaved ? <BookmarkCheck /> : <Bookmark />}
                      </button>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          </>
          )}

          {selected.size > 0 && (
            <div className="selection-bar">
              <SquareCheck />
              <span className="count">
                {selected.size} {selected.size === 1 ? "vídeo selecionado" : "vídeos selecionados"}
              </span>
              <span className="detail">
                de {pickedTerritories} {pickedTerritories === 1 ? "território" : "territórios"} · {Math.min(...mults)}× a{" "}
                {Math.max(...mults)}×
              </span>
              <button type="button" className="clear" onClick={onClear}>
                Limpar
              </button>
              <Button variant="primary" size="md" iconEnd={<ArrowRight />} onClick={onCompare}>
                Comparar no Grupo
              </Button>
            </div>
          )}
        </>
      )}
    </>
  );
}
