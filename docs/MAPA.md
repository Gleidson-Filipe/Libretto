# Mapa do Libretto (para o Claude)

Consulte **antes** de mexer: ache o que vai mudar e veja quem é afetado.
Atualize **na mesma resposta** quando mudar arquivo, ligação, chave gravada, comando ou contrato.
Aqui só entram ligações. Decisões de produto ficam na SPEC, e o status, no CLAUDE.md.

## 1. Caminho do usuário e dos dados

```
App.tsx (moldura, rota, tema, projeto aberto)
├─ Projetos ── abrir linha ──► etapa em ProjectDoc.stage
├─ Descobrir: Outliers → Grupo → Título (Raio-x, Dobra) → Ficha
│      "Criar projeto" ── patchProject{title,kind,stage,ficha} ──►
├─ Briefing   lê ficha                         grava briefing
├─ Pesquisa   lê ficha + briefing              grava research
├─ Roteiro    "Antes de escrever" (`script/Before.tsx`), barra "O que criar": `follow` do App grava kind + stage
│      ├─ Roteiro → "Escrever roteiro"            lê briefing + research + ficha   grava script (exportar → done)
│      │                                 Long-form pronto: Exportar › "Gerar apresentação" ──► Apresentação (mesma janela)
│      └─ Apresentação → "Seguir para os Tópicos" → Tópicos (kind "guia") grava topics
│                                        "Gerar apresentação" ──► Apresentação (mesma janela)
│      Tópicos › "Antes de escrever" volta e troca: script e topics são campos separados. Short só tem Roteiro.
│      A apresentação NÃO se escolhe na Ficha nem na Pesquisa, nem nasce em Projetos.
└─ Ajustes (perfis, IA, fontes, aparência, atalhos)
```

Mudar o **formato** de um campo de `ProjectDoc` afeta todas as etapas abaixo dele:

