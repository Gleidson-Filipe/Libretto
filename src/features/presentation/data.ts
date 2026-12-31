/* Dados de exemplo da janela de apresentação, com os textos exatos do pen. */

/** O título aparece cortado na barra, como no pen. */
export const projectTitle = "Parei de responder o chefe às 22h…";

export type Chapter = { n: number; title: string; steps: number };

/** Capítulos do Guia de exemplo (faixa do modo Apresentar, jvfDN). Etapas: número de selos no canvas de cada capítulo. */
export const chapters: Chapter[] = [
  { n: 1, title: "A confissão", steps: 4 },
  { n: 2, title: "Disponível o tempo todo", steps: 5 },
  { n: 3, title: "A urgência que podia esperar", steps: 4 },
  { n: 4, title: "E no Brasil?", steps: 4 },
  { n: 5, title: "Por onde começar", steps: 4 },
];

export type ToolId =
  | "selecionar" | "mao" | "texto" | "forma" | "nota" | "conector" | "caneta" | "borracha"
  | "imagem" | "video" | "icone" | "template" | "cena" | "comentario";

/** Trilho de ferramentas (E6n59U): grupos separados por divisor. Os nomes viram a dica de cada ícone. */
export const toolGroups: { id: ToolId; icon: string; label: string }[][] = [
  [
    { id: "selecionar", icon: "mouse-pointer-2", label: "Selecionar" },
    { id: "mao", icon: "hand", label: "Mão (arrastar o canvas)" },
  ],
  [
    { id: "texto", icon: "type", label: "Texto" },
    { id: "forma", icon: "square", label: "Forma" },
    { id: "nota", icon: "sticky-note", label: "Nota" },
    { id: "conector", icon: "spline", label: "Conector" },
    { id: "caneta", icon: "pen-tool", label: "Caneta" },
  ],
  [
    { id: "imagem", icon: "image", label: "Imagem" },
    { id: "video", icon: "film", label: "Vídeo" },
    { id: "icone", icon: "smile-plus", label: "Ícone" },
    { id: "template", icon: "layout-template", label: "Template" },
  ],
  [
    { id: "cena", icon: "clapperboard", label: "Cena animada" },
    { id: "comentario", icon: "message-square-plus", label: "Comentário" },
  ],
];

/** Biblioteca (xRlIO › dCAtI). */
export const libraryTabs = ["Ícones", "Templates", "Mockups"] as const;
export type LibraryTab = (typeof libraryTabs)[number];

export const templates: { id: string; icon: string; title: string }[] = [
  { id: "fluxo", icon: "workflow", title: "Fluxo com seções" },
  { id: "linha", icon: "history", title: "Linha do tempo" },
  { id: "antes", icon: "columns-2", title: "Antes × depois" },
  { id: "comparacao", icon: "scale", title: "Comparação" },
  { id: "mapa", icon: "share-2", title: "Mapa de nós" },
  { id: "numero", icon: "hash", title: "Número gigante" },
  { id: "mockups", icon: "app-window", title: "Mockups de tela" },
];

/** Estilo da apresentação (xRlIO › j9LJB). */
export type StyleId = "noite" | "grafite" | "papel" | "concreto";
export const styles: { id: StyleId; name: string; note: string; bg: string; card: string; accent: string }[] = [
  { id: "noite", name: "Noite + verde", note: "esta apresentação", bg: "#191B20", card: "#22252B", accent: "#2FBF71" },
  { id: "grafite", name: "Grafite + laranja", note: "usado nos últimos 3", bg: "#2A2E2C", card: "#ECEBE7", accent: "#E8572B" },
  { id: "papel", name: "Papel + tinta", note: "nunca usado", bg: "#EEEAE0", card: "#FFFFFF", accent: "#1F3A93" },
  { id: "concreto", name: "Concreto + azul", note: "nunca usado", bg: "#C9CCCF", card: "#F4F5F6", accent: "#2453FF" },
];

export const savedThemes = [
  { name: "Grafite tátil", bg: "#2A2E2C", accent: "#E8572B" },
  { name: "Pôr do sol", bg: "#0B0A09", accent: "#E0620F" },
  { name: "Laboratório", bg: "#C9CCCF", accent: "#2453FF" },
];

