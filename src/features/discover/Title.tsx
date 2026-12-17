import { useEffect, useState } from "react";
import {
  Layers, CircleCheck, CirclePlus, Circle, CircleAlert, Repeat, Sparkles, Pencil, PenLine,
  TriangleAlert, ArrowRight, Compass, Search, X, RefreshCw,
} from "lucide-react";
import { Button } from "../../components/Button";
import { Pill } from "../../components/Pill";
import { adapted as exampleAdapted, audience as exampleAudience, commentTypes as exampleTypes, groupFilters as exampleFilters, initialGoing, initialSignals, otherNiches, requests as exampleRequests, type Candidate, type Outlier } from "./data";
import type { Live } from "./useLive";
import type { OtherVideo, Request } from "./api";

const dobraThumb = "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=240&q=70";

type Mode = "variaveis" | "angulo";

type Props = {
  view: "main" | "raiox" | "dobra";
  onView: (v: "main" | "raiox" | "dobra") => void;
  candidates: Candidate[];
  chosenId: string;
  onChoose: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onAdd: (c: Candidate) => void;
  onBuildFicha: () => void;
  live: Live | null;
  videos: Outlier[];
  onGenerate: (signals: string[]) => void;
};

/** Pen: "Título — criar o título vencedor" (uXDD1), "— raio-x completo" (tZ4RH), "— dobra de nicho" (M9rE7). */
export function Title(p: Props) {
  const [mode, setMode] = useState<Mode>("variaveis");
  const [signals, setSignals] = useState<Set<string>>(new Set(initialSignals));
  const [going, setGoing] = useState<Set<string>>(new Set(initialGoing));
  const chosen = p.candidates.find((c) => c.id === p.chosenId) ?? p.candidates[0] ?? { id: "", title: "", tags: [], notes: [] };
  const audience = p.live?.raio.audience ?? exampleAudience;
  const requests = p.live?.raio.requests ?? exampleRequests;
  // Títulos adaptados editados à mão (lápis), por id.
  const [edited, setEdited] = useState<Record<string, string>>({});
  const adapted = (p.live ? (p.live.adaptation?.titles ?? []) : exampleAdapted).map((a) =>
    edited[a.id] ? { ...a, title: edited[a.id] } : a,
  );
  const toggleSignal = (id: string) => setSignals(toggleIn(signals, id));
  // Com dados reais, todos os achados do raio-x começam marcados; o criador desmarca o que não quer.
  const raioKey = p.live?.raio.live ? `${p.live.raio.key}|${requests.map((r) => r.signal).join(",")}` : "";
  useEffect(() => {
    if (raioKey) setSignals(new Set([...audience.map((a) => a.id), ...requests.map((r) => r.signal)]));
  }, [raioKey]);
  const toggleGoing = (id: string) => setGoing(toggleIn(going, id));

  // Um rótulo por sinal (no raio-x real, o Título e o Raio-x usam os mesmos ids).
  const signalLabels = [
    ...audience.map((a) => ({ id: a.id, label: a.short })),
    ...requests.map((r) => ({ id: r.signal, label: r.short })),
  ].filter((s, i, all) => signals.has(s.id) && all.findIndex((x) => x.id === s.id) === i);

  const marked = () => signalLabels.map((x) => x.label);
  const generate = () => {
    p.onGenerate(marked());
    p.onView("main");
  };
  // Ao abrir a dobra num projeto real, procura os vídeos de outros nichos.
  useEffect(() => {
    if (p.view === "dobra") p.live?.others_(p.videos, "");
  }, [p.view]);

  function backFromDobra() {
    adapted
      .filter((a) => going.has(a.id) && !p.candidates.some((c) => c.title === a.title))
      .forEach((a) => p.onAdd({ id: a.id, title: a.title, tags: a.tags, notes: [] }));
    p.onView("main");
  }

  return (
    <>
      {p.view === "main" && <Main {...p} chosen={chosen} mode={mode} onMode={setMode} signals={signals} onSignal={toggleSignal} onMore={() => p.onGenerate(marked())} />}
      {p.view === "raiox" && <RaioX live={p.live} signals={signals} onSignal={toggleSignal} />}
      {p.view === "dobra" && <Dobra
          live={p.live}
          adapted={adapted}
          onEdit={(id, title) => setEdited({ ...edited, [id]: title })}
          mode={mode}
          onMode={(m) => {
            setMode(m);
            // Trocar o modo refaz a adaptação do vídeo escolhido.
            const v = p.live?.picked;
            if (v && m !== mode) p.live?.adapt(v, m, p.videos, marked(), p.candidates.map((c) => c.title));
          }}
          going={going}
          onGoing={toggleGoing}
          onPick={(v) => p.live?.adapt(v, mode, p.videos, marked(), p.candidates.map((c) => c.title))}
          onSearch={(typed) => p.live?.others_(p.videos, typed, true)}
        />}

      {p.view === "main" && (
        <div className="selection-bar title-bar">
          <CircleCheck className="evidence" />
          <span className="detail">Escolhido:</span>
          <span className="count chosen">{chosen.title}</span>
          <Button variant="primary" size="md" iconEnd={<ArrowRight />} onClick={p.onBuildFicha}>
            Montar a ficha
          </Button>
        </div>
      )}
      {p.view === "raiox" && (
        <div className="selection-bar title-bar">
          <CircleCheck className="evidence" />
          <span className="detail">No título:</span>
          <span className="signals">
            {signalLabels.map((s) => (
              <span key={s.id} className="signal">
                {s.label}
                <button type="button" aria-label={`Tirar ${s.label}`} onClick={() => toggleSignal(s.id)}>
                  <X />
                </button>
              </span>
            ))}
          </span>
          <Button size="md" onClick={() => p.onView("main")}>
            Voltar aos candidatos
          </Button>
          <Button variant="primary" size="md" icon={<Sparkles />} onClick={generate}>
            Gerar candidatos
          </Button>
        </div>
      )}
      {p.view === "dobra" && (
        <div className="selection-bar title-bar">
          <CircleCheck className="evidence" />
          <span className="detail">Vão para os candidatos:</span>
          <span className="signals">
            {adapted
              .filter((a) => going.has(a.id))
              .map((a) => (
                <span key={a.id} className="signal">
                  {a.short}
                  <button type="button" aria-label={`Tirar ${a.short}`} onClick={() => toggleGoing(a.id)}>
                    <X />
                  </button>
                </span>
              ))}
          </span>
          <Button size="md" className="g6" onClick={backFromDobra}>
            Voltar aos candidatos
          </Button>
        </div>
      )}
    </>
  );
}