| Campo | Definido em | Quem lê |
|---|---|---|
| `ficha` | `discover/fichaTypes.ts`, `discover/api.ts` (`buildFicha`, `exampleFicha`) | Briefing, Pesquisa, Roteiro, Tópicos |
| `briefing` (`BriefingDoc`) | `briefing/api.ts` (perguntas ao criador: `askCreator` (com as perguntas em aberto, repensa a lista: roda ao confirmar opinião, experiência ou nota, se houver pergunta em aberto) + `briefing/skills/perguntas.md`) | `research/api.ts`, `research/Research.tsx`, `script/Before.tsx`, `script/api.ts`, `guide/api.ts`. Todo pedido à IA lê o briefing por `briefingForAi`, que manda as respostas em `answers`, à parte das experiências, e tira as perguntas sem resposta (`dropUnanswered` as apaga ao unir a visão ou seguir para a Pesquisa): etapa nova que use o briefing passa por ela. As contagens das telas (Briefing, triagem, "Antes de escrever") vêm de `visionSummary`. `script/jobs.ts` → `progressOf` move a barra de `Writing.tsx` com os tempos de `doc.took`; `script/spoken.ts` → `hasHole`/`dropHoles` barra lacuna no roteiro e `freshStart` tira a emenda da primeira frase; `script/fluency.ts` → `footnotes` acha ressalva falada (usado na revisão e no ajuste da fala); `coldAlert` em `script/api.ts` avisa da abertura que demora |
| `research` (`ResearchDoc`) | `research/api.ts` e `guide/api.ts` (`researchTopic`, o "Pesquisar mais" dos Tópicos: encaixa no tópico e grava só os achados usados) | `script/Before.tsx`, `script/api.ts`, `guide/api.ts`, `guide/sources.ts` (fontes do tópico, pelo número da fonte), mostrados em `guide/TopicSide.tsx` |
| `script` {doc, comments, setup, other?} (tipo `Saved` em `script/Editor.tsx`; `other` = a versão fora da tela depois de "Escrever de novo", gravada por `jobs.ts`, trocada por `swap` e encerrada por `keep`; os outros leitores só veem `doc`) | `script/Script.tsx`, `Editor.tsx`; reescrita de trecho por `api.ts` `reviseInScript` + `script/fit.ts` (diffs ligados por `with`; pedido sobre o roteiro todo, ou sobre vários parágrafos marcados (`picked`/`reviseMany` no `Editor.tsx`; os diffs guardam `part` e viram um bloco com uma decisão, `partOf` em `fit.ts` e `PartBlock`), por `reviseWhole` e `humanize` (`script/speech.ts` + `script/fluency.ts` (faixas por tipo de marca, também em `reference.ts`; a distância decide em `speech.ts`: acima de `ESSAY` reconta em partes, abaixo só `polish`; mudar um limite muda quantas chamadas de IA são feitas; `CUT`, o gaguejo, também conta em `speechRate`) + `skills/fala.md`, também última etapa de `writeScript` no modo Falado; depois dela, `script/facts.ts` confere só os parágrafos com fato que mudaram, e sem nenhum não chama a IA); `script/rhythm.ts` (tamanho das frases) alimenta `measure.ts`, `speech.ts` e o rascunho; mudar o formato de `Block` afeta os dois, `spoken.ts` e o exportar); texto gerado em segundo plano por `script/jobs.ts` (grava o `script` mesmo com a tela fechada), que chama `script/api.ts` `writeScript` (plano → rascunho → espectador + checador + `script/measure.ts` + `script/variety.ts` (reparo pontual em `script/repair.ts`) (lê `script.doc` dos últimos 5 projetos: mudar o formato do doc afeta a comparação) → até 2 reparos → anti-IA), skills em `script/skills/*.md` (fontes em `FONTES.md`; anti-IA escolhido pelo `language` do perfil; `short.md` no lugar de roteiro+abertura+construção+personagem+loops+narrativa quando `kind` é short; `estilos.md` e `autores.md` só no plano, e na escrita entram só as seções escolhidas, via `pick`) | só o Roteiro |
| acaso da fala e da estrutura | `script/chance.ts` (`speechDraw`, `structureDraw`), sem IA | `speech.ts` (`speakLikeAPerson`, também no revisor "Fala mais humana") e o plano em `script/api.ts`; `stumbles.ts` limpa o meio das frases no fim e ao abrir o roteiro; `shape.manner` vai para `variety.ts` |
| hook (parágrafo 1.1) | `script/hook.ts` (`skills/abertura.md`, `skills/juiz-hook.md`), chamado por `writeScript` em paralelo com o plano | travado no reparo, no anti-IA e na fala (`withHook`/`locked` em `script/api.ts`); o "how" vai para `shape.opening` e o segundo para `doc.hooks` |
| coleção `speech` (id do vídeo) | `script/reference.ts` grava o estudo da fala de cada vídeo de `ficha.group`; `Before.tsx` dispara e mostra, `writeScript` (`api.ts`) espera de 90 s a 4 min, conforme o grupo, e passa `referenceBlock` ao plano. Mudou o formato de `Study` ou a skill `ordem-falada.md`: os estudos antigos continuam valendo até apagar a coleção. Etapa nova da escrita (`WriteStage` em `script/api.ts`): pôr a frase em `script/Writing.tsx` e o começo em `jobs.ts` |
| `topics` | `guide/Topics.tsx` (montados por `generateTopics` em `guide/api.ts`: rascunho → `guide/check.ts`, sem IA → revisor; skills em `guide/skills/`; `topicos.md` vai em todo pedido à IA desta tela) | Tópicos e Apresentação (`deck.ts` → `sourceOf`) |
| `stage`, `done`, `kind`, `title` | `lib/projectDoc.ts`; `stage` só avança por `reachStage` ("Seguir para…" do Briefing e da Pesquisa), nunca recua; o trilho do `App.tsx` só mostra etapas até `stage` | `App.tsx`, `projects/useProjects.ts`, `lib/useReached.ts` (trava as etapas à frente no painel "Até aqui" do Briefing e da Pesquisa) |

## 2. Arquivos compartilhados (mexeu aqui, afeta muito)

