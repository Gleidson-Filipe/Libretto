import { useState } from "react";
import { Pencil, Shuffle, FolderPlus, CircleCheck, CircleAlert } from "lucide-react";
import { Button } from "../../components/Button";
import { Pill } from "../../components/Pill";
import { ficha as example, videoTypes, type VideoType } from "./data";
import type { Ficha as FichaData } from "./fichaTypes";

type Props = {
  title: string;
  onRename: (title: string) => void;
  data: FichaData | null;
  status: string | null;
  onBack: () => void;
  onCreateProject: (title: string, type: VideoType, ficha?: unknown) => void;
};

/** Pen: "Descobrir / Ficha do título + tipo de vídeo" (kdUmN). */
export function Ficha({ title, onRename, onBack, onCreateProject, data, status }: Props) {
  const ficha = data ?? (status ? { ...example, rows: [], checks: [], checkNote: status, quotes: [] } : example);
  const [type, setType] = useState<VideoType>("long");
  const [editing, setEditing] = useState(false);
  const [compare, setCompare] = useState(false);
  const after = "after" in ficha ? ficha.after : undefined;

  return (
    <>
      <div className="ficha-head">
        <div className="title">
          <span className="eyebrow">Título vencedor</span>
          {editing ? (
            <input
              className="edit big"
              autoFocus
              defaultValue={title}
              onBlur={(e) => {
                onRename(e.target.value.trim() || title);
                setEditing(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                if (e.key === "Escape") setEditing(false);
              }}
              aria-label="Título vencedor"
            />
          ) : (
            <h1>{title}</h1>
          )}
          <div className="title-actions">
            <button type="button" onClick={() => setEditing(true)}>
              <Pencil />
              Editar
            </button>
            <button type="button" onClick={onBack}>
              <Shuffle />
              Voltar aos candidatos
            </button>
          </div>
        </div>
        <Button variant="primary" size="create" iconEnd={<FolderPlus />} onClick={() => onCreateProject(title, type)}>
          Criar projeto
        </Button>
      </div>

      <div className="ficha-columns">
        <div className="ficha-main">
          <section className="video-type">
            <div className="col-head start">
              <h2>Tipo de vídeo</h2>
              <span>muda as etapas do projeto</span>
            </div>
            <Pill
              label="Tipo de vídeo"
              value={type}
              onChange={setType}
              radius={13}
              pad={[12, 16]}
              fontSize={13}
              tone="text-2"
              block
              stacked
              options={videoTypes.map((t) => ({ id: t.id, label: t.label, sub: t.hint }))}
            />
          </section>

          <dl className="fields">
            {ficha.rows.map((r) => (
              <div key={r.label} className="field-row">
                <dt>{r.label}</dt>
                <dd>
                  <strong>{r.title}</strong>
                  {r.body && <span>{r.body}</span>}
                </dd>
              </div>
            ))}
          </dl>

          <section className="from-group">
            <div className="col-head start">
              <h2>Do grupo de referência</h2>
              <span>{data ? `${data.group.length} vídeos · ${data.comments} comentários` : "3 vídeos · 2.140 comentários · 3 transcrições"}</span>
            </div>
            {ficha.quotes.map((q) => (
              <p key={q.text}>
                <span className="mono">{q.mult}×</span>
                {q.text}
              </p>
            ))}
          </section>
        </div>

        <aside className="evaluation">
          <section className="checks">
            <h2>Quatro verificações</h2>
            <span className="gap8" />
            {ficha.checks.map((c) => (
              <p key={c.text}>
                {c.ok ? <CircleCheck className="evidence" /> : <CircleAlert className="caution" />}
                {c.text}
              </p>
            ))}
            {ficha.checkNote && (
              <div className="suggestion">
                <p>{ficha.checkNote}</p>
                {after && after !== title && (
                  compare ? (
                    <>
                      <dl className="before-after">
                        <dt>Antes</dt>
                        <dd>{title}</dd>
                        <dt>Depois</dt>
                        <dd>{after}</dd>
                      </dl>
                      <Button size="apply" onClick={() => { onRename(after); setCompare(false); }}>
                        Usar o depois
                      </Button>
                    </>
                  ) : (
                    <Button size="apply" onClick={() => setCompare(true)}>
                      Ver antes e depois
                    </Button>
                  )
                )}
              </div>
            )}
          </section>

          <section className="ladder">
            <h2>Escada de sofisticação</h2>
            <span className="sub">Onde o nicho está, e um degrau acima.</span>
            {ficha.ladder.map((step, i) => {
              const cls = i === ficha.ladderNiche ? "niche" : i === ficha.ladderIdea ? "idea" : "";
              return (
                <div key={step} className={`step ${cls}`}>
                  <span className="mark" />
                  {step}
                  <span className="spacer" />
                  {cls === "niche" && <span className="tag">nicho hoje</span>}
                  {cls === "idea" && <span className="tag">esta ideia</span>}
                </div>
              );
            })}
          </section>
        </aside>
      </div>
    </>
  );
}
