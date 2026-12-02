# Libretto: contexto do projeto

> **Leia primeiro:** [docs/SPEC.md](docs/SPEC.md) é a fonte da verdade do produto.
> **Mantenha atualizado:** sempre que uma decisão for tomada ou mudar, atualize a SPEC e este arquivo (status e decisões) **na mesma resposta**. O usuário costuma abrir chats novos, e este arquivo é a memória entre eles.

## O que é
Programa desktop para Windows, instalado e aberto pelo ícone, em janela própria (Tauri 2 + Rust + React/TS + SQLite), para um **criador solo** criar roteiros com IA para YouTube (principalmente), TikTok, Reels e Facebook. Interface em PT-BR. O roteiro sai no idioma do canal.

Fluxo **encadeado**: cada tela responde à anterior. **Perfil** → **Descobrir** (funil até o **título vencedor**: outliers → comparar títulos → grupo de vídeos → criar título com raio-x/dobra → ficha + tipo de vídeo) → **Projeto**, com três etapas: **Briefing → Pesquisa → Roteiro** (mais **Apresentação** só no modo Guia em tópicos).

## Status
- **Fase:** 1, Specify + design. A spec segue em iteração ("há coisas que só vou saber mais pra frente").
- **Todo o design é decidido no pen.dev** (MCP `pencil`), sem protótipo HTML, antes de virar código. Arquivo: `LibrettoDesign.pen`, na raiz. Contrato de direção: `.impeccable/surfaces/design-libretto-pen.md`. `PRODUCT.md` criado pelo `/impeccable init`.
- **Fase atual da conversa:** o usuário define **o que vai em cada lugar** da interface, item por item, vendo as telas desenhadas e apontando mudanças.
- **Onde paramos (2026-12-02):** desenhados e revisados pelo usuário, tela por tela: o **fluxo principal** (Projetos → Descobrir → Briefing → Pesquisa → Antes de escrever → Editor), o **caminho Guia** (Tópicos + janela de apresentação, com variações) e **Ajustes** inteiro. Os textos de exemplo usam o mesmo projeto fictício: **"Parei de responder o chefe às 22h e meu trabalho melhorou"** (canal Mente em Foco, Long-form, modo falado, ~9 min).
- **Telas no pen** (tema claro, dados fictícios), em cinco linhas na ordem do fluxo, cada uma com um rótulo grande:
  - **1 · Início** (y=160): `Projetos — claro (50 roteiros)`.
  - **2 · Descobrir** (y=1420): `Descobrir / Outliers — sem tema` → `— nicho todo` (seleção + "Comparar no Grupo") → `Descobrir / Grupo — comparar e garimpar` → `Descobrir / Título — criar o título vencedor` → `Descobrir / Ficha do título + tipo de vídeo` → Raio-x e Dobra de nicho (**formato antigo, a ajustar**) → apoio: Mapa do nicho, Mapa — formatos, Ideias (a ajustar ao funil).
  - **3 · Projeto** (y=2680): `Projeto / Briefing` (1340 px de altura) → `Projeto / Pesquisa — triagem` → `— fontes` → `— achados` → `Projeto / Roteiro — antes de escrever` → `Projeto / Editor de roteiro — claro`.
  - **4 · Projeto tipo Guia** (rótulo y=4180, telas y=4340): `Projeto / Guia — tópicos` → `Apresentação — janela própria` → variações: `— capítulo com imagens`, `— capítulo com vídeo`, `— formatos de card`, `— modo Apresentar (gravação)`, `— biblioteca, templates e estilo variável`, `— cena animada controlada (porta)`, `— fundos (padrão, shaders, importar)`.
  - **5 · Ajustes** (rótulo y=5400, telas y=5560): `Ajustes / Perfis` → `— Perfis — novo perfil` → `— Inteligência artificial` → `— Fontes de pesquisa` → `— Aparência` → `— Atalhos`.
  - **Página "Arquivo"** do pen: telas superadas (Shell v1, `Projetos — claro` antigo, `Descobrir — claro` antigo, `Outliers — resultados`, `Projeto / Ideia — claro`), movidas, não apagadas.
