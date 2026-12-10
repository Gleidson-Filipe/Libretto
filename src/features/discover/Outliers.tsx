import { useMemo, useState } from "react";
import { Search, X, Radar, ChevronDown, RefreshCw, Bookmark, BookmarkCheck, ArrowRight, Square, SquareCheck, History } from "lucide-react";
import { Button } from "../../components/Button";
import { Choice, type Option } from "../../components/Choice";
import { coverage, outliers as examples, territories as exampleTerritories } from "./data";
import type { Live } from "./useLive";
import type { Filters } from "./api";

const periods: Option[] = [[30, "Último mês"], [91, "Últimos 3 meses"], [183, "Últimos 6 meses"], [365, "Último ano"]];
const viewFloors: Option[] = [[1000, "Mais de mil views"], [10000, "Mais de 10 mil views"], [50000, "Mais de 50 mil views"], [100000, "Mais de 100 mil views"]];
const multFloors: Option[] = [[3, "3–500×"], [5, "5–500×"], [10, "10–500×"], [20, "20–500×"]];
const sorts: Option[] = [["mult", "multiplicador"], ["views", "views"], ["days", "mais recentes"]];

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
  /** Buscas do nicho todo escritas pelo criador, uma por linha. */
  searches: string;
  onSearches: (s: string) => void;
};

/** Pen: "Descobrir / Outliers — sem tema" (pNhnF) e "— nicho todo" (JcCJG). */
export function Outliers({ searched, onSearch, onReset, source, selected, onToggle, onClear, onCompare, saved, onToggleSaved, live, onShowLast, filters, onFilters, searches, onSearches }: Props) {
  const [editSearches, setEditSearches] = useState(false);
  const customCount = searches.split("\n").filter((l) => l.trim()).length;
  const all = live?.videos ?? examples;
  const outliers = useMemo(
    () =>
      all.filter(
        (o) => o.mult >= filters.minMult && (o.days ?? 0) <= filters.maxDays && (o.viewCount ?? Infinity) > filters.minViews,
      ),
    [all, filters],
  );
  const [sort, setSort] = useState("mult");
  const [territory, setTerritory] = useState("todos");
  const [query, setQuery] = useState("");

  const rows = useMemo(
    () =>
      outliers
        .filter((o) => (territory === "todos" || o.territory === territory) && (source === "atual" || saved.has(o.id)))
        .sort((a, b) =>
          sort === "views" ? (b.viewCount ?? 0) - (a.viewCount ?? 0) : sort === "days" ? (a.days ?? 0) - (b.days ?? 0) : b.mult - a.mult,
        ),
    [outliers, territory, source, saved, sort],
  );

  const territories = live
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
        <label className="theme-field">
          <Search />
          {searched ? (
            <span className="token">
              <Radar />
              Nicho todo
              <button type="button" onClick={onReset} aria-label="Remover Nicho todo">
                <X />
              </button>
            </span>
          ) : (
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Digite um tema" aria-label="Tema" />
          )}
        </label>
        <Choice className="filter" label="Período" value={filters.maxDays} options={periods} onChange={(v) => onFilters({ ...filters, maxDays: Number(v) })}>
          {periods.find(([v]) => v === filters.maxDays)?.[1]} <ChevronDown />
        </Choice>
        <Choice className="filter" label="Mínimo de views" value={filters.minViews} options={viewFloors} onChange={(v) => onFilters({ ...filters, minViews: Number(v) })}>
          {viewFloors.find(([v]) => v === filters.minViews)?.[1]} <ChevronDown />
        </Choice>
        <Choice className="filter" label="Multiplicador" value={filters.minMult} options={multFloors} onChange={(v) => onFilters({ ...filters, minMult: Number(v) })}>
          {multFloors.find(([v]) => v === filters.minMult)?.[1]} <ChevronDown />
        </Choice>
        {searched ? (
          <Button variant="primary" size="lg" icon={<RefreshCw />} onClick={() => onSearch(query.trim())}>
            Buscar de novo
          </Button>
        ) : (
          <Button variant="primary" size="lg" icon={<Radar />} onClick={() => onSearch(query.trim())}>
            Buscar no nicho todo
          </Button>
        )}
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
            <div className="coverage">
              <h2>Vai cobrir</h2>
              <div className="tags">
                <div className="row">
                  {coverage.slice(0, 4).map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
                <div className="row">
                  {coverage.slice(4).map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                  <span className="more">+ 4 nichos vizinhos</span>
                </div>
              </div>
              <p>Os seus gostos (economia, bitcoin) entram como ângulos em alguns territórios.</p>
            </div>
            <button type="button" className="edit-searches" aria-expanded={editSearches} onClick={() => setEditSearches(!editSearches)}>
              {editSearches ? "Fechar as buscas" : customCount ? `Ver e editar as ${customCount} buscas` : "Ver e editar as buscas"}
            </button>
            {editSearches && (
              <label className="searches-edit">
                <span>Uma busca por linha, como alguém digitaria no YouTube. Em branco, o agente monta as buscas a partir do perfil.</span>
                <textarea
                  value={searches}
                  onChange={(e) => onSearches(e.target.value)}
                  rows={6}
                  autoFocus
                  aria-label="Buscas do nicho todo"
                />
              </label>
            )}
            <div className="last-run">
              <History />
              Última varredura há 3 dias: 52 outliers.
              <button type="button" onClick={onShowLast}>
                Ver resultados
              </button>
            </div>
          </section>
        </div>
      ) : (
        <>
          <div className="summary">
            {live?.status ? (
              <span role="status">{live.status}</span>
            ) : (
              <>
                <span className="n">{live ? outliers.length : 52}</span>
                {" outliers em "}
                <span className="n">{live?.scanned ?? 486}</span>
                {" vídeos de "}
                <span className="n">{live?.channels ?? 61}</span>
                {` canais · ${live ? territories.length - 1 : 9} territórios`}
              </>
            )}
            <Choice className="sort" label="Ordenar por" value={sort} options={sorts} onChange={setSort}>
              {"Ordenar por "}
              <strong>{sorts.find(([v]) => v === sort)?.[1]}</strong>
              <ChevronDown />
            </Choice>
          </div>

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