| Arquivo | Afeta |
|---|---|
| `app/route.ts` (`Route`, `ScreenProps`, `?ver=`) | App e todas as telas |
| `lib/projectDoc.ts` | App, Projetos, Briefing, Pesquisa, Roteiro, Tópicos. `deleteProject` (só em Projetos) avisa por `onProjectDeleted`, bloqueia `patchProject` para o excluído, e o `App.tsx` fecha o projeto e cancela a escrita (`script/jobs.ts`) |
| `lib/profile.ts` | título da janela, Projetos, painel do Descobrir, Ajustes e os prompts de Descobrir, Briefing, Roteiro e Tópicos. Importa o tipo `Profile` e a semente de `settings/data.ts` |
| `lib/language.ts` (`languageCode`) | idioma do perfil → código ISO. Usado por `research/api.ts` (`channelLanguage`: triagem com buscas no idioma do canal, `research.search` com o código, IBGE fora se não for português) e `research/Research.tsx` (retry; triagem gravada com `lang` é refeita se ainda não pesquisou e o idioma mudou). Mudar o idioma do perfil muda a pesquisa dos projetos ainda não pesquisados |
| `lib/ai.ts` (`runAi`, tarefas `busca`, `escrita`, `revisores`, `design`; IA não conectada → IA principal, reconhecida por `NOT_CONNECTED`, que casa com as frases de erro do `ai.rs`) | todos os `api.ts`, `AiError`, Ajustes › IA. Lê as escolhas de Ajustes › IA. `design` = designer da apresentação (`presentation/api.ts`). A resposta vai só para a janela que pediu (`window` em `ai.rs`) |
| `lib/backend.ts` | única ponte com o Rust; no navegador o banco cai no localStorage |
| `lib/window.ts` | controles da janela, `inTauri`, tela cheia, `covered()` (apresentação por cima: atalho ou ouvinte global novo numa tela do app deve conferir). Depende das permissões em `src-tauri/capabilities/default.json` |
| `lib/presentations.ts` | coleções `presentations` (documento `Deck`; id `p-<projeto>`) e `media` (imagem, GIF, vídeo); evento `presentations-changed` troca o botão para "Abrir apresentação". `deleteProject` apaga a apresentação junto |
| `lib/aiPatterns.ts` | detector anti-IA do Briefing e do Editor |
| `components/Button.tsx` | quase todas as telas |
| `components/Pill.tsx` | Descobrir, Tópicos, Pesquisa, Roteiro, Ajustes |
| `components/Choice.tsx` (menu de escolha) | filtros e ordenação dos Outliers; ordenar do Mapa; origem das Ideias; "Rodar um revisor…" do Roteiro; `ChannelSwitch`; Idioma e seletores de IA em Ajustes; `keepInside` empurra o menu para dentro da janela (vale para todos) |
| `discover/Discover.tsx` → grupo | `pulled` (vídeos do "Puxar parecidos", removíveis pelo × só quando em Tirar); mudou o conjunto mantido → `live.read` de novo (0,9 s) e o "em comum" se refaz |
| `discover/Title.tsx` → carregando | cartões `.t-loading` (raio-x e candidatos); "Gerar mais" com estado próprio (`asked`) e aviso `.more-error`; status terminado em "…" = trabalhando, sem reticências = erro (vale para Title, Ficha e Group) |
| `discover/useLive.ts` → cache | raio-x guardado por `raioKey` (versão da instrução + `groupKey`: suba a versão em `api.ts` ao mudar o prompt do raio-x); `adaptations` (Dobra, por vídeo; "Gerar mais" refaz) e `fichaKey` (título + `groupKey`): igual → `hasFicha` e o botão do Título vira "Ver a ficha"; as fichas ficam na coleção `fichas` do SQLite (`savedFicha`/`saveFicha`, id = perfil + `titleKey`), e "Analisar de novo" regrava; `renameFicha` mantém a ficha ao editar o título na Ficha. Só `NoComments` (grupo sem nenhum comentário) cai em `emptyRaio`; outra falha vira erro na tela |
| `discover/api.ts` → música | `isMusic` (título) e `categoryId` "10" de `ytapi.rs::yt_videos` tiram vídeos de música dos Outliers |
| `components/ConfirmBox.tsx` (confirmação sob o botão que apaga) | Tópicos, Ideias salvas |
| `components/UndoNote.tsx` (linha com Desfazer e barra de tempo) | Tópicos, Briefing (pergunta dispensada); o estilo `.undo-note` está em `components.css` |
| `components/Loading.tsx` (carregando no lugar do conteúdo) | Ficha, Briefing (escrevendo; `.br-cols[hidden]` esconde o resto), Tópicos, Triagem da Pesquisa, "em comum" do Grupo (esconde o cabeçalho do bloco) |
| `components/ChannelSwitch.tsx` (troca de perfil no topo dos painéis) | painel do Descobrir, painel de Projetos; chama `setActiveProfile` |
| `components/YoutubeIcon.tsx` | Projetos, Ajustes |
| `components/EmptyState.tsx` (estado vazio, classe `.empty-state`) | Projetos, Outliers sem resultado, Ideias salvas, Mapa do nicho |
| `components/AiError.tsx` (cartão de erro de IA, `describeAiError`) | Antes de escrever (Roteiro), Briefing |
| `app/route.ts` → `ver` | sem `?ver=`, Projetos, Ideias, Mapa e painel do Descobrir mostram dados reais ou o estado vazio; com `?ver=`, os exemplos do pen |
| `styles/tokens.css` | tudo, nos dois temas (inclui `--menu*`) |
| `styles/components.css` | moldura, sulco, pílula, menu |
| `styles/base.css`, `discover.css`, `projects.css` | carregados em `main.tsx`: valem **globalmente**. A barra de rolagem do app fica no `base.css`; painel e menu mudam só o tom, com `--scroll` (nada de `scrollbar-width`/`scrollbar-color`, que desligam esse estilo) |
| CSS das outras features | prefixos `br-`, `rs-`, `sc-`, `gd-`, `st-`, `ap-`; carregados sob demanda |

