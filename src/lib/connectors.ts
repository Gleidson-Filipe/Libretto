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

export type Usage = { id: string; used: number; limit: number; unit: string; renews: string; real: boolean };

/** Créditos das fontes com chave: saldo real quando a API informa, senão a contagem do app. */
export function sourceUsage(): Promise<Usage[]> {
  if (!inTauri) return Promise.resolve([]);
  return invoke<Usage[]>("source_usage");
}

/** Permissão do Google para ler a cota oficial do YouTube (Cloud Monitoring). */
export function googleConnected(): Promise<boolean> {
  if (!inTauri) return Promise.resolve(true);
  return invoke<boolean>("google_connected");
}
export function googleConnect(): Promise<void> {
  return invoke("google_connect");
}

/** Avisa a cada gasto de cota (o backend emite "source-usage"). Devolve a função que para de ouvir. */
export async function onUsage(cb: () => void): Promise<() => void> {
  if (!inTauri) return () => {};
  const { listen } = await import("@tauri-apps/api/event");
  return listen("source-usage", cb);
}

export type Sample ={ title: string; url: string };

/** Texto da documentação da API: lê o link, ou acha as páginas pelo nome. */
export function connectorDocs(name: string, link: string): Promise<string> {
  if (!inTauri) return Promise.reject(new Error("só funciona dentro do app"));
  return invoke<string>("connector_docs", { name, link: link.trim() || null });
}

/** Testa o conector com a chave digitada, antes de ela ir para o cofre. */
export function tryConnector(connector: Connector, key: string, query: string): Promise<Sample[]> {
  return invoke<Sample[]>("connector_try", { connector, key: key.trim() || null, query });
}

export type Detected ={ connector: Connector; key: string | null; sample: { title: string; url: string }[] };

/** Reconhece uma API de busca a partir da URL colada. `key`: se a chave não está na URL. */
export function detectConnector(url: string, key?: string): Promise<Detected> {
  if (!inTauri) return Promise.reject(new Error("o reconhecimento só roda dentro do app"));
  return invoke<Detected>("connector_detect", { url, key: key || null });
}
