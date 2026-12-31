/* Dados de exemplo dos Ajustes, com os textos exatos do pen (iWPHj, Q7LGB, wlWwG, cTX4V, gRUP9, TveiI). */

export type Network = "youtube" | "tiktok" | "instagram" | "facebook";

export const networkName: Record<Network, string> = {
  youtube: "YouTube",
  tiktok: "TikTok",
  instagram: "Instagram",
  facebook: "Facebook",
};

/** SPEC §4.1: Long-form e Apresentação só no YouTube; nas outras redes, só Short. */
export function formatsOf(n: Network): string[] {
  return n === "youtube" ? ["Long-form", "Short", "Apresentação"] : ["Short"];
}

export type Profile = {
  id: string;
  name: string;
  network: Network;
  link: string;
  language: string;
  niche: string;
  audience: string;
  appearance: string;
  likes: string[];
  avoid: string;
  numbers: string;
  lastUse: string;
  /** Quando o perfil foi criado e quando foi usado por último (ms). */
  createdAt?: number;
  usedAt?: number;
};

export const profilesSeed: Profile[] = [
  {
    id: "mente-em-foco",
    name: "Mente em Foco",
    network: "youtube",
    link: "youtube.com/@mentemfoco",
    language: "Português (Brasil)",
    niche: "Produtividade e saúde mental no trabalho remoto",
    audience: "Profissionais de 25 a 40 anos em trabalho remoto ou híbrido, cansados de estar sempre disponíveis.",
    appearance: "Talking head",
    likes: ["economia", "bitcoin", "liberdade individual"],

    avoid: "",
    numbers: "34 projetos · 61 ideias · 3 temas",
    lastUse: "último uso: hoje",
  },
  {
    id: "mente-em-foco-cortes",
    name: "Mente em Foco · cortes",
    network: "tiktok",
    link: "tiktok.com/@mentemfoco",
    language: "Português (Brasil)",
    niche: "Produtividade e saúde mental no trabalho remoto",
    audience: "Profissionais de 25 a 40 anos em trabalho remoto ou híbrido, cansados de estar sempre disponíveis.",
    appearance: "Talking head",
    likes: ["economia", "bitcoin", "liberdade individual"],

    avoid: "",
    numbers: "12 projetos · 18 ideias",
    lastUse: "último uso: há 3 dias",
  },
  {
    id: "calm-work",
    name: "Calm Work",
    network: "youtube",
    link: "youtube.com/@calmwork",
    language: "Inglês (EUA)",
    niche: "Remote work and burnout recovery",
    audience: "",
    appearance: "Narração faceless",
    likes: [],

    avoid: "",
    numbers: "5 projetos · 22 ideias · 1 tema",
    lastUse: "último uso: há 2 semanas",
  },
];

export const appearances = ["Talking head", "Narração faceless", "UGC", "Influencer de IA", "Tela + voz"];

/** Idioma do canal, em ordem alfabética (os favoritos sobem no menu). Lista fechada (sem texto livre). */
export const languages = ([
  "Português (Brasil)", "Português (Portugal)", "Inglês (EUA)", "Inglês (Reino Unido)", "Espanhol (América Latina)", "Espanhol (Espanha)",
  "Alemão", "Árabe", "Bengali", "Búlgaro", "Catalão", "Chinês (simplificado)", "Chinês (tradicional)", "Coreano", "Croata", "Dinamarquês",
  "Eslovaco", "Esloveno", "Estoniano", "Filipino", "Finlandês", "Francês", "Francês (Canadá)", "Grego", "Hebraico", "Hindi", "Holandês",
  "Húngaro", "Indonésio", "Inglês (Austrália)", "Inglês (Índia)", "Italiano", "Japonês", "Letão", "Lituano", "Malaio", "Norueguês",
  "Persa", "Polonês", "Romeno", "Russo", "Sérvio", "Suaíli", "Sueco", "Tailandês", "Tâmil", "Tcheco", "Turco", "Ucraniano", "Urdu", "Vietnamita",
] as string[]).sort((a, b) => a.localeCompare(b, "pt-BR"));

