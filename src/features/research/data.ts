/** Dados de exemplo da etapa Pesquisa, com os textos exatos do pen (lIIVs, OGc0X, D6RcA e as escuras). */

export type Level = "nenhuma" | "leve" | "profunda";

/** "O que a pesquisa vai procurar, ponto a ponto" (Busca / X). */
export const searches = [
  { id: "a1", type: "Argumento 1", question: "Quanto a jornada cresceu no remoto e se o resultado acompanhou", reason: "sustenta o argumento" },
  { id: "a2", type: "Argumento 2", question: "Quantas mensagens noturnas eram mesmo urgentes", reason: "dá o número" },
  { id: "op", type: "Oportunidade", question: "O que a lei brasileira diz sobre desconexão e casos daqui", reason: "o espaço do vídeo" },
  { id: "ct", type: "Contraponto", question: "Quem rende mais em casa e por quê", reason: "evita um lado só" },
];

/** Pedidos do criador (linhas "Você"). */
export type Request = { id: string; text: string; link: boolean };

export const seedRequests: Request[] = [
  { id: "r1", text: "Casos de empresas brasileiras que limitaram mensagens fora do horário", link: false },
  { id: "r2", text: "valor.globo.com/…/direito-a-desconexao", link: true },
];

/** "Fontes previstas" (Fonte / X). */
export const plannedSources = [
  { id: "openalex", name: "OpenAlex", purpose: "estudos sobre jornada remota", lang: "EN", quota: "6 de 100 mil/dia" },
  { id: "ibge", name: "IBGE / SIDRA", purpose: "dados de teletrabalho no Brasil", lang: "PT", quota: "2 · sem limite" },
  { id: "gdelt", name: "GDELT", purpose: "notícias de casos recentes", lang: "PT · EN", quota: "3 de 250/dia" },
  { id: "wiki", name: "Wikipedia", purpose: "contexto e termos", lang: "PT", quota: "2 · sem limite" },
  { id: "grupo", name: "Comentários do grupo", purpose: "falas reais para citar", lang: "PT", quota: "local · sem cota" },
];

/** "O que a triagem leu". */
export const triageRead = [
  { label: "Briefing", value: "6 seções · 3 argumentos · 1 oportunidade" },
  { label: "Opinião", value: "“O problema não é a casa, é o status verde.”" },
  { label: "Experiências", value: "2 relatos seus" },
  { label: "Modo de escrita", value: "Falado, para voz de IA" },
];

/* ---------- Fontes ---------- */

/** falhou = a fonte não respondeu (Tentar de novo); cota = cota esgotada ou chave recusada (Ver em Ajustes). */
export type CallStatus = "ok" | "buscando" | "fila" | "falhou" | "cota";

export type Doc = { title: string; meta: string; use: string; kept: boolean };

export type Call = { source: string; brought: string; lang: string; count: string; status: CallStatus; docs?: Doc[]; sourceId?: string; reason?: string };

export type CallGroup = { id: string; point: string; search: string; mine?: boolean; calls: Call[]; pointId?: string; query?: string };

export const callGroups: CallGroup[] = [
  {
    id: "a1",
    point: "Argumento 1",
    search: "jornada no remoto e resultado",
    calls: [
      {
        source: "OpenAlex",
        brought: "estudos sobre duração da jornada no remoto",
        lang: "EN",
        count: "12 · 3 úteis",
        status: "ok",
        docs: [
          { title: "Collaborating during coronavirus: the impact of COVID-19 on the nature of work", meta: "NBER · 2020", use: "vai para os achados", kept: true },
          { title: "Remote work and the working day: evidence from 3.1 million workers", meta: "2021", use: "vai para os achados", kept: true },
          { title: "Survey of 214 developers on after-hours messaging", meta: "2023", use: "descartado: amostra pequena", kept: false },
        ],
      },
    ],
  },
  {
    id: "a2",
    point: "Argumento 2",
    search: "mensagens noturnas urgentes",
    calls: [
      { source: "OpenAlex", brought: "volume de mensagens fora do horário", lang: "EN", count: "5 · 1 útil", status: "ok" },
      { source: "GDELT", brought: "notícias sobre e-mail fora do expediente", lang: "PT · EN", count: "buscando", status: "buscando" },
    ],
  },
  {
    id: "op",
    point: "Oportunidade",
    search: "lei e casos no Brasil",
    calls: [
      { source: "IBGE / SIDRA", brought: "PNAD 2022: teletrabalho por setor e renda", lang: "PT", count: "2 tabelas", status: "ok" },
      { source: "Wikipedia", brought: "direito à desconexão no Brasil", lang: "PT", count: "1 artigo", status: "ok" },
    ],
  },
  {
    id: "mine",
    point: "Seus pedidos",
    search: "o que você pediu na triagem",
    mine: true,
    calls: [
      { source: "Seu link", brought: "valor.globo.com/…/direito-a-desconexao", lang: "PT", count: "4 trechos", status: "ok" },
      { source: "GDELT", brought: "casos de empresas brasileiras que limitaram mensagens", lang: "PT", count: "buscando", status: "buscando" },
    ],
  },
  {
    id: "ct",
    point: "Contraponto",
    search: "quem rende mais em casa",
    calls: [{ source: "OpenAlex", brought: "Bloom et al. e estudos de produtividade em casa", lang: "EN", count: "na fila", status: "fila" }],
  },
];

