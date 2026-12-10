/**
 * Perfis do app (SPEC §4.1), guardados no SQLite (coleção "profiles"). Qualquer área lê o perfil
 * ativo com `activeProfile()` (nicho, idioma, rede) ou, em React, com `useProfiles()`.
 */
import { useSyncExternalStore } from "react";
import { networkName, profilesSeed, type Profile } from "../features/settings/data";
import { db } from "./backend";

export type { Profile };

const COLLECTION = "profiles";
const ACTIVE_KEY = "libretto.settings.activeProfile";
/** Onde a versão anterior guardava a lista; migrada para o banco na primeira abertura. */
const LEGACY_KEY = "libretto.settings.profiles";

type Stored = Profile & { order?: number };
type State = { profiles: Profile[]; activeId: string };

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

let state: State = { profiles: profilesSeed, activeId: readJson<string>(ACTIVE_KEY) ?? profilesSeed[0].id };
const listeners = new Set<() => void>();
let loading: Promise<void> | null = null;

function emit(next: State) {
  state = next;
  listeners.forEach((l) => l());
}

const persist = (profiles: Profile[]) => Promise.all(profiles.map((p, order) => db.put<Stored>(COLLECTION, p.id, { ...p, order })));

/** Carrega do banco (uma vez). Sem nada salvo, ficam os perfis de exemplo do pen. */
export function loadProfiles(): Promise<void> {
  loading ??= (async () => {
    let list: Stored[] = await db.list<Stored>(COLLECTION);
    if (list.length) list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    else {
      const legacy = readJson<Profile[]>(LEGACY_KEY);
      if (legacy?.length) {
        await persist(legacy);
        list = legacy;
      }
    }
    localStorage.removeItem(LEGACY_KEY);
    if (list.length) emit({ ...state, profiles: list });
  })().catch((e) => {
    loading = null;
    console.error("Não foi possível carregar os perfis:", e);
  });
  return loading;
}

export async function saveProfiles(update: (current: Profile[]) => Profile[]): Promise<void> {
  await loadProfiles();
  const profiles = update(state.profiles);
  emit({ ...state, profiles });
  await persist(profiles);
}

/** Apaga um perfil do banco (nunca o ativo nem o último). */
export async function deleteProfile(id: string): Promise<void> {
  await loadProfiles();
  if (id === pick(state).id || state.profiles.length < 2) return;
  emit({ ...state, profiles: state.profiles.filter((p) => p.id !== id) });
  await db.delete(COLLECTION, id);
}

export function setActiveProfile(id: string) {
  localStorage.setItem(ACTIVE_KEY, JSON.stringify(id));
  emit({ ...state, activeId: id });
}

const pick = (s: State) => s.profiles.find((p) => p.id === s.activeId) ?? s.profiles[0];

/** Perfil ativo agora. Antes de `loadProfiles()` terminar, pode ainda ser o de exemplo. */
export const activeProfile = (): Profile => pick(state);

export function useProfiles() {
  const s = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
  return { profiles: s.profiles, activeId: pick(s).id, active: pick(s) };
}

/** Formato usado no topo dos painéis e na barra de título. */
export function channelOf(p: Profile) {
  const words = p.name.split(/\s+/).filter((w) => w.length > 2);
  return {
    name: p.name,
    initials: (words.length ? words : [p.name]).slice(0, 2).map((w) => w[0]).join("").toUpperCase(),
    network: networkName[p.network],
    language: p.language.split(" (")[0].toLowerCase(),
  };
}

void loadProfiles();
