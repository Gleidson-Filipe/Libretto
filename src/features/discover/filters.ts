// Filtros dos Outliers (SPEC §4.14, variação A "tudo à mostra"). Valem na hora sobre a lista;
// para ampliar (período maior, outro país), "Buscar de novo".
import type { Option } from "../../components/Choice";
import type { Outlier } from "./data";

export type Filters = {
  /** Atalho de período em dias; 0 = qualquer data; -1 = período escolhido no calendário. */
  maxDays: number;
  /** AAAA-MM-DD, só com maxDays = -1 ("to" vazio = hoje). */
  from: string;
  to: string;
  minViews: number;
  minMult: number;
  format: "todos" | "longo" | "short";
  duration: string;
  subs: string;
  channelViews: string;
  /** "" = Global (prioridade ao idioma do perfil). */
  country: string;
};

export const defaultFilters: Filters = {
  maxDays: 183, from: "", to: "", minViews: 10_000, minMult: 5,
  format: "todos", duration: "qualquer", subs: "qualquer", channelViews: "qualquer", country: "",
};

export const periods: Option[] = [[7, "Últimos 7 dias"], [30, "Últimos 30 dias"], [91, "Últimos 3 meses"], [183, "Últimos 6 meses"], [365, "Último ano"], [0, "Qualquer data"]];
export const viewFloors: Option[] = [[1000, "Mais de mil"], [10000, "Mais de 10 mil"], [50000, "Mais de 50 mil"], [100000, "Mais de 100 mil"], [1000000, "Mais de 1 mi"]];
export const multFloors: Option[] = [[2, "2–500×"], [3, "3–500×"], [5, "5–500×"], [10, "10–500×"], [20, "20–500×"]];
export const formats: Option[] = [["todos", "Todos"], ["longo", "Longo"], ["short", "Short"]];

type Band = [id: string, label: string, min: number, max: number];
const bandOptions = (bands: Band[]): Option[] => bands.map(([id, label]) => [id, label]);

const durationBands: Band[] = [
  ["qualquer", "Qualquer", 0, Infinity], ["lt5", "Menos de 5 min", 0, 299], ["5-15", "De 5 a 15 min", 300, 900],
  ["15-60", "De 15 a 60 min", 901, 3600], ["gt60", "Mais de 1 hora", 3601, Infinity],
];
const subsBands: Band[] = [
  ["qualquer", "Qualquer", 0, Infinity], ["1k", "Até 1 mil", 0, 1000], ["1k-10k", "1 mil a 10 mil", 1000, 10_000],
  ["10k-50k", "10 mil a 50 mil", 10_000, 50_000], ["50k-100k", "50 mil a 100 mil", 50_000, 100_000],
  ["100k-500k", "100 mil a 500 mil", 100_000, 500_000], ["500k-1m", "500 mil a 1 mi", 500_000, 1_000_000], ["1m", "Mais de 1 mi", 1_000_000, Infinity],
];
const channelViewBands: Band[] = [
  ["qualquer", "Qualquer", 0, Infinity], ["100k", "Até 100 mil", 0, 100_000], ["100k-1m", "100 mil a 1 mi", 100_000, 1_000_000],
  ["1m-10m", "1 mi a 10 mi", 1_000_000, 10_000_000], ["10m-100m", "10 mi a 100 mi", 10_000_000, 100_000_000], ["100m", "Mais de 100 mi", 100_000_000, Infinity],
];
export const durations = bandOptions(durationBands);
export const subsRanges = bandOptions(subsBands);
export const channelViewRanges = bandOptions(channelViewBands);

