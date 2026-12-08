# Ligar uma tela ao backend (instruções para agentes)

As telas do Libretto já existem em código, fiéis ao pen, hoje com dados de exemplo (leia `docs/agents/implementar-tela.md` e `CLAUDE.md`). Sua tarefa é fazer as telas da sua área **funcionarem de verdade**, sem mudar o visual aprovado.

## O que existe
- **Núcleo Rust** (já pronto e testado): `src-tauri/src/{db,secrets,ai,youtube,research}.rs`. Ponte no frontend: `src/lib/backend.ts` (`db`, `secrets`, `aiStatus`, `aiComplete`, `youtube.*`, `research.search`). **Não edite** o Rust nem `backend.ts`; se faltar um comando, relate.
- `src/lib/ai.ts`: `runAi(task, {system, prompt}, onChunk)` escolhe provedor e modelo conforme Ajustes; tarefas `busca | escrita | revisores | design`. `parseJson<T>(texto)` tira o JSON da resposta. `AiHandle.cancel()` cancela.
- `src/lib/projectDoc.ts`: documento do projeto no SQLite (`loadProject`, `patchProject`, `listProjects`, `debounced`). `props.project.id` identifica o projeto aberto.
- No navegador (`npm run dev`, sem Tauri) `inTauri` (`src/lib/window.ts`) é falso: a IA, o YouTube e a pesquisa rejeitam com "só roda dentro do app". Nesse caso a tela **continua mostrando os dados de exemplo** e a ação mostra a mensagem de erro. O banco cai para o localStorage.
- Para testar de verdade rode no app Tauri, que já está aberto em dev (`npm run tauri dev` está rodando; não inicie nem pare). Como não dá para clicar na janela do Tauri, teste a lógica por funções puras e por testes (`vitest` não está instalado: não instale; pode escrever pequenos scripts `tsx`-free em Node ou simplesmente reler o código com cuidado) e valide no navegador o caminho de erro e o de dados de exemplo (capturas com `impeccable.cmd shot`, Playwright em `C:/Users/Gleidson/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright`).

## Regras
1. **O visual do pen não muda.** Estados novos (carregando, erro, vazio, cota) usam o que a tela já tem: texto em `text-3`, aviso em `caution`, spinner `Loader2` do lucide com a classe de giro que as telas já usam (procure `spin` no CSS da sua área). Nada de elementos novos grandes. Anote cada estado novo no relatório como "a desenhar no pen".
2. **Persistência** no SQLite via `db`/`patchProject`, em debounce para digitação. Ao reabrir, a tela carrega o que foi salvo; se não houver nada salvo, mostra o exemplo do pen.
3. **IA:** prompts em PT-BR, claros e curtos, sem padrões de escrita de IA no resultado ("não é X, é Y"); peça JSON quando precisar estruturar e use `parseJson`. Saídas de IA são sempre editáveis à mão. Sempre dê como cancelar (`cancel()`), nunca bloqueie o resto do app e mostre o erro da `Promise` ao usuário em PT-BR. Idioma do roteiro = idioma do canal; textos de interface em PT-BR.
4. **Segredos:** chaves só via `secrets.set` (cofre do Windows). Nunca em localStorage, nunca em log.
5. **SPEC é a fonte da verdade** (`docs/SPEC.md`): leia as seções da sua área antes de escrever os prompts e as regras (ex.: dobra de nicho nunca usa vídeo do mesmo nicho; hook de até ~10 s; modos Documental e Falado; pesquisa só depois da triagem).
6. Não toque em arquivos de outras áreas (a lista de cada agente está na tarefa). `tsc --noEmit -p .` e `npx vite build` precisam passar. Não faça commit.

## Relatório final (curto, PT-BR)
O que ficou ligado ao backend; o que continua de exemplo e por quê; estados novos que precisam ser desenhados no pen; pontos a confirmar com o usuário; como testei.
