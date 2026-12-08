/**
 * IA por tarefa (SPEC §4.13): lê o que o usuário escolheu em Ajustes › Inteligência artificial
 * e chama o provedor certo. As telas só usam `runAi`.
 */
import { aiComplete, type AiHandle, type ProviderId } from "./backend";

export type TaskId = "busca" | "escrita" | "revisores" | "design";

function stored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Nomes que aparecem em Ajustes → id aceito pela CLI do Claude. */
const claudeIds: Record<string, string> = {
  "Claude Opus 5.5": "claude-opus-5-5",
  "Claude Sonnet 5": "claude-sonnet-5-5",
  "Claude Haiku 5": "claude-haiku-5-5",
};

/** Modelo do OpenRouter quando o usuário não escolheu outro (Ajustes ainda não tem esse seletor). */
const OPENROUTER_DEFAULT = "anthropic/claude-sonnet-5-5";

export function resolveAi(task: TaskId): { provider: ProviderId; model?: string } {
  const main = stored<ProviderId>("libretto.settings.aiMain", "claude");
  const tasks = stored<Record<string, string>>("libretto.settings.aiTasks", {});
  const choice = tasks[task];
  const provider = (choice && choice !== "principal" ? choice : main) as ProviderId;
  if (provider === "claude") {
    const label = stored<string>("libretto.settings.claudeModel", "Claude Opus 5.5");
    return { provider, model: claudeIds[label] };
  }
  if (provider === "openrouter") return { provider, model: OPENROUTER_DEFAULT };
  return { provider };
}

/**
 * Pede texto à IA da tarefa, em streaming. `onChunk` recebe o texto acumulado até agora.
 * Rejeita com mensagem em PT-BR (CLI ausente, chave faltando, cancelado...).
 */
export function runAi(
  task: TaskId,
  opts: { system?: string; prompt: string },
  onChunk?: (fullText: string) => void,
): AiHandle {
  const { provider, model } = resolveAi(task);
  return aiComplete({ provider, model, system: opts.system, prompt: opts.prompt }, (_t, full) => onChunk?.(full));
}

/** Extrai JSON da resposta da IA (aceita cerca de código e texto em volta). */
export function parseJson<T>(text: string): T {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = (fenced ? fenced[1] : text).trim();
  const start = body.search(/[[{]/);
  const end = Math.max(body.lastIndexOf("}"), body.lastIndexOf("]"));
  if (start < 0 || end < start) throw new Error("A IA não devolveu um JSON válido.");
  return JSON.parse(body.slice(start, end + 1)) as T;
}
