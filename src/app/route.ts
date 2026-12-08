/**
 * Contrato de navegação do app. Cada área (feature) recebe `ScreenProps` e desenha
 * o próprio "Painel" (aside.panel, se houver) e a "Área principal" (main.main).
 * A moldura (barra de título + trilho) é do App.
 */

export type Theme = "light" | "dark";

export type ProjectStep = "briefing" | "pesquisa" | "roteiro" | "topicos";
export type SettingsSection = "perfis" | "novo-perfil" | "ia" | "fontes" | "aparencia" | "atalhos";

export type Route =
  | { area: "projetos" }
  | { area: "descobrir" }
  | { area: "projeto"; step: ProjectStep }
  | { area: "ajustes"; section: SettingsSection };

/** Tipo de vídeo do projeto aberto: o Guia troca a etapa Roteiro por Tópicos. */
export type ProjectKind = "long" | "short" | "guia";

export type OpenProject = {
  /** Chave do documento do projeto no SQLite (coleção "projects"). */
  id: string;
  title: string;
  kind: ProjectKind;
};

export type ScreenProps = {
  route: Route;
  go: (r: Route) => void;
  /** Painel recolhível (Ctrl+B). Quando falso, a feature não desenha o aside. */
  panelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  project: OpenProject;
  /** Parâmetro de revisão `?ver=` (ex.: "claro-pesquisa-achados"), para abrir direto num estado do pen. */
  ver: string;
};

export const ver = new URLSearchParams(location.search).get("ver") ?? "";

/** Rota inicial a partir de `?ver=` (só para revisar contra o pen). */
export function startRoute(v: string): Route {
  if (v.includes("ajustes")) {
    // "aparencia" antes de "ia": "ia" aparece dentro de "aparencia".
    const sections: SettingsSection[] = ["novo-perfil", "aparencia", "perfis", "ia", "fontes", "atalhos"];
    return { area: "ajustes", section: sections.find((s) => v.includes(s)) ?? "perfis" };
  }
  if (v.includes("briefing")) return { area: "projeto", step: "briefing" };
  if (v.includes("pesquisa")) return { area: "projeto", step: "pesquisa" };
  if (v.includes("roteiro")) return { area: "projeto", step: "roteiro" };
  if (v.includes("topicos")) return { area: "projeto", step: "topicos" };
  if (v.includes("projetos")) return { area: "projetos" };
  return { area: "descobrir" };
}
