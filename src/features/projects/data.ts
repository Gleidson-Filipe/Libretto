// Dados de exemplo de Projetos: os textos da tela "Projetos — claro (50 roteiros)" do pen (U7YvDd).

export type Format = "long" | "short" | "guia";

export type Active = {
  id: string;
  title: string;
  format: Format;
  meta: string;
  stage: string;
  /** Etapa atual: 0 Briefing, 1 Pesquisa, 2 Roteiro/Tópicos. */
  step: 0 | 1 | 2;
  edited: string;
};

export const active: Active[] = [
  { id: "p1", title: "Por que a produtividade virou ansiedade", format: "long", meta: "Long-form  ·  ~12 min", stage: "Roteiro", step: 2, edited: "hoje, 14:20" },
  { id: "p2", title: "O mito das 5 da manhã", format: "short", meta: "Short  ·  ~45 s", stage: "Pesquisa", step: 1, edited: "ontem" },
  { id: "p3", title: "Bitcoin como disciplina pessoal", format: "long", meta: "Long-form  ·  ~18 min", stage: "Briefing", step: 0, edited: "há 3 dias" },
  { id: "p4", title: "Descanso como estratégia", format: "guia", meta: "Guia em tópicos", stage: "Tópicos", step: 2, edited: "há 5 dias" },
];

export type Done = { id: string; title: string; format: Format; label: string; length: string; date: string };

export const months: { id: string; label: string; count: number; items: Done[] }[] = [
  {
    id: "2026-11",
    label: "Novembro 2026",
    count: 4,
    items: [
      { id: "d1", title: "Listas de tarefas que nunca acabam", format: "long", label: "Long-form", length: "9 min", date: "12 nov" },
      { id: "d2", title: "3 hábitos que parecem preguiça", format: "short", label: "Short", length: "38 s", date: "8 nov" },
      { id: "d3", title: "O custo invisível das notificações", format: "long", label: "Long-form", length: "14 min", date: "2 nov" },
      { id: "d4", title: "Por que ninguém termina um curso online", format: "long", label: "Long-form", length: "11 min", date: "1 nov" },
    ],
  },
  // Os projetos destes meses não aparecem no pen; ficam fechados.
  { id: "2026-10", label: "Outubro 2026", count: 11, items: [] },
  { id: "2026-09", label: "Setembro 2026", count: 9, items: [] },
  { id: "old", label: "Agosto e anteriores", count: 18, items: [] },
];

export const counts = { all: 50, active: 8, done: 42, long: 31, short: 16, guia: 3 };
