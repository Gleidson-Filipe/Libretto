// Prepara os programas que vão dentro do Libretto (Tauri "externalBin"), para quem baixar o app
// não precisar instalar nada: yt-dlp (coleta do YouTube) e Firecrawl Local (leitura de páginas).
// Roda antes do `tauri dev` e do `tauri build`; se o arquivo já existe, não faz nada.
import { execSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const triple = execSync("rustc -vV").toString().match(/host: (\S+)/)[1];
const ext = process.platform === "win32" ? ".exe" : "";
const dir = join(import.meta.dirname, "..", "src-tauri", "binaries");
mkdirSync(dir, { recursive: true });
const target = (name) => join(dir, `${name}-${triple}${ext}`);

// yt-dlp: executável oficial, sem Python. No build do instalador vem sempre a última versão;
// depois de instalado, o app o atualiza sozinho uma vez por dia (youtube::keep_updated).
const ytdlp = target("yt-dlp");
const building = process.env.npm_lifecycle_event !== "dev" && process.argv.includes("--build");
if (!existsSync(ytdlp) || building) {
  const asset = process.platform === "win32" ? "yt-dlp.exe" : process.platform === "darwin" ? "yt-dlp_macos" : "yt-dlp_linux";
  console.log(`[sidecars] baixando ${asset}…`);
  const res = await fetch(`https://github.com/yt-dlp/yt-dlp/releases/latest/download/${asset}`);
  if (!res.ok) throw new Error(`yt-dlp: download falhou (${res.status})`);
  writeFileSync(ytdlp, Buffer.from(await res.arrayBuffer()), { mode: 0o755 });
}

// Firecrawl Local: binário Rust do repositório oficial (AGPL-3.0, sem alterações).
// Ele não se atualiza sozinho: a cada dev/build, confere a versão no crates.io e recompila se houver nova.
const fc = target("firecrawl-local");
const installed = join(homedir(), ".cargo", "bin", `firecrawl-local${ext}`);
const version = (bin) => {
  try {
    return execSync(`"${bin}" --version`).toString().trim().split(" ").pop();
  } catch {
    return null;
  }
};
const latest = await fetch("https://crates.io/api/v1/crates/firecrawl-local", { headers: { "user-agent": "libretto-build" } })
  .then((r) => r.json())
  .then((j) => j.crate.max_stable_version)
  .catch(() => null);
if (!existsSync(installed) || (latest && version(installed) !== latest)) {
  console.log(`[sidecars] compilando firecrawl-local ${latest ?? ""} (cargo install, alguns minutos)…`);
  execSync("cargo install firecrawl-local --force", { stdio: "inherit" });
}
if (!existsSync(fc) || version(fc) !== version(installed)) copyFileSync(installed, fc);
