# Libretto: contexto do projeto

> **Leia primeiro:** [docs/SPEC.md](docs/SPEC.md) é a fonte da verdade do produto.
> **Mantenha atualizado:** sempre que uma decisão for tomada ou mudar, atualize a SPEC e este arquivo (status e decisões) **na mesma resposta**. O usuário costuma abrir chats novos, e este arquivo é a memória entre eles.

## O que é
Programa desktop para Windows, instalado e aberto pelo ícone, em janela própria (Tauri 2 + Rust + React/TS + SQLite), para um **criador solo** criar roteiros com IA para YouTube (principalmente), TikTok, Reels e Facebook. Interface em PT-BR. O roteiro sai no idioma do canal.

Fluxo: **Perfil** → **Descobrir** (no nível do perfil: outliers, mapa do nicho, ideias, raio-x, dobra de nicho) → **Projeto**, com três etapas: **Ideia → Pesquisa → Roteiro** (mais **Apresentação** só no modo Guia em tópicos).

## Status
- **Fase:** 1, Specify + design. A spec segue em iteração ("há coisas que só vou saber mais pra frente").
- **Todo o design é decidido no pen.dev** (MCP `pencil`), sem protótipo HTML, antes de virar código. Arquivo: `LibrettoDesign.pen`, na raiz. Contrato de direção: `.impeccable/surfaces/design-libretto-pen.md`. `PRODUCT.md` criado pelo `/impeccable init`.
- **Fase atual da conversa:** o usuário define **o que vai em cada lugar** da interface, item por item, vendo as telas desenhadas e apontando mudanças.
- **Telas no pen (todas no tema claro, dados fictícios):**
  - Linha y=0: `Shell / Assunto — claro` e `— escuro` (v1 original, já superada pelo fluxo atual).
  - Linha y=1000: `Projetos — claro`, `Descobrir — claro`, `Projeto / Ideia — claro`.
  - Linha y=2000: `Projetos — claro (50 roteiros)` (**aprovada**) e as telas do Descobrir: Outliers sem tema / resultados / nicho todo, Mapa do nicho (âncoras) / formatos, Ideias, Raio-x, Dobra de nicho (**em validação**).
  - Linha y=3000: `Projeto / Editor de roteiro — claro` (o usuário gostou no geral) e `Projeto / Roteiro — antes de escrever`.
- **Próximo passo combinado:** desenhar a etapa **Pesquisa** (triagem, fontes, briefing com manter/descartar/destacar) e a tela dos **agentes escrevendo** (progresso e o que cada um mudou). Depois: Guia em tópicos e Editor de apresentação, Perfis/onboarding, Ajustes.
- **Pendente para depois:** variantes do tema escuro das telas novas; revisão final do impeccable e geração do `DESIGN.md` após a aprovação visual; pesquisa de APIs para TikTok, Instagram e Facebook quando for necessária.
- O usuário acha difícil entender todas as funções do Descobrir só com telas estáticas. Na Fase 2, começar por uma moldura clicável com dados de exemplo.
- Ainda não há código. Ferramentas na máquina: ffmpeg, Python e **yt-dlp** (instalado em 2026-11-30, usado para ler transcrições de vídeos de referência que o usuário manda).
- **Usuário:** por enquanto só o próprio autor. **Voz da interface:** sóbria e editorial.

## Decisões já tomadas (não reabrir sem o usuário pedir)
**Produto e fluxo**
- **Provedores de IA:** Claude Code CLI, Gemini CLI e OpenRouter. As chaves ficam no cofre do sistema operacional.
- **Perfis (SPEC §4.1):** 1 perfil = 1 conta em 1 rede, vários perfis desde o MVP. Long-form e Guia só no YouTube; TikTok, Reels e Facebook só Short. Nicho manda, gostos (opcionais) só ajudam a achar ângulos. O agente de perfil só lê o perfil.
- **Projetos (SPEC §4.4):** situações só **Em andamento** e **Feito**. Projetos é a "casa": tecla separada acima do trilho, mesma cor. Em escala: Em andamento com linhas completas (4 + "Mostrar mais"), Feito compacto, agrupado por mês.
- **Descobrir** fica no nível do perfil, mas é feito **a cada roteiro**. "Novo projeto" leva ao Descobrir; dali sai "Transformar em projeto" (ou atalhos: ideia pronta do banco, "Já tenho o assunto").
- **Guias do Descobrir:** Outliers · Mapa do nicho · Ideias · Raio-x. Campo vazio = **"Buscar no nicho todo"**, que mostra os outliers direto, por território. Sem o seletor "Começar por". Dobra de nicho é ação sobre um vídeo salvo. O banco de ideias em tela cheia fica na guia Ideias; o painel lateral é só atalho.
- **Método de Assunto:** Daniel Faraday (âncora/aposta, outliers 5–500×, últimos 6 meses, >10 mil views, 4 verificações, escada de sofisticação) + **tema/ângulo/formato de Diego Alex** (youtube.com/watch?v=PmGb89ei-Pk). Por isso: **Formato** (estrutura + fórmula do título + padrão da thumb) na classificação e na ficha; tabela de **Formatos** no Mapa (em alta / estável / saturando); dobra de nicho com **dois modos** (trocar as variáveis / trocar o ângulo, com personagem de autoridade); cada ideia do banco com **três thumbnails de referência** (formato, âncora, aposta). SPEC §4.3.
- **Etapas do projeto:** só **Ideia → Pesquisa → Roteiro** (+ Apresentação no Guia). A **opinião** (opcional) fica na ficha da Ideia, porque a triagem precisa dela; o **briefing** fica dentro de Pesquisa; o **editor** é a etapa Roteiro; **Exportar** é um botão.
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
- Imagens e links de referência mostram **conceitos**, não visuais a copiar. Use o próprio julgamento para equilibrar; não pergunte o que a referência não pede.
- Commits só quando ele pedir.