/** "O que já apareceu". */
export const liveFindings = [
  { text: "A jornada média ficou 48,5 min mais longa nas primeiras semanas de remoto.", source: "Argumento 1 · NBER, 2020" },
  { text: "9,5 milhões de brasileiros trabalhavam de casa em 2022.", source: "Oportunidade · IBGE, PNAD" },
  { text: "A lei brasileira ainda não tem um direito à desconexão explícito; há projetos em tramitação.", source: "Seu link · Valor" },
  { text: "“Recebo mensagem às 23h e é sempre coisa que podia esperar.” (41 curtidas)", source: "Argumento 2 · comentários do grupo" },
];

/* ---------- Achados ---------- */

export type FindingState = "manter" | "destacar" | "decidir" | "descartar";

export type Finding = { id: string; point: string; text: string; sources: string; state: FindingState };

export type Point = { id: string; label: string; filter: string; sentence: string; empty?: string };

export const points: Point[] = [
  { id: "a1", label: "ARGUMENTO 1", filter: "Argumento 1", sentence: "Disponibilidade não mede produtividade." },
  { id: "a2", label: "ARGUMENTO 2", filter: "Argumento 2", sentence: "Quase toda urgência depois das 22h pode esperar." },
  {
    id: "a3",
    label: "ARGUMENTO 3",
    filter: "Argumento 3",
    sentence: "Pôr limite costuma aumentar o respeito.",
    empty: "Nenhum estudo encontrado. O ponto segue apoiado na sua experiência (3 meses sem notificação depois das 19h).",
  },
  { id: "op", label: "OPORTUNIDADE", filter: "Oportunidade", sentence: "Ninguém do grupo falou do Brasil nem de como começar." },
  { id: "ct", label: "CONTRAPONTO", filter: "Contraponto", sentence: "Quem rende mais em casa." },
];

export const seedFindings: Finding[] = [
  { id: "f1", point: "a1", text: "Nas primeiras semanas de remoto, a jornada média ficou 48,5 min mais longa.", sources: "1", state: "destacar" },
  { id: "f2", point: "a1", text: "Em 3,1 milhões de trabalhadores, mais reuniões e e-mails sem ganho de entrega medido.", sources: "3", state: "manter" },
  { id: "f3", point: "a2", text: "Mensagens fora do horário cresceram 8,2% no primeiro ano de remoto.", sources: "3", state: "manter" },
  { id: "f4", point: "a2", text: "“Recebo mensagem às 23h e é sempre coisa que podia esperar.” (41 curtidas)", sources: "6", state: "manter" },
  { id: "f5", point: "op", text: "9,5 milhões de brasileiros trabalhavam de casa em 2022.", sources: "2", state: "destacar" },
  { id: "f6", point: "op", text: "A lei brasileira ainda não tem direito à desconexão explícito; há projetos em tramitação.", sources: "4", state: "manter" },
  { id: "f7", point: "ct", text: "Em um call center, trabalhar de casa aumentou a produtividade em 13%.", sources: "5", state: "decidir" },
  { id: "f8", point: "ct", text: "Pesquisa com 16 funcionários sobre home office na pandemia.", sources: "—", state: "descartar" },
];

/** "Fontes citadas". */
export const citedSources = [
  { n: "1", title: "Collaborating during coronavirus", meta: "NBER · 2020 · EN" },
  { n: "2", title: "PNAD Contínua: teletrabalho", meta: "IBGE · 2022 · PT" },
  { n: "3", title: "Remote work and the working day", meta: "2021 · EN" },
  { n: "4", title: "Direito à desconexão no Brasil", meta: "seu link · Valor · PT" },
  { n: "5", title: "Does working from home work?", meta: "Bloom et al. · 2015 · EN" },
  { n: "6", title: "Comentários do grupo", meta: "3 vídeos · PT" },
];
