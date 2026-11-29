# Libretto: contexto do projeto

> **Leia primeiro:** [docs/SPEC.md](docs/SPEC.md) é a fonte da verdade do produto.
> **Mantenha atualizado:** sempre que uma decisão for tomada ou mudar, atualize a SPEC e este arquivo (status e decisões) **na mesma resposta**. O usuário costuma abrir chats novos, e este arquivo é a memória entre eles.

## O que é
App desktop (Tauri 2 + Rust + React/TS + SQLite) para um **criador solo** criar roteiros com IA para YouTube (principalmente), TikTok, Reels e Facebook. Interface em PT-BR. O roteiro sai no idioma do canal.

Pipeline em **etapas**: Perfil do canal → Assunto (outliers, âncora/aposta, raio-x de comentários, dobra de nicho, título) → Triagem de pesquisa → Pesquisa → Briefing → Opinião (opcional) → Roteiro (agentes em conjunto) → Editor → Exportar. No modo **Guia em tópicos**, a saída final é uma apresentação ou mapa mental conduzido pelo teclado.

## Status
- **Fase:** 1, Specify. A spec está em iteração e o usuário vai refinar ao longo do caminho ("há coisas que só vou saber mais pra frente").
- **Próximo passo:** desenhar as telas no **pen.dev** (MCP `pencil`). Ainda não há código.
- O repositório tem apenas `Libretto logo.svg`, `README.md`, `docs/SPEC.md` e este arquivo.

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
- **Fora do MVP:** teleprompter, mapa de clusters, publicação nas redes, nuvem e contas, TTS e vídeo, mobile.

## Como trabalhar com o usuário
- Responder em **PT-BR**.
- O usuário prefere iterar: proponha, registre na SPEC e deixe espaço para ajustes futuros.
- Imagens e links de referência mostram **conceitos**, não visuais a copiar literalmente.