- **Guia e apresentação (SPEC §4.11):**
  - **Trilho:** Briefing → Pesquisa → **Tópicos**. A apresentação **não é etapa**: "Gerar apresentação" abre uma **janela independente** em tela cheia.
  - **Barras da janela:** em cima, voltar + título · capítulos e etapas · desfazer · painéis em ícone (Biblioteca, Fundo, Estilo, Designer) · Apresentar. Na lateral esquerda, todas as ferramentas. Embaixo à direita, zoom + minimapa (some quando um painel lateral está aberto).
  - **Gravação:** a tela inteira é gravada (sem quadro 16:9). No modo Apresentar só fica, no topo, a faixa de capítulos com nome e barra de progresso.
  - **Visual maleável:** cada vídeo tem estilo próprio, sem repetir os últimos 5, para evitar mesmice e problemas no YouTube. Mapa de nós, cartões variados, imagens, vídeo, mockups. **Temas salvos** reaplicáveis ("não repetir" vira só aviso).
  - **Biblioteca:** ícones, templates e mockups.
  - **Fundos variáveis:** padrão + shader, granulado, faixas, ASCII, mosaico, vídeo. Entram por importação (.glsl, vídeo, imagem) ou pedido ao designer, valendo para tudo, um capítulo ou a partir de uma etapa.
  - **Cenas:** **animações controladas, não vídeo.** → avança um passo, ← retrai. O motion é feito com HyperFrames. Depois da cena pode vir uma revelação (palavra, imagem, vídeo, próximo nó).
- **Ajustes (SPEC §4.1, §6.3):** telas independentes, **sem onboarding encadeado** (o usuário não quer dependência entre perfil e IA).
  - **Perfis:** lista com Usar este · Editar · Criar a partir deste.
  - **Novo perfil:** sem territórios e sem frase de dica.
  - **IA:** provedores + IA por tarefa.
  - **Fontes de pesquisa:** tabela por grupo, com uso e cota; **Adicionar fonte** é a única entrada, o agente monta o conector a partir da documentação ou de um MCP.
  - **Aparência:** tema e leitura; "Conforto" foi descartado.
  - **Atalhos:** editáveis, com suporte a clicker.
- **Próximos passos (o usuário escolhe a ordem):**
  1. Descobrir: refazer Raio-x e Dobra de nicho como ferramentas da etapa Título; Mapa do nicho como visão de apoio; Ideias alinhada ao funil.
  2. Tema escuro das telas + revisão final do impeccable + `DESIGN.md`.
  3. Fase 2: moldura clicável com dados de exemplo.
- **Decisões ainda abertas com o usuário:** a lista final de modos de escrita; as skills de escrita que ele vai mandar; as transcrições do grupo (yt-dlp) para ver o que os vídeos já cobriram (sugerido como P0, sem confirmação).
- **Pendente para depois:** variantes do tema escuro das telas novas; revisão final do impeccable e geração do `DESIGN.md` após a aprovação visual; pesquisa de APIs para TikTok, Instagram e Facebook quando for necessária.
- O usuário acha difícil entender todas as funções do Descobrir só com telas estáticas. Na Fase 2, começar por uma moldura clicável com dados de exemplo.
- Ainda não há código. Ferramentas na máquina: ffmpeg, Python e **yt-dlp** (instalado em 2026-11-30, usado para ler transcrições de vídeos de referência que o usuário manda).
- **Usuário:** por enquanto só o próprio autor. **Voz da interface:** sóbria e editorial.

