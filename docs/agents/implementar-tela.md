# Como implementar uma tela do pen no Libretto (instruções para agentes)

Libretto é um app desktop Windows (Tauri 2 + Rust + React 19/TS com Vite + SQLite) para um criador solo escrever roteiros com IA. Interface em PT-BR. Leia `CLAUDE.md` (status e decisões) e as seções da `docs/SPEC.md` que tocam a sua área.

## Regra principal: o código copia o pen à risca
O usuário reprovou uma versão feita "a olho". Palavras dele: "a única coisa que deve ser aplicada de fora é a responsividade, essa é muito importante, mas não montamos o design no pen pra não usá-lo, tem que usar".
- Antes de codar, leia os nós da tela no pen, **nos dois temas**, e use os valores literais: padding, gap, raio, largura e altura fixas, fill, stroke, efeitos (sombras), fontes, tamanhos e pesos, cores fixas, **textos exatos** e ícones lucide (nome do ícone no nó `icon`).
- Nada de texto, estado ou elemento inventado. Se o pen não define um estado que a interação precisa, faça o mínimo coerente com a SPEC e **anote no relatório final** como "ponto a confirmar".
- A única adaptação de fora é a responsividade: use container queries (o `main.main` já tem `container-type: inline-size`). A tela precisa funcionar em 1440×900 e em 1100×700, sem sobrepor nem cortar conteúdo de forma quebrada.

## Lendo o pen
Ferramenta: `mcp__pencil__execute` (carregue o schema com ToolSearch `select:mcp__pencil__execute`), uri `file:///d%3A/Portfolio%20apps/Libretto/Libretto/LibrettoDesign.pen`. **Nunca edite o pen**: só leitura e export.
- `Get(id, {depth: 30})` devolve o nó com os filhos. Use `Print(...)` para ver a saída (a última expressão não é devolvida). Funções não persistem entre chamadas; variáveis globais persistem.
- Saídas grandes: imprima por partes (um filho de cada vez) ou com um dump compacto, por exemplo:
```js
function dump(n,d=0,out=[]){const {children,...p}=n;const keep={};for(const k in p){if(["id","x","y"].includes(k))continue;keep[k]=p[k]}out.push("  ".repeat(d)+n.id+" "+JSON.stringify(keep));(children||[]).forEach(c=>dump(c,d+1,out));return out}
Print(dump(Get("ID",{depth:30})).join("\n"))
```
- As cores `$bg`, `$text-1`, `$evidence` etc. são variáveis com valor por tema; no CSS use `var(--bg)`, `var(--text-1)` etc. (todas estão em `src/styles/tokens.css`). Cores literais (#hex) que mudam entre a tela clara e a escura vão no seu CSS com `[data-theme="dark"] .seu-seletor {…}`.
- Para comparar, exporte a tela do pen: `Export(["ID"], "png", "C:/Users/Gleidson/AppData/Local/Temp/claude/s/239066805702/scratchpad/pen")` (sai em 2x). Talvez já exista o PNG em `C:\Users\Gleidson\AppData\Local\Temp\claude\s\239066805702\scratchpad\pen\ID.png`.

## O que já existe (leia antes; não edite estes arquivos)
- `src/app/route.ts`: o contrato. Sua tela é o `export default` do seu módulo e recebe `ScreenProps` (`route`, `go`, `panelOpen`, `setPanelOpen`, `theme`, `setTheme`, `project`, `ver`). Ela desenha `{panelOpen && <aside className="panel">…</aside>}` e `<main className="main">…</main>`. A barra de título e o trilho (Navegação) são do `src/App.tsx`.
- `src/styles/tokens.css` (variáveis do pen + cores fixas do sulco e da pílula por tema, relevos `--relief-4/3/2`, `--inset-3`), `src/styles/components.css` (moldura, `.panel`, `.channel`, `.panel-group`, `.panel-head`, `.panel-item`, `.main`, `.top`, sulco `.groove/.btn`, pílula `.pill`), `src/styles/discover.css` e `src/styles/projects.css` (exemplos de telas já feitas e aprovadas; copie o método).
- `src/components/Button.tsx`: botão com sulco (`variant` primary/secondary; `size` sm|chip|apply|head|md|create|lg, que correspondem a tamanhos do pen; veja `components.css`). `src/components/Pill.tsx`: a pílula de teclas (seletor/abas) com a tecla apertada, vão e sombra por tecla. Use-os sempre que o pen tiver um botão com sulco ou um seletor em pílula; confira no CSS qual tamanho bate com o nó do pen.
- `src/components/YoutubeIcon.tsx` (o ícone youtube que saiu do lucide-react).
- Ícones: `lucide-react` (nomes em PascalCase do nome do pen: `pen-line` → `PenLine`).
- Não edite: `App.tsx`, `main.tsx`, `app/route.ts`, `styles/*`, `components/*`, nem a pasta de outra área. Se precisar de algo compartilhado (ex.: um interruptor), crie dentro da sua pasta. Se achar que algo compartilhado está errado, **relate**, não mude.

## Sua pasta
- Tudo dentro de `src/features/<sua-pasta>/`: componentes, `data.ts` (dados de exemplo **tirados do pen**, com os textos exatos) e **um CSS próprio** importado pelo seu módulo (`import "./x.css"`).
- **Todas as suas classes CSS com o seu prefixo** (indicado na sua tarefa), para não colidir com outras áreas, exceto as classes compartilhadas de `components.css` que você reutilizar sem mudar.
- Abrir direto num estado para revisar: o App já roteia `?ver=` (veja `startRoute` em `route.ts`). Use `props.ver` para abrir sub-estados (ex.: `?ver=escuro-pesquisa-achados`). `claro`/`escuro` escolhem o tema.

## Interações
Tudo o que o pen mostra como clicável deve funcionar com os dados de exemplo (abas, seletores, marcar, abrir/fechar, editar texto, navegar entre as telas da sua área, e para as outras áreas via `props.go`). Ações que dependem do backend (IA, coleta, exportar arquivo) por enquanto mudam o estado de exemplo de forma plausível ou ficam sem ação, e vão para o relatório. Tudo o que a IA gera deve ser editável à mão (SPEC).

## Verificação (obrigatória)
- O servidor de desenvolvimento já está rodando em http://localhost:1420 (não inicie nem pare servidores).
- `npx tsc --noEmit -p .` sem erros nos seus arquivos.
- Captura: `C:\Users\Gleidson\.claude\skills\impeccable\scripts\impeccable.cmd shot "http://localhost:1420/?ver=claro-..." --viewport 1440x900 --out <pasta no scratchpad>` (gera `<pasta>/1440x900.png`). Use a ferramenta Read para ver o PNG ao lado do export do pen. Faça isso **para cada tela, nos dois temas**, corrija as diferenças e repita até bater. Confira também em `--viewport 1100x700`.
- Não faça commit. Não mexa no pen.

## Relatório final (curto, em PT-BR)
Arquivos criados; chaves `?ver=` de cada tela; o que foi comparado e bate; pontos a confirmar com o usuário (estados que o pen não define); ações sem efeito por depender do backend; qualquer mudança compartilhada que você recomenda.
