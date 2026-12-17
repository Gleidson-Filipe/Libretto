// Dados de exemplo das telas de apoio do Descobrir: textos exatos do LibrettoDesign.pen
// (Mapa do nicho n5imW/GYads, Mapa do nicho — formatos mUPve/ukMxR, Ideias salvas SsRKm/A8OBgI).

const img = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=240&q=70`;

export const mapHead = {
  title: "Mapa do nicho",
  anchors: "O que o nicho assiste: âncoras com espaço para você e apostas que estão funcionando.",
  formats: "Os formatos do nicho: estrutura, fórmula do título e padrão da thumbnail, com a situação de cada um.",
};

export const mapSummary = {
  anchors: "8 grupos de âncoras a partir de 214 vídeos de 38 canais · coleta de hoje, 14:20",
  formats: "7 formatos a partir de 214 vídeos de 38 canais · formato = estrutura + fórmula do título + padrão da thumbnail",
};

export type Anchor = {
  id: string;
  name: string;
  opportunity?: boolean;
  ingredient: string;
  videos: string;
  channels: string;
  outliers: string;
  outlierCount: number;
  median: string;
  lift: string;
  gap: boolean;
  detail?: string;
};

export const anchors: Anchor[] = [
  {
    id: "a1", name: "Produtividade que adoece", opportunity: true, ingredient: "Tópico", videos: "18", channels: "11",
    outliers: "12 de 18", outlierCount: 12, median: "22×", lift: "2,4", gap: true,
    detail: "Pessoas que sentem culpa por descansar e desconfiam da cultura da produtividade. Seu canal não usou nos últimos 15 vídeos longos.",
  },
  { id: "a2", name: "Largar a correria", ingredient: "Zeitgeist", videos: "14", channels: "9", outliers: "8 de 14", outlierCount: 8, median: "17×", lift: "1,9", gap: true },
  { id: "a3", name: "Vida simples", ingredient: "Zeitgeist", videos: "9", channels: "6", outliers: "5 de 9", outlierCount: 5, median: "14×", lift: "1,6", gap: true },
  { id: "a4", name: "Dopamina e foco", ingredient: "Mecanismo", videos: "21", channels: "13", outliers: "9 de 21", outlierCount: 9, median: "13×", lift: "1,5", gap: true },
  { id: "a5", name: "Rotina matinal", ingredient: "Mecanismo", videos: "24", channels: "15", outliers: "9 de 24", outlierCount: 9, median: "11×", lift: "1,3", gap: false },
  { id: "a6", name: "Disciplina sem motivação", ingredient: "Promessa", videos: "16", channels: "10", outliers: "7 de 16", outlierCount: 7, median: "9×", lift: "1,2", gap: false },
  { id: "a7", name: "Trabalho remoto", ingredient: "Tópico", videos: "12", channels: "8", outliers: "5 de 12", outlierCount: 5, median: "8×", lift: "1,1", gap: true },
  { id: "a8", name: "Hábitos de 1%", ingredient: "Mecanismo", videos: "19", channels: "14", outliers: "4 de 19", outlierCount: 4, median: "6×", lift: "0,8", gap: false },
];

/** Aba "Apostas" (não desenhada no pen): mesma tabela das âncoras, com o elemento novo de cada vídeo. */
export const betsSummary = "6 apostas que já deram certo no nicho, a partir de 214 vídeos de 38 canais · coleta de hoje, 14:20";

export const bets: Anchor[] = [
  {
    id: "b1", name: "Fazer menos e render mais", opportunity: true, ingredient: "Contradição", videos: "11", channels: "8",
    outliers: "7 de 11", outlierCount: 7, median: "19×", lift: "2,1", gap: true,
    detail: "Vídeos em que a pessoa corta uma obrigação e conta o que melhorou. O público comenta que quer tentar e pergunta como convencer o chefe.",
  },
  { id: "b2", name: "Experimento de 30 dias", ingredient: "Formato", videos: "15", channels: "11", outliers: "8 de 15", outlierCount: 8, median: "16×", lift: "1,8", gap: true },
  { id: "b3", name: "Regra com horário", ingredient: "Mecanismo", videos: "7", channels: "5", outliers: "4 de 7", outlierCount: 4, median: "15×", lift: "1,7", gap: true },
  { id: "b4", name: "Confissão de chefe", ingredient: "Personagem", videos: "6", channels: "5", outliers: "3 de 6", outlierCount: 3, median: "12×", lift: "1,4", gap: true },
  { id: "b5", name: "Dados de pesquisa no título", ingredient: "Prova", videos: "13", channels: "9", outliers: "5 de 13", outlierCount: 5, median: "9×", lift: "1,1", gap: false },
  { id: "b6", name: "Antes e depois da rotina", ingredient: "Formato", videos: "18", channels: "14", outliers: "4 de 18", outlierCount: 4, median: "6×", lift: "0,8", gap: false },
];

export type Trend = "alta" | "estavel" | "saturando";

export type FormatRow = {
  id: string;
  /** ids dos vídeos deste formato (só com dados reais). */
  ids?: string[];
  thumb: string;
  name: string;
  structure: string;
  formula: string;
  videos: string;
  channels: string;
  median: string;
  trend: Trend;
  detail?: string;
};

export const formats: FormatRow[] = [
  {
    id: "f1", thumb: img("1775480393107-666e3cd44ab8"), name: "Lista atribuída a um pensador",
    structure: "Narração sobre imagens · thumb com retrato do pensador",
    formula: "Se você [situação], provavelmente tem estas [nº] [qualidades raras] ([pensador])",
    videos: "11", channels: "8", median: "24×", trend: "alta",
    detail: "Funciona com ideias atemporais. A thumb com retrato e a lista numerada fazem o clique; o narrador quase não aparece.",
  },
  {
    id: "f2", thumb: img("1548745908-0e8972929e42"), name: "Ciência explica",
    structure: "Aula com quadro ou animação · thumb com palavra-chave em destaque",
    formula: "O que acontece com seu [parte do corpo/mente] quando você [hábito comum]",
    videos: "14", channels: "10", median: "17×", trend: "alta",
  },
  {
    id: "f3", thumb: img("1484480974693-6ca0a78fb36b"), name: "Relato em primeira pessoa",
    structure: "Talking head ou avatar · thumb com rosto e idade",
    formula: "[idade] anos e eu [confissão comum]",
    videos: "9", channels: "7", median: "15×", trend: "estavel",
  },
  {
    id: "f4", thumb: img("1603546519559-f66553551049"), name: "Mito ou verdade",
    structure: "Explicação com estudos · thumb com pergunta e selo",
    formula: "[crença popular]? O que a ciência diz",
    videos: "8", channels: "6", median: "12×", trend: "estavel",
  },
  {
    id: "f5", thumb: img("1589563040370-9af3d416888b"), name: "Autoridade responde",
    structure: "Especialista em fundo neutro · thumb com jaleco ou título",
    formula: "Devo [dúvida em primeira pessoa]? [autoridade] responde",
    videos: "7", channels: "5", median: "9×", trend: "estavel",
  },
  {
    id: "f6", thumb: img("1584317400549-71b5f212b4d9"), name: "Experimento de 30 dias",
    structure: "Vlog com contagem de dias · thumb antes e depois",
    formula: "Fiz [hábito] por 30 dias e [resultado]",
    videos: "21", channels: "16", median: "6×", trend: "saturando",
  },
  {
    id: "f7", thumb: img("1685186113811-a641a6505f16"), name: "Rotina de alguém de sucesso",
    structure: "Vlog dia a dia · thumb com horário",
    formula: "Copiei a rotina de [pessoa famosa] por uma semana",
    videos: "17", channels: "13", median: "5×", trend: "saturando",
  },
];

export const trendLabel: Record<Trend, string> = { alta: "em alta", estavel: "estável", saturando: "saturando" };

/** Verificação: passou, pede revisão ou não verificada. */
export type Check = "ok" | "rev" | "none";
export type Origin = "dobra" | "mapa" | "raiox" | "candidato";

export type SavedIdea = {
  id: string;
  refs: { thumb: string; mult: string }[];
  title: string;
  anchor: string;
  bet: string;
  origin: Origin;
  originText: string;
  checks: Check[];
  situation: "Salva" | "Em projeto";
  /** No pen, algumas situações "Salva" estão em text-1/500. */
  strong?: boolean;
  note?: string;
};

const r = (thumb: string, mult: string) => ({ thumb: img(thumb), mult });

export const savedIdeas: SavedIdea[] = [
  {
    id: "s1",
    refs: [r("1775480393107-666e3cd44ab8", "31×"), r("1548745908-0e8972929e42", "48×"), r("1484480974693-6ca0a78fb36b", "22×")],
    title: "O trabalho remoto não te libertou. Te deixou sempre online.",
    anchor: "Trabalho remoto", bet: "A vigilância invisível",
    origin: "dobra", originText: "dobra de nicho · Why I quit hustle culture",
    checks: ["ok", "ok", "ok", "rev"], situation: "Salva",
    note: "1 verificação pede revisão: é novo para este público.",
  },
  {
    id: "s2",
    refs: [r("1603546519559-f66553551049", "17×"), r("1589563040370-9af3d416888b", "22×"), r("1584317400549-71b5f212b4d9", "9×")],
    title: "Parei de usar lista de tarefas por 30 dias",
    anchor: "Listas de tarefas", bet: "Experimento de 30 dias",
    origin: "mapa", originText: "mapa do nicho: Produtividade que adoece",
    checks: ["ok", "ok", "ok", "ok"], situation: "Salva",
  },
  {
    id: "s3",
    refs: [r("1685186113811-a641a6505f16", "12×"), r("1775480393107-666e3cd44ab8", "41×"), r("1548745908-0e8972929e42", "14×")],
    title: "Ninguém fala do custo de acordar às 5h",
    anchor: "Rotina matinal", bet: "O lado que ninguém mostra",
    origin: "raiox", originText: "raio-x, 41 comentários",
    checks: ["ok", "ok", "rev", "ok"], situation: "Salva", strong: true,
  },
  {
    id: "s4",
    refs: [r("1484480974693-6ca0a78fb36b", "9×"), r("1603546519559-f66553551049", "26×"), r("1589563040370-9af3d416888b", "31×")],
    title: "Disciplina é chata. É por isso que funciona.",
    anchor: "Disciplina", bet: "Contrário ao senso comum",
    origin: "candidato", originText: "candidato não usado · Parei de responder o chefe…",
    checks: ["ok", "rev", "ok", "ok"], situation: "Salva", strong: true,
  },
  {
    id: "s5",
    refs: [r("1548745908-0e8972929e42", "13×"), r("1484480974693-6ca0a78fb36b", "13×"), r("1603546519559-f66553551049", "7×")],
    title: "Detox de dopamina: testei e medi por 2 semanas",
    anchor: "Dopamina e foco", bet: "Teste com medição",
    origin: "mapa", originText: "mapa do nicho: Dopamina e foco",
    checks: ["ok", "ok", "ok", "none"], situation: "Salva", strong: true,
  },
  {
    id: "s6",
    refs: [r("1589563040370-9af3d416888b", "14×"), r("1584317400549-71b5f212b4d9", "17×"), r("1685186113811-a641a6505f16", "22×")],
    title: "Descanso como estratégia",
    anchor: "Largar a correria", bet: "Descanso como ferramenta",
    origin: "mapa", originText: "mapa do nicho: Largar a correria",
    checks: ["ok", "ok", "ok", "ok"], situation: "Em projeto",
  },
];

export const ideaCounts = { todas: 23, salvas: 20, projeto: 3 };