`App.tsx` mantém montadas as etapas visitadas (só escondidas) e usa `projectKey` para zerar ao abrir outro projeto.

## 3. Por área (`src/features`)

| Área | Telas | Lógica | Exemplos do pen |
|---|---|---|---|
| discover | Discover (estado do funil), Outliers, Group, Title, Ficha, NicheMap, SavedIdeas, DiscoverPanel | `useLive.ts` (tarefas e filtros) → `api.ts` (yt-dlp + API + IA; cada agente = `skills/metodo.md` + skill própria: `grupo`, `candidatos`, `dobra`, `ficha`, `juiz`, `subir`). `buildFicha` corre a ficha em paralelo com `climbTitle`: juiz (`judge`) → se reprovar, revisões (`skills/subir.md`) → juiz de novo, às cegas; resultado em `Ficha.climb`; barra de rolagem global em `styles/base.css` (trilha recuada 14 px dos cantos) | `data.ts`, `supportData.ts` |
| projects | Projects + ProjectsPanel | `useProjects.ts` | `data.ts` |
| briefing | Briefing | `api.ts` | `data.ts` |
| research | Research, Triage, Sources, Findings, ResearchPanel | `api.ts` (`connectors` fixos; `triage` julga cada ponto em `plan` (principal/apoio/nenhuma), `wanted` cruza `plan` + `level` + `choice` do criador e `searchesFor` monta a fila; Triage, Research e Findings leem `plan`; `availableSources` = fontes ligadas, `sourcesFor` = as de `search.sources`, em ordem (sem nenhuma, `pickSources` pede à IA); `useRule`/`decided` exigem `use` em cada busca, que o `distill` também lê; `runSearches` chama uma por vez e para quando a busca está respondida (`onTopic`, `ENOUGH`); a IA escolhe lendo o `purpose` de cada fonte em `settings/data.ts` (`sourceGroups`): mudar esse texto muda a escolha; na tela, principal/apoio/nenhuma aparecem como Essencial/Opcional/Não precisa (`needLabel` em `Triage.tsx`); `runSearches` → `distill` com leitura dividida por ponto (lê também `briefing.argumentos`, pela ordem dos ids `a1`, `a2`…, e as perguntas das buscas) → `moreSearches` nos pontos vazios e no "Pesquisar mais"; `REQUEST` = ponto dos pedidos do criador; `basisOf` = partes do briefing que, se mudarem, pedem pesquisa nova: campo novo no texto do briefing entra aí; `previous` = pesquisa substituída, que não vai para o Roteiro nem para os Tópicos) | `data.ts` |
| script | Script, Before, Editor | `api.ts`, `mode.ts` (modo de escrita: `script.setup.writing`, e `briefing.mode` só em projeto antigo; lido por `writingOf` em `api.ts`, `jobs.ts`, Before, Script e Editor; `briefingForAi` não manda mais o campo antigo) | `data.ts` |
| guide | Topics | `api.ts` | `data.ts` |
| settings | Settings (6 seções) | `prefs.ts` | `data.ts` |
| presentation | `Live.tsx` (abrir, montar, editar, apresentar), aberta pelo `App.tsx` por cima do app (`.over-app`; `present`/`presenting` em `ScreenProps`; as telas de baixo ficam montadas e com `inert`; escondida enquanto monta, se o criador volta), `World.tsx` + `cards.tsx` (cartões, seções e mockups; as seções são dispostas por `intoSections` e ligadas em `place`, em `deck.ts`), `carry.ts` (arrastar da Biblioteca para o canvas), `Themed.tsx` (busca e temas dos ícones e mockups), `brandData.ts` + `brands.ts` (marcas do Simple Icons; `Card.icon` = `marca:id`), estilo e movimento da linha em `lineRun` (`shapes.ts`), `LineStyle` (`ToolOptions.tsx`) e `World.tsx`, `shaders.ts` (fundos da biblioteca) + `ShaderBg.tsx` (desenho, movimento e miniatura) + `shaderImport.ts` (shader colado ou de componente), `livePanels.tsx` + `Sketch.tsx` (miniaturas da Biblioteca; **item novo na Biblioteca** = tipo em `CardKind`, largura em `widths`, letra em `textStart` e, se só o criador põe, `byHand`, em `deck.ts`; desenho em `CardBody`, no `cards.tsx`, e estilo no `live.css`; miniatura no `Sketch.tsx`; entrada em `readyCards` ou `mockups`; **mockup novo** é mais curto, porque todos são do tipo `tela`: id e largura em `MockId` e `mockWidths`, no `deck.ts`, entrada e desenho em `mockups.tsx`, estilo `.m-<id>` no `live.css` e miniatura), `icones.tsx` (lista de ícones em português e a busca, usada na Biblioteca e em "Trocar o ícone"; nome que o lucide mudar vira erro de compilação), `IconOptions.tsx` (barra do ícone; tamanho do desenho dentro do fundo em `iconBox`, no `deck.ts`), `cardParts.tsx` (texto editável e mídia, usados por `cards.tsx` e `mockups.tsx`), `deck.ts` (tipos, `sourceOf` lê `topics`, `script.doc` e `research.cited`, estilo, disposição), `api.ts` + `skills/designer.md`. Em `?janela=apresentacao`, só para revisar: o exemplo do pen (`PresentationWindow.tsx`, `canvases.tsx`, `panels.tsx`) | `presentations`, `media` | `data.ts`. As ferramentas da barra lateral ficam em `tools` (`Live.tsx`); o `toolGroups` do `data.ts` é só do exemplo do pen. `links` e `cut` do capítulo (`deck.ts`) guardam as ligações feitas e as desfeitas pelo Conector. `shapes.ts` = contornos e folga do texto de cada formato (formato novo entra em `FormId`, em `outline`/`still` e em `forms`), desenhados por `CardShape.tsx` e usados por `World.tsx` nas pontas das linhas (`dents`). `ToolOptions.tsx` = opções da ferramenta e do item selecionado; gravam em `look` do cartão ou da ligação (`Look`, `colors`, `sizes`, `lookVars` em `deck.ts`). `TextOptions.tsx` = letra e cor dos cartões com texto (grava em `look` e `look.title`; `lookClass`, `copyLook` e `textStart` em `deck.ts`). `ColorPicker.tsx` = caixa de cores e `Pick` (caixinha que abre da barra); a cor gravada é lida por `paint` em `deck.ts`. `CropBox.tsx` = moldura do recorte (grava em `look.crop`). `snap.ts` = alinhamento com Ctrl ao mover um cartão (posição e linhas-guia). `ContextMenu.tsx` = menu do botão direito (os itens são montados em `openMenu`, no `Live.tsx`). A janela `main` é criada no `lib.rs` (`create: false` no `tauri.conf.json`), com acesso à área de transferência para o "Colar". `bars.tsx` = capítulos e zoom, usado também pelo exemplo do pen Onde cada fundo vale: `ruleFor`, `placeBg` e `patchBg` em `deck.ts` (tudo ou por capítulo), escolhido em `LiveBackground`. Cenas animadas: `api.ts` (`planRevision` decide e encomenda; `drawScene` desenha com `skills/cena.md`; `toScene` valida o que vem) → `motion.ts` (conta de cada ponto do tempo, curvas e `sceneFlaws`, a conferência) → `SceneView.tsx` (desenho, andamento e revelação do fim); `SceneOptions.tsx` = tempo, movimento e fala ligada; o cartão com as miniaturas é `SceneCard`, em `cards.tsx`. Tipos em `deck.ts` (`Scene`, `After`); a revelação soma um passo (`sceneLength`), contado por `advance` no `Live.tsx`; imagem e vídeo dela ficam em `media`. Campo novo de forma ou de passo: mudar o tipo, `toScene`, o texto `SCENE` e o `motion.ts`. Fundos guardados ("Seus fundos", na Biblioteca): `BgShelf.tsx` + coleção `shaders` (`lib/presentations.ts`). |
| presentation (marcar e conferir cenas) | `MarkLayer.tsx` (camada do palco + caixa do pedido) → `marks.ts` (clique, círculo, marca em texto; usa `onScreen` de `motion.ts` e o `data-part` de `SceneView.tsx`) → `Live.tsx` `send(…, mark)` → `api.ts` `reviseMarked`/`drawScene`/`amend` (aplica só as mudanças). `shots.tsx` transforma os quadros em imagem para a IA (`runAi({images})` → `AiRequest.images` no `ai.rs`; `canSee` em `lib/ai.ts`). Espera: `progress.ts` (tempos à parte para a marca) + `WorkBar`. Caixa: `AskField.tsx`. `sceneInto` encaixa a cena no capítulo editado durante a espera. Skills: `cena.md` + `animacao.md` | mudar o formato da cena (`Scene`) mexe em `SCENE`, `CHANGES`, `toScene`, `amend`, `motion.ts` e `marks.ts` |

