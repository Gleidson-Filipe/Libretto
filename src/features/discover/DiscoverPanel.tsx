import { Lightbulb, Play, ArrowRight, GitFork, MessageSquareText } from "lucide-react";
import { Button } from "../../components/Button";
import { ChannelSwitch } from "../../components/ChannelSwitch";
import { ideas, savedVideos } from "./data";
import { useIdeas } from "../../lib/ideas";
import { ver } from "../../app/route";

type Props = {
  onContinueIdea: () => void;
  onDobra: () => void;
  onRaioX: () => void;

  onSeeIdeas: () => void;
  onSeeSaved: () => void;
};

/** Pen: "Painel da etapa" das telas do Descobrir. */
export function DiscoverPanel({ onContinueIdea, onDobra, onRaioX, onSeeIdeas, onSeeSaved }: Props) {
  /* Exemplos do pen só na revisão (?ver=); no uso real, as ideias gravadas. */
  const stored = useIdeas() ?? [];
  const ideaList = ver ? ideas : stored.slice(0, 4).map((i) => ({ id: i.id, title: i.title, kind: i.situation.toLowerCase() }));
  const ideaCount = ver ? 7 : stored.length;
  const videoList = ver ? savedVideos : [];
  const videoCount = ver ? 12 : 0;
  const [idea, ...otherIdeas] = ideaList;
  const [video, ...otherVideos] = videoList;

  return (
    <>
      <ChannelSwitch />

      <section className="panel-group">
        <div className="panel-head">
          Banco de ideias <span className="mono">{ideaCount}</span>
          <button type="button" className="see-all" onClick={onSeeIdeas}>
            Ver tudo
          </button>
        </div>
        {idea && (
        <div className="panel-item raised">
          <span className="row">
            <Lightbulb />
            <span className="title">{idea.title}</span>
            <span className="meta evidence">{idea.kind}</span>
          </span>
          <Button variant="primary" icon={<ArrowRight />} onClick={onContinueIdea}>
            Continuar no título
          </Button>
        </div>
        )}
        {otherIdeas.map((i) => (
          <div key={i.id} className="panel-item">
            <Lightbulb />
            <span className="title">{i.title}</span>
            <span className="meta">{i.kind}</span>
          </div>
        ))}
      </section>

      <section className="panel-group">
        <div className="panel-head">
          Vídeos salvos <span className="mono">{videoCount}</span>
          <button type="button" className="see-all" onClick={onSeeSaved}>
            Ver tudo
          </button>
        </div>
        {video && (
        <div className="panel-item raised">
          <span className="row">
            <Play />
            <span className="title">{video.title}</span>
            <span className="meta evidence mono">{video.mult}×</span>
          </span>
          <span className="note">{video.note}</span>
          <span className="actions">
            <Button icon={<GitFork />} onClick={onDobra}>
              Dobra de nicho
            </Button>
            <Button icon={<MessageSquareText />} onClick={onRaioX}>
              Raio-x
            </Button>
          </span>
        </div>
        )}
        {otherVideos.map((v) => (
          <div key={v.id} className="panel-item">
            <Play />
            <span className="title">{v.title}</span>
            <span className="meta evidence mono">{v.mult}×</span>
          </div>
        ))}
      </section>

    </>
  );
}
