/** Tópicos do modo Guia gerados pela IA (SPEC §4.11). */
import { parseJson, runAi } from "../../lib/ai";
import { briefingForAi } from "../briefing/api";
import { activeProfile } from "../../lib/profile";
import type { ProjectDoc } from "../../lib/projectDoc";
import type { ItemKind, Topic } from "./data";

type Raw = { title: string; items: { kind: ItemKind; text: string; source?: string }[] };

const SYSTEM =
  "Você monta tópicos para um criador conduzir um vídeo de improviso. Cada item é um lembrete curto, não uma fala pronta. " +
  "Responda somente com JSON válido. Não invente dados: use só o que veio no briefing e na pesquisa.";

const SHAPE = `"kind" é "dado" (veio da pesquisa, com "source" = número da fonte), "voce" (experiência ou opinião do criador) ou "livre".`;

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

export function generateTopics(p: ProjectDoc) {
  const handle = runAi("escrita", {
    system: SYSTEM,
    prompt:
      `Idioma: ${activeProfile().language}. Título: “${p.title}”.\nBriefing (dados):\n${JSON.stringify(briefingForAi(p.briefing))}\n` +
      `Pesquisa (dados):\n${JSON.stringify({ ...(p.research ?? {}), basis: undefined, previous: undefined })}\n\nMonte de 4 a 6 tópicos. ${SHAPE}\nJSON: [{"title":"","items":[{"kind":"livre","text":"","source":""}]}]`,
  });
  return { cancel: handle.cancel, done: handle.done.then((t) => parseJson<Raw[]>(t).map((x) => toTopic(x))) };
}

export async function reviseTopic(topic: Topic, request: string): Promise<Topic> {
  const current = { title: topic.title, items: topic.items.map((i) => ({ kind: i.kind, text: i.text, source: i.tag?.label.replace("fonte ", "") })) };
  const t = await runAi("revisores", {
    system: SYSTEM,
    prompt: `Tópico atual:\n${JSON.stringify(current)}\n\nPedido: ${request}\n${SHAPE}\nDevolva o tópico inteiro. JSON: {"title":"","items":[]}`,
  }).done;
  return toTopic(parseJson<Raw>(t), topic.id);
}
