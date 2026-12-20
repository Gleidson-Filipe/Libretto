import { Plus, Dot, Layers, ArrowRight, X, ExternalLink } from "lucide-react";
import { openVideo } from "../../lib/backend";
import { formatViews } from "./api";
import { Button } from "../../components/Button";
import { Pill } from "../../components/Pill";
import { Loading } from "../../components/Loading";
import { outliers } from "./data";
import type { Live } from "./useLive";

type Props = {
  groupIds: string[];
  kept: Set<string>;
  onKeep: (id: string, keep: boolean) => void;
  onPullSimilar: () => void;
  /** Vídeos que entraram pelo "Puxar parecidos". Qualquer vídeo em "Tirar" pode sair do grupo. */
  pulled: string[];
  onRemove: (id: string) => void;
  onCreateTitle: () => void;
  live: Live | null;
};

/** Pen: "Descobrir / Grupo — comparar e garimpar" (XSn83). */
export function Group({ groupIds, kept, onKeep, onPullSimilar, onRemove, onCreateTitle, live }: Props) {
  const videos = groupIds.map((id) => (live?.videos ?? outliers).find((o) => o.id === id)!);
  const n = kept.size;

  return (
    <>
      <div className="page-head">
        <div className="text">
          <h1>Grupo de referência</h1>
          <p>Compare os títulos e fique só com os que vão inspirar o seu. Nada daqui é copiado.</p>
        </div>
        <Button size="head" icon={<Plus />} onClick={onPullSimilar}>
          Puxar parecidos
        </Button>
      </div>

      <div className="compare">
        {videos.map((v) => {
          const isKept = kept.has(v.id);
          return (
            <article key={v.id} className={isKept ? "g-card" : "g-card out"}>
              <span className="thumb-wrap">
                <img
                  className="thumb"
                  src={live ? `https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg` : v.thumb}
                  alt=""
                  onError={(e) => {
                    // Nem todo vídeo tem a versão em alta; cai para a da busca.
                    if (e.currentTarget.src !== v.thumb) e.currentTarget.src = v.thumb;
                  }}
                />
                {live && (
                  <button type="button" className="open-video" aria-label={`Abrir ${v.title} no navegador`} title="Abrir no YouTube" onClick={() => openVideo(v.id)}>
                    <ExternalLink />
                  </button>
                )}
                {!isKept && (
                  <button type="button" className="remove" aria-label={`Remover ${v.title} do grupo`} title="Remover do grupo" onClick={() => onRemove(v.id)}>
                    <X />
                  </button>
                )}
              </span>
              <h2>{v.title}</h2>
              <span className="source">
                {v.channel} · {v.territory}
              </span>
              <span className="numbers">
                <span className={isKept ? "seal hot" : "seal"}>{v.mult}×</span>
                {v.views} views
                {v.subs != null && <span className="subs">· {formatViews(v.subs)} inscritos</span>}
              </span>
              <hr />
              <span className="piece">
                <span>Tema</span>
                {v.theme}
              </span>
              <span className="piece">
                <span>Ângulo</span>
                {v.angle}
              </span>
              <span className="piece format">
                <span>Formato</span>
                {v.format}
              </span>
              <span className="piece">
                <span>Gatilho</span>
                {v.trigger}
              </span>
              <span className="spacer" />
              <Pill
                label={`Decisão sobre ${v.title}`}
                value={isKept ? "manter" : "tirar"}
                onChange={(id) => onKeep(v.id, id === "manter")}
                radius={10}
                pad={[9, 3]}
                fontSize={12}
                tone="text-3"
                block
                options={[
                  { id: "manter", label: "Manter" },
                  { id: "tirar", label: "Tirar" },
                ]}
              />
            </article>
          );
        })}
      </div>

      <section className="in-common">
        {!live?.status?.endsWith("…") && <div className="head">
          <h2>O que os títulos têm em comum</h2>
          <p>Leitura do agente sobre os {n} mantidos</p>
        </div>}
        {live?.status?.endsWith("…") ? (
          <Loading title="Lendo os títulos do grupo">Tema, ângulo, formato e gatilho de cada vídeo, e o que eles têm em comum.</Loading>
        ) : live ? (
          <ul>
            {(live.status ? [live.status] : (live.common ?? [])).map((c) => (
              <li key={c}>
                <Dot />
                {c}
              </li>
            ))}
          </ul>
        ) : (
        <ul>
          <li>
            <Dot />
            Os 3 contradizem uma crença do nicho: produtividade, trabalho e conselhos “bons” viram o problema.
          </li>
          <li>
            <Dot />
            2 de 3 são confissões em primeira pessoa (“parei”, “tentei”). A experiência própria puxa o clique.
          </li>
          <li>
            <Dot />
            Nenhum fala do Brasil nem de trabalho remoto: espaço livre para o seu ângulo.
          </li>
        </ul>
        )}
      </section>

      <div className="selection-bar">
        <Layers />
        <span className="count">
          {n} {n === 1 ? "vídeo no grupo" : "vídeos no grupo"}
        </span>
        <span className="detail">
          {live
            ? "Os comentários do grupo vão para a etapa Título"
            : `2.140 comentários e ${n} ${n === 1 ? "transcrição vai" : "transcrições vão"} para a etapa Título`}
        </span>
        <span className="spacer" />
        <Button variant="primary" size="md" iconEnd={<ArrowRight />} onClick={onCreateTitle} disabled={n === 0}>
          Criar título com este grupo
        </Button>
      </div>
    </>
  );
}
