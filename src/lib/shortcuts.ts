/**
 * Atalhos de Ajustes › Atalhos valendo no app. Padrão em settings/data.ts; o que o usuário
 * trocou fica em localStorage "libretto.settings.shortcuts".
 */
import { shortcutGroups, type Combo } from "../features/settings/data";

const keyNames: Record<string, string> = {
  ArrowRight: "→", ArrowLeft: "←", ArrowUp: "↑", ArrowDown: "↓", " ": "Espaço", Escape: "Esc", Delete: "Del",
  PageDown: "PgDn", PageUp: "PgUp", Control: "Ctrl",
};

/** Lê a combinação de um keydown (inclui as teclas de um passador de slides: PgDn, PgUp, setas, F5, Esc). */
export function comboOf(e: KeyboardEvent): Combo | null {
  if (["Control", "Shift", "Alt", "Meta"].includes(e.key)) return null;
  const keys: string[] = [];
  if (e.ctrlKey) keys.push("Ctrl");
  if (e.altKey) keys.push("Alt");
  if (e.shiftKey) keys.push("Shift");
  keys.push(keyNames[e.key] ?? (e.key.length === 1 ? e.key.toUpperCase() : e.key));
  return keys;
}

function combosFor(id: string): Combo[] {
  try {
    const o = JSON.parse(localStorage.getItem("libretto.settings.shortcuts") ?? "null") as Record<string, Combo[]> | null;
    if (o?.[id]) return o[id];
  } catch {
    /* usa o padrão */
  }
  return shortcutGroups.flatMap((g) => g.items).find((i) => i.id === id)?.combos ?? [];
}

/** A combinação em vigor, escrita para um menu ("Ctrl+D"); `index` escolhe a do "ou". */
export const comboText = (id: string, index = 0) => combosFor(id)[index]?.join("+");

/**
 * Índice da combinação do atalho `id` que o evento aperta (0 = primeira, 1 = a do "ou"), ou -1.
 * "1–3" casa com 1, 2 ou 3 e devolve o número em `digit`.
 */
export function hit(e: KeyboardEvent, id: string): { index: number; digit?: number } | null {
  const got = comboOf(e);
  if (!got) return null;
  const combos = combosFor(id);
  for (let i = 0; i < combos.length; i++) {
    const want = combos[i];
    if (want.length !== got.length) continue;
    let digit: number | undefined;
    const ok = want.every((k, j) => {
      const range = k.match(/^(\d)–(\d)$/);
      if (range) {
        const n = Number(got[j]);
        if (n >= Number(range[1]) && n <= Number(range[2])) {
          digit = n;
          return true;
        }
        return false;
      }
      return k.toUpperCase() === got[j].toUpperCase();
    });
    if (ok) return { index: i, digit };
  }
  return null;
}

export const isTyping = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null;
  return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
};