## Decisões já tomadas (não reabrir sem o usuário pedir)
**Produto e fluxo**
- **Provedores de IA:** Claude Code CLI, Gemini CLI e OpenRouter. As chaves ficam no cofre do sistema operacional.
- **Perfis (SPEC §4.1):** 1 perfil = 1 conta em 1 rede, vários perfis desde o MVP. Long-form e Guia só no YouTube; TikTok, Reels e Facebook só Short. Nicho manda, gostos (opcionais) só ajudam a achar ângulos. O agente de perfil só lê o perfil.
- **Projetos (SPEC §4.4):** situações só **Em andamento** e **Feito**. Projetos é a "casa": tecla separada acima do trilho, mesma cor. Em escala: Em andamento com linhas completas (4 + "Mostrar mais"), Feito compacto, agrupado por mês.
- **Fluxo encadeado (2026-12-01):** cada tela responde à anterior; nenhuma é independente.
- **Descobrir** fica no nível do perfil, mas é feito **a cada roteiro**. "Novo projeto" leva ao Descobrir. O projeto nasce na Ficha, com **"Criar projeto"**. Atalhos: ideia salva ("Continuar no título") e "Já tenho o assunto".
- **Funil do Descobrir:** guias **Outliers › Grupo › Título**, ligadas só por setas, **sem números**. Mapa do nicho e Ideias salvas ficam à direita, como apoio. Campo vazio = **"Buscar no nicho todo"**. **Sem filtro de idioma** ("português + inglês" saiu): aparece o que a pessoa pesquisar ou o que for relevante.
  - **Outliers:** caixa de seleção por linha + barra "Comparar no Grupo".
  - **Grupo:** cartões lado a lado com Tema / Ângulo / Formato / Gatilho, Manter / Tirar, "O que os títulos têm em comum", "Criar título com este grupo".
  - **Título:** raio-x dos comentários do grupo + dobra de nicho → candidatos com origem → leitura do agente (**âncora e aposta**, forças, riscos) → "Montar a ficha".
  - **Ficha:** título vencedor + **tipo de vídeo** (Short / Long-form / Guia) + âncora, aposta, tensão, movimento, formato + 4 verificações + escada.
