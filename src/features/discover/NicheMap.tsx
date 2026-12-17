import { useEffect, useMemo, useState } from "react";
import { db } from "../../lib/backend";
import { activeProfile } from "../../lib/profile";
import { saveIdea, useIdeas } from "../../lib/ideas";
import { liveAnchors, liveFormats } from "./mapLive";
import type { Outlier } from "./data";
import { Check, ChevronDown, CircleDashed, Lightbulb, Minus, Play, TrendingDown, TrendingUp, Map as MapIcon } from "lucide-react";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { ver } from "../../app/route";
import { Pill } from "../../components/Pill";
import { Choice, type Option } from "../../components/Choice";
import { anchors, bets, betsSummary, formats, mapHead, mapSummary, trendLabel, type Anchor, type Trend } from "./supportData";
import "./support.css";

export type MapTab = "ancoras" | "apostas" | "formatos";

type Props = {
  tab: MapTab;
  onTab: (t: MapTab) => void;
  /** Abre os Outliers só com os vídeos do grupo (território) ou do formato escolhido. */
  onSeeOutliers: (focus: { territory?: string; ids?: string[]; label: string }) => void;
  /** Outliers da busca real; sem eles, o mapa mostra os exemplos do pen. */
  live: { videos: Outlier[]; scanned: number } | null;
};

type Sort = "score" | "mediana" | "videos" | "canais";
const sorts: Option[] = [["score", "score"], ["mediana", "mediana"], ["videos", "vídeos"], ["canais", "canais"]];
const num = (s: string) => parseFloat(s.replace(",", ".")) || 0;
/** "score" é a ordem do agente (a do mapa); as outras ordenam do maior para o menor. */
function sortRows<T extends { median: string; videos: string; channels: string }>(rows: T[], by: Sort) {
  if (by === "score") return rows;
  const key = by === "mediana" ? "median" : by === "videos" ? "videos" : "channels";
  return [...rows].sort((a, b) => num(b[key]) - num(a[key]));
}

const trendIcon: Record<Trend, typeof TrendingUp> = { alta: TrendingUp, estavel: Minus, saturando: TrendingDown };