/* ---------- Inteligência artificial ---------- */

export type ProviderId = "claude" | "antigravity" | "openrouter";

export const providerName: Record<ProviderId, string> = {
  claude: "Claude Code",
  antigravity: "Antigravity CLI",
  openrouter: "OpenRouter",
};

export const claudeModels = ["Claude Opus 5.5", "Claude Sonnet 5", "Claude Haiku 5"];

export type TaskId = "busca" | "escrita" | "revisores" | "design";

export const tasks: { id: TaskId; label: string }[] = [
  { id: "busca", label: "Busca de assuntos e pesquisa" },
  { id: "escrita", label: "Escrita do roteiro e do briefing" },
  { id: "revisores", label: "Revisores" },
  { id: "design", label: "Design da apresentação" },
];

/** "principal" segue a IA principal; o resto fixa um provedor. */
export type TaskChoice = "principal" | ProviderId;

export const tasksSeed: Record<TaskId, TaskChoice> = {
  busca: "principal",
  escrita: "principal",
  revisores: "principal",
  design: "principal",
};

/* ---------- Fontes de pesquisa ---------- */

export type Source = {
  id: string;
  name: string;
  purpose: string;
  /** Selo ao lado de "Para que serve" (fontes criadas pelo agente). */
  origin?: string;
  usage: string;
  /** Fração usada da cota (barra). */
  used?: number;
  /** Cota perto do fim (âmbar). */
  warn?: boolean;
  key: "embutido" | "cofre" | "sem chave" | "falta";
  on: boolean;
};

export const sourceGroups: { name: string; sources: Source[] }[] = [
  {
    name: "YOUTUBE · COLETA",
    sources: [
      { id: "yt-dlp", name: "yt-dlp", purpose: "outliers, comentários e transcrições", usage: "sem cota · atualizado há 2 dias", key: "embutido", on: true },
      { id: "youtube-api", name: "YouTube Data API", purpose: "busca oficial, mais estável", usage: "10 mil unidades por dia", key: "falta", on: false },
      { id: "monid", name: "Monid", purpose: "reserva da busca no YouTube e conversas do Reddit", usage: "pago por chamada", key: "falta", on: false },
      { id: "gemini", name: "Gemini", purpose: "reserva: ouve os vídeos do grupo", usage: "8 h de vídeo por dia", key: "falta", on: false },
    ],
  },
  {
    name: "BUSCA NA WEB",
    sources: [
      { id: "tavily", name: "Tavily", purpose: "busca feita para agentes", usage: "340 de 1.000 créditos", used: 71 / 210, key: "cofre", on: true },
      { id: "exa", name: "Exa", purpose: "busca pelo significado, páginas parecidas", usage: "US$ 3,20 de 10", used: 67 / 210, key: "cofre", on: true },
      { id: "firecrawl", name: "Firecrawl", purpose: "ler páginas e sites inteiros", usage: "120 de 1.000 créditos", used: 25 / 210, key: "cofre", on: true },
      { id: "serper", name: "Serper", purpose: "resultados do Google e notícias", usage: "2.310 de 2.500 · não renova", used: 194 / 210, warn: true, key: "cofre", on: true },
    ],
  },
  {
    name: "ACADÊMICAS",
    sources: [
      { id: "openalex", name: "OpenAlex", purpose: "estudos mais citados, acesso aberto", usage: "US$ 0,12 de 1 por dia", used: 25 / 210, key: "cofre", on: true },
      { id: "core", name: "CORE", purpose: "artigos abertos com o texto completo", usage: "sem cota", key: "falta", on: true },
      { id: "europepmc", name: "Europe PMC", purpose: "saúde, cérebro e comportamento", usage: "sem cota", key: "sem chave", on: true },
      { id: "crossref", name: "Crossref", purpose: "confere referências (checador de fatos)", usage: "sem cota", key: "sem chave", on: true },
      { id: "pubmed", name: "PubMed", purpose: "estudos médicos", usage: "3 por segundo sem chave", key: "sem chave", on: false },
    ],
  },
  {
    name: "NOTÍCIAS E DADOS",
    sources: [
      { id: "gdelt", name: "GDELT", purpose: "notícias de vários países", usage: "sem cota", key: "sem chave", on: true },
      { id: "worldbank", name: "World Bank", purpose: "indicadores e séries históricas", usage: "sem cota", key: "sem chave", on: false },
      { id: "owid", name: "Our World in Data", purpose: "dados de saúde, economia e sociedade", usage: "sem cota", key: "sem chave", on: true },
    ],
  },
  {
    name: "SUAS FONTES",
    sources: [
      { id: "ibge", name: "IBGE · SIDRA", purpose: "dados oficiais do Brasil", origin: "conector criado pelo agente", usage: "sem cota", key: "sem chave", on: true },
    ],
  },
];

