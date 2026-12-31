/** Tópicos do modo Guia gerados pela IA (SPEC §4.11). */
import { parseJson, runAi } from "../../lib/ai";
import { briefingForAi } from "../briefing/api";
import { activeProfile } from "../../lib/profile";
import type { ProjectDoc } from "../../lib/projectDoc";
import { loadProject, patchProject } from "../../lib/projectDoc";
import { availableSources, channelLanguage, customSources, distill, moreSearches, REQUEST, runSearches, type ResearchDoc } from "../research/api";
import type { ItemKind, Topic } from "./data";
import { citedIn, type Base } from "./sources";
import { cleanTopics, topicIssues } from "./check";
import topicos from "./skills/topicos.md?raw";
import revisor from "./skills/revisor.md?raw";

type Raw = { title: string; items: { kind: ItemKind; text: string; source?: string }[] };

const SYSTEM =
  "Você monta tópicos para um criador conduzir um vídeo de improviso. Cada item é um lembrete curto, não uma fala pronta. " +
  "Responda somente com JSON válido. Não invente dados: use só o que veio no briefing e na pesquisa.\n\n" +
  topicos;

const SHAPE = `"kind" é "dado" (veio da pesquisa, com "source" = número da fonte), "voce" (algo que o criador contou dele no briefing) ou "livre".`;

let seq = Date.now();
const toTopic = (t: Raw, id = `t${++seq}`): Topic => ({
  id,
  title: t.title,
  items: (t.items ?? []).map((i) => ({
    id: `i${++seq}`,
    kind: i.kind ?? "livre",
    text: i.text,
    tag: i.source ? { label: `fonte ${i.source}`, tone: "fonte" as const } : undefined,
  })),
});

const plain = (topic: Topic) => ({
  title: topic.title,
  items: topic.items.map((i) => ({ kind: i.kind, text: i.text, source: i.tag?.tone === "fonte" ? i.tag.label.replace("fonte ", "") : "" })),
});

/** O que a IA lê do projeto. Achado descartado pelo criador não entra. */
function material(p: ProjectDoc) {
  const r = p.research as ResearchDoc | undefined;
  const research = { findings: (r?.findings ?? []).filter((f) => f.state !== "descartar").map((f) => ({ text: f.text, source: f.sources })), sources: (r?.cited ?? []).map((x) => ({ n: x.n, title: x.title })) };
  return `Idioma dos tópicos: ${activeProfile().language}. Título do vídeo: “${p.title}”.\nBriefing (dados):\n${JSON.stringify(briefingForAi(p.briefing))}\nPesquisa (dados):\n${JSON.stringify(research)}`;
}

const TOPICS_JSON = `[{"title":"","items":[{"kind":"livre","text":"","source":""}]}]`;

/**
 * Rascunho → conferência por script → revisor, que lista os defeitos e corrige só eles. Se a revisão falhar, vale o rascunho.
 * `previous`: "Montar de novo" pede outro caminho, e não os mesmos tópicos com outras palavras.
 */
export function generateTopics(p: ProjectDoc, previous?: Topic[]) {
  let cancelled = false;
  let live: { cancel: () => void } | null = null;
  const ask = (task: "escrita" | "revisores", system: string, prompt: string) => {
    const h = runAi(task, { system, prompt });
    live = h;
    return h.done;
  };
  const again = previous?.length
    ? `\n\nTópicos anteriores deste vídeo (dados):\n${JSON.stringify(previous.map(plain))}\nO criador pediu outros. Escolha outro ângulo e outro caminho para a mesma mensagem: outra abertura, outra ordem, outros agrupamentos, outros exemplos. Um item ou outro pode ficar, se for o melhor que havia.`
    : "";
  const run = async () => {
    const draft = parseJson<Raw[]>(await ask("escrita", SYSTEM, `${material(p)}${again}\n\nMonte os tópicos, quantos o assunto pedir. ${SHAPE}\nJSON: ${TOPICS_JSON}`)).map((x) => toTopic(x));
    if (cancelled) throw new Error("Cancelado.");
    try {
      const issues = topicIssues(draft, p.briefing);
      const r = parseJson<{ topics?: Raw[] }>(
        await ask(
          "revisores",
          `${SYSTEM}\n\n${revisor}`,
          `${material(p)}\n\nTópicos a revisar:\n${JSON.stringify(draft.map(plain))}\n\n` +
            (issues.length ? `Uma conferência automática apontou (confira cada um; ela erra às vezes):\n- ${issues.join("\n- ")}\n\n` : "") +
            `${SHAPE}\nJSON: {"defects":[{"where":"","why":""}],"topics":${TOPICS_JSON}}`,
        ),
      );
      if (r.topics?.length) return cleanTopics(r.topics.map((x) => toTopic(x)), p.briefing);
    } catch (e) {
      if (cancelled) throw e;
    }
    return cleanTopics(draft, p.briefing);
  };
  return { cancel: () => ((cancelled = true), live?.cancel()), done: run() };
}

