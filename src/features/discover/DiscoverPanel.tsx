import { ChevronsUpDown, Lightbulb, Play, ArrowRight, GitFork, MessageSquareText, PanelLeftClose } from "lucide-react";
import { Button } from "../../components/Button";
import { channelOf, useProfiles } from "../../lib/profile";
import { ideas, savedVideos } from "./data";

type Props = {
  onContinueIdea: () => void;
  onDobra: () => void;
  onRaioX: () => void;
  onCollapse: () => void;
};

/** Pen: "Painel da etapa" das telas do Descobrir. */
export function DiscoverPanel({ onContinueIdea, onDobra, onRaioX, onCollapse }: Props) {
  const [idea, ...otherIdeas] = ideas;
  const [video, ...otherVideos] = savedVideos;

  const channel = channelOf(useProfiles().active);
  return (
    <>
      <button type="button" className="channel">
        <span className="avatar">{channel.initials}</span>
        <span className="names">
          <span className="name">{channel.name}</span>
          <span className="detail">
            {channel.network} · {channel.language}
          </span>
        </span>
        <ChevronsUpDown />
      </button>

      <section className="panel-group">
        <div className="panel-head">
          Banco de ideias <span className="mono">7</span>
          <button type="button" className="see-all">
            Ver tudo
          </button>
        </div>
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
          Vídeos salvos <span className="mono">12</span>
          <button type="button" className="see-all">
            Ver tudo
          </button>
        </div>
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
        {otherVideos.map((v) => (
          <div key={v.id} className="panel-item">
            <Play />
            <span className="title">{v.title}</span>
            <span className="meta evidence mono">{v.mult}×</span>
          </div>
        ))}
      </section>

      <button type="button" className="panel-foot" onClick={onCollapse}>
        <PanelLeftClose />
        Recolher painel
        <span className="mono">Ctrl+B</span>
      </button>
    </>
  );
}
