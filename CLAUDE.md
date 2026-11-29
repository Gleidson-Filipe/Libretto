# Libretto: contexto do projeto

> **Leia primeiro:** [docs/SPEC.md](docs/SPEC.md) é a fonte da verdade do produto.
> **Mantenha atualizado:** sempre que uma decisão for tomada ou mudar, atualize a SPEC e este arquivo (status e decisões) **na mesma resposta**. O usuário costuma abrir chats novos, e este arquivo é a memória entre eles.

## O que é
Programa desktop para Windows, instalado e aberto pelo ícone, em janela própria (Tauri 2 + Rust + React/TS + SQLite), para um **criador solo** criar roteiros com IA para YouTube (principalmente), TikTok, Reels e Facebook. Interface em PT-BR. O roteiro sai no idioma do canal.

Pipeline em **etapas**: Perfil do canal → Assunto (outliers, âncora/aposta, raio-x de comentários, dobra de nicho, título) → Triagem de pesquisa → Pesquisa → Briefing → Opinião (opcional) → Roteiro (agentes em conjunto) → Editor → Exportar. No modo **Guia em tópicos**, a saída final é uma apresentação ou mapa mental conduzido pelo teclado.

## Status
- **Fase:** 1, Specify. A spec está em iteração e o usuário vai refinar ao longo do caminho ("há coisas que só vou saber mais pra frente").
- **Próximos passos (roteiro de design):**
  1. Direção visual **definida** (ver Decisões). O `PRODUCT.md` já foi criado pelo `/impeccable init` em 2026-11-29. **Próximo:** criar o `DESIGN.md` (tokens, tipografia, cores, temas claro e escuro, neumorfismo), que nasce junto com a primeira superfície (o shell do app) pelo fluxo new-work do impeccable. O logo é um wordmark "libretto" monocromático (#171817 sobre #f0f0ee) em que o "tt" forma um livro aberto.
  2. Inventário de telas e fluxo de navegação (lista proposta abaixo), aprovado pelo usuário.
  3. **Próximo passo imediato: desenhar o shell do app**, a estrutura fixa de todas as telas: trilho de etapas à esquerda, painel secundário recolhível, guias contextuais no topo e área de conteúdo, mais o visual base (cores dos dois temas, tipografia, relevo neumórfico, espaçamentos). Isso é feito pelo fluxo new-work do `/impeccable` e gera o `DESIGN.md`. O usuário aprovou começar (2026-11-29). Ainda falta decidir se o desenho vai direto para o **pen.dev** (MCP `pencil`) ou se antes passa por um protótipo HTML para validar os temas. Depois vêm as telas por prioridade: Assunto, Editor de roteiro e Editor de apresentação.
  4. Revisar e iterar com o usuário, e depois partir para a Fase 2 (plano técnico e tarefas).
- **Inventário de telas proposto:** Onboarding do canal · Início (projetos) · Novo projeto · Assunto (explorar tema / mapear nicho / dobra de nicho, banco de vídeos, tabelas âncora/aposta, raio-x de comentários, lapidação de ideias, banco de ideias) · Triagem + Pesquisa · Briefing + Opinião · Geração (agentes em progresso) · Editor de roteiro · Guia em tópicos · Editor de apresentação + modo apresentação · Configurações (provedores, chaves, fontes e cotas, frameworks, padrões anti-IA).
- Ainda não há código.
- O repositório tem apenas `Libretto logo.svg`, `README.md`, `docs/SPEC.md`, `PRODUCT.md` e este arquivo.
- **Usuário:** por enquanto só o próprio autor. Distribuir para outros criadores fica para o futuro. **Voz da interface:** sóbria e editorial.

## Decisões já tomadas (não reabrir sem o usuário pedir)
- **Provedores de IA:** Claude Code CLI, Gemini CLI e OpenRouter. As chaves ficam no cofre do sistema operacional.
- **Opinião** é opcional. Sem ela, o Long-form sai como narração de documentário. Ter opinião **não impede** a pesquisa: a triagem decide se algo a complementa.
- **Triagem** é a única porta de entrada para as APIs de pesquisa. Nada é chamado sem necessidade.
- **Assunto** segue o método de Daniel Faraday (âncora/aposta, outliers 5–500×, últimos 6 meses, mais de 10 mil views, 4 verificações, escada de sofisticação). Os detalhes estão na SPEC §4.3.
- **Coleta do YouTube:** por scraping (yt-dlp e similares). A API oficial é opcional.
- **Pesquisa:** só APIs gratuitas ou com cota gratuita, roteadas por propósito (SPEC §6.3).
- **Frameworks de escrita** por propósito do vídeo (Schwartz para vendas, Tolkien e G. R. R. Martin para épico etc.). O usuário vai mandar skills para instalar.
- **Agentes:** trabalham em conjunto na escrita do roteiro. Fora disso, as revisões são **sob demanda**.
- **Editor:** tem comentário em trecho (a IA reescreve só aquele trecho), diff e modo de tradução para PT-BR.
- **Apresentação:** só no modo Guia em tópicos. Tem canvas livre (desenho, imagem, GIF, vídeo, ligações, anotações, cores) e pode ser feita do zero ou pelo agente designer, que pode usar skills. **Sem estilo fixo e sem visual de quadro branco padrão.** As referências do canal Yohann são só conceito.
- **Direção visual:** layout de browser minimalista (etapas na barra lateral esquerda, guias contextuais no topo conforme a função). Visual clean, que mostra só o necessário em cada ação e esconde o resto. Estilo neumórfico, com contraste garantido. Temas claro e escuro, ambos P0 e equilibrados. Referência de conceito: cinzas quase monocromáticos, trilho escuro de ícones mais painel secundário recolhível, relevo só no item em foco e cor só para estado. Ver SPEC §4.14.
- **Fora do MVP:** teleprompter, mapa de clusters, publicação nas redes, nuvem e contas, TTS e vídeo, mobile.

## Como trabalhar com o usuário
- Responder em **PT-BR**.
- O usuário prefere iterar: proponha, registre na SPEC e deixe espaço para ajustes futuros.
- Imagens e links de referência mostram **conceitos**, não visuais a copiar literalmente.