function toggleIn(set: Set<string>, id: string) {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

function modeOptions() {
  return [
    { id: "variaveis" as const, label: "Trocar as variáveis" },
    { id: "angulo" as const, label: "Trocar o ângulo" },
  ];
}

function Main({
  candidates, chosen, onChoose, onRename, onAdd, onView, mode, onMode, signals: marked, onSignal: toggle, onMore, live,
}: Props & { onMore: () => void; chosen: Candidate; mode: Mode; onMode: (m: Mode) => void; signals: Set<string>; onSignal: (id: string) => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [own, setOwn] = useState("");
  const audience = live?.raio.audience ?? exampleAudience;
  // "Gerar mais": fica em andamento até a lista crescer ou o pedido terminar.
  const [asked, setAsked] = useState<number | null>(null);
  const [moreError, setMoreError] = useState("");
  const moreBusy = asked !== null && !!live?.status && candidates.length === asked;
  useEffect(() => {
    if (asked === null) return;
    if (candidates.length > asked) {
      setAsked(null);
      setMoreError("");
    } else if (!live?.status) {
      setAsked(null);
      setMoreError("Não vieram títulos novos. Tente de novo ou marque outros sinais do público.");
    } else if (!live.status.endsWith("…")) {
      setAsked(null);
      setMoreError(live.status);
    }
  }, [asked, candidates.length, live?.status]);

  return (
    <>
      <div className="page-head">
        <div className="text">
          <h1>Título</h1>
          <p>O raio-x dos comentários e a dobra de nicho sugerem caminhos. Você escolhe, mistura e edita.</p>
        </div>
        <span className="head-meta">
          <Layers />
          <span role="status">{live ? (live.status ?? `Grupo: ${live.raio.videos} vídeos · ${live.raio.total} comentários`) : "Grupo: 3 vídeos · 2.140 comentários"}</span>
        </span>
      </div>

      <div className="columns">
        <section className="ingredients">
          <div className="col-head">
            <h2>O que o público diz</h2>
            <span>raio-x do grupo</span>
          </div>
          {live?.status && audience.length === 0 && (
            <div className="empty-state loading-state t-loading" role="status" aria-live="polite">
              <span className="load-bar" aria-hidden="true" />
              <h3>Lendo os comentários</h3>
              <p>O que o público pede aparece aqui.</p>
            </div>
          )}
          {audience.map((a) => {
            const on = marked.has(a.id);
            return (
              <button key={a.id} type="button" className={on ? "finding on" : "finding"} aria-pressed={on} onClick={() => toggle(a.id)}>
                <span className="text">
                  <span className="kind">
                    {a.kind} · {a.count} comentários
                  </span>
                  <span className="say">{a.text}</span>
                </span>
                {on ? <CircleCheck /> : <CirclePlus />}
              </button>
            );
          })}
          <Button size="chip" className="see-more" iconEnd={<ArrowRight />} onClick={() => onView("raiox")}>
            Ver o raio-x completo
          </Button>
          <hr />
          <div className="col-head">
            <h2>Dobra de nicho</h2>
            <span>outro nicho → o seu</span>
          </div>
          <button type="button" className="other-video" onClick={() => onView("dobra")}>
            {live && !live.picked ? (
              <span className="no-thumb" aria-hidden="true">
                <Search />
              </span>
            ) : (
              <img src={live ? live.picked!.thumb : dobraThumb} alt="" />
            )}
            <span className="text">
              <span className="t">{live ? (live.picked?.title ?? "Procurar um vídeo de outro nicho") : "Why I quit hustle culture"}</span>
              <span className="m">{live ? (live.picked ? `${live.picked.niche} · ${live.picked.mult}×` : "") : "Finanças pessoais · 48× · salvo"}</span>
            </span>
            <Repeat />
          </button>
          <Pill label="Modo da dobra" value={mode} onChange={onMode} radius={11} pad={[9, 3]} fontSize={12} tone="text-2" block options={modeOptions()} />
          <p className="dobra-line">
            {live ? (live.adaptation?.titles[0]?.title ?? "") : mode === "variaveis"
              ? "“Why I quit hustle culture” → “Por que eu larguei a cultura do sempre online”"
              : "Deixa a fórmula de lado: pega um tema que já funciona no seu nicho e conta por outros ângulos."}
          </p>
        </section>

        <section className="candidates">
          <div className="col-head">
            <h2>Títulos candidatos</h2>
            <Button
              size="chip"
              icon={<Sparkles />}
              disabled={moreBusy}
              onClick={() => {
                setAsked(candidates.length);
                onMore();
              }}
            >
              {moreBusy ? "Gerando…" : "Gerar mais"}
            </Button>
          </div>
          {live?.status && candidates.length === 0 && (
            <div className="empty-state loading-state t-loading" role="status" aria-live="polite">
              <span className="load-bar" aria-hidden="true" />
              <h3>Criando os títulos candidatos</h3>
              <p>{live.status}</p>
            </div>
          )}
          {candidates.map((c) => {
            const isOn = c.id === chosen.id;
            return (
              <div key={c.id} className={isOn ? "candidate on" : "candidate"} onClick={() => onChoose(c.id)}>
                {isOn ? <CircleCheck className="pick evidence" /> : <Circle className="pick" />}
                <span className="text">
                  {editing === c.id ? (
                    <input
                      className="edit"
                      autoFocus
                      defaultValue={c.title}
                      onClick={(e) => e.stopPropagation()}
                      onBlur={(e) => {
                        onRename(c.id, e.target.value.trim() || c.title);
                        setEditing(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                        if (e.key === "Escape") setEditing(null);
                      }}
                      aria-label="Editar título"
                    />
                  ) : (
                    <span className="t">{c.title}</span>
                  )}
                  {c.tags.length > 0 && (
                    <span className="tags">
                      {c.tags.map((t) => (
                        <span key={t}>{t}</span>
                      ))}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  className="edit-btn"
                  aria-label="Editar"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditing(c.id);
                  }}
                >
                  <Pencil />
                </button>
              </div>
            );
          })}
          {moreBusy && (
            <div className="empty-state loading-state t-loading" role="status" aria-live="polite">
              <span className="load-bar" aria-hidden="true" />
              <h3>Criando mais candidatos</h3>
              <p>Os novos entram nesta lista, abaixo dos que já existem.</p>
            </div>
          )}
          {moreError && (
            <p className="more-error" role="alert">
              <TriangleAlert /> {moreError}
            </p>
          )}
          <hr className="own-sep" />
          <label className="own-title">
            <PenLine />
            <input
              value={own}
              onChange={(e) => setOwn(e.target.value)}
              placeholder="Escrever o meu título…"
              onKeyDown={(e) => {
                if (e.key === "Enter" && own.trim()) {
                  onAdd({ id: `own-${Date.now()}`, title: own.trim(), tags: [], notes: [] });
                  setOwn("");
                }
              }}
            />
          </label>
          <span className="spacer" />
          {chosen.anchor && (
            <section className="reading">
              <h3>Leitura do agente sobre o escolhido</h3>
              <div className="pair">
                <div>
                  <span>Âncora</span>
                  {chosen.anchor}
                </div>
                <div>
                  <span>Aposta</span>
                  {chosen.bet}
                </div>
              </div>
              {chosen.notes.map((n) => (
                <p key={n.text} className="point">
                  {n.tone === "ok" ? <CircleCheck className="evidence" /> : <TriangleAlert className="caution" />}
                  {n.text}
                </p>
              ))}
            </section>
          )}
        </section>
      </div>
    </>
  );
}

function RaioX({ live, signals, onSignal }: { live: Live | null; signals: Set<string>; onSignal: (id: string) => void }) {
  const [filter, setFilter] = useState("todos");
  const commentTypes = live?.raio.commentTypes ?? exampleTypes;
  const groupFilters = live?.raio.groupFilters ?? exampleFilters;
  const all: Request[] = live?.raio.requests ?? exampleRequests;
  const [type, setType] = useState<string | null>(null);
  const kindOf = (r: Request) => r.kind ?? "pedidos";
  const typeId = type ?? commentTypes[0]?.id ?? "";
  const current = commentTypes.find((t) => t.id === typeId);
  // Lacunas junta os achados que nenhum vídeo responde; os outros tipos filtram pelo tipo do achado.
  const byType = (r: Request) => (typeId === "lacunas" ? !!r.gap : kindOf(r) === typeId);
  const byVideo = (r: Request) => filter === "todos" || !r.videoIds?.length || r.videoIds.includes(filter);
  const requests = all.filter((r) => byType(r) && byVideo(r));
  // O exemplo do pen não traz o tipo de cada pedido: todos ficam em "Pedidos".
  const countIn = (id: string) => all.filter((r) => (id === "lacunas" ? !!r.gap : kindOf(r) === id) && byVideo(r)).length;

  return (
    <>
      <div className="page-head">
        <div className="text">
          <h1>Raio-x dos comentários</h1>
          <p>O que o público do grupo pede, reclama e pergunta. Marque o que deve entrar nos títulos candidatos.</p>
        </div>
        <span className="head-meta">
          <Layers />
          {live ? (live.status ?? `Grupo: ${live.raio.videos} vídeos · ${live.raio.total} comentários lidos`) : "Grupo: 3 vídeos · 2.140 comentários lidos"}
        </span>
      </div>

      <div className="columns">
        <section className="side-list w268">
          <h2>Tipos de comentário</h2>
          {commentTypes.map((t) => {
            const on = t.id === typeId;
            return (
              <button key={t.id} type="button" className={on ? "type on" : "type"} aria-pressed={on} onClick={() => setType(t.id)}>
                <span className="text">
                  <span className="t">{t.label}</span>
                  {t.hint && <span className={"caution" in t && t.caution ? "h caution" : "h"}>{t.hint}</span>}
                </span>
                <span className="mono n">{live ? countIn(t.id) : t.count}</span>
              </button>
            );
          })}
          <hr />
          <h3>Vídeos do grupo</h3>
          {groupFilters.map((f) => {
            const on = filter === f.id;
            return (
              <button key={f.id} type="button" className={on ? "vfilter on" : "vfilter"} aria-pressed={on} onClick={() => setFilter(f.id)}>
                <span className="t">{f.label}</span>
                <span className="mono">{f.count}</span>
              </button>
            );
          })}
        </section>

        <section className="findings">
          <div className="col-head">
            <h2>
              {current?.label ?? "Achados"}
              {live ? ` · ${requests.length} ${requests.length === 1 ? "achado" : "achados"}` : ` · ${current?.count ?? 0} comentários`}
            </h2>
          </div>
          {live && requests.length === 0 && <p className="sub">Nada deste tipo nos comentários deste vídeo.</p>}
          {requests.map((r) => {
            const on = signals.has(r.signal);
            return (
              <article key={r.id} className={on ? "request raised" : "request"}>
                <div className="top">
                  <div className="text">
                    <h3>{r.title}</h3>
                    <span className="meta">
                      {r.meta}
                      {r.used && <span className="evidence">{r.used}</span>}
                      {r.gap && (
                        <span className="gap">
                          <CircleAlert />
                          {r.gap}
                        </span>
                      )}
                    </span>
                  </div>
                  {on ? (
                    <button type="button" className="marked" onClick={() => onSignal(r.signal)}>
                      <CircleCheck />
                      No título
                    </button>
                  ) : (
                    <Button size="chip" className="i14" icon={<CirclePlus />} onClick={() => onSignal(r.signal)}>
                      Usar no título
                    </Button>
                  )}
                </div>
                {r.quotes.map((q) => (
                  <p key={q} className="quote">
                    {q}
                  </p>
                ))}
              </article>
            );
          })}
          {!live && <span className="more">Ver os outros 3 pedidos</span>}
        </section>
      </div>
    </>
  );
}

function Dobra({ live, adapted, onEdit, mode, onMode, going, onGoing, onPick, onSearch }: { live: Live | null; adapted: typeof exampleAdapted; onEdit: (id: string, title: string) => void; onPick: (v: OtherVideo) => void; onSearch: (typed: string) => void; mode: Mode; onMode: (m: Mode) => void; going: Set<string>; onGoing: (id: string) => void }) {
  const videos: OtherVideo[] = live ? (live.others ?? []) : (otherNiches as unknown as OtherVideo[]);
  const picked = live?.picked;
  const searching = live?.status === "Procurando em outros nichos…";
  const adapting = live?.status === "Adaptando o título…";
  // Erro da última tarefa (status que não termina em reticências).
  const failed = live?.status && !live.status.endsWith("…") ? live.status : null;
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <>
      <div className="page-head">
        <div className="text">
          <h1>Dobra de nicho</h1>
          <p>Um vídeo que deu certo em outro nicho, adaptado ao seu. Vídeos do seu próprio nicho não entram aqui.</p>
        </div>
        <span className="head-meta">
          <Compass />
          Seu nicho: produtividade e trabalho
        </span>
      </div>

      <div className="columns">
        <section className="side-list w280">
          <h2>Vídeos de outros nichos</h2>
          <span className="sub">Sugeridos pela fórmula do seu grupo</span>
          <span className="gap6" />
          <label className="other-search">
            <Search />
            <input placeholder="Buscar em outro nicho…" disabled={searching} onKeyDown={(e) => e.key === "Enter" && onSearch(e.currentTarget.value.trim())} />
          </label>
          <span className="gap6" />
          {searching && (
            <div className="empty-state loading-state t-loading" role="status" aria-live="polite">
              <span className="load-bar" aria-hidden="true" />
              <h3>Procurando em outros nichos</h3>
              <p>Os vídeos com a mesma fórmula aparecem aqui.</p>
            </div>
          )}
          {failed && !picked && <span className="sub" role="status">{failed}</span>}
          {!searching &&
            videos.map((v, i) => (
              <button
                key={v.id}
                type="button"
                className={(picked ? picked.id === v.id : !live && i === 0) ? "niche-video on" : "niche-video"}
                disabled={adapting}
                onClick={() => onPick(v)}
              >
                <span className="text">
                  <span className="t">{v.title}</span>
                  <span className="m">{v.meta}</span>
                </span>
                <span className="mono n">{v.mult}×</span>
              </button>
            ))}
          {live && !searching && (
            <Button size="chip" className="see-more" icon={<RefreshCw />} disabled={adapting} onClick={() => onSearch("")}>
              Buscar outros vídeos
            </Button>
          )}
        </section>

        <section className="adaptation">
          <div className="chosen-video">
            {picked ? <img className="thumb-empty" src={picked.thumb} alt="" /> : <span className="thumb-empty" />}
            <div className="text">
              <div className="top">
                <h2>{live ? (picked?.title ?? "Escolha um vídeo na lista") : "Why I quit hustle culture"}</h2>
                <span className="mono">{live ? (picked ? `${picked.mult}×` : "") : "48×"}</span>
              </div>
              <span className="m">{live ? (picked ? `${picked.channel} · ${picked.niche} · ${picked.views} de views` : "") : "Money Minimal · Finanças pessoais · 1,2 mi de views"}</span>
              <div className="reading2">
                <div>
                  <span>Por que clicaram</span>
                  {live ? (live.adaptation?.why ?? "—") : "Dá permissão para largar algo que todo mundo valoriza. Quem assiste pensa: e se eu também largasse?"}
                </div>
                <div>
                  <span>Fórmula</span>
                  <strong>{live ? (live.adaptation?.formula ?? "—") : "Why I quit [prática que todo mundo valoriza]"}</strong>
                </div>
              </div>
            </div>
          </div>
          <div className="mode">
            <Pill label="Modo da dobra" value={mode} onChange={onMode} radius={12} pad={[11, 16]} fontSize={12.5} tone="text-2" options={modeOptions()} />
            <p>
              {mode === "variaveis"
                ? "Usa a mesma fórmula e o mesmo ângulo do título de fora. Só troca o assunto pelo do seu nicho."
                : "Deixa a fórmula de lado: pega um tema que já funciona no seu nicho e conta por outros ângulos."}
            </p>
          </div>
          <div className="col-head results">
            <h2>Títulos adaptados</h2>
            <Button size="chip" icon={<Sparkles />} disabled={adapting || !picked} onClick={() => picked && onPick(picked)}>
              {adapting ? "Gerando…" : "Gerar mais"}
            </Button>
          </div>
          {adapting && (
            <div className="empty-state loading-state t-loading" role="status" aria-live="polite">
              <span className="load-bar" aria-hidden="true" />
              <h3>Adaptando o título ao seu nicho</h3>
              <p>Os títulos adaptados aparecem aqui.</p>
            </div>
          )}
          {failed && picked && !adapting && <p className="sub" role="status">{failed}</p>}
          {!adapting && adapted.map((a) => {
            const listed = going.has(a.id);
            return (
              <div key={a.id} className={listed ? "candidate on static" : "candidate static"}>
                <span className="text">
                  {editing === a.id ? (
                    <input
                      className="edit"
                      defaultValue={a.title}
                      autoFocus
                      onBlur={(e) => {
                        if (e.currentTarget.value.trim()) onEdit(a.id, e.currentTarget.value.trim());
                        setEditing(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") e.currentTarget.blur();
                        if (e.key === "Escape") setEditing(null);
                      }}
                    />
                  ) : (
                    <span className="t">{a.title}</span>
                  )}
                  <span className="tags r6">
                    {a.tags.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </span>
                </span>
                <button type="button" className="edit-btn" aria-label="Editar o título" title="Editar" onClick={() => setEditing(a.id)}>
                  <Pencil />
                </button>
                {listed ? (
                  <button type="button" className="marked" onClick={() => onGoing(a.id)}>
                    <CircleCheck />
                    Nos candidatos
                  </button>
                ) : (
                  <Button size="chip" icon={<CirclePlus />} onClick={() => onGoing(a.id)}>
                    Levar aos candidatos
                  </Button>
                )}
              </div>
            );
          })}
        </section>
      </div>
    </>
  );
}