/** País da busca: código (gl), idioma da página (hl) e língua para traduzir o termo. */
export const countries: [code: string, name: string, hl: string, language: string][] = [
  ["", "Global", "", ""],
  ["BR", "Brasil", "pt", "português do Brasil"], ["US", "Estados Unidos", "en", "inglês"], ["GB", "Reino Unido", "en", "inglês"],
  ["ES", "Espanha", "es", "espanhol"], ["MX", "México", "es", "espanhol"], ["AR", "Argentina", "es", "espanhol"],
  ["CO", "Colômbia", "es", "espanhol"], ["CL", "Chile", "es", "espanhol"], ["PE", "Peru", "es", "espanhol"],
  ["PT", "Portugal", "pt", "português de Portugal"], ["FR", "França", "fr", "francês"], ["DE", "Alemanha", "de", "alemão"],
  ["IT", "Itália", "it", "italiano"], ["NL", "Países Baixos", "nl", "holandês"], ["PL", "Polônia", "pl", "polonês"],
  ["RU", "Rússia", "ru", "russo"], ["UA", "Ucrânia", "uk", "ucraniano"], ["TR", "Turquia", "tr", "turco"],
  ["JP", "Japão", "ja", "japonês"], ["KR", "Coreia do Sul", "ko", "coreano"], ["IN", "Índia", "hi", "hindi"],
  ["ID", "Indonésia", "id", "indonésio"], ["CA", "Canadá", "en", "inglês"], ["AU", "Austrália", "en", "inglês"],
];
export const countryOptions: Option[] = countries.map(([code, name]) => [code, name]);
export const countryOf = (code: string) => countries.find(([c]) => c === code) ?? countries[0];

const band = (bands: Band[], id: string) => bands.find(([b]) => b === id) ?? bands[0];
const inBand = (bands: Band[], id: string, v: number | undefined) => {
  const [, , min, max] = band(bands, id);
  return v === undefined || (v >= min && v <= max);
};

const SHORT_MAX = 180;

const isoDay = (d: Date) => d.toISOString().slice(0, 10);
export const today = () => isoDay(new Date());
export const daysAgo = (n: number) => isoDay(new Date(Date.now() - n * 86_400_000));

/** Começo e fim do período (AAAA-MM-DD); começo vazio = qualquer data. */
export function dateWindow(f: Filters): { from: string; to: string } {
  if (f.maxDays === -1) return { from: f.from, to: f.to || today() };
  return { from: f.maxDays > 0 ? daysAgo(f.maxDays) : "", to: today() };
}

/** Quantos dias para trás a busca precisa cobrir (filtro do próprio YouTube). */
export function searchDays(f: Filters): number | undefined {
  const { from } = dateWindow(f);
  if (!from) return undefined;
  return Math.ceil((Date.now() - Date.parse(from)) / 86_400_000);
}

/** O vídeo passa nos filtros? Dado que a fonte não informou não reprova. */
export function passes(o: Outlier, f: Filters): boolean {
  if (o.mult < f.minMult || (o.viewCount ?? Infinity) <= f.minViews) return false;
  const { from, to } = dateWindow(f);
  const date = o.date ?? (o.days !== undefined ? daysAgo(o.days) : undefined);
  if (date && ((from && date < from) || date > to)) return false;
  const d = o.durationSecs;
  if (d !== undefined && d > 0) {
    if (f.format === "short" && d > SHORT_MAX) return false;
    if (f.format === "longo" && d <= SHORT_MAX) return false;
    if (!inBand(durationBands, f.duration, d)) return false;
  }
  return inBand(subsBands, f.subs, o.subs) && inBand(channelViewBands, f.channelViews, o.channelViews);
}

const label = (opts: Option[], v: number | string) => opts.find(([k]) => k === v)?.[1] ?? "";
const shortDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "").replace(" de ", " ");

/** Texto curto de cada filtro, para o botão. */
export function valueText(f: Filters) {
  const dates = f.maxDays === -1 ? `${f.from ? shortDate(f.from) : "…"} – ${f.to ? shortDate(f.to) : "hoje"}` : label(periods, f.maxDays);
  return {
    dates,
    format: label(formats, f.format),
    duration: label(durations, f.duration),
    views: label(viewFloors, f.minViews),
    mult: label(multFloors, f.minMult),
    subs: label(subsRanges, f.subs),
    channelViews: label(channelViewRanges, f.channelViews),
    country: countryOf(f.country)[1],
  };
}

/** Frase dos filtros atuais, para o estado vazio. */
export function describe(f: Filters) {
  const v = valueText(f);
  return `${v.dates.toLowerCase()}, ${v.views.toLowerCase()} views, ${v.mult}`;
}

/** Filtros antigos gravados (só período, views e multiplicador) ganham os campos novos. */
export const withDefaults = (f: Partial<Filters> | undefined): Filters => ({ ...defaultFilters, ...(f ?? {}) });
