/** Textos de exemplo do pen: "Projeto / Briefing" (N7ZVQK) e "— escuro" (JXBPm). */

export const header = {
  title: "Briefing",
  detail: "Prévia do conteúdo, feita com o grupo e os comentários. Nada é copiado: aqui se acha a oportunidade.",
  next: "Seguir para a Pesquisa",
};

export const panel = {
  meta: "duração no Roteiro",
  situation: "Em andamento",
  stepsHead: "Até aqui",
  briefingDetail: "revisando",
  researchDetail: "aguardando o briefing",
  scriptDetail: "aguardando a pesquisa",
};

export type SectionId = "ideia" | "problema" | "assuntos" | "argumentos" | "mensagem" | "oportunidade";

export const labels: Record<SectionId, string> = {
  ideia: "Ideia central",
  problema: "Problema",
  assuntos: "Assuntos",
  argumentos: "Argumentos",
  mensagem: "Mensagem final",
  oportunidade: "Oportunidade",
};

export const ideia = {
  synth: "Ficar offline depois do expediente melhora o trabalho em vez de atrapalhar.",
  text: "O vídeo conta a experiência de parar de responder mensagens às 22h e mostra o que mudou: mais foco durante o dia, menos retrabalho e nenhuma bronca do chefe. O título promete uma confissão, e o roteiro precisa entregar o antes e o depois com detalhes reais.",
};

export const problema = {
  main: "Muita gente que trabalha de casa sente culpa quando fica offline, mesmo sem ninguém ter pedido resposta. O status verde virou prova de esforço, e a pessoa responde no jantar, no fim de semana e de madrugada.",
  data: "Nos comentários do grupo, essa culpa aparece 164 vezes, quase sempre com a mesma frase: “parece que estou devendo”.",
};

export const assuntos: { name: string; text: string }[] = [
  { name: "Status verde", text: "como um indicador de presença virou medida de dedicação" },
  { name: "Urgência falsa", text: "quantas mensagens “urgentes” podiam esperar até de manhã" },
  { name: "Culpa de ficar offline", text: "de onde ela vem e por que pesa mais no remoto" },
  { name: "E no Brasil?", text: "o que a lei diz e como as empresas daqui lidam com isso" },
];

export const argumentos: { title: string; text: string }[] = [
  {
    title: "Disponibilidade não mede produtividade.",
    text: "Estar online o dia todo só prova presença. O que conta na avaliação é a entrega, e as jornadas mais longas do remoto não vieram acompanhadas de mais resultado (a pesquisa vai buscar os números).",
  },
  {
    title: "Quase toda urgência depois das 22h pode esperar.",
    text: "A maioria das mensagens noturnas seria resolvida do mesmo jeito na manhã seguinte. Responder na hora ensina a equipe a esperar resposta imediata sempre.",
  },
  {
    title: "Pôr limite costuma aumentar o respeito.",
    text: "Quem avisa o horário e cumpre fica previsível, e previsibilidade passa confiança. Nos comentários, quem tentou relata mais reações neutras do que broncas.",
  },
];

/** "Sua visão" anexada a um ponto: no pen, depois do argumento 2. */
export type Note = { id: number; text: string; after?: number };

export const initialNotes: Record<SectionId, Note[]> = {
  ideia: [],
  problema: [],
  assuntos: [],
  argumentos: [{ id: 1, after: 1, text: "Perdi um fim de semana inteiro por um ‘urgente’ que esperou até segunda. Ninguém nem lembrou na reunião." }],
  mensagem: [],
  oportunidade: [],
};

export const mensagem = {
  marked: "Desligar não é preguiça. É estratégia.",
  detectorTitle: "Padrão de IA: “não é X, é Y”",
  suggestion: "Quem desliga às 19h chega no dia seguinte com a cabeça no lugar.",
  text: "Quem assiste sai com um primeiro passo simples: escolher um horário, avisar a equipe e cumprir por duas semanas.",
};

export const oportunidade =
  "Nenhum vídeo do grupo fala do Brasil nem mostra como começar. 88 comentários perguntam “e no Brasil?” e 212 pedem um jeito de fazer isso sem largar o emprego. Esse é o espaço do seu vídeo.";

export const footer = {
  base: "Feito com 3 vídeos, 2.140 comentários e 3 transcrições",
};

export const vision = {
  title: "Sua visão",
  opinionLabel: "Opinião sobre o assunto · opcional",
  opinion: "O problema não é a casa, é o status verde. Ninguém precisa estar disponível o tempo todo.",
  experiencesLabel: "Suas experiências",
  experiences: [
    "Fiquei 3 meses sem notificação depois das 19h. Ninguém reclamou.",
    "Perdi um fim de semana por um ‘urgente’ que esperou até segunda.",
  ],
  addExperience: "Adicionar experiência",
  questionsLabel: "Perguntas para você · opcional",
  ask: "Sugerir perguntas",
  askMore: "Sugerir mais perguntas",
  askAgain: "Trocar as sem resposta",
  noQuestions: "Nada neste briefing pede uma história sua. Pode seguir sem responder.",
  modeLabel: "Modo de escrita",
  modeNote: "A pesquisa e o roteiro já saem neste modo.",
  merge: "Unir minha visão ao briefing",
  mergeNote:
    "O agente junta sua opinião e suas experiências ao que já está aqui e ajusta os pontos para o seu lado. Você vê cada mudança antes de aceitar.",
};

export type WritingMode = "documental" | "falado";

export const modes: { id: WritingMode; label: string; detail: string }[] = [
  { id: "documental", label: "Documental", detail: "texto limpo, tom de documentário" },
  { id: "falado", label: "Falado", detail: "voz de IA: pausas e hesitações" },
];