export const serperNotice = "Serper: restam 190 consultas e elas não renovam. Quando acabarem, a triagem passa a usar Tavily e Exa.";

/* ---------- Atalhos ---------- */

/** Uma combinação é uma lista de teclas; um atalho pode ter várias combinações ("ou"). */
export type Combo = string[];

export type Shortcut = { id: string; label: string; combos: Combo[] };

export const shortcutGroups: { name: string; column: "left" | "right"; items: Shortcut[] }[] = [
  {
    name: "Geral",
    column: "left",
    items: [
      { id: "novo", label: "Novo projeto", combos: [["Ctrl", "N"]] },
      { id: "painel", label: "Mostrar ou esconder o painel", combos: [["Ctrl", "B"]] },
      { id: "etapas", label: "Ir para Briefing · Pesquisa · Roteiro", combos: [["Ctrl", "1–3"]] },
      { id: "ajustes", label: "Ajustes", combos: [["Ctrl", ","]] },
    ],
  },
  {
    name: "Editor de roteiro",
    column: "left",
    items: [
      { id: "comentar", label: "Comentar o trecho selecionado", combos: [["Ctrl", "M"]] },
      { id: "aceitar", label: "Aceitar a sugestão", combos: [["Ctrl", "Enter"]] },
      { id: "rejeitar", label: "Rejeitar a sugestão", combos: [["Ctrl", "Del"]] },
      { id: "desfazer", label: "Desfazer · Refazer", combos: [["Ctrl", "Z"], ["Ctrl", "Y"]] },
    ],
  },
  {
    name: "Apresentação",
    column: "right",
    items: [
      { id: "avancar", label: "Avançar etapa ou passo da cena", combos: [["→"]] },
      { id: "voltar", label: "Voltar etapa ou passo da cena", combos: [["←"]] },
      { id: "capitulo", label: "Próximo · anterior capítulo", combos: [["↓"], ["↑"]] },
      { id: "apresentar", label: "Apresentar", combos: [["F5"]] },
      { id: "sair", label: "Sair da apresentação", combos: [["Esc"]] },
    ],
  },
  {
    name: "Canvas",
    column: "right",
    items: [
      { id: "selecionar", label: "Selecionar", combos: [["V"]] },
      { id: "texto", label: "Texto · Forma · Nota", combos: [["T"], ["R"], ["N"]] },
      { id: "conector", label: "Conector · Desenho · Borracha", combos: [["C"], ["P"], ["E"]] },
      { id: "biblioteca", label: "Biblioteca", combos: [["L"]] },
      { id: "enquadrar", label: "Enquadrar tudo", combos: [["Shift", "1"]] },
    ],
  },
];

/** Estado de exemplo do pen: "Avançar" já foi alterado (→ ou Espaço). */
export const shortcutOverridesSeed: Record<string, Combo[]> = {
  avancar: [["→"], ["Espaço"]],
};
