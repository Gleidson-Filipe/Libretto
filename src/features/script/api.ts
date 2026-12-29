/** Escrita e reescrita do roteiro pela IA (SPEC §4.7, §4.10). */
import { parseJson, runAi } from "../../lib/ai";
import { activeProfile } from "../../lib/profile";
import type { ProjectDoc } from "../../lib/projectDoc";
import type { Block } from "./data";
import { measure } from "./measure";
import { languageCode } from "../../lib/language";
import type { Revision } from "./fit";
import { applyRepair, type Draft, type Repair } from "./repair";
import { readyStudies, referenceBlock } from "./reference";
import { footnoteAlert, footnotes } from "./fluency";
import { RHYTHM } from "./rhythm";
import { speakLikeAPerson } from "./speech";
import { calmer, dropHoles, freshStart, hasHole, spokenOnly, stripCues } from "./spoken";
import { avoidList, previousVersion, recentScripts, repeats, replaceBrief, type Shape } from "./variety";
import { chooseHooks, type Hook } from "./hook";
import { structureDraw } from "./chance";
import { changedFacts, keepFacts, restore, type FactsCall } from "./facts";
import { briefingForAi } from "../briefing/api";
// Skills lidas dos repositórios de origem (ver skills/FONTES.md).
import roteiro from "./skills/roteiro.md?raw";
import abertura from "./skills/abertura.md?raw";
import juizHook from "./skills/juiz-hook.md?raw";
import voz from "./skills/voz.md?raw";
import fala from "./skills/fala.md?raw";
import ordem from "./skills/ordem-falada.md?raw";
import shortSkill from "./skills/short.md?raw";
import espectador from "./skills/espectador.md?raw";
import checador from "./skills/checador.md?raw";
import narrativa from "./skills/narrativa.md?raw";
import estilos from "./skills/estilos.md?raw";
import construcao from "./skills/construcao.md?raw";
import personagem from "./skills/personagem.md?raw";
import loops from "./skills/loops.md?raw";
import autores from "./skills/autores.md?raw";
import antiBase from "./skills/anti-ia.md?raw";
import antiPt from "./skills/anti-ia.pt-BR.md?raw";
import antiEn from "./skills/anti-ia.en.md?raw";

export type Section = { n: number; title: string; time: string };
/** shape: a forma que o agente criou para este vídeo (os próximos roteiros fogem dela); hooks: o hook reserva. */
export type Script = { sections: Section[]; blocks: Block[]; shape?: Shape; hooks?: string[]; notice?: string; took?: Took; /** Palavras ao fim de cada etapa, para ver onde o texto encolhe. */ sizes?: Took };
/** Segundos gastos em cada etapa, para achar a que demora. */
export type Took = Partial<Record<WriteStage, number>>;

/** Etapas que o carregando mostra. */
export type WriteStage = "estudo" | "forma" | "rascunho" | "revisao" | "acabamento" | "fala";

