/** Dados reais do funil (yt-dlp + IA). Sem busca real, as telas mostram os exemplos do pen. */
import { useRef, useState } from "react";
import {
  adaptVideo, buildFicha, defaultFilters, emptyRaio, generateCandidates, groupKey, message, newJob, readComments, readGroup,
  searchOtherNiches, searchOutliers, seedRaio, type Adaptation, type Filters, type Funnel, type Job, type OtherVideo, type Raio,
} from "./api";
import { outliers, type Candidate, type Outlier } from "./data";
import type { Ficha } from "./fichaTypes";
import { ver } from "../../app/route";

const start = {
  live: false,
  videos: ver ? outliers : [],
  scanned: 0,
  channels: 0,
  funnel: null as Funnel | null,
  common: null as string[] | null,
  raio: seedRaio as Raio,
  others: null as OtherVideo[] | null,
  picked: null as OtherVideo | null,
  adaptation: null as Adaptation | null,
  ficha: null as Ficha | null,
  status: null as string | null,
  /** Tema da última busca ("" = nicho todo). */
  theme: "",
};

export function useLive() {
  const [data, setData] = useState(start);
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const job = useRef<Job>(newJob());
  const set = (patch: Partial<typeof start>) => setData((d) => ({ ...d, ...patch }));

  /** Roda uma tarefa cancelando a anterior; o erro aparece no lugar do status. */
  async function run(label: string, task: (j: Job) => Promise<void>) {
    job.current.cancel();
    const j = (job.current = newJob());
    set({ status: label });
    try {
      await task(j);
      if (!j.cancelled) set({ status: null });
    } catch (e) {
      if (!j.cancelled) set({ status: message(e) });
    }
  }

  return {
    ...data,
    filters,
    setFilters,
    reset() {
      job.current.cancel();
      setData(start);
    },
    search(theme: string) {
      set({ live: true, theme, videos: [], scanned: 0, channels: 0, common: null, raio: emptyRaio, others: null, picked: null, adaptation: null });
      void run("Buscando…", async (j) => {
        const out = await searchOutliers(j, theme, filters, (status) => set({ status }));
        set({ videos: out.outliers, scanned: out.scanned, channels: out.channels, funnel: out.funnel ?? null });
      });
    },
    read(videos: Outlier[]) {
      void run("Lendo os títulos do grupo…", async (j) => {
        const r = await readGroup(j, videos);
        setData((d) => ({ ...d, common: r.common, videos: d.videos.map((v) => ({ ...v, ...r.pieces[v.id] })) }));
      });
    },
    /** Raio-x dos comentários e primeiros candidatos. */
    title(videos: Outlier[], add: (list: Candidate[]) => void) {
      if (data.raio.key === groupKey(videos)) return;
      void run("Lendo os comentários do grupo…", async (j) => {
        const raio = await readComments(j, videos);
        set({ raio, status: "Criando os candidatos…" });
        add(await generateCandidates(j, { videos, raio, signals: [], existing: [] }));
      });
    },
    more(videos: Outlier[], signals: string[], existing: string[], add: (list: Candidate[]) => void) {
      void run("Criando mais candidatos…", async (j) => add(await generateCandidates(j, { videos, raio: data.raio, signals, existing })));
    },
    /** `again`: busca de novo mesmo já tendo a lista (botão "Buscar de novo"). */
    others_(videos: Outlier[], typed: string, again = false) {
      if (!typed && !again && data.others) return;
      void run("Procurando em outros nichos…", async (j) => set({ others: await searchOtherNiches(j, videos, typed), picked: null, adaptation: null }));
    },
    adapt(video: OtherVideo, mode: "variaveis" | "angulo", videos: Outlier[], signals: string[], existing: string[]) {
      set({ picked: video, adaptation: null });
      void run("Adaptando o título…", async (j) => set({ adaptation: await adaptVideo(j, { video, mode, videos, signals, existing }) }));
    },
    buildFicha(candidate: Candidate, videos: Outlier[]) {
      set({ ficha: null });
      void run("Montando a ficha…", async (j) => set({ ficha: await buildFicha(j, { candidate, videos, raio: data.raio }) }));
    },
  };
}

export type Live = ReturnType<typeof useLive>;