Sem dado real, as telas mostram os exemplos: mudar um **tipo** em `data.ts` quebra também o caminho real.
Só exemplo hoje: a aba Apostas do Mapa. O NicheMap usa a busca real (`discover/mapLive.ts`, sem IA: âncoras = territórios, formatos = fórmulas que o Grupo classificou; lacuna = território sem palavra em comum com os títulos dos projetos). As SavedIdeas leem a coleção `ideas` (`lib/ideas.ts`); sem nenhuma, mostram o pen. Os atalhos valem pelo `lib/shortcuts.ts` (`hit(e, id)`), lido no App (gerais), no Editor e na apresentação; "Busca e comandos" (Ctrl+K) ainda não tem tela. A Pesquisa usa as fontes ligadas em Ajustes (`research/api.ts › enabledSources` + `customSources`). A busca do Descobrir e os salvos não são gravados. As buscas editadas em "Ver e editar as buscas" (`useLive.searches`) só valem na sessão e substituem as do agente quando não há tema. "Salvar como ideia" do Mapa só marca na tela. A Ficha é uma coluna: linha de resultado (as 4 verificações com nome) + "Subir a ideia" (`Ficha.climb`); `Ficha.after` e `pick` ficam só por compatibilidade.

## 4. O que fica gravado

- **SQLite** (documentos JSON por coleção): `projects`, `profiles`, `ideas` (banco de ideias), `connectors` (fontes montadas em "Adicionar fonte": `connector_docs` + IA + `connector_try` no `research.rs`).
- **Cofre do Windows** (`secrets`): `openrouter`, a chave de cada fonte fixa (id da fonte em `settings/data.ts`) e `fonte-{id}` para as do catálogo.
- **localStorage:**

