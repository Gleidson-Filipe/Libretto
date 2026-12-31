import { useEffect, useRef } from "react";
import { CornerDownRight, ExternalLink, UserRound, X } from "lucide-react";
import { Button } from "../../components/Button";
import { openLink } from "../../lib/backend";
import type { Cited } from "../research/api";
import type { Finding } from "../research/data";
import type { Topic } from "./data";
import type { ListChange } from "./api";
import { citedIn, sourceOf, type Base } from "./sources";

/** `topicId` do comentário sobre todos os tópicos. */
export const ALL = "todos";

export type Comment = {
  id: string;
  topicId: string;
  text: string;
  /** Ainda sendo escrito: nada foi enviado. */
  draft?: boolean;
  /** Sobe a cada "Comentar", para o cursor voltar à caixa. */
  focus?: number;
  busy?: boolean;
  error?: string;
  /** O que o agente propõe, em uma frase, e o tópico como ficaria. */
  reply?: string;
  next?: Topic;
  /** O mesmo, para o comentário sobre todos os tópicos. */
  change?: ListChange;
};

/** Nome da fonte (abre no navegador), o site e o que a pesquisa achou nela. */
export function SourceEntry({ source, said }: { source: Cited; said: Finding[] }) {
  const url = /^https?:\/\//i.test(source.url ?? "") ? source.url! : "";
  const site = url.replace(/^https?:\/\/(www\.)?/i, "").split("/")[0];
  const name = /^https?:/.test(source.title) ? site : source.title;
  const cut = name.lastIndexOf(" ") + 1;
  return (
    <div className="gd-src">
      <div className="gd-src-head">
        <span className="mono gd-tag fonte">fonte {source.n}</span>
        {url ? (
          <button type="button" className="gd-src-name" title="Abrir no navegador" onClick={() => openLink(url)}>
            {name.slice(0, cut)}
            {/* O ícone anda com a última palavra, para não cair sozinho na linha de baixo */}
            <span className="gd-src-end">
              {name.slice(cut)}
              <ExternalLink />
            </span>
          </button>
        ) : (
          <span className="gd-src-name">{name}</span>
        )}
      </div>
      {(site || source.meta) && <p className="gd-src-site">{[site, source.meta].filter(Boolean).join(" · ")}</p>}
      {said.map((f) => (
        <p key={f.id} className="gd-src-said">
          {f.text}
        </p>
      ))}
    </div>
  );
}

function CommentCard({ c, n, on }: { c: Comment; n: number; on: CommentActions }) {
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (c.draft) field.current?.focus();
  }, [c.draft, c.focus]);
  return (
    <div className="gd-card">
      <div className="gd-author">
        <UserRound />
        <span className="gd-name">Você</span>
        <span className="gd-where-label">{n ? `no tópico ${n}` : "em todos os tópicos"}</span>
        <span className="spacer" />
        {!c.draft && (
          <button type="button" className="gd-x" aria-label="Remover comentário" title="Remover comentário" onClick={() => on.remove(c.id)}>
            <X />
          </button>
        )}
      </div>
      {c.draft ? (
        <>
          <textarea
            ref={field}
            className="gd-field"
            rows={2}
            value={c.text}
            placeholder={n ? "O que você quer mudar neste tópico?" : "O que você quer mudar nos tópicos?"}
            aria-label="Seu comentário"
            onChange={(e) => on.write(c.id, e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Escape") on.remove(c.id);
              else if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                on.send(c.id);
              }
            }}
          />
          <div className="gd-card-actions">
            <Button variant="primary" size="sm" className="gd-small" disabled={!c.text.trim()} onClick={() => on.send(c.id)}>
              Enviar
            </Button>
            <Button size="sm" className="gd-small" onClick={() => on.remove(c.id)}>
              Cancelar
            </Button>
          </div>
        </>
      ) : (
        <p className="gd-card-text">{c.text}</p>
      )}
      {c.busy && (
        <p className="gd-busy" role="status">
          Pensando na mudança…
        </p>
      )}
      {c.error && (
        <>
          <p className="gd-error" role="alert">
            {c.error}
          </p>
          <div className="gd-card-actions">
            <Button size="sm" className="gd-small" onClick={() => on.send(c.id)}>
              Tentar de novo
            </Button>
          </div>
        </>
      )}
      {c.reply && (
        <>
          <div className="gd-reply">
            <CornerDownRight />
            <span>{c.reply}</span>
          </div>
          <div className="gd-card-actions">
            <Button variant="primary" size="sm" className="gd-small" onClick={() => on.apply(c.id)}>
              Aplicar
            </Button>
            <Button size="sm" className="gd-small" onClick={() => on.remove(c.id)}>
              Ignorar
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

export type CommentActions = { write: (id: string, text: string) => void; send: (id: string) => void; apply: (id: string) => void; remove: (id: string) => void };

type Props = {
  topics: Topic[];
  selected: string;
  base: Base;
  comments: Comment[];
  on: CommentActions;
};

/** Coluna da direita: acompanha o tópico selecionado (usuário, 2026-12-30). */
export function TopicSide({ topics, selected, base, comments, on }: Props) {
  const n = topics.findIndex((t) => t.id === selected) + 1;
  const topic = topics[n - 1];
  const used = topic ? citedIn(topic) : [];
  return (
    <aside className="gd-margin" aria-label="Sobre o tópico selecionado">
      {comments.map((c) => {
        const at = topics.findIndex((t) => t.id === c.topicId) + 1;
        return (at > 0 || c.topicId === ALL) && <CommentCard key={c.id} c={c} n={at} on={on} />;
      })}

      {topic && (
        <section className="gd-block">
          <h2>Fontes do tópico {n}</h2>
          {used.length ? used.map((s) => <SourceEntry key={s} {...sourceOf(base, s)} />) : <p className="gd-note">Este tópico não cita nenhuma fonte.</p>}
        </section>
      )}
    </aside>
  );
}

/** Guia Fontes: cada fonte com nome, link, o que se achou nela e em que tópicos entrou. */
export function SourcesTab({ topics, base, onTopic }: { topics: Topic[]; base: Base; onTopic: (id: string) => void }) {
  const used = [...new Set(topics.flatMap(citedIn))].sort((a, b) => Number(a) - Number(b));
  if (!used.length) return <p className="gd-note">Nenhum tópico cita uma fonte.</p>;
  return (
    <div className="gd-sources">
      {used.map((s) => (
        <div key={s} className="gd-source">
          <SourceEntry {...sourceOf(base, s)} />
          <div className="gd-source-at">
            {topics.map(
              (t, i) =>
                citedIn(t).includes(s) && (
                  <button key={t.id} type="button" className="gd-where" onClick={() => onTopic(t.id)}>
                    <span className="mono">{i + 1}</span> {t.title}
                  </button>
                ),
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
