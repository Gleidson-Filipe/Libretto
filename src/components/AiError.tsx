import { TriangleAlert } from "lucide-react";
import { Button } from "./Button";

const names: Record<string, string> = { claude: "Claude Code", gemini: "Gemini", openrouter: "OpenRouter" };

/** Lê a mensagem de erro da IA e devolve título e frase no formato do pen. */
export function describeAiError(message: string, what: string) {
  const m = message.toLowerCase();
  const provider = Object.entries(names).find(([k]) => m.includes(k))?.[1] ?? "A IA";
  if (/nenhum|não configurad|not configured|sem ia|no provider/.test(m))
    return { title: "Nenhuma IA ligada para esta tarefa", text: `${what} não começou porque nenhuma IA está ligada para esta tarefa. Escolha uma em Ajustes; nada do projeto se perdeu.` };
  if (/chave|401|403|unauthorized|api key/.test(m))
    return { title: `${provider} recusou a chave`, text: `${what} parou antes de começar: ${provider === "A IA" ? "a IA" : `o ${provider}`} recusou a chave. Nada do projeto se perdeu. Troque a chave ou a IA desta tarefa em Ajustes.` };
  return {
    title: `${provider === "A IA" ? "A IA" : `O ${provider}`} não respondeu`,
    text: `${what} parou antes de terminar: ${message.trim().replace(/\.$/, "")}. Nada do projeto se perdeu. Tente de novo ou troque a IA desta tarefa em Ajustes.`,
  };
}

/** Pen: "Erro de IA" (linha 8 · Estados, "Estado / Roteiro — erro de IA"). */
export function AiError({ message, what, onRetry, onSettings }: { message: string; what: string; onRetry: () => void; onSettings: () => void }) {
  const { title, text } = describeAiError(message, what);
  return (
    <section className="ai-error" role="alert">
      <p className="ai-error-title">
        <TriangleAlert />
        {title}
      </p>
      <p className="ai-error-text">{text}</p>
      <div className="ai-error-actions">
        <Button variant="primary" size="sm" onClick={onRetry}>
          Tentar de novo
        </Button>
        <Button size="sm" onClick={onSettings}>
          Trocar a IA em Ajustes
        </Button>
      </div>
    </section>
  );
}