/** Fala média: ~150 palavras por minuto. */
const WPM = 150;
const words = (t: string) => t.split(/\s+/).filter(Boolean).length;
export const clock = (w: number) => {
  const s = Math.round((w / WPM) * 60);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Tempos de início de cada seção e a duração total, a partir do texto atual. */
export function timed(sections: Section[], blocks: Block[]) {
  let total = 0;
  const times = new Map<number, string>();
  for (const b of blocks) {
    if (b.kind === "section") times.set(b.n, clock(total));
    else total += words(b.kind === "p" ? b.text : b.added);
  }
  return { sections: sections.map((s) => ({ ...s, time: times.get(s.n) ?? s.time })), total: `~${clock(total)}` };
}

/** Os comentários lidos são de vídeos de outros canais, e o canal pode nem ter estreado (correção do usuário, 2026-12-24). */
const AUDIENCE =
  "Os comentários do briefing vieram de vídeos de outros canais e servem só para você saber o que o público sente. No roteiro, nunca cite, parafraseie nem mencione comentário, seção de comentários ou espectador que escreveu algo: " +
  "leve a dor para uma situação do dia a dia ou para uma pessoa hipotética declarada (“imagine que…”). " +
  "Também não suponha histórico do canal (vídeo anterior, público que já acompanha, pedido de inscrito) que o briefing não traga.";

const SYSTEM =
  "Você é o roteirista de um criador solo. Responda somente com JSON válido. Escreva no idioma do canal. " +
  "O hook dura no máximo 10 segundos, salvo cena de alta carga emocional. Nunca use a construção “não é X, é Y” nem frases de efeito. " +
  "Não invente números nem estudos: cite apenas o que estiver na pesquisa, preenchendo “source”. " +
  "O texto é só o que vai ser falado: nenhuma indicação de tela, imagem, câmera, som ou edição, nem entre parênteses. " +
  "Cena, fala ou persona hipotética pode, quando serve ao roteiro e se mostra como hipótese (“imagine que…”); nunca autoridade, estudo, caso ou experiência inventados apresentados como reais. " +
  "Rigor com os fatos fica nos bastidores: a frase já sai certa, e o texto nunca para para explicar de quem é a conclusão, o que o estudo não diz, não prova ou que limite ele tem: nenhuma frase de ressalva. Quem foi estudado entra dentro da frase que conta o resultado, e ligação entre duas coisas se conta como ligação (“goes along with”), sem comentário. O que é conclusão do criador ele diz como opinião e segue. " +
  "Quem lê é uma voz: o texto sai pronto para o ar, sem lacuna, colchete nem marcador para alguém preencher depois. " +
  "O briefing pode sugerir que o criador mostre um dado ou um hábito dele (“usar o relatório do celular dele”). Se o dado não está escrito ali, ele não existe: faça a demonstração com quem assiste (“abre o seu”) ou com uma pessoa hipotética, e não monte a forma do vídeo em cima disso. " +
  AUDIENCE;

/** Vale acima das skills: as listas delas são repertório, e a forma nasce do material (decisão do usuário, 2026-12-23). */
const VARIETY =
  "# Forma própria (vale acima de qualquer regra das skills)\n" +
  "Este roteiro não pode parecer saído de uma linha de produção. As estruturas, fórmulas de hook, sequências e listas das skills são repertório para entender o que funciona, nunca molde a preencher.\n" +
  "- A forma nasce deste material: do que a pesquisa trouxe de mais inesperado, da opinião e das experiências do criador, do assunto.\n" +
  "- Blocos têm tamanhos, ritmos e jeitos diferentes entre si: um pode ser uma cena, outro uma conta, outro uma pergunta curta. Não repita a mesma sequência interna em todos.\n" +
  "- Nem todo vídeo precisa de promessa numerada, contraponto num bloco só dele, recapitulação, ou pedido de inscrição. Use só o que este pede, no lugar que este pede.\n" +
  "- Nome de seção genérico (Contexto, Introdução, Conclusão) serve a qualquer vídeo: troque por um que só sirva a este.\n" +
  "- Nada por conta: não há número certo de perguntas, falas entre aspas, exemplos, estudos, viradas ou frases longas, e nenhum recurso é obrigatório. Cada um aparece onde o assunto pede; há vídeo cheio de um deles e vídeo sem nenhum. Se dois roteiros seus tivessem as mesmas quantidades, algo estaria errado.\n" +
  "- Fuja da forma dos últimos roteiros do criador: outra estrutura, outro jeito de abrir, outro jeito de terminar, outras transições. A voz do canal continua a mesma.\n" +
  "- Diferente não é enfeitado: a forma está na ordem das ideias e em como cada uma é contada. Nada de encenação que atravesse o vídeo: personagem inventado que acompanha quem assiste, o assunto transformado em conta a pagar, loja, julgamento ou viagem, horário ou objeto que volta como refrão. Comparação explica um ponto e vai embora.\n" +
  "- A forma tem de ajudar a entender. O que não muda: clareza, fatos com fonte, nada inventado e a promessa do título cumprida.";

/** Só o que o criador não descartou, com as fontes. */
function evidence(research: unknown) {
  const r = research as { findings?: { state: string }[]; cited?: unknown[] } | undefined;
  return { findings: r?.findings?.filter((f) => f.state !== "descartar") ?? [], sources: r?.cited ?? [] };
}

/** Regras anti-IA: universais + as do idioma do canal, quando houver arquivo. */
function antiAiSkill(language: string) {
  const l = language.toLowerCase();
  const own = l.startsWith("portugu") ? antiPt : l.startsWith("english") || l.startsWith("ingl") ? antiEn : "";
  return own ? `${antiBase}\n\n${own}` : antiBase;
}

/**
 * Só as seções "## " que o plano escolheu (o cabeçalho do arquivo vai junto); nada se não escolheu.
 * Assim um estilo ou autor por vez chega à escrita, sem misturar vozes.
 */
function pick(md: string, names: string[]) {
  const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  const want = names.map(plain).filter((n) => n && !n.startsWith("nenhum"));
  if (!want.length) return "";
  const [head, ...parts] = md.split(/\n(?=## )/);
  const chosen = parts.filter((s) => {
    const key = plain(s.slice(3).split(/[\s—(]/)[0]);
    return want.some((w) => w.includes(key));
  });
  return chosen.length ? `${head}\n\n${chosen.join("\n")}` : "";
}

/** Se nada do que o título promete chegou até aqui (parte do texto), o medidor avisa. Alarme largo de propósito: o lugar certo é do vídeo. */
const LATE = 0.35;
/** `id`: o primeiro parágrafo em que o espectador recebeu algo da promessa; indefinido quando ele não respondeu. */
function promiseAlert(d: Draft, id: string | undefined): string[] {
  if (typeof id !== "string") return [];
  const all = d.sections.flatMap((s, i) => s.paragraphs.map((p, j) => ({ id: `${i + 1}.${j + 1}`, n: words(p.text) })));
  const at = all.findIndex((p) => p.id === id.replace(/[[\]]/g, ""));
  const count = (list: typeof all) => list.reduce((sum, p) => sum + p.n, 0);
  const share = at < 0 ? 1 : count(all.slice(0, at)) / Math.max(count(all), 1);
  if (share <= LATE) return [];
  return [
    `${at < 0 ? "o espectador não recebeu nada do que o título promete" : `o que o título promete só começa a chegar em [${all[at].id}], a ${Math.round(share * 100)}% do texto`}: ` +
      "deixe uma parte concreta chegar bem antes, encaixada no que já se conta ali, sem anunciar e sem adiantar o desfecho",
  ];
}

/** Palavras até a pessoa se ver no vídeo (~50 s de fala). Alarme largo: abrir com número ou ideia pode, demorar nisso não. */
const COLD = 125;
/** `id`: o primeiro parágrafo em que o espectador se reconheceu; indefinido quando ele não respondeu. */
function coldAlert(d: Draft, id: string | undefined): string[] {
  if (typeof id !== "string") return [];
  const all = d.sections.flatMap((s, i) => s.paragraphs.map((p, j) => ({ id: `${i + 1}.${j + 1}`, n: words(p.text) })));
  const at = all.findIndex((p) => p.id === id.replace(/[[\]]/g, ""));
  const before = all.slice(0, at < 0 ? all.length : at).reduce((sum, p) => sum + p.n, 0);
  if (before <= COLD) return [];
  return [`${at < 0 ? "o espectador não se reconheceu em nenhum ponto" : `o espectador só se reconhece em [${all[at].id}], depois de ${before} palavras`}: traga para o começo, do jeito que combinar com este vídeo, algo que ele vive; os estudos e as definições do início cedem lugar, podendo ir para mais adiante`];
}

const DRAFT_JSON = `JSON: {"sections":[{"title":"Hook","paragraphs":[{"text":"","source":""}]}]}`;

/** Parágrafos numerados ("2.1"), para os revisores apontarem onde. */
const numbered = (d: Draft) => d.sections.map((s, i) => `## ${i + 1}. ${s.title}\n` + s.paragraphs.map((p, j) => `[${i + 1}.${j + 1}] ${p.text}`).join("\n")).join("\n\n");

/**
 * Escrita em equipe (SPEC §4.7), no fluxo do roteiro-youtube: plano (forma própria, longe dos últimos roteiros;
 * contrato, mapa de blocos) e, em paralelo, o hook (`hook.ts`: 6 aberturas → juiz às cegas) → rascunho → espectador leigo + checador de fatos + medidor (script) em paralelo →
 * até duas passadas de reparo (só os parágrafos que mudam, `repair.ts`) → revisor anti-IA em modo detectar (troca só o trecho marcado).
 */
export function writeScript(project: ProjectDoc, setup: { mode: string; target: number }, onStage: (s: WriteStage) => void = () => {}) {
  const p = activeProfile();
  const mode = (project.briefing as { mode?: string } | undefined)?.mode;
  const short = project.kind === "short";
  const live = new Set<{ cancel: () => void }>();
  let cancelled = false;
  const step = async <T,>(task: "escrita" | "revisores", system: string, prompt: string): Promise<T> => {
    if (cancelled) throw new Error("Cancelado.");
    const h = runAi(task, { system, prompt });
    live.add(h);
    try {
      const t = await h.done;
      if (cancelled) throw new Error("Cancelado.");
      return parseJson<T>(t);
    } finally {
      live.delete(h);
    }
  };

  const spoken = mode !== "documental";
  const modeLine = spoken
    ? "Modo de escrita deste roteiro: Falado (para voz de IA). Quem fala é o criador, em primeira pessoa: a opinião dele no briefing é dita como dele, e ele reage ao que conta. Experiência pessoal, só a que estiver no briefing."
    : "Modo de escrita deste roteiro: Documental.";
  // Base sempre presente; o plano vê também todos os estilos e técnicas de autor para escolher.
  const base = `${SYSTEM}\n\n${short ? shortSkill : `${roteiro}\n\n${abertura}\n\n${construcao}\n\n${personagem}\n\n${loops}\n\n${narrativa}`}\n\n${voz}\n\n${VARIETY}`;
  const planner = `${base}\n\n${estilos}\n\n${autores}\n\n${spoken ? `${ordem}\n\n` : ""}${modeLine}`;
  let writer = `${base}\n\n${modeLine}`;
  const about =
    `Idioma do roteiro: ${p.language}. Canal: ${p.niche}. Público: ${p.audience}. Evitar: ${p.avoid}.\n` +
    `Título: “${project.title}”. Tipo de vídeo: ${project.kind}.\n` +
    (setup.mode === "tempo" ? `Duração alvo: ${setup.target} min (cerca de ${setup.target * WPM} palavras).\n` : "Duração livre: escreva o que a escada exige e corte o resto.\n") +
    `\nBriefing e visão do criador (dados):\n${JSON.stringify(briefingForAi(project.briefing))}\n\nPesquisa (dados; “destacar” é prioridade):\n${JSON.stringify(evidence(project.research))}\n`;
  const sourcedOf = (d: Draft) => new Set(d.sections.flatMap((s) => s.paragraphs.filter((x) => x.source).map((x) => x.text.trim())));
  const textsOf = (d: Draft) => d.sections.map((s) => s.paragraphs.map((x) => x.text).join("\n"));

  // Revisor que falha não derruba o roteiro: o rascunho segue, e o editor avisa o que ficou sem revisão.
  const missed = new Set<string>();
  const optional = <T,>(what: string, run: Promise<T>, empty: T) =>
    run.catch((e) => {
      if (cancelled) throw e;
      missed.add(what);
      return empty;
    });

  const took: Took = {};
  const sizes: Took = {};
  const size = (stage: WriteStage, d: Draft) => (sizes[stage] = textsOf(d).join(" ").split(/\s+/).filter(Boolean).length);
  let since = Date.now();
  let at: WriteStage = "estudo";
  const enter = (next: WriteStage | null) => {
    took[at] = Math.round((Date.now() - since) / 1000);
    since = Date.now();
    if (!next) return;
    at = next;
    onStage(next);
  };

  const done = (async (): Promise<Script> => {
    const past = await recentScripts(project.id);
    // Como os vídeos do grupo são falados: já costuma estar pronto (começa em "Antes de escrever").
    const reference = spoken ? referenceBlock(await readyStudies(project)) : "";
    if (cancelled) throw new Error("Cancelado.");
    enter("forma");
    const before = previousVersion(project);
    const context = about + avoidList(past, before);
    const holes = (d: Draft) => d.sections.flatMap((s, i) => s.paragraphs.flatMap((x, j) => (hasHole(x.text) ? [`[${i + 1}.${j + 1}] tem uma lacuna para preencher: reescreva sem ela, sem inventar o dado; se a frase depende dele, faça com quem assiste ou com uma pessoa hipotética`] : [])));
    const alertsOf = (d: Draft) => [...holes(d), ...(footnotes(textsOf(d).join("\n")).length ? [footnoteAlert(textsOf(d).join("\n"))] : []), ...measure(textsOf(d), sourcedOf(d), languageCode(p.language) === "pt").alerts, ...repeats(d.sections, [...past, ...(before ? [before] : [])])];
    // 1. Plano: a forma deste vídeo, contrato e mapa de blocos.
    type Loop = { question: string; opens: number; closes: number; material: string };
    // O hook nasce ao mesmo tempo, de um agente que não vê a forma do vídeo; um espectador às cegas escolhe (hook.ts).
    const openWith = (context: string): Promise<Hook[]> => short
      ? Promise.resolve([])
      : optional("a escolha do hook", chooseHooks(step, { writer: `${SYSTEM}\n\n${abertura}\n\n${voz}\n\n${modeLine}`, judge: juizHook, context, title: project.title, audience: p.audience }), []);
    // Ao refazer, o hook espera o plano: precisa abrir pelo ângulo novo.
    const opening = before ? undefined : openWith(context);
    const plan = await step<{ structure: string; ending: string; signature: string; premise: string; protagonist: string; narrative: string; style: string; techniques: string[]; why: string; contract: string; promise?: { wants: string; early: string; full: string }; blocks: { title: string; goal: string; shape?: string; voice?: string; hookToNext: string }[]; loops: Loop[]; manner?: string; used?: string[]; angle?: { before: string; now: string }; kept?: string; wander?: { block: number; what: string; back: string }[] }>(
      "escrita",
      planner,
      `${context}${reference}${replaceBrief(before)}\nPlaneje antes de escrever, seguindo o fluxo da skill: preservar, contrato, forma e mapa de blocos em escada. ` +
        `Para a forma, imagine três jeitos bem diferentes de contar isto, cada um partindo de algo específico deste material (um achado, uma cena, uma fala, uma conta, uma contradição), e fique com o que mais ajuda a entender e mais se afasta dos últimos roteiros. Um sorteio propôs para este roteiro: ${structureDraw().join("; ")}. É um empurrão para sair do caminho de sempre, e não uma regra: siga o que faz este material ficar mais vivo, adapte ou largue o que soaria forçado. O briefing diz o que o criador pensa e quer que a pessoa entenda; a ordem dos assuntos, a divisão em blocos, as cenas de exemplo e o fechamento que ele descreve são rascunho de conteúdo, e não o esqueleto do vídeo. Junte, separe e troque a ordem dos assuntos, deixe algum só de passagem, ache cenas suas no lugar das de lá e termine de outro modo; e diga as ideias com frases novas, sem traduzir as do briefing, que voltariam iguais em cada versão. Só as opiniões, a experiência dele e a mensagem ficam. Descreva-a em "structure" com as suas palavras, sem nome de fórmula. ` +
        `Em "signature", diga o que só este roteiro tem; se a resposta servir a outro vídeo, a forma ainda está genérica: refaça. É uma ideia, um raciocínio ou uma ordem, nunca um enfeite (refrão, personagem, objeto, horário). ` +
        `Defina a premissa numa frase e o protagonista (pessoa real da pesquisa ou do briefing, ou o espectador) com a força contrária. ` +
        `Decida se a skill de narrativa serve a este vídeo e qual parte dela; se algum estilo de escrita serve, e em que bloco (pelo nome da seção); e se alguma técnica de autor (cinema e literatura) serve (pelo nome da seção). Nenhum também é resposta. ` +
        `Em "promise", diga o que quer quem clicou neste título ("wants"), que parte disso ele já recebe cedo e de que jeito ("early") e onde se completa ("full"). Cedo não é um lugar marcado nem uma frase de anúncio: pode vir numa cena, numa conta, na resposta dita logo com o porquê depois, num detalhe que só faz sentido adiante. Escolha o que nasce deste material e difere dos últimos roteiros; o assunto do título some e volta ao longo do vídeo, sem hora marcada, como quando alguém conversa. ` +
        `Em "shape", diga o que acontece dentro de cada bloco, na ordem, e tire essa ordem do que ele tem para contar. Blocos que fazem todos o mesmo caminho (ideia, estudo, exemplo, conselho) soam feitos em série: um pode ser só uma história, outro uma dúvida que fica, outro um estudo discutido do começo ao fim. Nem todo bloco precisa de estudo, exemplo, conselho ou gancho; "hookToNext" fica vazio quando ele simplesmente termina. ` +
        `Cada bloco soa de um jeito: em "voice", diga como ele é falado (o estilo ou a técnica que usa, se corre em frases longas emendadas, se é seco, se conversa, se conta uma cena, se faz conta em voz alta), sem repetir o do vizinho. A pessoa que fala é sempre a mesma; o que muda é o andamento. ` +
        (spoken
          ? `Este roteiro é falado, então diga em "manner" como o criador está falando desta vez: o humor dele diante deste assunto, o que o irrita ou diverte aqui, a velocidade, como ele puxa quem ouve, o que esse humor faz aparecer na fala e o que não aparece neste vídeo. Tire do briefing e do assunto, sem número, e bem diferente dos últimos roteiros: é a mesma pessoa em outro dia. Em "wander", marque os momentos fora da linha reta, se houver (desvio com volta, ideia que veio antes da hora, detalhe lembrado tarde, pensamento que fica no meio), com o bloco, o que acontece e como volta. Quem fala não anuncia nada disso: sem avisar que se adiantou, que esqueceu, que vai voltar ou que deixou algo em aberto. Só com material da pesquisa, do briefing ou um raciocínio; vazio se o vídeo não comportar. `
          : "") +
        `Monte o livro de loops: cada pergunta que o vídeo abre, o bloco em que abre, o bloco em que fecha e o material da pesquisa que a responde. ` +
        `A abertura é escrita por outro agente: não a escreva nem monte a forma em cima dela; o primeiro bloco vem logo depois.\n` +
        `JSON: {"options":["","",""],"structure":"","signature":"","ending":"como termina","premise":"","protagonist":"","narrative":"nenhuma | o que usar","style":"nome, nome","techniques":["nome da seção"],"why":"","contract":"A pessoa entra com ___ e termina ___","promise":{"wants":"","early":"","full":""},"blocks":[{"title":"","goal":"","shape":"","voice":"","hookToNext":""}],"loops":[{"question":"","opens":1,"closes":3,"material":""}]${before ? `,"angle":{"before":"","now":""},"used":["o que é da versão anterior e não volta"],"kept":""` : ""}${spoken ? `,"manner":"","wander":[{"block":2,"what":"","back":""}]` : ""}}`,
    );
    const used = before ? [...new Set([...(before.shape?.used ?? []), ...(plan.used ?? []).filter((u) => typeof u === "string" && u)])] : [];
    const angle = before ? plan.angle?.now ?? "" : "";
    const best = await (opening ??
      openWith(`${context}${angle ? `\nO ângulo desta versão, só para você saber por onde o vídeo olha (não o anuncie nem o resuma): ${angle}\n` : ""}A abertura parte daí e diz outra coisa que a da versão anterior, e não a mesma ideia com outras palavras.\n`));
    const hook = best[0]?.text ?? "";
    /** O hook escolhido fica como foi aprovado: reparo, anti-IA e fala não mexem nele. Só um fato errado o libera. */
    let locked = !!hook;
    const withHook = (d: Draft): Draft =>
      locked && d.sections[0]?.paragraphs[0] ? { sections: d.sections.map((s, i) => (i ? s : { ...s, paragraphs: s.paragraphs.map((x, j) => (j ? x : { ...x, text: hook })) })) } : d;
    // Na escrita entram só o estilo e as técnicas escolhidas.
    writer = [base, pick(estilos, [plan.style ?? ""]), pick(autores, plan.techniques ?? []), spoken ? `${fala}\n\n${ordem}` : "", modeLine].filter(Boolean).join("\n\n");
    const ledger = (plan.loops ?? []).map((l) => `- “${l.question}”: abre no bloco ${l.opens}, fecha no ${l.closes} (${l.material})`).join("\n");

    const wander = spoken ? (plan.wander ?? []).filter((w) => w.what).map((w) => `- bloco ${w.block}: ${w.what} (volta: ${w.back || "sozinho"})`).join("\n") : "";

    enter("rascunho");
    // 2. Rascunho: blocos primeiro, abertura por último (devolvida na ordem do vídeo).
    let draft = await step<Draft>(
      "escrita",
      writer,
      `${context}\nPlano: forma deste vídeo: ${plan.structure}. O que só ele tem: ${plan.signature || "—"}. Final: ${plan.ending || "—"}. Premissa: ${plan.premise || "—"}. Protagonista e força contrária: ${plan.protagonist || "—"}. Narrativa: ${plan.narrative || "nenhuma"}. Estilo: ${plan.style || "nenhum"}. Técnicas de autor: ${plan.techniques?.join(", ") || "nenhuma"}. Contrato: ${plan.contract}.${hook ? ` O parágrafo 1.1, sozinho, é este hook, palavra por palavra: “${hook}”. O que vem depois continua dele.` : ""}\nMapa de blocos:\n${(plan.blocks ?? []).map((b, i) => `${i + 1}. ${b.title}: ${b.goal}${b.shape ? ` [por dentro: ${b.shape}]` : ""}${b.voice ? ` [como soa: ${b.voice}]` : ""}${b.hookToNext ? ` → ${b.hookToNext}` : ""}`).join("\n")}\n` +
        (plan.promise ? `O que o título promete: ${plan.promise.wants}. Cedo: ${plan.promise.early}. Completa: ${plan.promise.full}. Nada disso é anunciado no texto.\n` : "") +
        (angle ? `O ângulo desta versão, que decide o que entra e como é dito: ${angle}\n` : "") +
        (plan.kept && before ? `Da versão anterior fica só: ${plan.kept}\n` : "") +
        (used.length ? `Já usado na versão anterior deste vídeo, e nada disso volta, nem com outro nome: ${used.join("; ")}.\n` : "") +
        (plan.manner ? `Como o criador fala neste vídeo: ${plan.manner}\n` : "") +
        (ledger ? `Livro de loops (todos fecham onde está marcado):\n${ledger}\n` : "") +
        (wander ? `Fora da linha reta, de propósito (é fala; quem ouve tem de conseguir acompanhar, e nada disso é anunciado no texto):\n${wander}\n` : "") +
        `\n${RHYTHM}\nEscreva o roteiro completo. Escreva os blocos primeiro e a abertura por último, mas devolva na ordem do vídeo; a primeira seção é a abertura. Passe pelo portão da skill antes de devolver. ${DRAFT_JSON}`,
    );
    if (!draft.sections?.length) throw new Error("A IA devolveu um roteiro vazio. Tente de novo.");
    draft = withHook(draft);
    size("rascunho", draft);

    enter("revisao");
    // 3–4. Revisores em paralelo (espectador, checador, medidor) e até duas passadas de reparo.
    for (let pass = 0; pass < 2; pass++) {
      const alerts = alertsOf(draft);
      const [viewer, facts] = await Promise.all([
        pass === 0
          ? optional("a leitura de espectador", step<{ issues: { id: string; problem: string; fix: string }[]; promise?: string; recognized?: string }>(
              "revisores",
              `${SYSTEM}\n\n${espectador}`,
              `Título: “${project.title}”. Público: ${p.audience}.\n` +
                (ledger ? `Perguntas que o roteiro promete abrir e fechar (aponte a que ficou aberta ou fechou sem resposta):\n${ledger}\n` : "") +
                (wander ? `Desvios de propósito (aponte só se você se perdeu, e não por saírem da ordem):\n${wander}\n` : "") +
                `\nRoteiro:\n${numbered(draft)}\n\nJSON: {"quarters":[0,0,0,0],"promise":"id do primeiro parágrafo que já entrega algo do que o título promete, ou vazio","recognized":"id do primeiro parágrafo em que você se viu, ou vazio","issues":[{"id":"1.1","problem":"","fix":""}],"stay":["","",""]}`,
            ), { issues: [] })
          : Promise.resolve({ issues: [], promise: undefined, recognized: undefined }),
        pass === 0
          ? optional("a checagem dos fatos", step<{ claims: { id: string; quote: string; status: string; fix: string }[]; missing?: { idea: string; where: string }[] }>(
              "revisores",
              `${SYSTEM}\n\n${checador}`,
              `Briefing e visão do criador (dados):\n${JSON.stringify(briefingForAi(project.briefing))}\n\nPesquisa (dados):\n${JSON.stringify(evidence(project.research))}\n\nRoteiro:\n${numbered(draft)}\n\n` +
                `Além dos fatos, confira se o que o criador pensa está no roteiro. Em "missing", ponha só a ideia dele que o briefing trata como central e que não aparece de jeito nenhum, nem com outras palavras; exemplo, cena e ordem dos assuntos podem mudar e não contam. Vazio se nada falta. "where" é o parágrafo onde ela entraria com naturalidade.\n` +
                `JSON: {"claims":[{"id":"1.1","quote":"","status":"OK|IMPRECISO|SEM FONTE|RISCO","fix":""}],"missing":[{"idea":"","where":"3.2"}]}`,
            ), { claims: [], missing: [] })
          : Promise.resolve({ claims: [], missing: [] }),
      ]);
      if ((facts.claims ?? []).some((c) => String(c.id).replace(/[[\]]/g, "") === "1.1" && c.status && c.status !== "OK")) locked = false;
      const notes = [
        ...(viewer.issues ?? []).filter((i) => !locked || String(i.id).replace(/[[\]]/g, "") !== "1.1").map((i) => `Espectador [${i.id}]: ${i.problem} → ${i.fix}`),
        ...(facts.claims ?? []).filter((c) => c.status && c.status !== "OK").map((c) => `Checador [${c.id}] ${c.status}: “${c.quote}” → ${c.fix}`),
        ...(facts.missing ?? []).filter((m) => m.idea).map((m) => `Falta uma ideia central do criador: ${m.idea}. Diga-a perto de [${m.where}], como opinião dele, com frases novas e sem virar resumo.`),
        ...[...promiseAlert(draft, viewer.promise), ...coldAlert(draft, viewer.recognized), ...alerts].map((a) => `Medidor: ${a}`),
      ];
      if (!notes.length) break;
      const fixed = await optional("os reparos pedidos pelos revisores", step<Repair>(
        "escrita",
        writer,
        `${context}\nRoteiro atual:\n${numbered(draft)}\n\nOs revisores apontaram:\n${notes.join("\n")}\n\n` +
          `Repare só o que muda a decisão; os alertas do medidor são alerta, não veredito. O resto fica como está${wander ? ", inclusive os desvios de propósito" : ""}: devolva só os parágrafos que mudam, pelo id, com o texto novo inteiro. ${locked ? "O 1.1 é o hook aprovado e não muda. " : ""}` +
          `Texto vazio apaga o parágrafo; para acrescentar, devolva o parágrafo vizinho com uma linha em branco entre os dois. "source" só quando a fonte mudar; "titles" só quando o nome da seção mudar. ` +
          `Cada troca tem de encaixar no que vem antes e depois. ${spoken ? "É fala: o parágrafo novo sai tão falado quanto era, com as mesmas contrações, falas entre aspas e frases tortas; reparar não é polir. " : ""}JSON: {"changes":[{"id":"1.1","text":""}],"titles":[{"n":1,"title":""}]}`,
      ), {});
      const repaired = applyRepair(draft, fixed);
      if (!repaired.sections.length || (!fixed.changes?.length && !fixed.titles?.length)) break;
      draft = withHook(repaired);
      if (!alertsOf(draft).length) break;
    }

    size("revisao", draft);
    enter("acabamento");
    // 5. Anti-IA em modo detectar: aponta o trecho e a troca; o script aplica só ali.
    const anti = await optional("a revisão anti-IA", step<{ flags: { id: string; quote: string; fix: string }[] }>(
      "revisores",
      `${SYSTEM}\n\n${antiAiSkill(p.language)}\n\n${modeLine}`,
      `Roteiro:\n${numbered(draft)}\n\nMarque cada trecho com padrão de IA: "quote" é o trecho exato, "fix" a troca no mesmo idioma. JSON: {"flags":[{"id":"1.1","quote":"","fix":""}]}`,
    ), { flags: [] });
    for (const f of anti.flags ?? []) {
      const [si, pj] = f.id.split(".").map((n) => Number(n) - 1);
      const par = draft.sections[si]?.paragraphs[pj];
      if (locked && f.id === "1.1") continue;
      if (par && f.quote && par.text.includes(f.quote)) par.text = par.text.replace(f.quote, f.fix);
    }

    size("acabamento", draft);
    // 6. Modo Falado: a fala espontânea entra por último, para nenhum revisor limpar de novo.
    if (spoken) {
      enter("fala");
      const text = draft;
      draft = await optional("a passada de fala natural", speakLikeAPerson(text, languageCode(p.language), opinionOf(project.briefing), (prompt) => step<Repair>("escrita", speechSystem(modeLine), prompt), new Set(locked ? ["1.1"] : []), plan.manner), text);
      draft = await optional("a conferência dos fatos depois da fala", keepFacts(text, draft, languageCode(p.language), (system, prompt) => step("revisores", system, prompt)), draft);
    }

    size("fala", draft);
    enter(null);
    const blocks: Block[] = [];
    draft.sections.forEach((s, i) => {
      blocks.push({ id: `s${i + 1}`, kind: "section", n: i + 1 });
      s.paragraphs.forEach((par, j) => blocks.push({ id: `p${i + 1}-${j}`, kind: "p", text: par.text, source: par.source || undefined }));
    });
    const sections = draft.sections.map((s, i) => ({ n: i + 1, title: s.title, time: "0:00" }));
    const final = calmer(freshStart(dropHoles(spokenOnly(blocks))));
    return { sections: timed(sections, final).sections, blocks: final, shape: { structure: plan.structure ?? "", opening: best[0]?.how ?? "", ending: plan.ending ?? "", signature: plan.signature ?? "", voice: [plan.style, ...(plan.techniques ?? [])].filter(Boolean).join(", "), promise: plan.promise?.early, manner: plan.manner || undefined, angle: angle || undefined, used: used.length ? used : undefined }, hooks: best.slice(1).map((h) => h.text), took, sizes, notice: missed.size ? `Ficou sem: ${[...missed].join(", ")}. A IA não respondeu nessa parte; confira antes de usar.` : undefined };
  })();

  return {
    cancel: () => {
      cancelled = true;
      live.forEach((h) => h.cancel());
    },
    done,
  };
}

const speechSystem = (modeLine = "") =>
  `Você é o criador do canal contando este roteiro de improviso, no idioma do roteiro. Responda somente com JSON válido.\n${AUDIENCE}\n\n${fala}\n\n${modeLine}`;

const opinionOf = (briefing: unknown) => {
  const b = briefingForAi(briefing);
  return [b.opinion, b.experiences?.length ? `Experiências: ${JSON.stringify(b.experiences)}` : "", b.answers ? `${b.answers.note} ${JSON.stringify(b.answers.list)}` : ""].filter(Boolean).join("\n");
};

/** "Fala mais humana" num roteiro já escrito: devolve só os parágrafos que mudaram, pelo id do bloco. */
export async function humanize(blocks: Block[], sections: Section[], briefing: unknown): Promise<{ id: string; text: string }[]> {
  const ids: string[][] = [];
  const draft: Draft = { sections: [] };
  const fixed = new Set<string>();
  for (const b of blocks) {
    if (b.kind === "section") {
      draft.sections.push({ title: sections.find((s) => s.n === b.n)?.title ?? "", paragraphs: [] });
      ids.push([]);
      continue;
    }
    const s = draft.sections.length;
    if (!s) continue;
    draft.sections[s - 1].paragraphs.push({ text: b.kind === "p" ? b.text : b.added, source: b.source });
    ids[s - 1].push(b.id);
    if (b.kind === "diff") fixed.add(`${s}.${ids[s - 1].length}`); // já tem uma mudança esperando decisão
  }
  const language = languageCode(activeProfile().language);
  const told = await speakLikeAPerson(draft, language, opinionOf(briefing), (prompt) => runAi("escrita", { system: speechSystem(), prompt }).done.then((t) => parseJson<Repair>(t)), fixed);
  const check: FactsCall = (system, prompt) => runAi("revisores", { system, prompt }).done.then((t) => parseJson(t));
  // Sem conferência, os parágrafos com fato ficam como estavam.
  const next = await keepFacts(draft, told, language, check).catch(() => restore(draft, told, new Map(changedFacts(draft, told, language).map((id) => [id, ""]))));
  return next.sections.flatMap((s, i) => s.paragraphs.flatMap((p, j) => (p.text !== draft.sections[i].paragraphs[j].text ? [{ id: ids[i][j], text: p.text }] : [])));
}

/** Comentário sobre o roteiro todo, ou sobre os parágrafos de `part`: a IA decide quais mudam (vazio corta) e responde ao criador. */
export async function reviseWhole(blocks: Block[], sections: Section[], project: Pick<ProjectDoc, "briefing" | "research"> | undefined, request: string, part?: string[], refused: Record<string, string[]> = {}) {
  const spoken = (project?.briefing as { mode?: string } | undefined)?.mode !== "documental";
  const script = blocks.map((b) => (b.kind === "section" ? `\n## ${sections.find((s) => s.n === b.n)?.title ?? ""}` : `[${b.id}] ${b.kind === "p" ? b.text : b.added}`)).join("\n");
  const raw = await runAi("escrita", {
    system: `${SYSTEM}\n\n${roteiro}\n\n${part?.some((id) => /^p1-/.test(id)) ? `${abertura}\n\n` : ""}${voz}\n\n${antiAiSkill(activeProfile().language)}${spoken ? `\n\n${fala}` : ""}`,
    prompt:
      `Briefing e visão do criador (dados):\n${JSON.stringify(briefingForAi(project?.briefing))}\n\nPesquisa (dados):\n${JSON.stringify(evidence(project?.research))}\n\n` +
      `Roteiro pronto:\n${script}\n\n` +
      (part
        ? `O criador marcou esta parte do roteiro: ${part.map((id) => `[${id}]`).join(" ")}. O pedido dele para ela: ${request}\n\n` +
          "Leia a parte marcada como um bloco só e resolva o pedido nela inteira: vale mudar a ordem das ideias, juntar, cortar ou acrescentar. O que nela já atende ao pedido fica como está. Fora dela, mexa só no que deixou de fazer sentido com a mudança. O conjunto tem de continuar ligado do começo ao fim.\n" +
          (part.some((id) => refused[id]?.length)
            ? `O criador já recusou estas versões:\n${part.flatMap((id) => (refused[id] ?? []).map((t) => `- [${id}] ${t}`)).join("\n")}\nTrocar palavras delas não serve: venha por outro caminho, com outro começo e outra ordem das ideias.\n`
            : "")
        : `O criador leu o roteiro inteiro e disse: ${request}\n\n` +
          "Entenda o que o incomoda e resolva no roteiro todo, em cada parágrafo onde o problema aparece, e não só no primeiro. O que não tem a ver com o comentário fica como está. O conjunto tem de continuar ligado do começo ao fim.\n") +
      "Em \"changes\", só os parágrafos que mudam, com o texto novo inteiro. Texto vazio corta o parágrafo; para acrescentar, devolva o parágrafo vizinho com uma linha em branco entre os dois. " +
      "Se ele só fez uma pergunta ou pediu uma avaliação, responda e deixe \"changes\" vazio. Em \"reply\", uma ou duas frases em português do Brasil: o que você mudou e por quê, ou a resposta, com sinceridade.\n" +
      `JSON: {"reply":"","changes":[{"id":"id do parágrafo","text":""}]}`,
  }).done;
  const r = parseJson<{ reply?: string; changes?: { id: string; text: string }[] }>(raw);
  return {
    reply: r.reply?.trim() ?? "",
    changes: (r.changes ?? []).filter((c) => typeof c.text === "string").map((c) => ({ id: String(c.id).replace(/[[\]]/g, ""), text: stripCues(c.text) })),
  };
}

/** Pedido de reescrita com o roteiro inteiro à vista: o trecho novo e o que mais precisa mudar para encaixar. */
export function revisionPrompt(blocks: Block[], sections: Section[], id: string, text: string, request: string, refused: string[] = [], spoken = true) {
  const script = blocks
    .map((b) => (b.kind === "section" ? `\n## ${sections.find((s) => s.n === b.n)?.title ?? ""}` : `[${b.id}] ${b.id === id ? text : b.kind === "p" ? b.text : b.added}`))
    .join("\n");
  return {
    system:
      "Você revisa um roteiro falado. Responda somente com JSON válido, com os textos no idioma do roteiro. O texto é só a fala, sem indicação de tela ou edição. " +
      `Não invente número, estudo nem fato.\n${AUDIENCE}\n\n${/^p1-/.test(id) ? `${abertura}\n\n` : ""}${voz}\n\n${antiAiSkill(activeProfile().language)}${spoken ? `\n\n${fala}\n\nEste roteiro é Falado: as marcas de fala que já estão no texto ficam, e o trecho novo soa como elas.` : ""}`,
    prompt:
      `Roteiro inteiro:\n${script}\n\nTrecho a reescrever: [${id}]\nPedido do criador: ${request}\n\n` +
      (refused.length
        ? `O criador já recusou estas versões do trecho:\n${refused.map((r) => `- ${r}`).join("\n")}\n` +
          "Trocar palavras delas não serve. Venha por outro caminho: outro jeito de começar a frase, outra imagem, situação ou ordem das ideias, sem repetir a construção de nenhuma. " +
          "Pode largar a cena do trecho original se ela for o que prende você à mesma frase; aí ajuste o resto do roteiro em \"changes\".\n\n"
        : "") +
      "1. Entenda a razão do pedido e reescreva o trecho. Ele tem de ligar com o que vem antes e depois.\n" +
      "2. Releia o roteiro com o trecho novo no lugar. Se algum parágrafo ficou sem sentido (fala de pessoa, objeto, número, imagem ou promessa que saiu ou mudou; repete o que agora está no trecho) ou tem o mesmo problema que o criador apontou, devolva-o em \"changes\", ajustado só no necessário. Confira até o fim do roteiro, principalmente o parágrafo seguinte e o fecho.\n" +
      "3. O que continua fazendo sentido não entra em \"changes\". Pedido só de tom ou tamanho costuma não mexer em mais nada: lista vazia.\n" +
      `JSON: {"text":"o trecho novo inteiro","changes":[{"id":"id do parágrafo","text":"parágrafo novo inteiro"}]}`,
  };
}

export async function reviseInScript(blocks: Block[], sections: Section[], id: string, text: string, request: string, refused: string[] = [], spoken = true): Promise<Revision> {
  const ask = () =>
    runAi("revisores", revisionPrompt(blocks, sections, id, text, request, refused, spoken)).done.then((t): Revision => {
      const r = parseJson<Revision>(t);
      if (!r.text?.trim()) throw new Error("A IA devolveu um trecho vazio. Tente de novo.");
      return { text: stripCues(r.text), changes: (r.changes ?? []).filter((c) => typeof c.text === "string").map((c) => ({ id: String(c.id).replace(/[[\]]/g, ""), text: stripCues(c.text) })) };
    });
  const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const known = new Set([...refused, text].map(plain));
  const first = await ask();
  // Devolveu a mesma frase recusada (ou o texto como estava): mais uma tentativa.
  if (!refused.length || !known.has(plain(first.text))) return first;
  refused = [...refused, first.text];
  return ask();
}

/** Reescreve uma frase solta (sugestão do anti-IA), sem olhar o resto do roteiro. */
export function reviseText(text: string, request: string) {
  const language = activeProfile().language;
  const handle = runAi("revisores", {
    system:
      "Você revisa um trecho de roteiro falado. Responda só com o trecho novo, no mesmo idioma, sem aspas nem explicação.\n\n" +
      `${voz}\n\n${antiAiSkill(language)}`,
    prompt: `Pedido: ${request}\n\nTrecho:\n${text}`,
  });
  return { cancel: handle.cancel, done: handle.done.then(stripCues) };
}