| Chave | Grava | Lê |
|---|---|---|
| `libretto.theme` | App | App, apresentação |
| `libretto.presentationBars` | Ajustes | Ajustes, apresentação |
| `libretto.presentationTools` | apresentação (opções das ferramentas) | apresentação |
| `libretto.presentationThemes` | apresentação (Estilo › salvar tema) | apresentação |
| `libretto.recentColors` | apresentação (`ColorPicker.tsx`) | apresentação |
| `libretto.designerTimes` | apresentação (`progress.ts`, quanto cada pedido ao Designer levou) | apresentação (barra de progresso) |
| `libretto.shaderHistory` | apresentação (`BgShelf.tsx`) | apresentação |
| `libretto.cardOrder` | apresentação (botão "Ordem dos cartões") | apresentação |
| `libretto.textSize`, `libretto.editorFont` | Ajustes | `settings/prefs.ts` (aplicado pelo App) |
| `libretto.settings.aiMain`, `aiTasks`, `claudeModel` | Ajustes | `lib/ai.ts` |
| `libretto.settings.activeProfile` | `lib/profile.ts` | idem |
| `libretto.settings.sources` | Ajustes | Ajustes, `research/api.ts` |
| `libretto.settings.shortcuts` | Ajustes | `lib/shortcuts.ts` |
| `libretto.settings.themeMode` | Ajustes | só Ajustes |

