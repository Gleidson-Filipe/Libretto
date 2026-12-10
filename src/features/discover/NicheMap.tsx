import { useState } from "react";
import { Check, ChevronDown, CircleDashed, Lightbulb, Minus, Play, TrendingDown, TrendingUp } from "lucide-react";
import { Button } from "../../components/Button";
import { Pill } from "../../components/Pill";
import { Choice, type Option } from "../../components/Choice";
import { anchors, bets, betsSummary, formats, mapHead, mapSummary, trendLabel, type Trend } from "./supportData";
import "./support.css";

export type MapTab = "ancoras" | "apostas" | "formatos";

type Props = {
  tab: MapTab;
  onTab: (t: MapTab) => void;
  onSeeOutliers: () => void;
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
export function NicheMap({ tab, onTab, onSeeOutliers }: Props) {
  const [openAnchor, setOpenAnchor] = useState("a1");
  const [openFormat, setOpenFormat] = useState("f1");
  const [sort, setSort] = useState<Sort>("score");
  const [savedIdeas, setSavedIdeas] = useState<Set<string>>(new Set());
  const isFormats = tab === "formatos";
  const isBets = tab === "apostas";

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

      <div className="sp-summary">
        <span className="sp-sum-text">{isFormats ? mapSummary.formats : isBets ? betsSummary : mapSummary.anchors}</span>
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
            {sortRows(isBets ? bets : anchors, sort).map((a) => {
              const open = a.id === openAnchor || (isBets && a.id === "b1" && !openAnchor.startsWith("b"));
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
                      <Button icon={<Play />} onClick={onSeeOutliers}>
                        Ver os {a.outlierCount} outliers
                      </Button>
                      <Button
                        icon={savedIdeas.has(a.id) ? <Check /> : <Lightbulb />}
                        onClick={() => setSavedIdeas((s) => new Set(s).add(a.id))}
                        disabled={savedIdeas.has(a.id)}
                      >
                        {savedIdeas.has(a.id) ? "Salva nas ideias" : "Salvar como ideia"}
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
            {sortRows(formats, sort).map((f) => {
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
                      <Button icon={<Play />} onClick={onSeeOutliers}>Ver os {f.videos} vídeos deste formato</Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
