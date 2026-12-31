# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Programa desktop para **Windows**, feito em Tauri 2 com núcleo em Rust. Ele se instala por um instalador (.msi ou .exe) e abre pelo ícone na área de trabalho ou no menu Iniciar, em uma janela própria, sem navegador. O valor `web` acima se refere apenas à linguagem de design: a interface é desenhada em React + TypeScript e renderizada pelo WebView2 do Windows dentro dessa janela. Mobile e versão web estão fora do MVP.

## Users

Por enquanto, **um único usuário: o próprio autor**, um criador solo que faz vídeos principalmente para o YouTube (long-form e Shorts) e também para TikTok, Reels e Facebook. Ele usa o app sozinho, no próprio computador, em sessões de criação que vão de "qual vídeo eu faço?" até o roteiro pronto.

Distribuir o app para outros criadores é uma possibilidade futura, ainda **não decidida**. As decisões de hoje são tomadas pensando no uso pessoal.

## Product Purpose

Levar o criador de uma ideia a um roteiro pronto para gravar, que **soe escrito por um humano**, em uma única sessão e sem sair do app. O pipeline é feito de etapas: Perfil do canal → Assunto → Triagem de pesquisa → Pesquisa → Briefing → Opinião (opcional) → Roteiro (agentes em conjunto) → Editor → Exportar. No modo Guia em tópicos, a saída é uma apresentação ou mapa mental conduzido pelo teclado.

Sucesso: o criador termina com um roteiro que leria em voz alta sem vergonha. A fonte da verdade do produto é [docs/SPEC.md](docs/SPEC.md).

## Positioning

O diferencial não é "gerar texto com IA". O roteiro nasce de **evidência de demanda**: outliers e o método âncora/aposta de Daniel Faraday, além do raio-x de comentários. A pesquisa só acontece quando uma triagem decide que ela é necessária. A escrita segue **frameworks de grandes escritores**, escolhidos pelo propósito do vídeo, e uma equipe de agentes revisa história, hooks, fatos e **traços de IA**. Por fim, o criador tem a palavra final num editor com comentários por trecho e diff.

## Operating Context

- Uso local e individual, em sessões longas de pesquisa e escrita.
- A interface fica em PT-BR, e o roteiro sai no idioma do canal, qualquer que seja. O modo de tradução mostra o roteiro em PT-BR lado a lado com o original, só para conferência.
- Há momentos de dados densos (tabelas de outliers, âncoras e apostas, comentários, fontes) e momentos de foco total no texto (editor de roteiro). No modo Guia, o criador apresenta tópicos na tela enquanto narra de improviso.
- Provedores de IA: Claude Code CLI, Gemini CLI e OpenRouter. Os agentes trabalham em streaming e podem ser cancelados.

## Capabilities and Constraints

- Stack: Tauri 2 (Rust) + React/TS + Vite + SQLite. As chaves ficam no cofre do SO.
- Local-first: funciona offline para abrir e editar. O instalador tem menos de 30 MB e o app ocioso usa menos de 200 MB de RAM.
- Coleta do YouTube via yt-dlp, com a API oficial como opcional. A pesquisa usa só APIs gratuitas ou com cota gratuita, e a triagem é a única porta de entrada para elas.
- Sempre: citar as fontes, permitir cancelar e mostrar o que cada agente mudou.
- Em aberto: editor de texto (TipTap ou Lexical), canvas da apresentação (tldraw ou React Flow) e a lista final de frameworks de escrita.
- Fora do MVP: teleprompter, publicação nas redes, nuvem e contas, TTS e vídeo, mobile e interface em outros idiomas.

## Brand Commitments

- **Nome e logo:** wordmark "libretto" monocromático (#171817 sobre #f0f0ee), em que o "tt" forma um livro aberto. Arquivo: `Libretto logo.svg`.
- **Voz:** sóbria e editorial. Neutra e precisa, como um bom editor. Exemplo: "3 outliers encontrados." Nada de entusiasmo artificial.
- **Restrições visuais dadas pelo usuário** (o detalhamento fica para o DESIGN.md):
  - Layout de browser minimalista: as etapas ficam na lateral esquerda e as guias contextuais no topo, conforme a função.
  - Visual clean: cada ação mostra só o necessário, e o resto fica escondido até ser útil.
  - Estilo neumórfico, como diferencial frente aos visuais padrão.
  - Temas claro e escuro, ambos com a mesma prioridade (P0) e equilibrados.
  - Imagens e links de referência mostram **conceitos**, não visuais a copiar.
- **Apresentação (modo Guia, ou Long-form convertido):** sem estilo fixo e sem visual de quadro branco padrão.

## Evidence on Hand

- `Libretto logo.svg` (wordmark)
- `docs/SPEC.md` (spec completa)
- Ainda não há código, dados reais, capturas de tela nem depoimentos. Não inventar nada disso.

## Product Principles

1. **Evidência antes de criatividade:** o assunto vem de dados de demanda, não de palpite.
2. **Só o necessário, na hora certa:** nada é chamado, mostrado ou pesquisado sem necessidade.
3. **O criador tem a última palavra:** a IA propõe, mostra o que mudou e o criador aceita ou rejeita.
4. **Soar humano é o produto:** tudo o que denuncia texto de IA é um defeito, inclusive na própria interface.
5. **Local e privado:** os dados ficam na máquina, e só saem nas chamadas que o criador escolheu.
