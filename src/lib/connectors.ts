/**
 * Fontes de pesquisa sem IA (SPEC §4.1, §6.3). As da tabela de Ajustes têm conector fixo no Rust.
 * "Adicionar fonte" aceita qualquer API de busca: o criador cola a URL e o algoritmo do Rust
 * (`connector_detect`) reconhece a busca, a chave e os campos. Ao colar a chave, o app testa sozinho.
 */
import { invoke } from "@tauri-apps/api/core";
import { db, type Connector } from "./backend";
import { inTauri } from "./window";

const COLLECTION = "connectors";

export const listConnectors = () => db.list<Connector>(COLLECTION);
export const saveConnector = (c: Connector) => db.put(COLLECTION, c.id, c);
export const deleteConnector = (id: string) => db.delete(COLLECTION, id);

/** Roda uma busca curta na fonte. Resolve com o número de resultados; rejeita com o motivo. */
/** Firecrawl Local instalado nesta máquina (lê páginas sem chave). */
export function readerLocal(): Promise<boolean> {
  if (!inTauri) return Promise.resolve(false);
  return invoke<boolean>("reader_status");
}

export function checkSource(id: string, custom?: Connector): Promise<number> {
  if (!inTauri) return Promise.reject(new Error("a verificação só roda dentro do app"));
  return invoke<number>("source_check", { id, custom });
}

export type Detected = { connector: Connector; key: string | null; sample: { title: string; url: string }[] };

/** Reconhece uma API de busca a partir da URL colada. `key`: se a chave não está na URL. */
export function detectConnector(url: string, key?: string): Promise<Detected> {
  if (!inTauri) return Promise.reject(new Error("o reconhecimento só roda dentro do app"));
  return invoke<Detected>("connector_detect", { url, key: key || null });
}
