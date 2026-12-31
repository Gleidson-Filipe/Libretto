import { useState } from "react";
import { Pencil, Shuffle, FolderPlus, CircleCheck, CircleAlert, RefreshCw, TriangleAlert, TrendingUp } from "lucide-react";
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
  /** Refaz a análise guardada deste título. */
  onRedo?: () => void;
  onCreateProject: (title: string, type: VideoType, ficha?: unknown) => void;
};

/** Pen: "Descobrir / Ficha do título + tipo de vídeo" (kdUmN). */
export function Ficha({ title, onRename, onBack, onRedo, onCreateProject, data, status }: Props) {
  // Montando (status terminado em "…") ou falhou: nada do exemplo do pen aparece como se fosse real.
  const busy = !data && !!status?.endsWith("…");
  const failed = !data && !!status && !busy ? status : null;
  const waiting = busy || !!failed;
  const ficha = data ?? (waiting ? { ...example, rows: [], checks: [], checkNote: "", quotes: [], ladderNiche: -1, ladderIdea: -1 } : example);
  const [type, setType] = useState<VideoType>("long");
  const [editing, setEditing] = useState(false);
  const climb = ("climb" in ficha && ficha.climb) || [];
  // Nomes curtos das 4 verificações, na ordem do método.
  const checkNames = example.checks.map((c) => c.text);
  const short = ["específica", "assistiria", "valor óbvio", "novo para o público"];
  /** As 4 verificações sempre com nome: verde passa, âmbar falha (o nome inteiro fica na dica). */
  const Checks = ({ checks }: { checks: boolean[] }) => (
    <span className="check-chips">
      {checks.map((ok, k) => (
        <span key={k} className={ok ? "ok" : "no"} title={`${checkNames[k]}: ${ok ? "passa" : "não passa"}`}>
          {ok ? <CircleCheck /> : <CircleAlert />}
          {short[k]}
        </span>
      ))}
    </span>
  );
  // Verificações do título em uso: o degrau da escada com esse título, senão as da ficha (original).
  const current = climb.find((s) => s.title === title)?.checks ?? ficha.checks.map((c) => c.ok);
  // O degrau que passa nas quatro (o fim da escada), para oferecer quando o título em uso não passa.
  const best = [...climb].reverse().find((s) => s.checks.every(Boolean));
  const ladderNote =
    ficha.ladderIdea === ficha.ladderNiche + 1 ? "Um degrau acima do nicho" : ficha.ladderIdea > ficha.ladderNiche ? "Mais de um degrau acima do nicho" : "No degrau do nicho ou abaixo";

  return (
    <>
      <div className="ficha-head">
        <div className="title">
          <span className="eyebrow">Título vencedor</span>
          {editing ? (
            <input spellCheck={false}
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
            <Button size="chip" icon={<Pencil />} onClick={() => setEditing(true)}>
              Editar
            </Button>
            <Button size="chip" icon={<Shuffle />} onClick={onBack}>
              Voltar aos candidatos
            </Button>
            {onRedo && !waiting && (
              <Button size="chip" icon={<RefreshCw />} onClick={onRedo}>
                Analisar de novo
              </Button>
            )}
          </div>
        </div>
        <Button variant="primary" size="create" iconEnd={<FolderPlus />} disabled={waiting} onClick={() => onCreateProject(title, type)}>
          Criar projeto
        </Button>
      </div>

      <div className="ficha-columns">
        <div className="ficha-main">
          {!waiting && ficha.checks.length > 0 && (
            <div className="ficha-result">
              <span className="label">Quatro verificações do método:</span>
              <Checks checks={current} />
              {ficha.ladderIdea >= 0 && (
                <span>
                  <TrendingUp className={ficha.ladderIdea === ficha.ladderNiche + 1 ? "evidence" : "caution"} />
                  {ladderNote}
                  <em>
                    {ficha.ladder[ficha.ladderIdea]}
                    {ficha.ladderNiche >= 0 && ` (o nicho está em ${ficha.ladder[ficha.ladderNiche]})`}
                  </em>
                </span>
              )}
            </div>
          )}

          {!waiting && climb.length > 1 && (
            <section className="climb">
              <h2>
                {best && best.title !== title && !current.every(Boolean)
                  ? "Subir a ideia: cada passo aplica uma jogada até passar nas quatro verificações"
                  : "Subir a ideia · clique num degrau para usá-lo"}
              </h2>
              {climb.map((s, i) => {
                const inUse = s.title === title;
                const ok = s.checks.every(Boolean);
                return (
                  <div key={i} className="climb-step">
                    {i > 0 && <span className="move">↓ {s.move || "revisão"}</span>}
                    <div className={`climb-row${inUse ? " in-use" : ""}${ok ? " ok" : ""}`}>
                      <span className="eyebrow">{i === 0 ? "Original" : `Revisão ${i}`}</span>
                      <span className="t">
                        {s.title}
                        {!ok && (s.reasons?.length ?? 0) > 0 && (
                          <span className="reasons">
                            {s.checks.map((c, k) => (c || !s.reasons?.[k] ? null : <span key={k}>{short[k]}: {s.reasons[k]}</span>))}
                          </span>
                        )}
                      </span>
                      <Checks checks={s.checks} />
                      {inUse ? (
                        <span className="tag">em uso</span>
                      ) : (
                        <Button size="apply" onClick={() => onRename(s.title)}>
                          Usar este título
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          <section className="video-type">
            <div className="col-head start">
              <h2>Tipo de vídeo</h2>
              <span>muda o tamanho e o jeito do vídeo</span>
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

          {busy && (
            <div className="empty-state loading-state t-loading" role="status" aria-live="polite">
              <span className="load-bar" aria-hidden="true" />
              <h3>Montando a ficha</h3>
              <p>Âncora, aposta, tensão, movimento e formato aparecem aqui, com as verificações.</p>
            </div>
          )}
          {failed && (
            <p className="more-error" role="alert">
              <TriangleAlert /> {failed} Volte aos candidatos e clique em "Montar a ficha" para tentar de novo.
            </p>
          )}
          {ficha.rows.length > 0 && <dl className="fields">
            {ficha.rows.map((r) => (
              <div key={r.label} className="field-row">
                <dt>{r.label}</dt>
                <dd>
                  <strong>{r.title}</strong>
                  {r.body && <span>{r.body}</span>}
                </dd>
              </div>
            ))}
          </dl>}

        </div>
      </div>
    </>
  );
}
