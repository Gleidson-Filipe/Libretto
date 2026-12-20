import type { VideoType } from "./data";

/** Ficha do título (SPEC §4.3), serializável: vai para o documento do projeto. */
export type Ficha = {
  title: string;
  type: VideoType;
  rows: { label: string; title: string; body?: string }[];
  checks: { ok: boolean; text: string }[];
  /** Jogada sugerida para a verificação que falhou ("" quando as quatro passam). */
  checkNote: string;
  /** O título com a jogada aplicada ("Ver antes e depois"); vazio quando não há jogada. */
  after?: string;
  /** "Subir a ideia" (PDF do Faraday, p. 27): degrau 0 = título original; os seguintes = jogada + revisão, até passar nas quatro. */
  climb?: { move: string; title: string; checks: boolean[]; reasons?: string[] }[];
  /** Degrau que o juiz às cegas publicaria (-1 = sem juiz). */
  pick?: number;
  ladder: string[];
  ladderNiche: number;
  ladderIdea: number;
  /** Falas do público, com o multiplicador do vídeo de onde saíram. */
  quotes: { mult: number; text: string }[];
  /** Vídeos de referência do grupo (inspiração; nada é copiado). */
  group: { id: string; title: string; channel: string; views: string; mult: number }[];
  comments: number;
  /** false = leitura de exemplo, sem IA. */
  live: boolean;
};