/** Pen: "Descobrir / Mapa do nicho" (n5imW/GYads) e "— formatos" (mUPve/ukMxR). */
export function NicheMap({ tab, onTab, onSeeOutliers, live }: Props) {
  const real = !!live && live.videos.length > 0;
  const [ownTitles, setOwnTitles] = useState<string[]>([]);
  useEffect(() => {
    if (real) void db.list<{ title: string }>("projects").then((l) => setOwnTitles(l.map((p) => p.title))).catch(() => {});
  }, [real]);
  const liveRows = useMemo(() => (live && real ? { anchors: liveAnchors(live.videos, ownTitles), formats: liveFormats(live.videos) } : null), [real, live, ownTitles]);
  const anchorRows = liveRows?.anchors ?? anchors;
  const formatRows = liveRows ? liveRows.formats : formats;
  const [openAnchor, setOpenAnchor] = useState(real ? "l0" : "a1");
  const [openFormat, setOpenFormat] = useState(real ? "lf0" : "f1");
  const [sort, setSort] = useState<Sort>("score");
  const isFormats = tab === "formatos";
  const isBets = tab === "apostas";

  /* "Salvar como ideia" grava no banco de ideias (coleção "ideas"). */
  const stored = useIdeas();
  const savedIdeas = new Set((stored ?? []).map((i) => i.id));
  const ideaId = (a: Anchor) => `mapa-${a.name.toLowerCase().replace(/\W+/g, "-")}`;
  function saveAsIdea(a: Anchor) {
    const top = live && real ? [...live.videos].filter((v) => v.territory === a.name).sort((x, y) => y.mult - x.mult).slice(0, 3) : [];
    void saveIdea({
      id: ideaId(a),
      profileId: activeProfile().id,
      refs: top.map((v) => ({ thumb: v.thumb, mult: `${v.mult}×` })),
      title: a.name,
      anchor: isBets ? "—" : a.name,
      bet: isBets ? a.name : "—",
      origin: "mapa",
      originText: `mapa do nicho: ${a.name}`,
      checks: ["none", "none", "none", "none"],
      situation: "Salva",
      note: a.detail,
    });
  }

  const channelCount = live ? new Set(live.videos.map((v) => v.channel)).size : 0;
  const summaryAnchors = live && real
    ? `${anchorRows.length} grupos de âncoras a partir de ${live.videos.length} outliers de ${channelCount} canais · ${live.scanned} vídeos lidos na busca`
    : mapSummary.anchors;
  const summaryFormats = real
    ? formatRows.length
      ? `${formatRows.length} formatos a partir dos vídeos que o Grupo já classificou · formato = estrutura + fórmula do título + padrão da thumbnail`
      : "Os formatos aparecem depois que você comparar vídeos no Grupo: é lá que cada título ganha a sua fórmula."
    : mapSummary.formats;

  return (
    <>
      <div className="sp-head">
        <div className="sp-text">
          <h1>{mapHead.title}</h1>
          <p>{isFormats ? mapHead.formats : mapHead.anchors}</p>
        </div>
        <Pill
          label="Visão do mapa"
          value={tab}
          onChange={onTab}
          radius={14}
          pad={[11, 18]}
          fontSize={12.5}
          options={[
            { id: "ancoras", label: "Âncoras" },
            { id: "apostas", label: "Apostas" },
            { id: "formatos", label: "Formatos" },
          ]}
        />
      </div>

      {!ver && !real ? (
        <EmptyState icon={MapIcon} title="O mapa ainda não tem dados">
          O mapa é montado com os vídeos da última busca nos Outliers. Busque no nicho todo para ver as âncoras e as apostas do nicho e, ao lado, os formatos em alta.
        </EmptyState>
      ) : (
      <>
      <div className="sp-summary">
        <span className="sp-sum-text">{isFormats ? summaryFormats : isBets ? betsSummary : summaryAnchors}</span>
        <span className="sp-grow" />
        <Choice className="sp-order" label="Ordenar por" value={sort} options={sorts} onChange={(v) => setSort(v as Sort)}>
          Ordenar por <strong>{sorts.find(([v]) => v === sort)?.[1]}</strong>
          <ChevronDown />
        </Choice>
      </div>

      {!isFormats ? (
        <div className="sp-table" role="table" aria-label={isBets ? "Tabela de apostas" : "Tabela de âncoras"}>
          <div className="sp-row sp-th sp-anchor" role="row">
            <span className="c-name">{isBets ? "Aposta" : "Grupo"}</span>
            <span className="c-ingr">Ingrediente</span>
            <span className="c-videos">Vídeos</span>
            <span className="c-channels">Canais</span>
            <span className="c-outliers">Outliers</span>
            <span className="c-median">Mediana</span>
            <span className="c-lift">Lift</span>
            <span className="c-yours">Seu canal</span>
          </div>
          <div className="sp-rows">
            {sortRows(isBets ? bets : anchorRows, sort).map((a) => {
              const open = a.id === openAnchor || (isBets && a.id === "b1" && !openAnchor.startsWith("b"));
              const done = savedIdeas.has(ideaId(a));
              return (
                <div key={a.id} className={open ? "sp-line sp-anchor open" : "sp-line sp-anchor"} role="row" onClick={() => setOpenAnchor(a.id)}>
                  <div className="sp-cells">
                    <span className="c-name">
                      <span className="sp-name">{a.name}</span>
                      {a.opportunity && <span className="sp-chance">oportunidade</span>}
                    </span>
                    <span className="c-ingr t2">{a.ingredient}</span>
                    <span className="c-videos t2">{a.videos}</span>
                    <span className="c-channels t2">{a.channels}</span>
                    <span className="c-outliers t2">{a.outliers}</span>
                    <span className="c-median mono">{a.median}</span>
                    <span className="c-lift">{a.lift}</span>
                    {a.gap ? (
                      <span className="c-yours sp-gap">
                        <CircleDashed />
                        Lacuna
                      </span>
                    ) : (
                      <span className="c-yours t3">Você já usa</span>
                    )}
                  </div>
                  {open && a.detail && (
                    <div className="sp-detail sp-anchor-detail" onClick={(e) => e.stopPropagation()}>
                      <p>{a.detail}</p>
                      <Button icon={<Play />} onClick={() => onSeeOutliers({ territory: a.name, label: a.name })}>
                        Ver os {a.outlierCount} outliers
                      </Button>
                      <Button
                        icon={done ? <Check /> : <Lightbulb />}
                        onClick={() => saveAsIdea(a)}
                        disabled={done}
                      >
                        {done ? "Salva nas ideias" : "Salvar como ideia"}
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="sp-table" role="table" aria-label="Tabela de formatos">
          <div className="sp-row sp-th sp-format" role="row">
            <span className="c-format">Formato</span>
            <span className="c-formula">Fórmula do título</span>
            <span className="c-videos">Vídeos</span>
            <span className="c-channels">Canais</span>
            <span className="c-median">Mediana</span>
            <span className="c-trend">Situação</span>
          </div>
          <div className="sp-rows">
            {sortRows(formatRows, sort).map((f) => {
              const open = f.id === openFormat;
              const Icon = trendIcon[f.trend];
              return (
                <div key={f.id} className={open ? "sp-line sp-format open" : "sp-line sp-format"} role="row" onClick={() => setOpenFormat(f.id)}>
                  <div className="sp-cells">
                    <span className="c-format">
                      <img className="sp-mini" src={f.thumb} alt="" />
                      <span className="sp-format-text">
                        <span className="sp-name">{f.name}</span>
                        <span className="sp-structure">{f.structure}</span>
                      </span>
                    </span>
                    <span className="c-formula">{f.formula}</span>
                    <span className="c-videos t2">{f.videos}</span>
                    <span className="c-channels t2">{f.channels}</span>
                    <span className="c-median mono">{f.median}</span>
                    <span className={`c-trend sp-trend ${f.trend}`}>
                      <Icon />
                      {trendLabel[f.trend]}
                    </span>
                  </div>
                  {open && f.detail && (
                    <div className="sp-detail sp-format-detail" onClick={(e) => e.stopPropagation()}>
                      <p>{f.detail}</p>
                      <Button icon={<Play />} onClick={() => onSeeOutliers({ ids: f.ids, label: `Formato: ${f.formula}` })}>Ver os {f.videos} vídeos deste formato</Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      </>
      )}
    </>
  );
}
