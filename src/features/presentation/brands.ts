import type { CSSProperties } from "react";
import { brandData } from "./brandData";
import { contrast } from "./deck";

/** Logo guardado em `Card.icon` como `marca:youtube`. */
export type BrandId = keyof typeof brandData;
const MARK = "marca:";
export const brandIcon = (id: BrandId) => MARK + id;
/** O Instagram é o único com degradê; os outros usam a cor oficial. */
const fills: Partial<Record<BrandId, string>> = { instagram: "linear-gradient(45deg, #feda75, #fa7e1e 22%, #d62976 52%, #962fbf 78%, #4f5bd5)" };

export function brandOf(icon: string | undefined) {
  if (!icon?.startsWith(MARK)) return;
  const id = icon.slice(MARK.length) as BrandId;
  if (!Object.hasOwn(brandData, id)) return;
  const [name, color, path] = brandData[id];
  return {
    name, path, css: fills[id] ?? color, on: contrast(color, "#ffffff") < 1.75 ? "#16181a" : "#ffffff",
    /** Sem fundo, a marca escura sumiria no canvas escuro: usa a cor do texto solto. */ bare: contrast(color, "#000000") < 2.6 ? "var(--c-loose)" : color,
  };
}
/** Cores da marca para o CSS; ícone comum fica com as do cartão. */
export const brandVars = (icon: string | undefined) => {
  const b = brandOf(icon);
  return (b ? { "--m": b.css, "--m-on": b.on, "--m-bare": b.bare } : {}) as CSSProperties;
};
