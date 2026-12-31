/** Andamento de um pedido ao designer: em que parte está e quanto costuma faltar. Sem IA. */

/** `pensar` = planejar a cena, antes de a resposta começar a chegar; `desenhar` = a resposta chegando. */
export type WorkStage = "ler" | "pensar" | "desenhar" | "corrigir";
export type Work = { stage: WorkStage; /** Quando a parte começou. */ at: number; /** Nome da cena, a partir de `pensar`. */ scene?: string; /** Qual cena, de quantas. */ i: number; n: number; /** Mudança numa parte marcada: não passa pela leitura e leva menos. */ quick?: boolean };

/** Segundos de cada parte até haver medidas desta máquina. */
const START: Record<WorkStage, number> = { ler: 10, pensar: 50, desenhar: 30, corrigir: 30 };
const QUICK: Record<WorkStage, number> = { ler: 0, pensar: 15, desenhar: 20, corrigir: 20 };
const KEY = "libretto.designerTimes";
const keyOf = (quick?: boolean) => (quick ? `${KEY}.marca` : KEY);

export function usualTimes(quick?: boolean): Record<WorkStage, number> {
  const start = quick ? QUICK : START;
  try {
    return { ...start, ...(JSON.parse(localStorage.getItem(keyOf(quick)) ?? "{}") as Partial<Record<WorkStage, number>>) };
  } catch {
    return start;
  }
}

/** Uma parte terminou: a próxima estimativa se aproxima do que ela levou. */
export function learnTime(stage: WorkStage, seconds: number, quick?: boolean) {
  const usual = usualTimes(quick);
  localStorage.setItem(keyOf(quick), JSON.stringify({ ...usual, [stage]: Math.round((usual[stage] * 0.6 + seconds * 0.4) * 10) / 10 }));
}

const ofScene: WorkStage[] = ["pensar", "desenhar", "corrigir"];

/** Quanto já andou (0 a 1), quantos segundos faltam e se passou bem do costume. A barra só entra na parte seguinte quando ela começa de verdade. */
export function readWork(w: Work, animated: boolean, usual: Record<WorkStage, number>, now = Date.now()) {
  const spent = Math.max(0, now - w.at) / 1000;
  const x = spent / Math.max(1, usual[w.stage]);
  const share = x < 0.8 ? x : 1 - 0.2 * Math.exp(-(x - 0.8) / 0.3);
  const each = ofScene.reduce((s, k) => s + usual[k], 0);
  const scenes = w.scene || animated ? w.n : 0;
  const total = usual.ler + scenes * each;
  const left = Math.max(0, usual[w.stage] - spent);
  const late = x > 1.7;
  if (w.stage === "ler") return { done: (share * usual.ler) / total, left: left + scenes * each, late };
  const before = usual.ler + (w.i - 1) * each;
  const rest = (w.n - w.i) * each;
  const k = ofScene.indexOf(w.stage);
  const sum = (part: WorkStage[]) => part.reduce((s, x) => s + usual[x], 0);
  const ahead = sum(ofScene.slice(k + 1));
  return { done: (before + sum(ofScene.slice(0, k)) + share * usual[w.stage]) / total, left: left + ahead + rest, late };
}

export const leftText = (s: number) => (s > 90 ? `faltam cerca de ${Math.round(s / 60)} minutos` : s > 45 ? "falta cerca de 1 minuto" : s > 12 ? "falta menos de 1 minuto" : "quase pronto");
/** O pedido parece de cena: a barra já conta com o desenho dela. */
export const soundsAnimated = (text: string) => /anima|\bcenas?\b|cen[aá]rio|moviment/i.test(text);
