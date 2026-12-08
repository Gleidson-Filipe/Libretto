---
name: Libretto
description: Programa desktop para um criador solo escrever roteiros com IA, do título vencedor ao roteiro final.
colors:
  stone-light: "#E3E4E1"
  stone-dark: "#242523"
  sunken-light: "#DCDDDA"
  sunken-dark: "#20211F"
  graphite-ink-light: "#171817"
  graphite-ink-dark: "#EDEDEB"
  text-2-light: "#50524D"
  text-2-dark: "#ABADA8"
  text-3-light: "#61635E"
  text-3-dark: "#8F918C"
  line-light: "#C9CBC6"
  line-dark: "#353734"
  rail-light: "#1C1D1C"
  rail-dark: "#161716"
  rail-text: "#9C9E99"
  rail-text-on: "#F0F0EE"
  evidence-light: "#2D7549"
  evidence-dark: "#72C892"
  signal-green: "#72C892"
  caution-light: "#875800"
  caution-dark: "#E0AE4A"
  primary-light: "#1E1F1E"
  primary-dark: "#E9E9E6"
  on-primary-light: "#F0F0EE"
  on-primary-dark: "#171817"
  knob-light: "#EEEFEC"
  knob-dark: "#3D3F3C"
  groove-dark: "#0B0C0B"
  groove-light: "#B9BBB5"
  key-gap-dark: "#070807"
  key-gap-light: "#878A83"
typography:
  display:
    fontFamily: "Geist, Segoe UI, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Geist, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.3
  title:
    fontFamily: "Geist, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "Geist, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
  body-editor:
    fontFamily: "Geist, Segoe UI, sans-serif"
    fontSize: "15.5px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Geist, Segoe UI, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.3
  caption:
    fontFamily: "Geist, Segoe UI, sans-serif"
    fontSize: "10.5px"
    fontWeight: 500
    lineHeight: 1.3
  number:
    fontFamily: "Geist Mono, Consolas, monospace"
    fontSize: "11.5px"
    fontWeight: 400
    lineHeight: 1.3
    fontFeature: "\"tnum\" 1"
rounded:
  key: "3px"
  chip: "6px"
  control: "10px"
  button: "12px"
  card: "14px"
  panel: "18px"
  rail: "20px"
spacing:
  hair: "2px"
  xs: "4px"
  sm: "6px"
  md: "10px"
  lg: "16px"
  xl: "20px"
  rail-width: "88px"
  panel-width: "272px"
components:
  button-primary-light:
    backgroundColor: "{colors.primary-light}"
    textColor: "{colors.on-primary-light}"
    rounded: "{rounded.button}"
    padding: "9px 12px"
  button-primary-dark:
    backgroundColor: "{colors.primary-dark}"
    textColor: "{colors.on-primary-dark}"
    rounded: "{rounded.button}"
    padding: "9px 12px"
  button-secondary-light:
    backgroundColor: "{colors.stone-light}"
    textColor: "{colors.graphite-ink-light}"
    rounded: "{rounded.button}"
    padding: "9px 12px"
  button-secondary-dark:
    backgroundColor: "{colors.stone-dark}"
    textColor: "{colors.graphite-ink-dark}"
    rounded: "{rounded.button}"
    padding: "9px 12px"
  selector-key-pressed-dark:
    backgroundColor: "{colors.stone-dark}"
    textColor: "{colors.signal-green}"
    rounded: "{rounded.key}"
  selector-key-pressed-light:
    backgroundColor: "{colors.stone-light}"
    textColor: "{colors.signal-green}"
    rounded: "{rounded.key}"
  rail-key-active:
    backgroundColor: "{colors.rail-dark}"
    textColor: "{colors.rail-text-on}"
    rounded: "{rounded.card}"
    width: "{spacing.rail-width}"
  card:
    backgroundColor: "{colors.stone-light}"
    textColor: "{colors.graphite-ink-light}"
    rounded: "{rounded.card}"
    padding: "16px"
  field:
    backgroundColor: "{colors.sunken-light}"
    textColor: "{colors.graphite-ink-light}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
---

# Design System: Libretto

<!-- Extraído do LibrettoDesign.pen (telas aprovadas em 2026-12-06). Ainda não há código: refaça o /impeccable document em modo scan quando a Fase 2 tiver CSS de verdade. -->

## Overview

**Creative North Star: "A fileira de teclas"**

O Libretto é uma mesa de trabalho de um criador só, e a interface se comporta como um painel de teclas físicas. O que pode ser clicado está em relevo, o que está ativo está afundado, e as áreas de trabalho ficam rebaixadas na própria superfície. Existe uma superfície contínua em cinza-pedra; os elementos não são cartões brancos soltos sobre um fundo. A profundidade vem de luz em cima à esquerda e sombra embaixo à direita, sempre com curva larga e macia, nunca com filete ou borda dura.

