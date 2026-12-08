/* Dados de exemplo da etapa Roteiro, com os textos exatos do pen:
   "Projeto / Roteiro — antes de escrever" (R0xLda / WevUH) e
   "Projeto / Editor de roteiro" (OE2FI / AahCA). */

export type DurationMode = "livre" | "tempo";

/** "Alvo": atalhos de 1, 3, 8, 12 e 20 min, ou outro valor. */
export const targets = [1, 3, 8, 12, 20] as const;

/** Mínimo coerente estimado pelo agente para o material (aviso "… é pouco para este material"). */
export const minCoherent = 9;

export type Purpose = "documentario" | "narrativa" | "persuasao" | "retencao";

export const purposes: { id: Purpose; label: string; framework: string }[] = [
  // Só o primeiro framework está no pen; os outros vêm da tabela da SPEC §4.7 (a confirmar).
  { id: "documentario", label: "Documentário / explicativo", framework: "Não ficção narrativa" },
  { id: "narrativa", label: "Narrativa", framework: "Jornada do herói" },
  { id: "persuasao", label: "Persuasão", framework: "Níveis de consciência (Schwartz)" },
  { id: "retencao", label: "Retenção", framework: "Hooks e re-hooks" },
];

/** "Até aqui" (painel do Antes de escrever). */
export const doneSteps = [
  { step: "briefing" as const, name: "Briefing", detail: "revisado · Long-form · modo falado" },
  { step: "pesquisa" as const, name: "Pesquisa", detail: "profunda · 6 fontes · 7 evidências mantidas" },
];

/** "O que o roteirista vai usar". */
export const baseItems = [
  { label: "Briefing", value: "Ficar offline depois do expediente melhora o trabalho. 3 argumentos, oportunidade no Brasil." },
  { label: "Formato", value: "Parei de X e Y melhorou (do grupo, 48×)" },
  { label: "Sua visão", value: "Opinião sobre o status verde + 2 experiências" },
  { label: "Achados", value: "7 evidências mantidas · 2 destacadas · 6 fontes" },
  { label: "Grupo", value: "3 vídeos · 2.140 comentários · 3 transcrições" },
  { label: "Modo de escrita", value: "Falado, para voz de IA (do briefing)" },
];

/** Seções do roteiro, com o tempo de início. */
export const sections = [
  { n: 1, title: "Hook", time: "0:00" },
  { n: 2, title: "Contexto", time: "0:10" },
  { n: 3, title: "A confissão", time: "0:50" },
  { n: 4, title: "Disponível o tempo todo", time: "2:20" },
  { n: 5, title: "A urgência que podia esperar", time: "4:10" },
  { n: 6, title: "E no Brasil?", time: "6:00" },
  { n: 7, title: "O que mudou e por onde começar", time: "7:50" },
];

export const estimate = "~8:50";

export type Block =
  | { id: string; kind: "section"; n: number }
  | { id: string; kind: "p"; text: string; flagged?: boolean; source?: string }
  | { id: string; kind: "diff"; removed: string; added: string; note: string };

/** Documento do pen (o trecho visível: Hook e o começo do Contexto). */
export const initialBlocks: Block[] = [
  { id: "s1", kind: "section", n: 1 },
  {
    id: "p1",
    kind: "p",
    text: "São onze da noite. Chega mensagem do chefe. E eu… eu não respondi. Pela primeira vez em, sei lá, dois anos, deixei o celular virado na mesa.",
  },
  { id: "s2", kind: "section", n: 2 },
  {
    id: "d1",
    kind: "diff",
    removed: "Quando comecei a trabalhar de casa, achei que responder rápido era o que me tornava um bom profissional.",
    added: "Quando eu comecei a trabalhar de casa, eu achava que, tipo, responder rápido era o que fazia de mim um bom profissional. Sério. Eu achava isso.",
    note: "Reescrito a partir do seu comentário",
  },
  { id: "p2", kind: "p", text: "Não é sobre o celular. É sobre a culpa.", flagged: true },
  {
    id: "p3",
    kind: "p",
    text: "E olha, não sou só eu. Nas primeiras semanas de remoto, a jornada média ficou uns 48 minutos mais longa. Quarenta e oito minutos. Todo dia.",
    source: "fonte 1 · NBER, 2020",
  },
  { id: "p4", kind: "p", text: "Só que… ninguém nunca me cobrou isso. Ninguém. Fui eu que aprendi, sozinho, que ficar offline parecia errado." },
];

export const firstComment = {
  initials: "MF",
  author: "Você",
  when: "agora",
  text: "Ficou formal demais. Quero mais direto, como se eu estivesse falando com um amigo.",
  reply: "Roteirista reescreveu o trecho. Veja o antes e depois no texto.",
};

export const antiAi = {
  name: "Revisor anti-IA",
  pattern: "Padrão “Não é sobre X, é sobre Y”.",
  suggestion: "O celular é o de menos. O que pesa é a culpa de deixar ele ali, quieto.",
  target: "p2",
};

export const hookReview = { name: "Revisor de hooks", text: "2 alternativas de abertura para o hook." };