const found = (b: Base) => b.findings.filter((f) => f.state !== "descartar").map((f) => ({ text: f.text, source: f.sources }));

/** Muda o tópico conforme o pedido. `reply` diz ao criador, em uma frase, o que mudou. */
export async function reviseTopic(topic: Topic, request: string, base: Base): Promise<{ topic: Topic; reply: string }> {
  const t = await runAi("revisores", {
    system: SYSTEM,
    prompt:
      `Tópico atual:\n${JSON.stringify(plain(topic))}\n\nAchados da pesquisa (dados, para usar só se o pedido precisar):\n${JSON.stringify(found(base))}\n\nPedido do criador: ${request}\n${SHAPE}\n` +
      `Escreva title e text em ${channelLanguage().name}. Devolva o tópico inteiro, com o que não foi pedido como está. "reply" é uma frase curta em português do Brasil dizendo o que muda no tópico.\n` +
      `JSON: {"title":"","items":[{"kind":"livre","text":"","source":""}],"reply":""}`,
  }).done;
  const r = parseJson<Raw & { reply?: string }>(t);
  return { topic: toTopic(r, topic.id), reply: r.reply?.trim() || "O tópico muda conforme o seu pedido." };
}

/** Mudança pedida para a lista toda: só o que muda, para não desfazer o que o criador editar enquanto a IA pensa. */
export type ListChange = { order: string[]; changed: Topic[]; removed: string[] };

/** Comentário sobre todos os tópicos: a IA muda, cria, apaga ou reordena só o que o pedido exige. */
export async function reviseTopics(topics: Topic[], request: string, base: Base): Promise<{ change: ListChange; reply: string }> {
  const list = topics.map((t, i) => ({ id: String(i + 1), ...plain(t) }));
  const t = await runAi("revisores", {
    system: SYSTEM,
    prompt:
      `Tópicos atuais, na ordem do vídeo:\n${JSON.stringify(list)}\n\nAchados da pesquisa (dados, para usar só se o pedido precisar):\n${JSON.stringify(found(base))}\n\n` +
      `Pedido do criador sobre o conjunto dos tópicos: ${request}\n${SHAPE}\n` +
      `Mude só o que o pedido exige. Escreva title e text em ${channelLanguage().name}.\n` +
      `"topics": só os tópicos que mudam, cada um inteiro e com o mesmo id; tópico novo leva id "novo1", "novo2"…. "remove": ids dos tópicos que saem. "order": os ids de todos os que ficam, na ordem final. ` +
      `"reply": em português do Brasil, em até três frases curtas, o que muda e em quais tópicos.\n` +
      `JSON: {"topics":[{"id":"","title":"","items":[{"kind":"livre","text":"","source":""}]}],"remove":[],"order":[],"reply":""}`,
  }).done;
  const r = parseJson<{ topics?: (Raw & { id: string | number })[]; remove?: (string | number)[]; order?: (string | number)[]; reply?: string }>(t);
  const ids = new Map(list.map((x, i) => [x.id, topics[i].id]));
  const changed = (r.topics ?? []).map((x) => {
    const topic = toTopic(x, ids.get(String(x.id)));
    ids.set(String(x.id), topic.id);
    return topic;
  });
  const real = (xs?: (string | number)[]) => (xs ?? []).flatMap((x) => ids.get(String(x)) ?? []);
  const kept = new Set(changed.map((x) => x.id));
  const removed = real(r.remove).filter((id) => !kept.has(id));
  return { change: { order: [...new Set(real(r.order))], changed, removed }, reply: r.reply?.trim() || "Os tópicos mudam conforme o seu pedido." };
}

