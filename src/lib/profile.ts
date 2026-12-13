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
type State = { profiles: Profile[]; activeId: string; loaded: boolean };

/** Sem nenhum perfil criado: o app abre em Ajustes › Novo perfil. */
const blankProfile: Profile = {
  id: "", name: "Sem perfil", network: "youtube", link: "", language: "Português (Brasil)", niche: "", audience: "",
  appearance: "", likes: [], avoid: "", numbers: "", lastUse: "",
};
/** Perfis de exemplo do pen: não entram no app real (pedido do usuário, 2026-12-12). */
const seedIds = new Set(profilesSeed.map((p) => p.id));

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

let state: State = { profiles: [], activeId: readJson<string>(ACTIVE_KEY) ?? "", loaded: false };
const listeners = new Set<() => void>();
let loading: Promise<void> | null = null;

function emit(next: State) {
  state = next;
  listeners.forEach((l) => l());
}

const persist = (profiles: Profile[]) => Promise.all(profiles.map((p, order) => db.put<Stored>(COLLECTION, p.id, { ...p, order })));

/** Carrega do banco (uma vez). Os perfis de exemplo do pen que tenham sido gravados saem do banco. */
export function loadProfiles(): Promise<void> {
  loading ??= (async () => {
    let list: Stored[] = await db.list<Stored>(COLLECTION);
    for (const p of list.filter((p) => seedIds.has(p.id))) await db.delete(COLLECTION, p.id);
    list = list.filter((p) => !seedIds.has(p.id));
    if (list.length) list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    else {
      const legacy = readJson<Profile[]>(LEGACY_KEY);
      if (legacy?.length && legacy.some((p) => !seedIds.has(p.id))) {
        list = legacy.filter((p) => !seedIds.has(p.id));
        await persist(list);
      }
    }
    localStorage.removeItem(LEGACY_KEY);
    emit({ ...state, profiles: list, loaded: true });
  })().catch((e) => {
    loading = null;
    emit({ ...state, loaded: true });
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
  if (id === pick(state).id) return;
  emit({ ...state, profiles: state.profiles.filter((p) => p.id !== id) });
  await db.delete(COLLECTION, id);
}

/** Troca o perfil ativo e marca a hora do uso (base do "Ordenar por: último uso"). */
export function setActiveProfile(id: string) {
  localStorage.setItem(ACTIVE_KEY, JSON.stringify(id));
  const now = Date.now();
  const profiles = state.profiles.map((p) => (p.id === id ? { ...p, usedAt: now } : p));
  emit({ ...state, activeId: id, profiles });
  const p = profiles.find((x) => x.id === id);
  if (p) void db.put<Stored>(COLLECTION, p.id, { ...p, order: profiles.indexOf(p) });
}

/** "último uso: agora / hoje / ontem / há N dias", a partir da hora gravada. */
export function lastUseLabel(p: Profile, active: boolean) {
  if (active) return "em uso agora";
  if (!p.usedAt) return "ainda não usado";
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(p.usedAt).setHours(0, 0, 0, 0)) / 86_400_000);
  return `último uso: ${days <= 0 ? "hoje" : days === 1 ? "ontem" : days < 14 ? `há ${days} dias` : `há ${Math.floor(days / 7)} semanas`}`;
}

const pick = (s: State) => s.profiles.find((p) => p.id === s.activeId) ?? s.profiles[0] ?? blankProfile;

/** Perfil ativo agora. Sem nenhum perfil, devolve um perfil vazio (id ""). */
export const activeProfile = (): Profile => pick(state);

export function useProfiles() {
  const s = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
  return { profiles: s.profiles, activeId: pick(s).id, active: pick(s), loaded: s.loaded };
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
