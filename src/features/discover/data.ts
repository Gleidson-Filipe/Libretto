// Dados de exemplo da moldura clicável. Os mesmos textos das telas do LibrettoDesign.pen.

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=480&q=70`;

export type Outlier = {
  /** Só nos resultados reais, para os filtros e a ordenação. */
  viewCount?: number;
  days?: number;
  /** AAAA-MM-DD, duração e números do canal (só quando a fonte informa). */
  date?: string;
  durationSecs?: number;
  subs?: number;
  channelViews?: number;
  id: string;
  title: string;
  channel: string;
  territory: string;
  mult: number;
  views: string;
  median: string;
  published: string;
  thumb: string;
  theme: string;
  angle: string;
  format: string;
  trigger: string;
};

export const channel = { name: "Mente em Foco", initials: "MF", network: "YouTube", language: "português" };

export const territories = [
  { id: "todos", label: "Todos", count: 52, filter: true },
  { id: "Produtividade e foco", label: "Produtividade e foco", count: 12, filter: true },
  { id: "Hábitos e disciplina", label: "Hábitos e disciplina", count: 9, filter: true },
  { id: "Mente e ansiedade", label: "Mente e ansiedade", count: 8, filter: true },
  { id: "Trabalho e carreira", label: "Trabalho e carreira", count: 7, filter: true },
  { id: "Dinheiro e liberdade", label: "Dinheiro e liberdade", count: 6, filter: true },
  // Os outros 4 territórios não têm vídeos nos dados de exemplo.
  { id: "mais", label: "Mais 4", count: 10, filter: false },
];

// "Vai cobrir", no estado sem tema.
export const coverage = [
  "Produtividade e foco",
  "Hábitos e disciplina",
  "Mente e ansiedade",
  "Trabalho e carreira",
  "Dinheiro e liberdade",
  "Identidade e propósito",
];

export const outliers: Outlier[] = [
  {
    id: "o1",
    title: "Parei de ser produtivo e minha vida melhorou",
    channel: "Vida Lenta",
    territory: "Mente e ansiedade",
    mult: 48,
    views: "1,2 mi",
    median: "25 mil",
    published: "há 3 meses",
    thumb: img("photo-1775480393107-666e3cd44ab8"),
    theme: "produtividade",
    angle: "confissão: larguei e melhorei",
    format: "“Parei de X e Y melhorou”",
    trigger: "contradição",
  },
  {
    id: "o2",
    title: "I tried a 4-day work week for a year",
    channel: "Calm Systems",
    territory: "Trabalho e carreira",
    mult: 31,
    views: "860 mil",
    median: "27,7 mil",
    published: "há 5 meses",
    thumb: img("photo-1548745908-0e8972929e42"),
    theme: "semana de trabalho",
    angle: "experimento pessoal longo",
    format: "“Tentei X por 1 ano”",
    trigger: "curiosidade",
  },
  {
    id: "o3",
    title: "A armadilha das listas de tarefas",
    channel: "Cérebro Útil",
    territory: "Produtividade e foco",
    mult: 22,
    views: "410 mil",
    median: "18,6 mil",
    published: "há 2 meses",
    thumb: img("photo-1484480974693-6ca0a78fb36b"),
    theme: "listas de tarefas",
    angle: "a ferramenta é a armadilha",
    format: "“A armadilha de X”",
    trigger: "alerta",
  },
  {
    id: "o4",
    title: "Why productivity advice makes you anxious",
    channel: "Slow Work Club",
    territory: "Mente e ansiedade",
    mult: 17,
    views: "2,3 mi",
    median: "135 mil",
    published: "há 4 meses",
    thumb: img("photo-1603546519559-f66553551049"),
    theme: "conselhos de produtividade",
    angle: "a solução é o problema",
    format: "“Por que X te faz Y”",
    trigger: "contradição",
  },
  {
    id: "o5",
    title: "Rotina matinal: o que a ciência diz",
    channel: "Ciência Diária",
    territory: "Hábitos e disciplina",
    mult: 12,
    views: "190 mil",
    median: "15,8 mil",
    published: "há 6 semanas",
    thumb: img("photo-1589563040370-9af3d416888b"),
    theme: "rotina matinal",
    angle: "o que os estudos mostram",
    format: "“X: o que a ciência diz”",
    trigger: "autoridade",
  },
  {
    id: "o6",
    title: "O lado sombrio do deep work",
    channel: "Foco & Método",
    territory: "Produtividade e foco",
    mult: 9,
    views: "96 mil",
    median: "10,7 mil",
    published: "há 1 mês",
    thumb: img("photo-1584317400549-71b5f212b4d9"),
    theme: "deep work",
    angle: "o lado ruim do que é elogiado",
    format: "“O lado sombrio de X”",
    trigger: "alerta",
  },
  {
    id: "o7",
    title: "Productivity content is ruining your focus",
    channel: "Northbound",
    territory: "Produtividade e foco",
    mult: 7,
    views: "540 mil",
    median: "77 mil",
    published: "há 5 meses",
    thumb: img("photo-1685186113811-a641a6505f16"),
    theme: "conteúdo de produtividade",
    angle: "o consumo atrapalha o foco",
    format: "“X está arruinando Y”",
    trigger: "alerta",
  },
];

export const ideas = [
  { id: "i1", title: "Produtividade tóxica no trabalho remoto", kind: "aposta" as const },
  { id: "i2", title: "O mito das 5 da manhã", kind: "âncora" as const },
  { id: "i3", title: "Listas de tarefas que nunca acabam", kind: "âncora" as const },
  { id: "i4", title: "Descanso como estratégia", kind: "aposta" as const },
];

export const savedVideos = [
  { id: "v1", title: "Why I quit hustle culture", mult: 48, note: "outro nicho · Finanças pessoais" },
  { id: "v2", title: "A rotina que me curou", mult: 31 },
  { id: "v3", title: "Deep work em 2026", mult: 17 },
];

// "O que o público diz" (Título). short = rótulo do sinal na barra "No título:" do raio-x.
export const audience = [
  { id: "c1", kind: "Dor", count: 164, text: "“Sinto culpa quando fico offline”", short: "culpa offline" },
  { id: "c2", kind: "Pedido", count: 212, text: "Como fazer isso sem largar o emprego", short: "sem largar o emprego" },
  { id: "c3", kind: "Objeção", count: 131, text: "“Isso é privilégio de quem pode”", short: "privilégio de quem pode" },
  { id: "c4", kind: "Pergunta", count: 88, text: "E no Brasil, funciona?", short: "e no Brasil?" },
];

// Sinais marcados no início (raio-x: culpa offline, sem largar o emprego, e no Brasil?).
export const initialSignals = ["c1", "c2", "c4"];

// Raio-x completo (tZ4RH).
export const commentTypes = [
  { id: "pedidos", label: "Pedidos", hint: "o que querem ver", count: 212 },
  { id: "dores", label: "Dores", hint: "o que incomoda", count: 164 },
  { id: "objecoes", label: "Objeções", hint: "onde discordam", count: 131 },
  { id: "perguntas", label: "Perguntas", hint: "o que ficou sem resposta", count: 88 },
  { id: "elogios", label: "Elogios", hint: "o que funcionou nos vídeos", count: 240 },
  { id: "lacunas", label: "Lacunas", hint: "nenhum vídeo do grupo cobriu", count: 6, caution: true },
];

export const groupFilters = [
  { id: "todos", label: "Todos os 3", count: "2.140" },
  { id: "o1", label: "Parei de ser produtivo e minha vida melhorou", count: "1.180" },
  { id: "o4", label: "Why productivity advice makes you anxious", count: "640" },
  { id: "o6", label: "O lado sombrio do deep work", count: "320" },
];

// Pedidos do raio-x. signal = id do sinal (o primeiro é o mesmo pedido de "O que o público diz").
export const requests = [
  {
    id: "p1",
    signal: "c2",
    short: "sem largar o emprego",
    title: "Como fazer isso sem largar o emprego",
    meta: "96 comentários · nos 3 vídeos",
    used: "· usado em 2 candidatos",
    quotes: [
      "“Bonito pra quem manda no próprio horário. E quem tem chefe que manda áudio às 23h?”",
      "“Queria um passo a passo pra quem é CLT, não pra quem largou tudo.”",
    ],
  },
  {
    id: "p2",
    signal: "p2",
    short: "combinar com o chefe",
    title: "Um jeito de combinar isso com o chefe",
    meta: "54 comentários · em 2 vídeos",
    gap: "nenhum vídeo do grupo responde",
    quotes: [
      "“Minha dúvida é o que falar na reunião sem parecer que estou com preguiça.”",
      "“Alguém tem um modelo de mensagem pra combinar horário de resposta?”",
    ],
  },
  {
    id: "p3",
    signal: "p3",
    short: "primeiras semanas",
    title: "Como passar pelas primeiras semanas",
    meta: "38 comentários · em 2 vídeos",
    quotes: ["“Os primeiros dias desligado foram os piores. Eu olhava o celular de 10 em 10 minutos.”"],
  },
  {
    id: "p4",
    signal: "p4",
    short: "antes e depois",
    title: "Resultados com números, antes e depois",
    meta: "24 comentários · em 1 vídeo",
    quotes: ["“Melhorou como? Queria ver o antes e depois de verdade.”"],
  },
];

// Dobra de nicho (M9rE7).
export const otherNiches = [
  { id: "d1", title: "Why I quit hustle culture", meta: "Finanças pessoais · salvo", mult: 48 },
  { id: "d2", title: "Parei de treinar todo dia e fiquei mais forte", meta: "Fitness", mult: 31 },
  { id: "d3", title: "Why I stopped planning my trips", meta: "Viagem", mult: 26 },
  { id: "d4", title: "Cozinhei com 5 ingredientes por um mês", meta: "Culinária", mult: 19 },
  { id: "d5", title: "Larguei o carro e economizei R$ 1.400", meta: "Finanças pessoais", mult: 14 },
];

// short = rótulo na barra "Vão para os candidatos:".
export const adapted = [
  { id: "a1", title: "Por que eu larguei a cultura do sempre online", short: "…cultura do sempre online", tags: ["âncora: trabalho remoto", "dor: culpa offline"] },
  { id: "a2", title: "Por que eu larguei o status verde do Slack", short: "…o status verde do Slack", tags: ["âncora: trabalho remoto", "pedido: sem largar o emprego"] },
  { id: "a3", title: "Por que eu larguei a rotina das 5h da manhã", short: "…a rotina das 5h da manhã", tags: ["âncora: rotina matinal"] },
  { id: "a4", title: "Por que eu larguei a lista de tarefas (e passei a fazer mais)", short: "…a lista de tarefas", tags: ["âncora: listas de tarefas"] },
];

export const initialGoing = ["a1", "a4"];

export type Candidate = {
  id: string;
  title: string;
  tags: string[];
  /** Leitura do agente; os títulos que você escreve ou traz da dobra ainda não têm. */
  anchor?: string;
  bet?: string;
  notes: { tone: "ok" | "warn"; text: string }[];
};

export const candidates: Candidate[] = [
  {
    id: "t1",
    title: "Parei de responder o chefe às 22h e meu trabalho melhorou",
    tags: ["formato: Parei de X e Y melhorou", "dor: culpa offline"],
    anchor: "Trabalho remoto e produtividade: o que o seu público já assiste",
    bet: "Desconectar fora do horário: o elemento novo que gera o clique",
    notes: [
      { tone: "ok", text: "Usa o formato que mais performou no grupo (48×) com as variáveis do seu nicho." },
      { tone: "ok", text: "Responde à dor mais citada nos comentários: a culpa de ficar offline." },
      { tone: "warn", text: "“Chefe” pode afastar quem é autônomo. Alternativa: “responder mensagem às 22h”." },
    ],
  },
  {
    id: "t2",
    title: "Por que eu larguei a cultura do sempre online",
    tags: ["dobra: Finanças pessoais", "dor: culpa offline"],
    anchor: "Cultura do sempre online: tema que o nicho conhece",
    bet: "Trazer o arco de “largar o hustle” de Finanças pessoais",
    notes: [
      { tone: "ok", text: "Vem da dobra de um vídeo de 48× em outro nicho." },
      { tone: "warn", text: "“Por que eu larguei” promete história, mas não diz o que melhorou." },
    ],
  },
  {
    id: "t3",
    title: "Tentei ficar offline depois das 18h por 30 dias",
    tags: ["formato: Tentei X por tempo", "pedido: sem largar o emprego"],
    anchor: "Experimentos pessoais, que o grupo já validou (31×)",
    bet: "Prazo curto e possível para quem não pode largar o emprego",
    notes: [
      { tone: "ok", text: "Responde ao pedido mais comum: fazer isso sem largar o emprego." },
      { tone: "warn", text: "Exige 30 dias reais de experimento antes de gravar." },
    ],
  },
  {
    id: "t4",
    title: "Por que o status verde te deixa ansioso",
    tags: ["formato: Por que X te faz Y", "dor: culpa offline"],
    anchor: "Ansiedade no trabalho, território forte do canal",
    bet: "O status verde como causa, um objeto que todo mundo reconhece",
    notes: [
      { tone: "ok", text: "Nomeia um objeto concreto que aparece em 41 comentários." },
      { tone: "warn", text: "Sem experiência pessoal, fica mais perto de explicação do que de confissão." },
    ],
  },
];

/** Roteiro ou Apresentação não se escolhe aqui: é em "Antes de escrever" (usuário, 2026-12-30). */
export const videoTypes = [
  { id: "short", label: "Short", hint: "até 60 s · gancho e um ponto" },
  { id: "long", label: "Long-form", hint: "roteiro corrido · com duração" },
] as const;

export type VideoType = (typeof videoTypes)[number]["id"];

export const ficha = {
  rows: [
    { label: "Âncora", title: "Trabalho remoto e produtividade", body: "O que o seu público já assiste: home office, cobrança por resultado, esgotamento." },
    { label: "Aposta", title: "Desconectar fora do horário", body: "O elemento novo: parar de responder depois do expediente e render mais, não menos." },
    { label: "Tensão", title: "Dá para ser bom no trabalho sem estar sempre disponível?" },
    { label: "Movimento", title: "Confissão que contradiz", body: "Fazer menos (responder menos) gerou mais resultado." },
    {
      label: "Formato",
      title: "Parei de X e Y melhorou",
      body: "Fórmula do vídeo de 48× do grupo · Narração em primeira pessoa · Thumb: rosto + notificação riscada",
    },
  ],
  checks: [
    { ok: true, text: "Específica, não genérica" },
    { ok: true, text: "Eu assistiria de verdade" },
    { ok: true, text: "O valor é óbvio" },
    { ok: false, text: "É novo para este público" },
  ],
  checkNote: "O público já ouviu “desconecte-se” muitas vezes. Jogada sugerida: dar nome ao método.",
  after: "A regra das 22h: parei de responder o chefe e meu trabalho melhorou",
  ladder: ["Resultado cru", "Resultado com restrição", "Mecanismo com nome", "Corrida de mecanismos", "Colapso da promessa", "Nova promessa"],
  ladderNiche: 3,
  ladderIdea: 4,
  quotes: [
    { mult: 41, text: "“Meu chefe mede produtividade pela bolinha verde do Slack.”" },
    { mult: 33, text: "“Trabalho mais em casa do que no escritório, só que ninguém vê.”" },
  ],
};
