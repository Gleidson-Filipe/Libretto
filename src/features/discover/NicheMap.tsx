import { useState } from "react";
import { ChevronDown, CircleDashed, Lightbulb, Minus, Play, TrendingDown, TrendingUp } from "lucide-react";
import { Button } from "../../components/Button";
import { Pill } from "../../components/Pill";
import { anchors, formats, mapHead, mapSummary, trendLabel, type Trend } from "./supportData";
import "./support.css";

export type MapTab = "ancoras" | "apostas" | "formatos";

type Props = {
  tab: MapTab;
  onTab: (t: MapTab) => void;
  onSeeOutliers: () => void;
};

const trendIcon: Record<Trend, typeof TrendingUp> = { alta: TrendingUp, estavel: Minus, saturando: TrendingDown };

/** Pen: "Descobrir / Mapa do nicho" (n5imW/GYads) e "— formatos" (mUPve/ukMxR). */
export function NicheMap({ tab, onTab, onSeeOutliers }: Props) {
  const [openAnchor, setOpenAnchor] = useState("a1");
  const [openFormat, setOpenFormat] = useState("f1");
  const isFormats = tab === "formatos";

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
          // "Apostas" ainda não tem tela no pen.
          onChange={(t) => t !== "apostas" && onTab(t)}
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
        <span className="sp-sum-text">{isFormats ? mapSummary.formats : mapSummary.anchors}</span>
        <span className="sp-grow" />
        <button type="button" className="sp-order">
          Ordenar por <strong>score</strong>
          <ChevronDown />
        </button>
      </div>

      {!isFormats ? (
        <div className="sp-table" role="table" aria-label="Tabela de âncoras">
          <div className="sp-row sp-th sp-anchor" role="row">
            <span className="c-name">Grupo</span>
            <span className="c-ingr">Ingrediente</span>
            <span className="c-videos">Vídeos</span>
            <span className="c-channels">Canais</span>
            <span className="c-outliers">Outliers</span>
            <span className="c-median">Mediana</span>
            <span className="c-lift">Lift</span>
            <span className="c-yours">Seu canal</span>
          </div>
          <div className="sp-rows">
            {anchors.map((a) => {
              const open = a.id === openAnchor;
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
                      <Button icon={<Lightbulb />}>Salvar como ideia</Button>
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
            {formats.map((f) => {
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
                      <Button icon={<Play />}>Ver os {f.videos} vídeos deste formato</Button>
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