## 5. Rust (`src-tauri/src`)

| Módulo | Comandos | Chamado por |
|---|---|---|
| `db.rs` | `db_put/get/list/delete` | `projectDoc`, `profile` |
| `screen.rs` | `screen_shot` (foto da tela na memória, BGRA com cabeçalho de 16 bytes) | conta-gotas da apresentação (`screenShot` em `backend.ts` → `ColorPicker.tsx` → `Dropper.tsx`) |
| `secrets.rs` | `secret_set/has/delete` | Ajustes (a chave nunca volta para a interface) |
| `ai.rs` | `ai_status/start/cancel` (`AiRequest.images`: imagens para o Claude Code e o OpenRouter; o Antigravity só recebe texto) | `lib/ai.ts`, Ajustes |
| `youtube.rs` | `youtube_search` (página de resultados com `sp` de período + `gl`/`hl` do país), `channel_videos/details`, `youtube_comments` (API oficial primeiro via `ytapi::comments`, yt-dlp de reserva; sem a chave `comments` no JSON = erro), `youtube_transcript` (em cadeia, a próxima só se a anterior falhar: `browser::transcript` → `gemini::transcript` → `ytapi::monid_transcript`, só se o preço for 0 → yt-dlp; `off` traz as fontes desligadas em Ajustes; usado por `script/reference.ts`), `outlier_multiplier`; `keep_updated` (copia o yt-dlp embutido para a pasta de dados e roda `-U` 1×/dia) | `discover/api.ts`; `lib.rs` (setup) |
| `browser.rs` | sem comando: `transcript` abre o Edge sem janela (`Edge`, porta local de depuração via `tokio-tungstenite`, perfil `navegador-edge`) ou, sem Edge, a janela `navegador-N` do WebView2 fora da tela (não entra em `capabilities/`), e lê o painel de transcrição do YouTube por script (`SCRIPT`; depende da página do YouTube). `close_all` no fechamento da `main` (`lib.rs`) encerra os dois | `youtube.rs` |
| `gemini.rs` | sem comando: `transcript` (ouve o vídeo pelo link, minutos do dia em `usage.rs`) e `check` (chave) | `youtube.rs`, `research.rs` `source_check` |
| `ytapi.rs` | `comments` (commentThreads, 1 unidade da cota geral por vídeo; chamado por `youtube_comments`); YouTube Data API em lote: `yt_videos` (números, data, duração; 50 por chamada), `yt_channels` (inscritos, views, envios), `yt_upload_views` (mediana), `yt_api_search` (busca principal quando há chave, com `publishedAfter`/`publishedBefore` exatos; até 15 termos por busca, 1 das 100 buscas/dia cada); Monid: `monid_run`, `monid_youtube_search` (última reserva) | `discover/api.ts` `searchOutliers` (via `ytApi` em `lib/backend.ts`); `research.rs` (`monid_reddit`); `usage.rs` (saldo da carteira do Monid) |
| `discover/filters.ts` | tipo `Filters`, opções e faixas, `passes` (filtra na hora), `dateWindow`/`searchDays`, países (gl, hl, língua da tradução) | `Outliers.tsx` (barra de filtros), `DatesFilter.tsx` (calendário), `api.ts` (busca) |
| `research.rs` | `research_search` (conectores fixos + genérico; busca do Firecrawl na nuvem só se as outras vierem vazias; `enrich` lê até 4 páginas da web pelo `reader.rs` quando a linha Firecrawl está ligada), `source_check` (teste; Firecrawl sem chave lê wikipedia.org localmente, com chave confere o saldo), `connector_test`. `run_source` repete 1× em erro de rede; `pace` põe GDELT (5,5 s) e Semantic Scholar (1,2 s) em fila. World Bank = API Data360; OWID = `/api/search` | `research/api.ts`, `lib/connectors.ts` (Ajustes › Fontes) |
| `reader.rs` | Firecrawl Local: sobe `firecrawl-local serve` (127.0.0.1:3002) sob demanda, `read(url)` → markdown, `excerpt`, `stop()` no `RunEvent::Exit`; comandos `page_read`, `reader_status` | `research.rs`; `lib/connectors.ts` `readerLocal()` (linha Firecrawl de Ajustes) |
| `connect.rs` | `ai_connect` / `ai_connect_cancel` (instalar e entrar no Claude Code e no Antigravity; PKCE do OpenRouter; evento `ai-step`); usa `probe`, `claude_cli`, `claude_problem`, `agy_cli` e `agy_error` do `ai.rs`, `open_browser` do `google.rs` e `secrets.rs` | `connectAi` em `lib/backend.ts` → `features/settings/AiProviders.tsx` (cartões e `useAiProviders`), usado em Ajustes › IA e em `AiSetup.tsx` (primeira abertura, chamada pelo `App.tsx` quando não há perfil e falta `libretto.aiSetupDone`) |
| `usage.rs` | créditos das fontes com cota: `spend`/`spend_amount` a cada busca (arquivo `uso-fontes.json` na pasta de dados; evento `source-usage`), `source_usage` com saldo real (OpenAlex, Firecrawl, Tavily, Serper; YouTube via `google.rs`) | `research.rs` (`run_source`, `exa`, `serper`); coluna "Uso do mês" em Ajustes › Fontes (`sourceUsage`, `onUsage`) |
| `google.rs` | OAuth desktop do Google (retorno em 127.0.0.1, token `google-refresh` no cofre; cliente por `LIBRETTO_GOOGLE_CLIENT_ID/SECRET` em `src-tauri/.cargo/config.toml`, fora do git), projeto da chave (`lookupKey`) e cota do YouTube no Cloud Monitoring; `open_link` (abre no navegador, só http/https) | `usage.rs`; Ajustes › Fontes abre a permissão ao colar a chave do YouTube ou no ↻; `openLink` em `lib/backend.ts` → guia Fontes do editor (`SourcesList`) |
| `lib.rs` `finish_loading` + `on_page_load` | janela de abertura `splashscreen` (`public/splash.html`, `splash.js`) aparece com a página pronta; `main` nasce escondida e aparece quando o `App` monta; cor do WebView2 e `set_background_color` | `tauri.conf.json` (duas janelas), `App.tsx` |
| `proc.rs` `bundled(nome)` | acha o programa embutido ao lado do executável, senão o do PATH | `youtube.rs`, `reader.rs` |
| `scripts/sidecars.mjs` + `tauri.conf.json` `externalBin` | prepara `src-tauri/binaries/` (yt-dlp baixado, firecrawl-local copiado/recompilado se houver versão nova); roda no `beforeDevCommand`/`beforeBuildCommand`. Licenças em `THIRD_PARTY.md` | instalador |
| `proc.rs`, `lib.rs` | processos; registro dos comandos | os módulos acima |

Comando novo: módulo → registrar em `lib.rs` → `lib/backend.ts`. Janela nova ou permissão: `capabilities/*.json`.

## 6. Mudança visual

1. O pen (`LibrettoDesign.pen`) é a fonte; o código copia os valores.
2. Cor ou sombra por tema: `tokens.css`, nos **dois** temas.
3. Componente compartilhado: conferir todas as telas da tabela 2.
4. Registrar: SPEC §4.14, `DESIGN.md`, CLAUDE.md.

## 7. Conferir antes de entregar

`npx tsc --noEmit -p .` e `npx vite build`. Rust: `cargo test --lib` em `src-tauri`. O usuário testa o app.