- **Dobra de nicho = um vídeo de OUTRO nicho, completamente diferente, adaptado ao seu.** Nunca usa vídeo do próprio nicho.
- **Briefing:** completo (frase-síntese + parágrafo por seção, nada de frases soltas), "Sua visão" anexável a cada ponto, opinião + experiências + **modo de escrita** na lateral, **detector de escrita de IA** (marca "não é X, é Y" etc., com Usar sugestão / Reescrever / Manter) e **"Unir minha visão ao briefing"** (junta e enviesa para o lado do criador, sem refazer).
- **Pesquisa:** guias Triagem › Fontes › Achados. A triagem lê o briefing e liga cada busca a um ponto. Campo **"Observações e pedidos de pesquisa"**: cada pedido vira uma linha "Você". Fontes e achados ficam **agrupados por ponto do briefing**. Botão "Parar e ver os achados".
- **Antes de escrever:** duração + propósito/framework. O modo de escrita **não** se escolhe de novo, só aparece como item.
- **Escrita:** só um **loading dentro do editor**; o texto aparece quando termina, e o criador pode usar o resto do programa enquanto isso. Não há tela de acompanhamento dos agentes. Editor com guias **Roteiro · Fontes** (sem "Alterações dos agentes").
- **Método de Assunto:** Daniel Faraday (âncora/aposta, outliers 5–500×, últimos 6 meses, >10 mil views, 4 verificações, escada de sofisticação) + **tema/ângulo/formato de Diego Alex** (youtube.com/watch?v=PmGb89ei-Pk). Por isso: **Formato** (estrutura + fórmula do título + padrão da thumb) na classificação e na ficha; tabela de **Formatos** no Mapa (em alta / estável / saturando); dobra de nicho com **dois modos** (trocar as variáveis / trocar o ângulo, com personagem de autoridade); cada ideia do banco com **três thumbnails de referência** (formato, âncora, aposta). SPEC §4.3.
- **Etapas do projeto (2026-12-01):** **Briefing → Pesquisa → Roteiro** (+ Apresentação no Guia). O projeto nasce quando o **título vencedor** está pronto no Descobrir, já com o **tipo de vídeo** (Short / Long-form / Guia) e o **grupo de vídeos de referência**. O **Briefing** é a prévia do conteúdo (ideia central, problema, assuntos, argumentos, mensagem: são exemplos, não regra), montada com os dados do grupo e dos comentários **sem copiar** nada, para achar oportunidade. É nele que entram a opinião e as experiências do criador e o **modo de escrita**. A Pesquisa vem depois, aprofunda o conteúdo e tem **pesquisa personalizada**. O **editor** é a etapa Roteiro; **Exportar** é um botão.
- **Modos de escrita (SPEC §4.7):** independentes do framework. Exemplos: Formal e **Falado para voz de IA** (pausas, hesitações, repetições, autocorreções; o mais humano possível).
- **Duração:** **Livre** ou **Com tempo** (alvo aproximado), escolhida **depois da pesquisa** na tela "Antes de escrever". O agente avisa quando o alvo não combina com o material (ex.: pesquisa pesada + 3 min) e oferece alternativas. O editor só mostra alvo e estimativa.
- **Hook:** no máximo ~10 s, salvo cena de alta carga emocional.
- **Tudo o que a IA gera é editável à mão**, principalmente títulos ("Editar" ao lado de "Ver alternativas").
- **Opinião** opcional: sem ela, o Long-form sai como narração de documentário. Ter opinião não impede a pesquisa.
- **Triagem** é a única porta de entrada para as APIs de pesquisa.
- **Coleta do YouTube:** scraping (yt-dlp e similares); API oficial opcional. TikTok, Instagram e Facebook ficam para depois (pesquisar APIs gratuitas ou com cota renovável, SPEC §10.4).
- **Pesquisa:** só APIs gratuitas ou com cota gratuita, roteadas por propósito (SPEC §6.3).
- **Frameworks de escrita** por propósito do vídeo. O usuário vai mandar skills para instalar.
- **Agentes:** trabalham em conjunto na escrita do roteiro; fora disso, revisões sob demanda.
- **Editor (SPEC §4.10):** seções com tempo, barra ao selecionar trecho (Comentar · Reescrever · Encurtar · Expandir · Tom · Revisor), diff no próprio texto com Aceitar/Rejeitar, comentários e pendências dos revisores na margem. Guia "Tradução PT-BR" só quando o perfil não é em português.
- **Apresentação:** só no modo Guia. Canvas livre, feito do zero ou pelo agente designer. Sem estilo fixo e sem visual de quadro branco padrão.
- **Fora do MVP:** teleprompter, mapa de clusters, publicação nas redes, nuvem e contas, TTS e vídeo, mobile.

**Visual**
- Layout de browser minimalista: trilho escuro de etapas à esquerda, painel secundário recolhível, guias contextuais no topo. Visual clean, que mostra só o necessário. Neumorfismo com contraste garantido: relevo para o que é clicável ou está em foco, rebaixado para áreas de trabalho, etapa ativa "pressionada". Cor só para estado (verde evidência, âmbar atenção). Fontes Geist (UI) e Geist Mono (só números). Temas claro e escuro, ambos P0. SPEC §4.14.

## Como trabalhar com o usuário
- Responder em **PT-BR**.
- O usuário prefere iterar: proponha, **desenhe no pen** para ele ver, registre na SPEC e deixe espaço para ajustes.
- Mostre **uma tela por vez**, e não tudo de uma vez.
- Textos de exemplo **sem padrões de escrita de IA** ("não é X, é Y") e completos o bastante para dar para opinar.
- Imagens e links de referência mostram **conceitos**, não visuais a copiar. Use o próprio julgamento para equilibrar; não pergunte o que a referência não pede.
- Commits só quando ele pedir.