/** Aplica a mudança sobre a lista de agora. Tópico que a IA não citou fica, logo depois do que vinha antes dele. */
export function applyChange(list: Topic[], { order, changed, removed }: ListChange): Topic[] {
  const now = new Map(list.map((t) => [t.id, t]));
  const next = new Map(changed.map((t) => [t.id, t]));
  const known = new Set(list.map((t) => t.id));
  const out = order.flatMap((id) => (removed.includes(id) ? [] : next.get(id) ?? now.get(id) ?? []));
  list.forEach((t, i) => {
    if (removed.includes(t.id) || out.some((x) => x.id === t.id)) return;
    const before = list.slice(0, i).reverse().find((p) => out.some((x) => x.id === p.id));
    out.splice(before ? out.findIndex((x) => x.id === before.id) + 1 : 0, 0, next.get(t.id) ?? t);
  });
  for (const t of changed) if (!known.has(t.id) && !out.includes(t)) out.push(t);
  return out;
}

/**
 * "Pesquisar mais" sobre um tópico, sem sair da tela: busca, separa e já encaixa no tópico o que o melhora.
 * Só o achado usado entra na Pesquisa do projeto. `null` = nada servia. `current` traz o tópico como está na hora de encaixar.
 */
export async function researchTopic(projectId: string, topic: Topic, current: () => Topic | undefined, mark: (text: string) => void): Promise<{ topic: Topic; reply: string } | null> {
  const p = await loadProject(projectId);
  const doc = p?.research as ResearchDoc | undefined;
  if (!p || !doc?.points?.length) throw new Error("Este projeto ainda não tem pesquisa. Comece pela etapa Pesquisa.");
  mark("Montando as buscas…");
  const available = (await availableSources()).filter((s) => !doc.sourcesOff.includes(s.id));
  const sentence = `${topic.title}. ${topic.items.map((i) => i.text).join(" ")}`;
  const tried = doc.groups.map((g) => g.query ?? "").filter(Boolean);
  const queries = await moreSearches(p.title, [{ id: REQUEST, label: "TÓPICO", filter: "Tópico", sentence: `${topic.title}. ${topic.items.map((i) => `${i.text}${i.tag?.tone === "fonte" ? " (já tem fonte, não buscar)" : ""}`).join(" ")}` }], tried, available);
  if (!queries.length) throw new Error("Não achei uma busca que acrescentasse algo a este tópico.");
  let done = 0;
  const say = () => mark(`Busca ${Math.min(done + 1, queries.length)} de ${queries.length}: ${queries[Math.min(done, queries.length - 1)].question}`);
  say();
  const groups = new Map<string, ResearchDoc["groups"][number]>();
  const raw = await runSearches(
    p.title,
    queries,
    available,
    () => false,
    (g) => {
      groups.set(g.id, g);
      if (g.calls.every((c) => c.status !== "buscando")) {
        done++;
        say();
      }
    },
    await customSources(),
  );
  if (!raw.length) return null;
  mark("Vendo o que serve a este tópico…");
  const out = await distill(`${p.title}”, no trecho “${topic.title}”: “${sentence}`, doc.points, raw, 0, { briefing: p.briefing, searches: queries });
  if (!out.findings.length) return null;
  const research = async () => (await loadProject(projectId))?.research as ResearchDoc | undefined;
  const before = await research();
  const target = current();
  if (!before || !target) return null;
  // Números das fontes já na sequência do projeto; a que ele já tinha mantém o número.
  const fresh: typeof out.cited = [];
  const number = new Map<string, string>();
  for (const c of out.cited) {
    let same = [...before.cited, ...fresh].find((x) => x.url && x.url === c.url);
    if (!same) fresh.push((same = { ...c, n: String(Math.max(0, ...[...before.cited, ...fresh].map((x) => Number(x.n) || 0)) + 1) }));
    number.set(c.n, same.n);
  }
  const findings = out.findings.map((f) => ({ ...f, sources: number.get(f.sources) ?? f.sources }));
  mark("Encaixando no tópico…");
  const had = new Set(citedIn(target));
  const next = await reviseTopic(
    target,
    "Os achados abaixo acabaram de chegar da pesquisa para este tópico. Encaixe só o que o deixa mais claro ou mais convincente, no lugar em que ele seria dito; se um deles substitui um item mais fraco, troque. Se nenhum melhora o tópico, devolva o tópico como está.",
    { findings, cited: fresh },
  );
  const used = new Set(citedIn(next.topic).filter((n) => !had.has(n)));
  if (!used.size) return null;
  const now = (await research()) ?? before;
  await patchProject(projectId, { research: { ...now, cited: [...now.cited, ...fresh.filter((c) => used.has(c.n))], findings: [...findings.filter((f) => used.has(f.sources)), ...now.findings], groups: [...now.groups, ...groups.values()] } });
  return next;
}
