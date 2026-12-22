/** Escrita e reescrita do roteiro pela IA (SPEC §4.7, §4.10). */
import { parseJson, runAi } from "../../lib/ai";
import { activeProfile } from "../../lib/profile";
import type { ProjectDoc } from "../../lib/projectDoc";
import { purposes, type Block, type Purpose } from "./data";
import { measure } from "./measure";
// Skills lidas dos repositórios de origem (ver skills/FONTES.md).
import roteiro from "./skills/roteiro.md?raw";
import abertura from "./skills/abertura.md?raw";
import voz from "./skills/voz.md?raw";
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
/** framework (motor) e hooks: o que o agente escolheu e o hook reserva. */
export type Script = { sections: Section[]; blocks: Block[]; framework?: string; hooks?: string[] };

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

const SYSTEM =
  "Você é o roteirista de um criador solo. Responda somente com JSON válido. Escreva no idioma do canal. " +
  "O hook dura no máximo 10 segundos, salvo cena de alta carga emocional. Nunca use a construção “não é X, é Y” nem frases de efeito. " +
  "Não invente números nem estudos: cite apenas o que estiver na pesquisa, preenchendo “source”. " +
  "Cena, fala ou persona hipotética pode, quando serve ao roteiro e se mostra como hipótese (“imagine que…”); nunca autoridade, estudo, caso ou experiência inventados apresentados como reais.";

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

type Draft = { sections: { title: string; paragraphs: { text: string; source?: string }[] }[] };
const DRAFT_JSON = `JSON: {"sections":[{"title":"Hook","paragraphs":[{"text":"","source":""}]}]}`;

/** Parágrafos numerados ("2.1"), para os revisores apontarem onde. */
const numbered = (d: Draft) => d.sections.map((s, i) => `## ${i + 1}. ${s.title}\n` + s.paragraphs.map((p, j) => `[${i + 1}.${j + 1}] ${p.text}`).join("\n")).join("\n\n");

/**
 * Escrita em equipe (SPEC §4.7), no fluxo do roteiro-youtube: plano (motor, contrato, mapa de blocos,
 * 5 hooks → 2) → rascunho → espectador leigo + checador de fatos + medidor (script) em paralelo →
 * até duas passadas de reparo → revisor anti-IA em modo detectar (troca só o trecho marcado).
 */