/** Fundo (yG2mm › o4nWT). */
export type BackgroundId = "padrao" | "granulado" | "faixas" | "persianas" | "brilho" | "ascii" | "mosaico" | "aurora" | "ondas" | "relevo" | "estrelas" | "bolhas" | "video";
export const backgrounds: { id: BackgroundId; label: string; animated: boolean }[] = [
  { id: "padrao", label: "Padrão do estilo", animated: false },
  { id: "granulado", label: "Granulado", animated: true },
  { id: "faixas", label: "Faixas de luz", animated: true },
  { id: "persianas", label: "Persianas", animated: true },
  { id: "brilho", label: "Brilho", animated: true },
  { id: "ascii", label: "ASCII", animated: true },
  { id: "mosaico", label: "Mosaico", animated: true },
  { id: "aurora", label: "Aurora", animated: true },
  { id: "ondas", label: "Ondas", animated: true },
  { id: "relevo", label: "Mapa de relevo", animated: true },
  { id: "estrelas", label: "Estrelas", animated: true },
  { id: "bolhas", label: "Bolhas", animated: true },
  { id: "video", label: "Vídeo importado", animated: true },
];
export const backgroundTabs = ["Biblioteca", "Importar", "Pedir ao designer"] as const;
export const applyOptions = ["Tudo", "Este capítulo", "Da etapa 2"] as const;
export const motionOptions = ["Parado", "Lento", "Segue as etapas"] as const;

export const asciiLines = [
  "@#%*+=-:. .:-=+*%#@#%*",
  "%*+=-:.  .:-=+*%#@@#%*+",
  "=-:.  .:-=+*%#@#%*+=-:.",
  ":.  .:-=+*%#@#%*+=-:. .",
  "  .:-=+*%#@#%*+=-:.  .:",
];

/** Faixas do Granulado laranja no canvas (x, largura, alfa do meio do degradê). */
export const grainStripes: [number, number, string][] = [
  [1403, 27, "00"], [1360, 44, "22"], [1334, 31, "10"], [1291, 48, "2A"], [1248, 35, "18"],
  [1205, 22, "00"], [1162, 39, "22"], [1136, 26, "10"], [1093, 43, "2A"], [1050, 30, "18"],
  [1007, 47, "00"], [964, 34, "22"], [921, 51, "10"], [895, 38, "2A"], [852, 25, "18"],
  [809, 42, "00"], [766, 29, "22"], [723, 46, "10"], [680, 33, "2A"], [654, 50, "18"],
  [611, 37, "00"], [568, 24, "22"], [525, 41, "10"], [482, 28, "2A"], [456, 45, "18"],
  [413, 32, "00"], [370, 49, "22"], [327, 36, "10"], [284, 23, "2A"], [241, 40, "18"],
  [215, 27, "00"], [172, 44, "22"], [129, 31, "10"], [86, 48, "2A"], [43, 35, "18"], [0, 22, "00"],
];

/** Mosaico: as linhas alternam duas sequências de seis cores. */
export const mosaicRows = [
  ["#4F5D3A", "#8C8A5A", "#C9B86A", "#3A4A2E", "#B7A65A", "#6E7448"],
  ["#3A4A2E", "#B7A65A", "#6E7448", "#4F5D3A", "#8C8A5A", "#C9B86A"],
];

/** Passos de Capítulo 5 (yG2mm). */
export const cap5Steps = [
  { title: "Escolha um horário", sub: "e diga em voz alta" },
  { title: "Avise a equipe", sub: "uma mensagem, uma vez" },
  { title: "Cumpra por duas semanas", sub: "e veja quem reclama" },
];

/** Cena animada "Porta de entrada" (U1Z5AK). */
export const sceneSteps = ["Fechada", "Maçaneta gira", "Porta abre", "Atravessa", "Revela: palavra"];
export const sceneChips = [
  { icon: "timer", label: "0,6 s por passo" },
  { icon: "spline", label: "suave" },
  { icon: "sparkle", label: "depois: palavra “Um horário.”" },
  { icon: "link", label: "ligada à fala “porta de entrada”" },
];
export const afterDoor = [
  { id: "palavra", icon: "type", label: "Palavra" },
  { id: "imagem", icon: "image", label: "Imagem" },
  { id: "video", icon: "film", label: "Vídeo" },
  { id: "proximo", icon: "arrow-right", label: "Próximo nó" },
] as const;

/** Designer (U1Z5AK › wshPF). */
export const designer = {
  context: "Tópico 5 · “…a porta de entrada pra mudar é um horário.”",
  you: "Nessa fala, cria uma porta que abre quando eu aperto → e a câmera atravessa ela. Com ← volta.",
  reply:
    "Fiz a cena com 5 passos. Cada → avança um e cada ← desfaz o último. Depois de atravessar, aparece a palavra “Um horário.” e o próximo → leva ao fechamento.",
  suggestions: [
    { icon: "bell-ring", label: "Celular vibrando na mesa (cap. 1)" },
    { icon: "clock-arrow-up", label: "Relógio girando até 23h07 (cap. 2)" },
    { icon: "calendar-x-2", label: "Calendário caindo, fim de semana (cap. 3)" },
  ],
};

export const images = {
  foto: "https://images.unsplash.com/photo-1611049972598-85c047dbd167?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
  quarto: "https://images.unsplash.com/photo-1603481618010-21dd9adb7d1d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
  reportagem: "https://images.unsplash.com/photo-1649642685107-87a83349858b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
};