A densidade é de ferramenta de trabalho: texto de 12 a 13 px, listas e tabelas longas, painéis lado a lado. A personalidade fica nos detalhes de material (o sulco em volta dos botões, a tecla que afunda num vão, o verde que acende como uma luz de estado). O resto é sóbrio, quase monocromático, para o texto do roteiro e os dados do nicho ficarem em primeiro plano. Os temas claro e escuro são P0 e usam a mesma linguagem; só as cores mudam, e o claro tem valores próprios onde copiar o escuro ficava falso.

A janela de apresentação é o único lugar onde o conteúdo tem estilo próprio, um por vídeo. As barras dessa janela seguem o tema do app, a não ser que o criador escolha que acompanhem o conteúdo.

**Key Characteristics:**
- Uma superfície em cinza-pedra, com relevo de sombra dupla e curvas suaves.
- Trilho de etapas escuro nos dois temas, com a etapa atual afundada.
- Cor só para estado: verde para evidência e seleção, âmbar para atenção.
- Seletores em pílula com divisórias; a opção ativa é uma tecla apertada num vão, com o rótulo aceso em verde.
- Botões de ação com sulco de 2 px; no hover, o sulco acende em verde.
- Geist na interface, Geist Mono tabular em todo número.

## Colors

Grafite e cinza-pedra quase sem saturação, derivados do logo (#171817 / #F0F0EE), mais dois sinais: verde e âmbar.

### Primary
- **Verde Evidência** (claro `evidence-light`, escuro `evidence-dark`): marca o que o dado sustenta. Multiplicador de outlier, fonte ligada a um achado, trecho aceito no diff, interruptor ligado, borda do perfil ativo. No claro é escuro, feito para texto pequeno; no escuro é o verde vivo.
- **Verde Sinal** (`signal-green`): a luz de estado. Usado nos dois temas no rótulo da tecla apertada (com brilho #72C892 a 35–45%, blur 6–8) e no sulco aceso do hover (brilho #72C892 a 35%, blur 8). No tema claro ele não carrega legibilidade sozinho; veja o Do's and Don'ts.

### Secondary
- **Âmbar Atenção** (claro `caution-light`, escuro `caution-dark`): avisos que pedem decisão. Padrão de escrita de IA detectado, alvo de duração que não bate com o material, pendência de revisor, "Ficou de fora".

### Neutral
- **Pedra** (`stone-light` / `stone-dark`): o fundo e a face de tudo que está em relevo. A mesma cor para tela, cartões e botões secundários; o relevo é que separa.
- **Pedra Rebaixada** (`sunken-light` / `sunken-dark`): campos, área do editor, canvas da apresentação e bandejas.
- **Tinta Grafite** (`graphite-ink-*`): texto principal e títulos.
- **Texto 2** (`text-2-*`): texto de apoio, descrições das seções, metadados.
- **Texto 3** (`text-3-*`): rótulos de grupo, placeholders e guias bloqueadas (com 55% de opacidade).
- **Linha** (`line-*`): divisórias de lista e de tabela, sempre de 1 px.
- **Trilho** (`rail-*`, `rail-text`, `rail-text-on`): a coluna de etapas, escura nos dois temas.
- **Sulco** (`groove-*`): o entremeio de 2 px em volta dos botões de ação.
- **Vão da tecla** (`key-gap-*`): a folga de 1,5 px em volta da tecla apertada.

### Named Rules
**The Light-Means-State Rule.** Verde e âmbar só aparecem quando algo tem estado: sustentado, selecionado, ligado, atenção. Nunca como decoração, fundo de seção ou ilustração.

**The Two Greens Rule.** O verde de texto pequeno é `evidence` do tema; o verde que brilha é `signal-green`. Não troque um pelo outro.

## Typography

**Display Font:** Geist (com Segoe UI)
**Body Font:** Geist (com Segoe UI)
**Label/Mono Font:** Geist Mono (com Consolas), só para números

**Character:** Uma sans geométrica neutra que some atrás do conteúdo, mais uma mono tabular que faz views, multiplicadores, tempos e contagens se alinharem em coluna, como num painel de medição.

### Hierarchy
- **Display** (600, 28px, 1.15): título da tela (Projetos, Briefing, Título, Aparência) e o título do projeto no topo dos Tópicos.
- **Headline** (600, 15px, 1.3): título de seção dentro da tela (Em andamento, Títulos candidatos, Sua visão).
- **Title** (600, 13px, 1.35): nome de item em lista, cabeçalho de cartão, rótulo de botão.
- **Body** (400, 13px, 1.5): texto corrido do briefing, descrições, leitura do agente. Linha de até 75 caracteres.
- **Body do editor** (400, 15,5px, 1.6): o texto do roteiro. Muda com Aparência › Tamanho do texto e Fonte do editor (Geist, serifada ou mono).
- **Label** (500, 12px): metadados, filtros, rótulos de grupo no painel.
- **Caption** (500, 10,5px): rótulos de campo do cartão (Tema, Ângulo, Formato, Gatilho) e etiquetas.
- **Number** (Geist Mono 400, 11,5px, tabular): toda quantidade e todo tempo (48×, 1,2 mi, 0:10, 2.140).

### Named Rules
**The Mono-Is-Measure Rule.** Se é número que se compara com outro número, é Geist Mono tabular. Texto nunca vai em mono.

## Layout

Janela desktop de 1440×900 (Windows, Tauri), dividida em quatro faixas da esquerda para a direita:

- **barra de título** com breadcrumb (libretto › canal › projeto) e controles da janela;
- **trilho de etapas** escuro de 88 px, com Projetos como tecla separada no alto e Ajustes no pé;
- **painel secundário** de 272 px, recolhível com Ctrl+B, com canal ou projeto e o conteúdo de apoio da etapa;
- **área principal**, com as guias contextuais no topo e a ação primária no canto superior direito.

Quando há um painel lateral de comentários ou revisores, ele fica à direita da área principal, com cerca de 300 px.

O ritmo é curto: espaços de 6 e 10 px dentro dos componentes, 16 e 20 px entre blocos, padding de botão 9/12. As barras de ação de seleção (4 vídeos selecionados, Escolhido, 3 vídeos no grupo) ficam presas ao pé da área principal, com a ação primária à direita. Ainda não há comportamento responsivo: o tamanho mínimo da janela é uma questão da Fase 2.

## Elevation & Depth

O sistema é neumórfico, com três níveis e uma fonte de luz fixa no alto à esquerda:

1. **Em relevo:** a face sobe da superfície, com luz `sh-light` em cima à esquerda e sombra `sh-dark` embaixo à direita (desfoque 5 a 14).
2. **Plano:** o fundo.
3. **Rebaixado:** a superfície afunda, com sombra interna escura no alto e luz interna embaixo.

### Shadow Vocabulary
- **Relevo de controle** (`box-shadow: -2px -2px 5px var(--sh-light), 2px 2px 5px var(--sh-dark)`): cartões, botões secundários, item selecionado de lista.
- **Halo da pílula** (`box-shadow: 0 -5px 16px #FFFFFF14, 0 6px 14px #000000A6`, escuro; no claro `#FFFFFF` e `#00000029`): em volta de cada seletor. A sombra de baixo é separada por tecla.
- **Sombra da tecla apertada** (`0 2px 5px #00000038` no escuro, `#0000000F` no claro): a única sombra que a tecla afundada projeta.
- **Rebaixo** (`inset 2px 2px 3px #00000073, inset 3.5px 3.5px 6px #00000033, inset -1.5px -1.5px 2px #FFFFFF1A`): campos, editor, canvas.
- **Brilho de estado** (`0 0 8px #72C89259`): sulco aceso no hover e rótulo da tecla apertada.

### Named Rules
**The Soft-Curve Rule.** Relevo é uma curva larga e macia, com desfoque alto e contraste baixo. Filete nítido, linha preta e borda dura não contam como relevo.

**The Pressed-Casts-Nothing Rule.** O que está afundado quase não faz sombra para fora. Se uma pílula tem tecla apertada, a sombra dela some embaixo dessa tecla.

## Shapes

Retângulos de cantos macios, sem círculos decorativos. O raio cresce com o tamanho: tecla apertada 3 px, etiqueta 6 px, controle 10 px, botão 12 px (face) e 14 px (com o sulco), cartão 14 px, painel e canvas 18 px, trilho 20 px. Nas pílulas, só a primeira e a última opção têm o raio do trilho, do lado de fora (`[r,0,0,r]` e `[0,r,r,0]`); as do meio são retas, separadas por divisórias de 1,5 px. As áreas vazias usam borda fina ou tracejada.

## Components

### Buttons
Táteis e firmes: a face fica sempre dentro de um sulco.
- **Shape:** face com raio 12 px dentro de um sulco de 2 px (raio externo 14 px).
- **Secundário:** sulco `groove-dark` (escuro) ou `groove-light` (claro), com filete de luz de 1 px embaixo e sombra interna. Face em degradê vertical: #3B3D3A → #252725 no escuro e #FFFFFF → #E2E3DF no claro, com luz fina no alto e sombra curta.
- **Primário:** o mesmo sulco, com face invertida. No escuro é clara (#F4F5F1 → #CFD1CC, texto `on-primary`); no claro é escura (#3B3D3A → #1E1F1E). Há uma ação primária por tela, no canto superior direito ou na barra de seleção do pé.
- **Hover:** o sulco acende em verde (`evidence` no escuro, `signal-green` no claro) com brilho de 8 px. A face não muda.
- **Botões de 24 px** das linhas de tópico do Guia: só ícone, sem sulco.

### Selector pill (assinatura)
A fileira de teclas: guias do funil, guias da etapa e controles segmentados.
- **Pílula:** aro com o halo, trilho em degradê (#353734 → #262826 no escuro, #FBFBF9 → #E5E6E2 no claro) e opções iguais separadas por divisórias (#0B0C0B no escuro, #C2C4BE no claro, com filete de luz ao lado).
- **Tecla apertada:** fica num vão de 1,5 px em volta (`key-gap-*`, chapado). As divisórias vizinhas viram paredes em degradê de luz de cima. A face tem cantos de 3 px e degradê invertido suave (#222322 → #2E302D no escuro, #E8E9E5 → #F5F6F2 no claro), sem sombra por cima. O rótulo fica aceso em `signal-green`.
- **Guia bloqueada:** em `text-3` a 55%, sem hover. No funil, voltar é sempre livre, e avançar só depois que a etapa anterior tiver conteúdo.

### Rail (navegação de etapas)
- Coluna `rail` de 88 px, com teclas de ícone + rótulo (`rail-text`). Projetos é uma tecla separada no alto, e Ajustes fica no pé.
- **Ativa:** afundada no trilho, com rótulo `rail-text-on` em 600.
- Na janela de apresentação, o mesmo trilho vira a coluna de ferramentas, com a ferramenta ativa afundada.

### Cards / Containers
- **Corner Style:** 14 px (cartão) e 18 px (painel).
- **Background:** a mesma `stone`, separada só pelo relevo. Áreas de trabalho (editor, campos, canvas) usam `sunken`.
- **Border:** nenhuma; as listas internas usam divisórias `line` de 1 px.
- **Internal Padding:** 16 px; as linhas de lista usam 10 px na vertical.

### Inputs / Fields
- **Style:** rebaixados em `sunken`, raio 10 px, ícone à esquerda em `text-3`, placeholder em `text-3`.
- **Focus:** o mesmo verde do hover, como contorno macio (a definir no código).

### Switch
Três camadas: aro saltado de 46×26, trilho rebaixado (`sunken` desligado, `evidence` ligado, com sombra interna mais funda) e botão saltado de 16 px (`knob` à esquerda, `knob-on` à direita).

### Diff e revisores (editor)
O trecho removido fica em `diff-removed`, com "−" e texto `text-3`. O trecho novo fica em `evidence-tint`, com "+". Aceitar é primário e Rejeitar é secundário. O alerta do revisor anti-IA aparece em âmbar, com uma barra de 2 px na margem do trecho.

## Do's and Don'ts

### Do:
- **Do** manter uma fonte de luz só, no alto à esquerda, em todo relevo.
- **Do** colocar a tecla ativa num vão de 1,5 px com fundo chapado e deixar a profundidade vir do vão e do degradê da face.
- **Do** separar por tecla a sombra de uma pílula: a tecla em cima projeta a sombra cheia, e a apertada, só 0/2 com blur 5.
- **Do** ajustar o tema claro com valores próprios (vão #878A83, face #E8E9E5 → #F5F6F2) em vez de clarear os do escuro.
- **Do** usar Geist Mono tabular em todo número comparável.
- **Do** manter o trilho escuro nos dois temas.

### Don't:
- **Don't** usar filete nítido, linha preta ou borda dura para fazer relevo.
- **Don't** pôr sombra interna por cima da face da tecla apertada.
- **Don't** usar verde ou âmbar como decoração.
- **Don't** pôr sulco em guias, segmentos, filtros, itens selecionados, teclas de atalho ou interruptores; o sulco é só de botão de ação.
- **Don't** fazer da área principal uma pilha de cartões brancos com sombra sobre um fundo plano.
- **Don't** usar `signal-green` como única pista de legibilidade em texto pequeno sobre fundo claro.

## Menu de escolha (2026-12-08)

Camada flutuante: sem neumorfismo e sem controle do sistema. Card um tom acima do fundo com filete de 1 px, raio 12 e sombra diagonal macia; opção escolhida em bloco de contraste com sombra própria e check verde; hover com véu de 4%. Valores em `src/styles/tokens.css` (`--menu*`) e `components.css` (`.choice-menu`).
