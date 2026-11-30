---
version: 1
slug: "design-libretto-pen"
primary_target: "design/libretto.pen"
related_targets: []
---

# Shell do app (Libretto)

Escopo: moldura comum a todas as telas do app desktop (Windows, Tauri). Modo: Operate. Desenhado no pen.dev antes de virar código.
Tarefa: navegar entre as etapas do pipeline de um projeto, ver o conteúdo de apoio da etapa e trabalhar na área principal sem ruído.
Restrições: dois temas P0 equilibrados; neumorfismo com contraste garantido; mostrar só o necessário; voz sóbria e editorial; PT-BR.

## Direction contract

THESIS: o pipeline é uma fileira de teclas físicas. A etapa ativa está afundada na superfície (inset), e o que pode ser clicado está em relevo. A interface recusa o padrão de "sidebar plana + cards brancos com sombra" das ferramentas de IA.

OWN-WORLD: grafite e cinza-pedra quase monocromáticos, derivados do logo (#171817 / #f0f0ee). Uma superfície única e contínua, com relevo de sombra dupla (luz em cima à esquerda, sombra embaixo à direita). O trilho de etapas é escuro nos dois temas. A cor só aparece para indicar estado: verde para evidência/outlier, âmbar para atenção, vermelho para erro. Os textos usam Geist e os números usam Geist Mono tabular.

STORY: o criador vê de relance em que etapa está, o que já foi concluído e qual é a próxima ação. Ferramentas avançadas ficam recolhidas até serem úteis.

FIRST VIEWPORT: barra de título do Windows (breadcrumb canal › projeto, controles da janela à direita). Trilho escuro de 88 px com as etapas como teclas (ícone + rótulo), sendo a etapa atual afundada. Painel secundário de 272 px, recolhível, com canal, projeto e banco de ideias. Guias contextuais no topo da área principal. A área principal é dominada pela tabela de outliers, e a ação primária é "Analisar outliers", em relevo escuro.

FORM: pinned by the user (layout de browser minimalista + neumorfismo + referência de conceito). seed: none (pinned) — "inspirado em um browser minimalista, lado esquerdo com as etapas, cada etapa com sua respectiva função, em cima pode haver guias a depender da função" · "pensei em um estilo de neumorfismo, pra dar uma diferenciada dos designs padrão".

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