export function writeScript(project: ProjectDoc, setup: { mode: string; target: number; purpose: Purpose }) {
  const p = activeProfile();
  const purpose = purposes.find((x) => x.id === setup.purpose)!;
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

  const modeLine = `Modo de escrita deste roteiro: ${mode === "documental" ? "Documental" : "Falado (para voz de IA)"}.`;
  // Base sempre presente; o plano vê também todos os estilos e técnicas de autor para escolher.
  const base = `${SYSTEM}\n\n${short ? shortSkill : `${roteiro}\n\n${abertura}\n\n${construcao}\n\n${personagem}\n\n${loops}\n\n${narrativa}`}\n\n${voz}`;
  const planner = `${base}\n\n${estilos}\n\n${autores}\n\n${modeLine}`;
  let writer = `${base}\n\n${modeLine}`;
  const context =
    `Idioma do roteiro: ${p.language}. Canal: ${p.niche}. Público: ${p.audience}. Evitar: ${p.avoid}.\n` +
    `Título: “${project.title}”. Tipo de vídeo: ${project.kind}.\n` +
    `Propósito indicado pelo criador (pista para o motor): ${purpose.label} (${purpose.framework}).\n` +
    (setup.mode === "tempo" ? `Duração alvo: ${setup.target} min (cerca de ${setup.target * WPM} palavras).\n` : "Duração livre: escreva o que a escada exige e corte o resto.\n") +
    `\nBriefing e visão do criador (dados):\n${JSON.stringify(project.briefing ?? {})}\n\nPesquisa (dados; “destacar” é prioridade):\n${JSON.stringify(evidence(project.research))}\n`;
  const sourcedOf = (d: Draft) => new Set(d.sections.flatMap((s) => s.paragraphs.filter((x) => x.source).map((x) => x.text.trim())));
  const textsOf = (d: Draft) => d.sections.map((s) => s.paragraphs.map((x) => x.text).join("\n"));

  const done = (async (): Promise<Script> => {
    // 1. Plano: motor, contrato e mapa de blocos; 5 hooks com fórmulas diferentes, os 2 melhores.
    type Loop = { question: string; opens: number; closes: number; material: string };
    const plan = await step<{ motor: string; premise: string; protagonist: string; narrative: string; style: string; techniques: string[]; why: string; contract: string; hooks: { formula: string; text: string }[]; best: number[]; blocks: { title: string; goal: string; hookToNext: string }[]; loops: Loop[] }>(
      "escrita",
      planner,
      `${context}\nPlaneje antes de escrever, seguindo o fluxo da skill: preservar, contrato, motor e mapa de blocos em escada. ` +
        `Defina a premissa numa frase e o protagonista (pessoa real da pesquisa ou do briefing, ou o espectador) com a força contrária. ` +
        `Decida se a skill de narrativa serve a este vídeo e qual parte dela; se algum estilo de autor serve (no máximo um, ou nenhum); e se alguma técnica de autor (cinema e literatura) serve (no máximo duas, ou nenhuma), pelo nome da seção. ` +
        `Monte o livro de loops: cada pergunta que o vídeo abre, o bloco em que abre, o bloco em que fecha e o material da pesquisa que a responde. ` +
        `Gere 5 hooks com fórmulas diferentes e indique os 2 melhores (índices), o primeiro sendo o recomendado.\n` +
        `JSON: {"motor":"","premise":"","protagonist":"","narrative":"nenhuma | o que usar","style":"nenhum | nome","techniques":["nome da seção"],"why":"","contract":"A pessoa entra com ___ e termina ___","hooks":[{"formula":"","text":""}],"best":[0,1],"blocks":[{"title":"","goal":"","hookToNext":""}],"loops":[{"question":"","opens":1,"closes":3,"material":""}]}`,
    );
    const best = (plan.best ?? [0, 1]).map((i) => plan.hooks?.[i]?.text).filter((h): h is string => !!h);
    const hook = best[0] ?? plan.hooks?.[0]?.text ?? "";
    // Na escrita entram só o estilo e as técnicas escolhidas.
    writer = [base, pick(estilos, [plan.style ?? ""]), pick(autores, plan.techniques ?? []), modeLine].filter(Boolean).join("\n\n");
    const ledger = (plan.loops ?? []).map((l) => `- “${l.question}”: abre no bloco ${l.opens}, fecha no ${l.closes} (${l.material})`).join("\n");

    // 2. Rascunho: blocos primeiro, abertura por último (devolvida na ordem do vídeo).
    let draft = await step<Draft>(
      "escrita",
      writer,
      `${context}\nPlano: motor ${plan.motor}. Premissa: ${plan.premise || "—"}. Protagonista e força contrária: ${plan.protagonist || "—"}. Narrativa: ${plan.narrative || "nenhuma"}. Estilo: ${plan.style || "nenhum"}. Técnicas de autor: ${plan.techniques?.join(", ") || "nenhuma"}. Contrato: ${plan.contract}. Hook recomendado: “${hook}”.\nMapa de blocos:\n${(plan.blocks ?? []).map((b, i) => `${i + 1}. ${b.title}: ${b.goal} → ${b.hookToNext}`).join("\n")}\n` +
        (ledger ? `Livro de loops (todos fecham onde está marcado):\n${ledger}\n` : "") +
        `\nEscreva o roteiro completo. Escreva os blocos primeiro e a abertura por último, mas devolva na ordem do vídeo; a primeira seção é a abertura. Passe pelo portão da skill antes de devolver. ${DRAFT_JSON}`,
    );
    if (!draft.sections?.length) throw new Error("A IA devolveu um roteiro vazio. Tente de novo.");

    // 3–4. Revisores em paralelo (espectador, checador, medidor) e até duas passadas de reparo.
    for (let pass = 0; pass < 2; pass++) {
      const measured = measure(textsOf(draft), sourcedOf(draft));
      const [viewer, facts] = await Promise.all([
        pass === 0
          ? step<{ issues: { id: string; problem: string; fix: string }[] }>(
              "revisores",
              `${SYSTEM}\n\n${espectador}`,
              `Título: “${project.title}”. Público: ${p.audience}.\n` +
                (ledger ? `Perguntas que o roteiro promete abrir e fechar (aponte a que ficou aberta ou fechou sem resposta):\n${ledger}\n` : "") +
                `\nRoteiro:\n${numbered(draft)}\n\nJSON: {"quarters":[0,0,0,0],"issues":[{"id":"1.1","problem":"","fix":""}],"stay":["","",""]}`,
            )
          : Promise.resolve({ issues: [] }),
        pass === 0
          ? step<{ claims: { id: string; quote: string; status: string; fix: string }[] }>(
              "revisores",
              `${SYSTEM}\n\n${checador}`,
              `Pesquisa (dados):\n${JSON.stringify(evidence(project.research))}\n\nRoteiro:\n${numbered(draft)}\n\nJSON: {"claims":[{"id":"1.1","quote":"","status":"OK|IMPRECISO|SEM FONTE|RISCO","fix":""}]}`,
            )
          : Promise.resolve({ claims: [] }),
      ]);
      const notes = [
        ...(viewer.issues ?? []).map((i) => `Espectador [${i.id}]: ${i.problem} → ${i.fix}`),
        ...(facts.claims ?? []).filter((c) => c.status && c.status !== "OK").map((c) => `Checador [${c.id}] ${c.status}: “${c.quote}” → ${c.fix}`),
        ...measured.alerts.map((a) => `Medidor: ${a}`),
      ];
      if (!notes.length) break;
      const fixed = await step<Draft>(
        "escrita",
        writer,
        `${context}\nRoteiro atual:\n${numbered(draft)}\n\nOs revisores apontaram:\n${notes.join("\n")}\n\n` +
          `Repare só o que muda a decisão; os alertas do medidor são alerta, não veredito. Mantenha o resto como está e devolva o roteiro inteiro. ${DRAFT_JSON}`,
      );
      if (!fixed.sections?.length) break;
      draft = fixed;
      if (!measure(textsOf(draft), sourcedOf(draft)).alerts.length) break;
    }

    // 5. Anti-IA em modo detectar: aponta o trecho e a troca; o script aplica só ali.
    const anti = await step<{ flags: { id: string; quote: string; fix: string }[] }>(
      "revisores",
      `${SYSTEM}\n\n${antiAiSkill(p.language)}\n\n${modeLine}`,
      `Roteiro:\n${numbered(draft)}\n\nMarque cada trecho com padrão de IA: "quote" é o trecho exato, "fix" a troca no mesmo idioma. JSON: {"flags":[{"id":"1.1","quote":"","fix":""}]}`,
    );
    for (const f of anti.flags ?? []) {
      const [si, pj] = f.id.split(".").map((n) => Number(n) - 1);
      const par = draft.sections[si]?.paragraphs[pj];
      if (par && f.quote && par.text.includes(f.quote)) par.text = par.text.replace(f.quote, f.fix);
    }

    const blocks: Block[] = [];
    draft.sections.forEach((s, i) => {
      blocks.push({ id: `s${i + 1}`, kind: "section", n: i + 1 });
      s.paragraphs.forEach((par, j) => blocks.push({ id: `p${i + 1}-${j}`, kind: "p", text: par.text, source: par.source || undefined }));
    });
    const sections = draft.sections.map((s, i) => ({ n: i + 1, title: s.title, time: "0:00" }));
    return { sections: timed(sections, blocks).sections, blocks, framework: plan.motor, hooks: best.slice(1) };
  })();

  return {
    cancel: () => {
      cancelled = true;
      live.forEach((h) => h.cancel());
    },
    done,
  };
}

/** Reescreve um trecho segundo um pedido; o resultado vira diff no próprio texto. */
export function reviseText(text: string, request: string) {
  const language = activeProfile().language;
  const handle = runAi("revisores", {
    system:
      "Você revisa um trecho de roteiro falado. Responda só com o trecho novo, no mesmo idioma, sem aspas nem explicação.\n\n" +
      `${voz}\n\n${antiAiSkill(language)}`,
    prompt: `Pedido: ${request}\n\nTrecho:\n${text}`,
  });
  return { cancel: handle.cancel, done: handle.done.then((t) => t.trim()) };
}
