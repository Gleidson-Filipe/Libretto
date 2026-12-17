/**
 * Mapa do nicho a partir da busca real, sem IA: agrupa os outliers por território (âncoras)
 * e por fórmula do título (formatos, quando o Grupo já classificou) e calcula as contas.
 */
import type { Outlier } from "./data";
import type { Anchor, FormatRow, Trend } from "./supportData";

const median = (v: number[]) => {
  if (!v.length) return 0;
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const dec = (n: number) => n.toFixed(1).replace(".", ",");
const words = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/\W+/).filter((w) => w.length > 3);

/** `ownTitles`: títulos dos projetos do criador; território sem nenhum deles = lacuna. */
export function liveAnchors(videos: Outlier[], ownTitles: string[]): Anchor[] {
  const all = median(videos.map((v) => v.mult)) || 1;
  const own = new Set(ownTitles.flatMap(words));
  const groups = new Map<string, Outlier[]>();
  for (const v of videos) groups.set(v.territory, [...(groups.get(v.territory) ?? []), v]);
  const rows = [...groups].map(([name, list], i) => {
    const med = median(list.map((v) => v.mult));
    const lift = med / all;
    const top = [...list].sort((a, b) => b.mult - a.mult)[0];
    return {
      id: `l${i}`,
      name,
      ingredient: "Território",
      videos: String(list.length),
      channels: String(new Set(list.map((v) => v.channel)).size),
      outliers: `${list.length} de ${list.length}`,
      outlierCount: list.length,
      median: `${Math.round(med)}×`,
      lift: dec(lift),
      gap: !words(name).some((w) => own.has(w)),
      detail: `Maior outlier: “${top.title}” (${top.channel}, ${top.mult}×). ${list.length} vídeos de ${new Set(list.map((v) => v.channel)).size} canais neste território.`,
      score: lift * Math.log2(list.length + 1),
    };
  });
  rows.sort((a, b) => b.score - a.score);
  return rows.map(({ score: _s, ...r }, i) => ({ ...r, opportunity: i === 0 && r.gap }));
}

/** Formatos: só os vídeos que o Grupo já classificou têm fórmula. */
export function liveFormats(videos: Outlier[]): FormatRow[] {
  const groups = new Map<string, Outlier[]>();
  for (const v of videos) if (v.format && v.format !== "—") groups.set(v.format, [...(groups.get(v.format) ?? []), v]);
  return [...groups].map(([formula, list], i) => {
    const days = median(list.map((v) => v.days ?? 90));
    const trend: Trend = days < 45 ? "alta" : days < 120 ? "estavel" : "saturando";
    const top = [...list].sort((a, b) => b.mult - a.mult)[0];
    return {
      id: `lf${i}`,
      ids: list.map((v) => v.id),
      thumb: top.thumb,
      name: top.angle && top.angle !== "—" ? top.angle : top.theme,
      structure: `${list.length} vídeo(s) · gatilho ${top.trigger}`,
      formula,
      videos: String(list.length),
      channels: String(new Set(list.map((v) => v.channel)).size),
      median: `${Math.round(median(list.map((v) => v.mult)))}×`,
      trend,
      detail: `Maior outlier: “${top.title}” (${top.mult}×). Situação pela idade mediana dos vídeos: ${Math.round(days)} dias.`,
    };
  });
}
