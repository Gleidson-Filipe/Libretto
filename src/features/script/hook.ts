/**
 * O hook à parte do resto do roteiro (correção do usuário, 2026-12-28: "sempre com essas analogias estranhas").
 * Um agente só escreve aberturas, sem ver a forma do vídeo, para não herdar a encenação dela;
 * outro, às cegas, ouve só o título e as aberturas embaralhadas e escolhe.
 */
export type Hook = { how: string; text: string };
type Ask = <T>(task: "escrita" | "revisores", system: string, prompt: string) => Promise<T>;
type Heard = { letra: string; entendi?: string; entendeu?: boolean; encenacao?: string; estranho?: string; clique?: boolean; fico?: number };

/** ~10 s de fala, com uma folga pequena (a regra do hook); "umas 30" no pedido, a IA passava de 45. */
const MOST = 34;
const size = (t: string) => t.split(/\s+/).filter(Boolean).length;

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const passed = (h: Heard) => h.entendeu === true && h.clique === true && !str(h.encenacao) && !str(h.estranho);

async function listen(ask: Ask, judge: string, title: string, audience: string, hooks: Hook[]) {
  const order = hooks.map((_, i) => i).sort(() => Math.random() - 0.5);
  const r = await ask<{ hooks?: Heard[] }>(
    "revisores",
    judge,
    `Título em que você clicou: “${title}”. Você é: ${audience}.\n\nAberturas:\n${order.map((i, k) => `${String.fromCharCode(65 + k)}: ${hooks[i].text}`).join("\n")}\n\n` +
      `Julgue todas seguindo a skill. Responda somente com JSON válido: {"hooks":[{"letra":"A","entendi":"","entendeu":true,"encenacao":"","estranho":"","clique":true,"fico":0}]}`,
  );
  return (r.hooks ?? [])
    .flatMap((h) => {
      const hook = hooks[order[str(h.letra).toUpperCase().charCodeAt(0) - 65]];
      return hook ? [{ hook, heard: h, ok: passed(h), stay: Number(h.fico) || 0 }] : [];
    })
    .sort((a, b) => Number(b.ok) - Number(a.ok) || b.stay - a.stay);
}

/** As duas melhores aberturas (a primeira entra no roteiro). Se nenhuma passar no juiz, escreve mais uma leva, com os motivos. */
export async function chooseHooks(ask: Ask, o: { writer: string; judge: string; context: string; title: string; audience: string }): Promise<Hook[]> {
  const write = async (extra = "") => {
    const r = await ask<{ hooks?: Hook[] }>(
      "escrita",
      o.writer,
      `${o.context}\nEscreva só a abertura deste vídeo: o que se ouve nos primeiros 10 segundos (no máximo 30 palavras; acima de ${MOST} é descartada). ` +
        `Antes, responda em "clicou" o que a pessoa quer de verdade ao clicar neste título, e em "novo" qual ideia do briefing ou da pesquisa ela ainda não ouviu e que muda o jeito de ver o problema. ` +
        `Depois escreva 6 aberturas, cada uma por um caminho diferente da skill (em "how", diga qual), todas partindo daí e ditas do jeito que o criador diria a um amigo. ` +
        `Passe cada uma pelas seções "Teste do ouvido" e "Sem encenação" e troque a que reprovar. O vídeo continua depois dela: nada de resumir o resto.${extra}\n` +
        `JSON: {"clicou":"","novo":"","hooks":[{"how":"","text":""}]}`,
    );
    const all = (r.hooks ?? []).filter((h) => str(h?.text)).map((h) => ({ how: str(h.how), text: str(h.text) }));
    const short = all.filter((h) => size(h.text) <= MOST);
    // Nenhuma coube: segue com a mais curta, para o roteiro não ficar sem abertura.
    return short.length ? short : all.sort((a, b) => size(a.text) - size(b.text)).slice(0, 1);
  };
  const first = await write();
  if (!first.length) return [];
  const heard = await listen(ask, o.judge, o.title, o.audience, first);
  if (!heard.length || heard[0].ok) return (heard.length ? heard.filter((h) => h.ok).map((h) => h.hook) : first).slice(0, 2);
  const why = heard
    .map(({ hook, heard: h }) => `- “${hook.text}”: ${[str(h.encenacao) && `encenação em “${str(h.encenacao)}”`, str(h.estranho) && `soou estranho “${str(h.estranho)}”`, h.entendeu !== true && "não entendi do que se trata", h.clique !== true && "não é o vídeo que o título vendeu, ou só repetiu o título"].filter(Boolean).join("; ")}`)
    .join("\n");
  const second = await write(`\n\nUm espectador ouviu a leva anterior e recusou todas:\n${why}\nVenha por outro caminho, mais direto; trocar palavras delas não serve.`);
  const again = second.length ? await listen(ask, o.judge, o.title, o.audience, second) : [];
  const all = [...again, ...heard].sort((a, b) => Number(b.ok) - Number(a.ok) || b.stay - a.stay);
  return all.map((h) => h.hook).slice(0, 2);
}
