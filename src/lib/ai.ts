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
const OPENROUTER_DEFAULT = "anthropic/claude-sonnet-5.5";

export function resolveAi(task: TaskId): { provider: ProviderId; model?: string } {
  const choice = stored<Record<string, string>>("libretto.settings.aiTasks", {})[task];
  return choice && choice !== "principal" ? withModel(choice as ProviderId) : resolveMain();
}

const resolveMain = () => withModel(stored<ProviderId>("libretto.settings.aiMain", "claude"));

function withModel(provider: ProviderId): { provider: ProviderId; model?: string } {
  if (provider === "claude") {
    const label = stored<string>("libretto.settings.claudeModel", "Claude Opus 5.5");
    return { provider, model: claudeIds[label] };
  }
  if (provider === "openrouter") return { provider, model: OPENROUTER_DEFAULT };
  return { provider };
}

/** A IA desta tarefa recebe imagens? O Antigravity CLI só recebe texto. */
export const canSee = (task: TaskId) => resolveAi(task).provider !== "antigravity";

/** A IA não está conectada nesta máquina (sem instalar, sem entrar, sem chave ou com a conta por verificar). */
export const NOT_CONNECTED = /não achei o (Antigravity|Claude Code)|falta entrar no |Antigravity pediu para verificar|falta a chave do OpenRouter/;

/** O Google encerrou o Gemini CLI (2026): as escolhas antigas passam para o Antigravity CLI. */
function migrateGemini() {
  for (const key of ["libretto.settings.aiMain", "libretto.settings.aiTasks"]) {
    const raw = localStorage.getItem(key);
    if (raw?.includes('"gemini"')) localStorage.setItem(key, raw.replaceAll('"gemini"', '"antigravity"'));
  }
}
migrateGemini();

/**
 * Pede texto à IA da tarefa, em streaming. `onChunk` recebe o texto acumulado até agora.
 * Rejeita com mensagem em PT-BR (CLI ausente, chave faltando, cancelado...).
 */
export function runAi(
  task: TaskId,
  opts: { system?: string; prompt: string; /** PNG em base64, só quando `canSee` diz que a IA as recebe. */ images?: string[] },
  onChunk?: (fullText: string) => void,
): AiHandle {
  const start = (ai: ReturnType<typeof resolveAi>) => aiComplete({ ...ai, system: opts.system, prompt: opts.prompt, images: opts.images }, (_t, full) => onChunk?.(full));
  const chosen = resolveAi(task);
  const main = resolveMain();
  let cancelled = false;
  let current = start(chosen);
  const done = current.done.catch((e) => {
    const message = e instanceof Error ? e.message : String(e);
    // IA ainda não conectada numa tarefa: ela segue com a IA principal.
    if (cancelled || !NOT_CONNECTED.test(message) || main.provider === chosen.provider) throw e;
    current = start(main);
    return current.done;
  });
  return {
    done,
    cancel: () => {
      cancelled = true;
      current.cancel();
    },
  };
}

/** Extrai JSON da resposta da IA (aceita cerca de código e texto em volta). */
export function parseJson<T>(text: string): T {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  for (const body of fenced ? [fenced[1], text] : [text]) {
    // Tenta cada "{" ou "[" como começo e fecha pelo par certo, ignorando o que vem antes e depois
    // (ex.: "[Número]" no texto em volta, ou um comentário depois do JSON).
    for (let i = 0; i < body.length; i++) {
      if (body[i] !== "{" && body[i] !== "[") continue;
      const end = closing(body, i);
      if (end < 0) continue;
      try {
        return JSON.parse(body.slice(i, end + 1)) as T;
      } catch {
        /* tenta o próximo começo */
      }
    }
  }
  throw new Error("A IA não devolveu a resposta no formato esperado. Tente de novo.");
}

/** Índice do fechamento que casa com a abertura em `start`, respeitando strings; -1 se não fechar. */
function closing(s: string, start: number): number {
  const stack: string[] = [];
  let inStr = false;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      if (c === "\\") i++;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "{") stack.push("}");
    else if (c === "[") stack.push("]");
    else if (c === "}" || c === "]") {
      if (stack.pop() !== c) return -1;
      if (stack.length === 0) return i;
    }
  }
  return -1;
}
