/* Dados de exemplo da tela "Projeto / Guia — tópicos" (hvH31 / UwYm8), com os textos exatos do pen. */

/** Origem do item: dado dos achados (verde, com fonte), sua experiência do briefing, ou ponto livre. */
export type ItemKind = "dado" | "voce" | "livre";

export type Tag = { label: string; tone: "fonte" | "neutro" };

export type Item = { id: string; kind: ItemKind; text: string; tag?: Tag };

export type Topic = { id: string; title: string; items: Item[] };

export const intro = "Tópicos para você conduzir de improviso. Cada item é um lembrete, não uma fala pronta.";

/** "5 tópicos · 14 itens · 6 fontes": o número de fontes vem da Pesquisa. */
export const sourceCount = 6;

export const seedTopics: Topic[] = [
  {
    id: "t1",
    title: "A confissão",
    items: [
      { id: "i1", kind: "livre", text: "23h, mensagem do chefe, celular virado na mesa. Primeira vez em dois anos." },
      { id: "i2", kind: "voce", text: "Por que eu respondia tudo na hora: achava que isso me fazia bom profissional." },
    ],
  },
  {
    id: "t2",
    title: "Disponível o tempo todo",
    items: [
      { id: "i3", kind: "dado", text: "Jornada média 48,5 min mais longa nas primeiras semanas de remoto", tag: { label: "fonte 1", tone: "fonte" } },
      { id: "i4", kind: "livre", text: "Status verde virou prova de esforço" },
      { id: "i5", kind: "voce", text: "3 meses sem notificação depois das 19h, e ninguém reclamou" },
    ],
  },
  {
    id: "t3",
    title: "A urgência que podia esperar",
    items: [
      { id: "i6", kind: "dado", text: "Mensagens fora do horário cresceram 8,2% no primeiro ano", tag: { label: "fonte 3", tone: "fonte" } },
      { id: "i7", kind: "livre", text: "“Recebo mensagem às 23h e é sempre coisa que podia esperar.”", tag: { label: "41 curtidas", tone: "neutro" } },
      { id: "i8", kind: "voce", text: "O fim de semana perdido por um ‘urgente’ que esperou até segunda" },
    ],
  },
  {
    id: "t4",
    title: "E no Brasil?",
    items: [
      { id: "i9", kind: "dado", text: "9,5 milhões trabalhando de casa em 2022", tag: { label: "fonte 2", tone: "fonte" } },
      { id: "i10", kind: "dado", text: "Lei sem direito à desconexão explícito; projetos em tramitação", tag: { label: "fonte 4", tone: "fonte" } },
    ],
  },
  {
    id: "t5",
    title: "Por onde começar",
    items: [{ id: "i11", kind: "livre", text: "Escolher um horário, avisar a equipe, cumprir por duas semanas" }],
  },
];

/** Margem: comentário seu com a resposta do agente. */
export const seedComment = {
  topicId: "t3",
  text: "Esse tópico tá com cara de lista. Coloca o fim de semana perdido primeiro, é a melhor história.",
  reply: "O agente vai abrir o tópico com a sua história e depois trazer o dado.",
  /** "Aplicar": o item da sua história sobe para o começo do tópico. */
  moveItemId: "i8",
};

/** Margem: aviso do agente. */
export const seedSuggestion = {
  title: "Ficou de fora",
  text: "O contraponto (call center rendeu 13% mais em casa) não entrou em nenhum tópico. Vale um item no tópico 2?",
  topicId: "t2",
  /** "Incluir": o item que entra no tópico 2 (texto tirado do próprio aviso). */
  item: { kind: "dado" as ItemKind, text: "Call center rendeu 13% mais em casa" },
};

export const legend = [
  { kind: "dado" as const, text: "dado dos achados, com fonte" },
  { kind: "voce" as const, text: "sua experiência, do briefing" },
  { kind: "grip" as const, text: "arraste para reordenar" },
];
