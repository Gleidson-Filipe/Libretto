# Libretto: contexto do projeto

> **Leia primeiro:** [docs/SPEC.md](docs/SPEC.md) é a fonte da verdade do produto.
> **Antes de mexer no código:** consulte [docs/MAPA.md](docs/MAPA.md), o mapa do que afeta o quê, e atualize-o na mesma resposta quando uma ligação mudar.
> **Mantenha atualizado:** sempre que uma decisão for tomada ou mudar, atualize a SPEC e este arquivo (status e decisões) **na mesma resposta**. O usuário costuma abrir chats novos, e este arquivo é a memória entre eles.

## O que é
Programa desktop para Windows, instalado e aberto pelo ícone, em janela própria (Tauri 2 + Rust + React/TS + SQLite), para um **criador solo** criar roteiros com IA para YouTube (principalmente), TikTok, Reels e Facebook. Interface em PT-BR. O roteiro sai no idioma do canal.

Fluxo **encadeado**: cada tela responde à anterior. **Perfil** → **Descobrir** (funil até o **título vencedor**: outliers → comparar títulos → grupo de vídeos → criar título com raio-x/dobra → ficha + tipo de vídeo) → **Projeto**, com três etapas: **Briefing → Pesquisa → Roteiro** (mais **Apresentação** só no modo Guia em tópicos).

## Status
- **Fase:** 1, Specify + design. A spec segue em iteração ("há coisas que só vou saber mais pra frente").
- **Ferramenta de design trocada (2026-12-12): agora é o OpenPencil** (open-source, github.com/open-pencil/open-pencil), porque o pen.dev mudou o modelo de negócio e bloqueou o uso. **Arquivo atual: `LibrettoDesign.fig`**, na raiz, convertido do `.pen` com `openpencil convert` (cerca de 20 mil nós, 2 páginas, variáveis claro/escuro; as miniaturas de imagem não vieram). O `LibrettoDesign.pen` fica só como arquivo morto, sem edição. Como usar:
  - **CLI** (`npm i -g @open-pencil/cli`): `openpencil find|tree|node|export --node <id>` lê e exporta direto do arquivo;
  - **MCP** `open-pencil`, em `.mcp.json` (`cmd /c openpencil-mcp`, raiz = pasta do projeto): as ferramentas ao vivo precisam do **app desktop do OpenPencil aberto** com o `.fig` carregado.
  
  Onde abaixo se lê "pen", vale para o `.fig` (os nomes das telas são os mesmos). Os ids mudaram (ex.: Título claro = `1:3109`, escuro = `1:8396`); use `openpencil find --name`.
- **Todo o design é decidido na ferramenta de design** (antes pen.dev, agora OpenPencil), sem protótipo HTML, antes de virar código. Arquivo antigo: `LibrettoDesign.pen`, na raiz. Contrato de direção: `.impeccable/surfaces/design-libretto-pen.md`. `PRODUCT.md` criado pelo `/impeccable init`.
- **Fase atual da conversa:** o usuário define **o que vai em cada lugar** da interface, item por item, vendo as telas desenhadas e apontando mudanças.
- **Onde paramos (2026-12-02):** desenhados e revisados pelo usuário, tela por tela: o **fluxo principal** (Projetos → Descobrir → Briefing → Pesquisa → Antes de escrever → Editor), o **caminho Guia** (Tópicos + janela de apresentação, com variações) e **Ajustes** inteiro. Os textos de exemplo usam o mesmo projeto fictício: **"Parei de responder o chefe às 22h e meu trabalho melhorou"** (canal Mente em Foco, Long-form, modo falado, ~9 min).
- **Onde paramos (2026-12-03):** a linguagem neumórfica foi fechada no tema escuro e replicada nas 24 telas claras:
  - botões com sulco e hover verde;
  - seletores em pílula com divisórias e tecla apertada;
  - guias do funil bloqueadas para a frente.
  
  Os detalhes estão no item 2 dos próximos passos e na seção Visual. **Próximo:** o usuário revisa o conjunto, tela por tela, nos dois temas. Depois vêm a revisão final do impeccable e o `DESIGN.md`.
- **Onde paramos (2026-12-06):** o usuário notou que as barras da janela de apresentação (topo, ferramentas, zoom e minimapa) usavam cores fora do tema (#141615, laranja #E8572B). Essa janela precisa de um **tema padrão claro/escuro para as barras**; o conteúdo do canvas continua com o estilo de cada vídeo. Na linha nova **7 · Teste — barras da apresentação** (rótulo y=10660; claro em y=10820, escuro em y=11880) há três variações, cada uma nos dois temas, todas com a linguagem neumórfica (sulco nos botões, "Apresentar" como botão primário, capítulos e etapas numa pílula com a etapa atual apertada em verde, ferramentas em pílula vertical, zoom em pílula e minimapa em card com vista em `evidence`):
  - **A · barra contínua:** barra de 60 px em `bg`, coluna de ferramentas em pílula e canvas embutido (raio 18, rebaixado).
  - **B · ilhas flutuantes:** barra fina de 44 px só com voltar, título e controles da janela; capítulos, ações, ferramentas e zoom flutuam sobre o canvas, que ocupa a janela inteira.
  - **C · trilho escuro:** como a A, mas as ferramentas ficam num trilho `rail`, igual à navegação do app, com a ferramenta ativa afundada.
  
  **Decisão (2026-12-06): venceu a C nos dois temas** ("versão c de cada, ficou melhor"), registrada na SPEC §4.11. **As 8 telas da apresentação NÃO mudam** ("não precisa mudar nada"); claro e escuro da C são os temas padrão. O usuário pediu que eu introduzisse a personalização para **as barras acompanharem o conteúdo**. Desenhei na linha 7:
  - `Teste barras — C · acompanhando o conteúdo` (x=4560, y=10820): a C com o grafite e o laranja do estilo do vídeo;
  - `Teste barras — opções de personalização` (x=4560, y=11880), nos dois temas: em Ajustes › Aparência, "Tema do app" ou "Acompanhar o conteúdo"; no painel Estilo, "Seguir os Ajustes", "Tema do app" ou "Do conteúdo", com volta automática ao tema do app se faltar contraste.
  
  Está na SPEC §4.11 como proposta. **Falta a opinião do usuário.**
  
  **Tecla apertada de novo em revisão (2026-12-06):** o usuário gosta das letras acesas em verde, mas as sombras da tecla apertada o incomodam ("apertado fica estranho"). Ele pediu uma pesquisa na internet antes de mexer. Montei o quadro `Teste — tecla apertada (pesquisa)` (x=5880, y=11880, nos dois temas), com a Atual e seis técnicas:
  1. neumórfico clássico (duas sombras internas, uma escura e uma clara);
  2. degradê invertido, sem sombra;
  3. bordas escurecidas, com o centro limpo;
  4. tecla assentada (tom plano e um filete de 1 px no alto);
  5. tecla iluminada (luz verde vindo de baixo, como LED, sem sombra);
  6. só uma sombra macia no alto.
  
  Nada aplicado nas telas. O usuário ficou **entre a 2 e a 3** e pediu mais pesquisa e mais variações. A **rodada 2** está no quadro `Teste — tecla apertada (rodada 2: entre 2 e 3)` (x=5880, y=13300), com a 2 e a 3 como referência e mais oito variações:
  - **A:** degradê invertido mais suave;
  - **B:** degradê curto, com o escuro só no primeiro terço;
  - **C:** a A com um filete de luz na base;
  - **D:** bordas escurecidas leves e largas;
  - **E:** escuro só nas laterais;
  - **F:** vinheta radial;
  - **G:** a A + bordas leves;
  - **H:** a G + filete de luz na base.
  
  O usuário pediu para "aumentar levemente o vão do botão pressionado", para passar a sensação de que ele afundou. A **rodada 3** está no quadro `Teste — tecla apertada (rodada 3: vão)` (x=5880, y=15200), com as bases 2, 3, A e G, cada uma sem vão, com vão de 1,5 px e com vão de 2,5 px:
  - **o vão** é uma folga em degradê, mais escura no alto: #0E0F0E → #1B1C1B no escuro e #C3C5BF → #D7D8D4 no claro;
  - **a tecla** ganha cantos próprios (7 px por dentro) e fica solta dentro do buraco.
  
  O usuário respondeu "isso não é vão, pesquise como faz": uma moldura escura em volta da tecla, com cantos internos, não é vão. Pela pesquisa (ilustração de teclas: o espaço entre as teclas é o "vale de sombra"; numa fileira, a tecla apertada desce, e as vizinhas continuam em cima e mostram a lateral), o vão fica **nas divisórias ao lado da tecla apertada**, que se abrem em fundo escuro + parede da vizinha (degradê de luz de cima). A **rodada 4** está no quadro `Teste — tecla apertada (rodada 4: vão entre teclas)` (x=5880, y=16620), nos dois temas:
  - **G:** referência;
  - **1 · vão estreito:** 1,5 px de fundo + 1,5 px de parede;
  - **2 · vão aberto:** 2 px de fundo + 3 px de parede;
  - **3:** a 2 + topo afundado (degradê curto no alto);
  - **4:** a 3 + rótulo 1 px abaixo.
  
  O usuário respondeu: "aumentou o vão só nos lados, precisa aumentar em volta do botão". A **rodada 5** está no quadro `Teste — tecla apertada (rodada 5: vão em volta)` (x=5880, y=17780), nos dois temas. O vão cerca a tecla inteira (em cima, embaixo e dos lados), as paredes das vizinhas aparecem nas laterais e a tecla tem cantos de 3 px:
  - **1:** 1,5 px em volta;
  - **2:** 2,5 px em volta;
  - **3:** 3 px em cima, 2,5 px dos lados e 2 px embaixo, com o fundo do vão clareando embaixo (base iluminada);
  - **4:** a 3 + topo da face na sombra + rótulo 1 px abaixo.
  
  Correção: o usuário viu "uma sombra estranha embaixo" na 3 e na 4, e achou que o vão só aparecia dos lados e em cima. O degradê da "base iluminada" clareava o fundo do vão até a cor da tecla, então a folga de baixo sumia. **Na 3 e na 4, o vão agora é de 2,5 px nos quatro lados, com fundo escuro chapado** (#070807 no escuro, #A3A69F no claro), sem degradê. A 3 ficou igual à 2; o que muda na 4 é o topo da tecla na sombra. **Escolha (2026-12-06):** "o de 1,5 ou algo em torno disso fica mais realista", ou seja, a **variação 1** (vão de 1,5 px em volta, tecla lisa), registrada na SPEC §4.14. **Ainda não aplicado nas telas.** Só aplicar quando o usuário mandar.
  
  O usuário achou a face "meio shallow", quando a tecla deveria ser **abaulada, porém pressionada**. A **rodada 6** está no quadro `Teste — tecla apertada (rodada 6: abaulada e apertada)` (x=5880, y=18820), nos dois temas e sempre com o vão de 1,5 px:
  - **1:** a referência plana;
  - **2:** domo suave (claro em cima, escuro embaixo, um tom abaixo das vizinhas);
  - **3:** a 2 + reflexo fino no alto;
  - **4:** domo radial (calota);
  - **5:** a 3 + a curva escurecendo por dentro na base;
  - **6:** a 3 + sombra fina no alto, com a borda encobrindo o começo da curva;
  - **7:** a 5 um tom mais escura.
  
  O usuário quis testar a **variação 1** (face plana com degradê invertido + vão de 1,5 px) em conjunto. Montei as telas `Exemplo fictício — tecla apertada v1 — claro` (x=7300, y=11880) e `— escuro` (x=8820, y=11880), com guias, funil (Título bloqueado), seletores de ícone, de 2 a 5 opções, números, zoom, botões com sulco e o primário. São só para teste, fora das telas do fluxo. **Ajuste pedido pelo usuário:** a sombra que a pílula projeta embaixo deve diminuir sob a tecla apertada, porque tecla afundada não faz sombra, ou faz pouca. Nas duas telas de exemplo, cada pílula virou um wrapper "Pílula com sombra / …", com um retângulo de sombra por tecla atrás do aro:
  - **teclas em cima:** a sombra de antes, #000000A6 (0/6, blur 14) no escuro e #00000029 no claro;
  - **tecla apertada:** sombra curta, #00000038 (0/2, blur 5) no escuro e #0000000F no claro;
  - **aro:** ficou só com o halo de luz no alto.
  
  Aplicado em 32 pílulas. **Opinião do usuário:** "a versão escura ficou muito boa". A clara "tá meio fake", "pode ser as bordas cinzas", "não passa a sensação de que tá pressionado".
  
  Montei o quadro `Teste — tecla apertada no tema claro` (x=7300, y=12880), só no tema claro, com as variações acumulando:
  - **Atual;**
  - **A:** vão mais escuro, #878A83;
  - **B:** tecla um tom abaixo das vizinhas, #D2D3CE → #E3E4E0;
  - **C:** A + B;
  - **D:** C + aro #C8CAC4 e divisórias #CED0CA, mais leves;
  - **E:** D com vão macio (#A9ACA5 + sombra interna #00000059, 0/1,5, blur 2,5);
  - **F:** E com o verde mais firme, #3FA866.
  
  O usuário achou que "começou a ficar algo melhor", mas a tecla apertada ficou "meio cinza demais", e é preciso equilibrar. O quadro `Teste — tecla apertada no tema claro (equilíbrio da face)` (x=7300, y=14000) parte da E, com o vão macio e o verde claro:
  - **E:** referência;
  - **E1:** meio-termo, #D8D9D4 → #E9EAE6;
  - **E2:** mais clara, #DCDDD8 → #ECEDE9;
  - **E3:** sombra só no alto, #D3D4CF → #E8E9E5 (0,4) → #EEEFEB;
  - **E4:** E1 mais quente, #DBDAD3 → #ECEBE6;
  - **E5:** E3 + vão #9FA29B.
  
  O usuário pediu outra linha de teste: partir da **A** (vão #878A83), com a tecla apertada um pouco menos cinza e as divisórias entre as teclas soltas um pouco mais escuras ("o vão deles tá meio claro"). O quadro é o `Teste — tecla apertada no tema claro (A: tecla e divisórias)` (x=7300, y=15000):
  - **A:** referência;
  - **A1:** tecla #E4E5E1 → #F2F3EF;
  - **A2:** tecla #E8E9E5 → #F5F6F2;
  - **A3:** A1 + divisórias #B3B5AF;
  - **A4:** A1 + divisórias #A6A9A2;
  - **A5:** A2 + divisórias #A6A9A2.
  
  O usuário pediu três telas fictícias, uma para cada candidata (A2, A3 e A4). Elas estão em y=11880:
  - `Exemplo fictício — claro — A2 …` em x=10400;
  - `— A3 …` em x=11920;
  - `— A4 …` em x=13440.
  
  As três têm o mesmo conteúdo da tela de exemplo e a sombra separada por tecla. **Escolha (2026-12-06): A2 no claro** ("a primeira achei melhor"). Vão #878A83, face #E8E9E5 → #F5F6F2, divisórias #C2C4BE. **No escuro vale a variação 1 com a sombra separada.** Tudo está registrado na SPEC §4.14. **Aplicado em 2026-12-06, a pedido do usuário** ("faça as mudanças e apague os exemplos"):
  - **o que mudou:** 29 teclas apertadas nas telas claras e 29 nas escuras. Isso inclui as barras C da apresentação e o quadro de opções; a tela "acompanhando o conteúdo" ficou de fora, porque usa as cores do vídeo;
  - **estrutura:** a tecla apertada ficou dentro de "Vão / X" (padding 1,5), as divisórias vizinhas viraram parede, e cada pílula virou "Pílula com sombra / X" (layout none, com uma sombra por tecla atrás do aro);
  - **o que foi apagado:** todos os quadros de teste da tecla, as telas fictícias e as variações A e B das barras;
  - **linha 7, agora "7 · Barras da apresentação":** x=0 tem a C aprovada (clara em y=10820, escura em y=11880); x=1520 tem a C acompanhando o conteúdo e as opções de personalização, as duas como proposta.
  
  Pílulas sem tecla apertada (funil do Mapa e das Ideias, zoom) continuam com a sombra única. Se aprovar, levar o bloco para as telas `Ajustes / Aparência` (clara e escura), mas só com ordem dele.
- **Design aprovado no conjunto (2026-12-06):** "por mim as telas já estão boas em design; se tiver mudança, serão pormenores". Não é preciso revisar tela por tela. Respostas do mesmo dia:
  - **Barras acompanhando o conteúdo:** aprovadas ("tá ótimo"). O cartão **Apresentação › Barras da apresentação** ("Tema do app" | "Acompanhar o conteúdo") foi para `Ajustes / Aparência`, clara e escura, a pedido do usuário. O subtítulo da tela agora diz que o conteúdo de cada apresentação segue o painel Estilo.
  - **Modos de escrita:** decididos em 2026-12-06 ("faça como for mais conciso"). São dois: **Documental**, que absorve o Formal, e **Falado**, para voz de IA (SPEC §4.7). O Briefing já foi atualizado nos dois temas.
  - **Skills de escrita:** ele manda quando o resto estiver no jeito.
  - **Transcrições do grupo:** viraram P0, com gestão de memória. Fica só um resumo de cobertura por vídeo, e o texto bruto vai para um cache temporário apagado depois do resumo (SPEC §4.5).
  
  **Revisão final do impeccable feita (2026-12-06):** nota 26/40 (Aceitável), registrada em `.impeccable/critique/`. Prioridades:
  - **P1:** rótulo #72C892 da tecla apertada no tema claro com contraste de ~1,9:1, uma escolha do usuário;
  - **P1:** faltam estados de erro, vazio e cota;
  - **P2:** controles só de ícone na apresentação, no Briefing e nos Tópicos;
  - **P2:** sobras de decisões antigas ("Ideia" e 7 pontos em Projetos, modos de escrita antigos no Briefing, hovers congelados, miniatura vazia na Dobra do Título);
  - **P3:** relevo em três níveis no Título.
  
  O usuário pediu "só o que realmente for necessário". **Aplicado em 2026-12-06:**
  - progresso de Projetos com 3 pontos (Briefing, Pesquisa, Roteiro ou Tópicos), sem a etapa "Ideia", nos dois temas;
  - modos de escrita no Briefing;
  - miniatura da Dobra no Título, nos dois temas.
  
  **Ficaram de fora:** os rótulos dos ícones (viram dicas com nome e atalho no código), o relevo do Título e os hovers congelados. **Ainda em aberto:** os estados de erro e vazio, que entram na Fase 2, e o verde do rótulo no tema claro, sobre o qual o usuário perguntou o motivo. **`DESIGN.md` gerado** na raiz, junto com `.impeccable/design.json`, a partir das variáveis do pen e da SPEC §4.14. O North Star é "A fileira de teclas". **Próximo:** o usuário escolhe quais correções da revisão entram, e depois vem a Fase 2.
- **Telas no pen** (tema claro, dados fictícios), em cinco linhas na ordem do fluxo, cada uma com um rótulo grande:
  - **1 · Início** (y=160): `Projetos — claro (50 roteiros)`.
  - **2 · Descobrir** (y=1420): `Descobrir / Outliers — sem tema` → `— nicho todo` (seleção + "Comparar no Grupo") → `Descobrir / Grupo — comparar e garimpar` → `Descobrir / Título — criar o título vencedor` → `Descobrir / Ficha do título + tipo de vídeo` → `Descobrir / Título — raio-x completo` (aprovado em 2026-12-02) → `Descobrir / Título — dobra de nicho` (aprovada em 2026-12-02; as antigas `Raio-x` e `Dobra de nicho` foram para o Arquivo) → apoio: Mapa do nicho, Mapa — formatos, Ideias salvas (todas com o topo do funil e "Apoio" ativo).
  - **3 · Projeto** (y=2680): `Projeto / Briefing` (1340 px de altura) → `Projeto / Pesquisa — triagem` → `— fontes` → `— achados` → `Projeto / Roteiro — antes de escrever` → `Projeto / Editor de roteiro — claro`.
  - **4 · Projeto tipo Guia** (rótulo y=4180, telas y=4340): `Projeto / Guia — tópicos` → `Apresentação — janela própria` → variações: `— capítulo com imagens`, `— capítulo com vídeo`, `— formatos de card`, `— modo Apresentar (gravação)`, `— biblioteca, templates e estilo variável`, `— cena animada controlada (porta)`, `— fundos (padrão, shaders, importar)`.
  - **5 · Ajustes** (rótulo y=5400, telas y=5560): `Ajustes / Perfis` → `— Perfis — novo perfil` → `— Inteligência artificial` → `— Fontes de pesquisa` → `— Aparência` → `— Atalhos`.
  - **Página "Arquivo"** do pen: telas superadas (Shell v1, `Projetos — claro` antigo, `Descobrir — claro` antigo, `Outliers — resultados`, `Projeto / Ideia — claro`, `Descobrir / Raio-x (formato antigo)`, `Descobrir / Dobra de nicho (formato antigo)`), movidas, não apagadas.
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
  1. ~~Descobrir~~: concluído e aprovado em 2026-12-02 (Raio-x completo, Dobra de nicho, Mapa do nicho e Ideias salvas, todos no formato do funil; nas Ideias saíram "Gerar ideias", "Lapidar" e a situação "Lapidada").
  2. **Tema claro segue o escuro (decisão de 2026-12-03):** "o tema claro seguirá o escuro, apenas as cores mudam". Sulco nos botões, pílula com divisórias e tecla apertada nos seletores, interruptor em relevo e hover verde vão também para as 24 telas claras, com cores adaptadas ao fundo claro. Testado primeiro em `Descobrir / Título — criar o título vencedor` clara (uXDD1). **Replicado em 2026-12-03 nas outras 23 telas claras**, a pedido do usuário ("replique nos outros pra ver como tudo fica"): 117 botões com sulco (34 primários, 1 hover) e 29 seletores em pílula, sem falhas. **Falta a opinião do usuário sobre o conjunto.** Correção do mesmo dia: o funil claro saiu com as três guias verdes e afundadas ("tudo verde, fica estranho"), porque as etapas já feitas tinham fundo no tema claro e o script entendeu isso como "ativa". Agora cada seletor segue a tela escura: só a guia atual fica afundada e verde, e as outras ficam em `text-2`, sem fundo. Foram 30 opções em 7 telas. **Navegação do funil (aprovada em 2026-12-03):** o usuário notou que a pílula dava a impressão de navegação livre. A regra: voltar é sempre livre, e avançar só depois que a etapa anterior tiver conteúdo. A guia bloqueada fica em `text-3` com 55% de opacidade e sem hover. No pen, nos dois temas: em Outliers sem tema, Grupo e Título ficam bloqueados; em Outliers nicho todo e no Grupo, só Título. Valores claros:
  - **Sulco dos botões:** #B9BBB5, padding 2, com efeitos #FFFFFFCC (0/1, blur 0,5), `sh-dark` (2/2, blur 5) e inner #00000040 (0/1, blur 2).
  - **Face do secundário:** #FFFFFF → #E2E3DF.
  - **Face do primário (escuro no tema claro):** #3B3D3A → #1E1F1E, ou seja, o botão secundário do tema escuro.
  - **Hover:** o sulco usa o **verde brilhante fixo #72C892**, com brilho #72C89299 (blur 8). O usuário perguntou "era lima brilhante né?". O `evidence` do tema claro é um verde escuro, feito para texto.
  - **Pílula:** aro #B4B6B0 (1,5) com halo #FFFFFF (0/−5, blur 16) + #00000029 (0/6, blur 14). O trilho vai de #FBFBF9 a #E5E6E2. As divisórias são #C2C4BE, com filete #FFFFFFCC.
  - **Tecla apertada:** passou por três ajustes: "leve ajustada no sombreamento", "suavizar" e "suavize mais". O degradê vai de #ECEDE9 → #E6E7E3 (0,45) → #DADBD7. As sombras internas são #00000017 no alto (0/2, blur 8) e #0000001F nas laterais (±3, blur 10). O **texto ativo usa o verde brilhante #72C892**, com brilho #72C89266 (blur 6), e não o `evidence` escuro do tema claro. Foi pedido do usuário ("esse verde tem que ser o claro"). O contraste sobre o fundo claro é baixo, cerca de 2:1. O texto fica em `evidence`, com brilho #72C89259 (blur 6).
  - **Funções no pen** (variável global `LP`): `LP.pill(tela, trilho)` e `LP.press(id)`, só durante a sessão.
  
  **Botões de 24 px do Guia** (Aprofundar, Pesquisar mais, Comentar, Cortar): ficam como estão (decisão de 2026-12-03).
  3. **Em andamento:** tema escuro das telas, numa linha nova **6 · Tema escuro** (rótulo y=6680, telas y=6840). Cada tela escura é uma cópia com `theme: {mode: "dark"}`, porque as cores já são variáveis com os dois valores. A apresentação não ganha versão escura, porque cada vídeo tem estilo próprio. **Geradas as 24 telas em 2026-12-02**, em três sublinhas na ordem do fluxo: y=6840 (Projetos + Descobrir, 11 telas), y=8000 (Projeto + Guia tópicos, 7) e y=9500 (Ajustes, 6). Ajustes feitos: a variável nova `diff-removed`, para o trecho removido do Editor, e "Escuro" marcado na Aparência escura. As cores fixas que sobraram são de propósito: o divisor do trilho, as etiquetas sobre as thumbnails, o comando do terminal, o botão dos interruptores e as prévias da Aparência. **Falta a revisão do usuário, tela por tela.** Depois vêm a revisão final do impeccable e o `DESIGN.md`.
  4. Fase 2: moldura clicável com dados de exemplo.
- **Decisões ainda abertas com o usuário:** a lista final de modos de escrita; as skills de escrita que ele vai mandar; as transcrições do grupo (yt-dlp) para ver o que os vídeos já cobriram (sugerido como P0, sem confirmação).
- **Pendente para depois:** variantes do tema escuro das telas novas; revisão final do impeccable e geração do `DESIGN.md` após a aprovação visual; pesquisa de APIs para TikTok, Instagram e Facebook quando for necessária.
- O usuário acha difícil entender todas as funções do Descobrir só com telas estáticas. Na Fase 2, começar por uma moldura clicável com dados de exemplo.
- **Fase 2 começou (2026-12-06): moldura clicável do Descobrir.**
  - **Stack: a definida e nenhuma outra** (o usuário cobrou em 2026-12-06: "não mandei usar outra coisa que não seja a stack que definimos"): Tauri 2 + Rust + React 19/TypeScript (Vite) + SQLite. **Nunca pular uma peça da stack sem perguntar.**
    - **Na máquina:** o Rust 1.100 foi instalado via rustup em 2026-12-06; Build Tools do VS 2019 e WebView2 já existiam.
    - **`src-tauri/`:** janela de 1440×900 sem moldura do Windows, porque a barra de título é a do design (arrastável, com os controles ligados à janela); identificador `app.libretto.desktop`; ícones gerados de `design-assets/icone-app.svg` (o `Libretto logo.svg` com fundo branco no quadro todo, raio 150, e o nome em escala 1,08 com folga nas laterais, para aparecer na barra de tarefas escura; 2026-12-09) com `npx tauri icon`.
    - **SQLite:** já existe no núcleo Rust (`db.rs`); as telas ainda usam dados de exemplo.
  - **Como abrir:** `npm run tauri dev`, que abre a janela própria. `npm run dev` abre só a interface no navegador, em http://localhost:1420. Em `?ver=claro`, `?ver=escuro-grupo`, `?ver=claro-titulo` e `?ver=escuro-ficha`, o app abre direto no tema e na etapa indicados, só para revisar.
  - **Regra (2026-12-06): o código copia o pen à risca.** O usuário reprovou a primeira versão, feita "a olho" ("Então ta errado"), e disse: "a única coisa que deve ser aplicada de fora é a responsividade". Antes de codar uma tela, leia os nós no pen (dump com `Get(id,{depth:30})`, nos dois temas) e use os valores literais: padding, gap, raio, sombras, cores fixas do sulco e da pílula, textos e ícones lucide. Nada de texto ou estado inventado. Responsividade com container queries é a única adaptação.
  - **Refeito fiel ao pen (2026-12-06), comparado por captura com o export de cada tela:** moldura (barra de título, trilho de 88 px, painel de 264 px), Outliers sem tema (pNhnF) e nicho todo (JcCJG/e82zT), Grupo (XSn83), Título (uXDD1), Raio-x completo (tZ4RH), Dobra de nicho (M9rE7) e Ficha (kdUmN). `?ver=` aceita `claro|escuro` + `nicho|grupo|titulo|raiox|dobra|ficha`; sem etapa, abre o Outliers sem tema.
  - **Interações com dados de exemplo:** buscar no nicho todo (sem tema → resultados; o × do token volta), Busca atual/Salvos, território, seleção, salvar vídeo, Comparar no Grupo; Manter/Tirar e Puxar parecidos; marcar sinais (o mesmo estado no Título e no Raio-x, com a barra "No título:"), modo da dobra, escolher, editar e escrever candidato; na Dobra, "Levar aos candidatos" e a barra "Vão para os candidatos:"; na Ficha, tipo de vídeo e Editar. Painel: Continuar no título, Dobra de nicho, Raio-x, Recolher (Ctrl+B).
  - **Sem ação por enquanto** (a tela de destino ainda não foi feita em código): Projetos e Ajustes no trilho, Mapa do nicho, Ideias salvas, Ver tudo, seletor de canal, filtros, Gerar mais, Ver e editar as 48 buscas, Ver antes e depois, Criar projeto.
  - **Pontos em que o pen não define o estado** (decisões mínimas, a confirmar com o usuário): o modo "Trocar o ângulo" mostra só a frase da SPEC §4.3; os rótulos curtos dos sinais que o pen não mostra ("privilégio de quem pode", "combinar com o chefe" etc.); a barra de seleção calcula "9× a 48×" (o pen diz 17×, mas o vídeo de 9× está marcado); o Pedido "sem largar o emprego" começa marcado no Título para concordar com o Raio-x.
  - **Estrutura:** `src/styles/tokens.css` (variáveis do pen + cores fixas por tema do sulco e da pílula), `components.css` (moldura, sulco, pílula), `discover.css` (telas). `Pill.tsx` mede as teclas e desenha uma sombra por tecla, como os retângulos "Sombra / apertada|em cima" do pen. `Button.tsx` tem os tamanhos do pen (sm, chip, apply, head, md, create, lg).
  - **Falta:** estados de erro, vazio e cota; ligar as telas aos dados reais (hoje usam dados de exemplo do pen).
- **Fase 2, telas todas em código (2026-12-06), pedido do usuário: "já fizemos a fase das telas, agora quero tudo implementado".** Cada tela foi feita por um agente a partir do pen, com a mesma regra de fidelidade, e conferida por captura nos dois temas. `tsc` e `vite build` passam.
  - **Navegação:** `src/app/route.ts` é o contrato (`Route`, `ScreenProps`, `startRoute`). `App.tsx` guarda a rota; o trilho do projeto (Briefing, Pesquisa, Roteiro ou Tópicos) só aparece dentro de um projeto. "Criar projeto" na Ficha leva ao Briefing; as linhas de Projetos abrem o projeto na etapa em que estão. Áreas carregadas sob demanda (`lazy`).
  - **Pastas:** `features/discover` (inclui NicheMap, SavedIdeas, `support.css`), `projects`, `briefing` (`br-`), `research` (`rs-`), `script` (`sc-`, Antes de escrever + Editor), `guide` (`gd-`, Tópicos), `settings` (`st-`, 6 seções), `presentation` (`ap-`, janela própria). Cada uma tem `data.ts` com os textos exatos do pen.
  - **`?ver=`:** `claro|escuro` + `briefing`, `pesquisa[-fontes|-achados]`, `roteiro[-editor]`, `topicos`, `ajustes[-novo-perfil|-ia|-fontes|-aparencia|-atalhos]`, `mapa`, `formatos`, `ideias`. Apresentação: `?janela=apresentacao&tema=claro|escuro&ver=imagens|cards|video|apresentar|biblioteca|fundos|cena|conteudo`.
  - **Apresentação:** "Gerar apresentação" chama `openPresentation` (`lib/window.ts`), que abre a janela `apresentacao` do Tauri (capability criada). Barras C nos dois temas e acompanhando o conteúdo (`localStorage libretto.presentationBars`).
  - **Aparência:** o tema muda de verdade (`libretto.theme`).
  - **Backend em Rust (`src-tauri/src`):** `db.rs` (SQLite com `rusqlite` embutido, documentos JSON por coleção, migrações por `user_version`), `secrets.rs` (cofre do Windows via `keyring`; a chave nunca volta para a interface), `ai.rs` (Claude Code CLI, Gemini CLI e OpenRouter em streaming, com cancelamento; o Claude roda enxuto: `--tools "" --strict-mcp-config --setting-sources "" --no-session-persistence`, cerca de 1 mil tokens por chamada em vez de 47 mil), `youtube.rs` (yt-dlp: busca, vídeos do canal, detalhes, comentários, multiplicador de outlier), `research.rs` (Wikipedia, Europe PMC, Crossref e Tavily; falha de uma fonte não derruba as outras). 9 testes unitários passam (`cargo test --lib`). Dependências novas, todas da stack da SPEC: `rusqlite`, `keyring`, `reqwest`, `tokio`, `futures-util`. Ponte no frontend: `src/lib/backend.ts` (no navegador, o banco cai para o localStorage).
  - **Pontos que o pen não define** (cada agente listou o seu; confirmar com o usuário): contagens que não fecham no pen (Guia "14 itens" contra 11 reais; Pesquisa "Todos 9" contra 8), guia Fontes dos Tópicos, texto do loading do Roteiro, aviso de duração, frameworks além de "Não ficção narrativa", estados do Gemini e do OpenRouter em Ajustes, abas Ícones e Mockups vazias na Biblioteca.
  - ~~Ainda só com dados de exemplo~~ (ver o item seguinte).
- **App ligado ao backend (2026-12-08).** Ordem do usuário: montar e deixar funcional, **sem agentes e sem rodadas de teste**; quem testa é ele. Só foi conferido que compila (`tsc`).
  - **Ligado:** Descobrir (busca real por yt-dlp + IA: outliers, grupo, raio-x, candidatos, dobra, ficha), Projetos (SQLite), Briefing, Pesquisa (triagem, 4 conectores, achados), Roteiro (escrita, reescritas em diff, anti-IA, exportar), Tópicos, perfis, detecção das CLIs e chaves no cofre.
  - **Exemplos do pen continuam** enquanto não há dado real (nenhum projeto gravado, ou Descobrir sem busca).
  - **Ainda só exemplo:** Mapa do nicho, Ideias salvas, janela de apresentação, "Adicionar fonte", atalhos sem efeito.
  - **Decisões minhas, a confirmar:** exportar marca o projeto como Feito; estados de carregando e erro reusam textos existentes (não foram desenhados no pen); "Revisor" e "Tom" da barra do trecho rodam um pedido fixo, sem menu.
  - **Filtros dos Outliers (2026-12-08):** o usuário avisou que não funcionavam. Período, views, multiplicador e "Ordenar por" agora abrem um **menu no tema do app** (o usuário reprovou a lista nativa do Windows: nunca usar controle com visual do sistema). Apertam os resultados na hora; para ampliar, "Buscar de novo". As opções foram escolha minha (padrão: 6 meses, 10 mil, 5–500×).
  - **Menu de escolha (2026-12-08): APROVADO** ("ficou bom, será assim"). Card flutuante em camadas, opção escolhida em contraste com check verde, hover bem leve, sombras diagonais macias (SPEC §4.14). Os quadros `Teste — menu flutuante`, `menu em camadas` e `hover do menu` continuam no pen, abaixo das telas; apagar só se o usuário pedir. **Regra:** o que flutua sobre a tela não usa neumorfismo, e nada de controle com visual do Windows.
- **Botões sem ação (2026-12-09), pedido do usuário:** ligados o seletor de canal (troca de perfil), "Ver tudo" das ideias e dos vídeos salvos, "Ordenar por" e "Salvar como ideia" (só marca, sem banco) e "Ver os vídeos deste formato" no Mapa, "Qualquer origem" nas Ideias, "Ver antes e depois" na Ficha (a IA devolve o título com a jogada; "Usar o depois"), "Ver e editar as buscas" (uma por linha, substitui as do agente no nicho todo) e "Rodar um revisor…" (anti-IA, hooks, ritmo e clareza, sobre o 1º parágrafo da seção). Estados não desenhados no pen; confirmar com o usuário. Segunda varredura (o usuário achou o "…" de Perfis morto; a primeira não pegava componentes nem tags de várias linhas): "…" de Perfis (mover para cima/baixo, excluir com confirmação no cartão; o ativo não se exclui), aba "Apostas" do Mapa (mesma tabela das âncoras, apostas de exemplo), e na apresentação: Desfazer/Refazer (template, fundo e estilo; Ctrl+Z/Y), temas salvos aplicam o estilo, "Salvar este estilo como tema", importar imagem ou vídeo como fundo, sugestões do Designer preenchem o pedido, play do trecho de vídeo. Script da varredura: procura `<button>`/`<Button>` e os componentes de ícone sem `onClick`. **Ainda sem ação:** "Adicionar fonte" (o agente que monta conector é uma função grande); shader .glsl importado não é desenhado ainda.
- **Onde paramos (2026-12-10):** app ligado ao backend; ícone do app com fundo branco (2026-12-09); botões mortos ligados (item acima), tudo commitado no branch `docs/spec-inicial`. O usuário segue testando o app tela por tela e apontando o que mudar. Próximo grande pendente: "Adicionar fonte".
- **Onde paramos (2026-12-12):** ícone novo a partir de `Libretto icon.svg` (o "lt" centralizado em fundo branco, escala 0,92, em `design-assets/icone-app.svg`). **Regra nova do usuário: no app, o que é repetitivo vira algoritmo/script, e IA/agente/MCP fica só para o maleável ou para o que depende da autorização dele.** O que foi feito (tudo só compila; quem testa é o usuário):
  - **Fontes de pesquisa sem IA (SPEC §4.1):** conectores fixos no `research.rs` para todas as fontes da tabela (Exa, Firecrawl, Serper, OpenAlex, Semantic Scholar, PubMed, GDELT, World Bank, IBGE, YouTube Data API, além das 4 de antes). Ao colar a chave, o app testa e avisa; "Adicionar fonte" virou catálogo (Hacker News, DOAJ, Guardian, NewsAPI, CORE), com conector genérico GET/JSON. A Pesquisa agora usa as fontes ligadas em Ajustes. As cotas de exemplo do pen saíram da tabela.
  - **Atalhos valendo** (`lib/shortcuts.ts`): gerais (painel, novo projeto, Ajustes, Ctrl+1–3), editor (comentar, aceitar, rejeitar, desfazer) e apresentação (avançar, voltar, capítulo, F5, Esc, ferramentas, Biblioteca, enquadrar).
  - **Mapa do nicho** com a busca real, calculado por script (`discover/mapLive.ts`); a aba Apostas segue como exemplo, porque precisa de IA para nomear as apostas.
  - **Ideias salvas** gravadas no SQLite (coleção `ideas`); "Continuar no título" leva a ideia como candidato.
  - **Shader .glsl importado** desenhado em WebGL (`presentation/ShaderBg.tsx`).
  
  **Revisão do usuário no mesmo dia:**
  1. **"Adicionar fonte" é um campo só, sem nada pré-moldado:** você cola a URL de busca de qualquer API e o algoritmo (`connector_detect` no Rust) reconhece o parâmetro da busca, a chave (que vai para o cofre), a lista de resultados e os campos de título, resumo e link, e testa. O catálogo foi apagado.
  2. **As mensagens do teste somem em 8 s;** a falha fica só no ícone âmbar da linha, com o motivo no tooltip.
  3. **Ctrl+K cortado** ("sem coisas rebuscadas; se não agrega, corte").
  4. **Estados de erro, vazio e cota: feitos (2026-12-13)**, no OpenPencil, linha "8 · Estados" (y=16200; claro y=16360, escuro y=17420): Projetos vazio, Outliers sem resultado, Ideias salvas vazio, Mapa sem busca, Pesquisa com fonte que falhou e cota, erro de IA (Antes de escrever). Aprovados pelo usuário tela por tela; regras na SPEC §4.14. **No código:** `components/EmptyState.tsx` e `components/AiError.tsx` (cartão de erro, também no Briefing); falha por fonte em `research/api.ts` (`callResult`) com "Tentar de novo" e "Ver em Ajustes". Os exemplos do pen em Projetos, Ideias, Mapa e painel do Descobrir agora só aparecem com `?ver=`. Em 2026-12-14 o mesmo valeu para os Outliers (lista, resumo "52 outliers em 486…", territórios, "Salvos 12", seleção e salvo de exemplo, candidatos iniciais e vídeos iniciais do `useLive`). Lição do usuário: no pen, nada de medida fixa para ajustar texto (tudo responsivo).
  5. **O aviso do shader saiu:** o .glsl é testado ao importar; se não compilar, o fundo não troca e o botão diz "… não compilou".
  6. **Apresentação:** são duas telas, ambas já desenhadas (o canvas de edição, com o agente designer na caixa de mensagens, e o modo Apresentar, sem edição). O que falta é código: a janela abre com o conteúdo de exemplo em vez dos tópicos do projeto.
  
  **Perfis de exemplo removidos do app real.** Sem perfil, o app abre em Ajustes › Novo perfil, e o primeiro criado vira o ativo. Os exemplos do pen só aparecem com `?ver=`.
- **Programas embutidos (2026-12-13):** o app leva o yt-dlp e o Firecrawl Local dentro do instalador (Tauri `externalBin`), para quem baixar não instalar nada. `scripts/sidecars.mjs` roda antes do `tauri dev`/`build`: baixa o `yt-dlp.exe` oficial e copia o `firecrawl-local.exe` (ou o compila) para `src-tauri/binaries/` (fora do git). `proc::bundled` acha o programa ao lado do executável e, se não houver, cai no PATH. Licenças em `THIRD_PARTY.md` (Firecrawl é AGPL-3.0, sem alterações). **Sempre atualizados** (pedido do usuário): o app copia o yt-dlp para a pasta de dados e roda `yt-dlp -U` uma vez por dia em segundo plano (`youtube::keep_updated`); o build do instalador baixa o yt-dlp mais novo e recompila o Firecrawl Local quando sai versão nova no crates.io.
- **Ferramentas de pesquisa (2026-12-13):** Firecrawl Local (sem Docker; `cargo install firecrawl-local`); `src-tauri/src/reader.rs` sobe `firecrawl-local serve` (porta 3002) quando precisa, lê até 4 páginas da web por busca para trocar o trecho curto pelo texto real, e encerra ao fechar o app. Na linha Firecrawl de Ajustes: pronta sem chave ("lê nesta máquina, sem custo"); a chave é opcional e só libera a busca na nuvem (crédito), usada só se as outras fontes vierem vazias; o teste da chave usa o saldo, sem gastar. Correções do dia: GDELT e Semantic Scholar em fila (limite de ritmo); Semantic Scholar **removido (2026-12-14)**: a chave só sai por formulário, com prioridade para instituições acadêmicas, e sem chave dá 429 sempre; o OpenAlex cobre o mesmo. **CORE** entrou no lugar (conector fixo `core` no `research.rs`; funciona sem chave, 5 buscas/10 s; a chave de uso pessoal do usuário vai no cofre e não pode ir para terceiros); arXiv ficou como opção futura; **"Adicionar fonte" refeito (2026-12-14)**: o usuário reprovou colar URL de busca ("caçar URL é péssima ideia", o app vai para outras pessoas). Agora são nome + link da documentação (opcional) + chave (opcional); `connector_docs` lê a documentação, a IA monta o conector uma vez e `connector_try` testa (uma correção automática se falhar). Fontes importantes entram como conector fixo nas atualizações; **créditos no app (2026-12-14)**: `usage.rs` conta cada busca que gasta (YouTube API 100 un./dia de 10 mil, Tavily 1.000/mês, Exa US$ 10/mês, Firecrawl nuvem 1.000/mês, Serper 2.500 sem renovar, OpenAlex US$ 1/dia), usa o saldo real quando a API informa (OpenAlex `/rate-limit` daily_used_usd; Firecrawl `/v2/team/credit-usage` remainingCredits/planCredits; Tavily `/usage` account.plan_usage/plan_limit; Serper `/account` balance), Exa grava o custo real de cada resposta (`costDollars.total`; o saldo da conta só sai pela Team Management API, com chave de serviço liberada pelo suporte), YouTube API: desde 1/6/2026 a busca (search.list) custa 1 unidade de uma cota própria de 100 chamadas/dia, renovada à meia-noite do Pacífico; o app conta isso. **Consumo oficial (decisão de 2026-12-14):** ao colar a chave do YouTube, a janela de permissão do Google abre sozinha (sem botão); `google.rs` faz o OAuth desktop (retorno em 127.0.0.1, escopo cloud-platform.read-only, token de renovação no cofre como `google-refresh`), acha o projeto da chave (API Keys `lookupKey`) e lê `quota/rate/net_usage` do Cloud Monitoring desde a meia-noite do Pacífico. O cliente OAuth (App para computador) entra na compilação por `LIBRETTO_GOOGLE_CLIENT_ID/SECRET` em `src-tauri/.cargo/config.toml` (fora do git); criado em 2026-12-14 no projeto `niche-finder-515017`. Para publicar a tela de consentimento (em teste, a permissão expira em 7 dias), a página inicial e a política ficam no repositório público **Gleidson-Filipe/libretto-site** (pasta `../libretto-site`), via GitHub Pages: https://gleidson-filipe.github.io/libretto-site/ e …/privacidade/. **Nada de o usuário digitar saldo** (reprovado em 2026-12-14), emite `source-usage` a cada gasto e a coluna "Uso do mês" atualiza na hora (âmbar a partir de 80%). A tela de Fontes não testa mais sozinha ao abrir (gastava cota): só ao colar chave, ligar ou ↻; erro de rede repete 1× e vira "não respondeu…"; OWID ganhou busca real (`ourworldindata.org/api/search`); World Bank trocado para a API Data360 (a antiga dá 403 do Cloudflare); PubMed funciona sem chave, só vem desligado. GDELT estava recusando o IP no fim do dia (provável bloqueio temporário pelos testes).
- **Onde paramos (2026-12-13, fim do dia):** fontes ligadas e funcionando: yt-dlp, Firecrawl (local), Europe PMC, Crossref, Our World in Data (+ GDELT se o bloqueio passar). **Próximo chat:** o usuário traz as chaves que faltam (YouTube Data API, Tavily, Exa, Serper, OpenAlex, Semantic Scholar, talvez Firecrawl nuvem e Monid) → colar em Ajustes › Fontes e conferir o teste de cada uma → **testar o fluxo inteiro criando um roteiro real** (Perfil → Descobrir → Ficha → Briefing → Pesquisa → Roteiro), corrigindo o que aparecer. Em aberto, esperando ok: Scrapling como reserva para sites que bloqueiam a leitura; Monid (YouTube, Reddit, TikTok; 200 chamadas/dia, chave em app.monid.ai); Pesquisa no idioma do canal (hoje "pt" fixo); guia "Tradução PT-BR" do editor; instalador com `npm run tauri build` para mandar a outra pessoa pelo GitHub Releases.
- **Filtros dos Outliers ampliados (2026-12-14):** formato, duração, inscritos e views do canal, datas (de/até, sem o nome "filtros rápidos"), país, sem filtro de idioma separado porque ele vem do país (o termo é traduzido para buscar o conteúdo daquele lugar; Global prioriza o idioma do perfil; reverte o "sem filtro de idioma"), Ordenar por em lugar a definir; sem "quantidade". SPEC §4.14. **Desenho escolhido: variação A, tudo à mostra** (quadros `Teste filtros — A`, y=18800/19800; a B fica só como registro). **Código feito (2026-12-14, só compila; o usuário testa):** `discover/filters.ts`, `DatesFilter.tsx`, barra em `Outliers.tsx`; busca pelo yt-dlp e números em lote pela API (`ytapi.rs`), com a busca da API e o Monid só de reserva; Monid também na Pesquisa (Reddit) e com saldo da carteira em Ajustes › Fontes. Os campos de entrada do Monid (`query`) foram deduzidos da documentação; conferir com a chave. Ainda falta levar a A às telas oficiais do OpenPencil. **Volume da busca (2026-12-14):** o multiplicador 5–500× é o padrão do próprio Faraday; o gargalo era coletar pouco (113 vídeos contra ~1.400 dele). Agora as buscas seguem o método dele (territórios × ângulos, nichos vizinhos, 2 a 5 palavras): 30 no nicho todo, 12 com tema; até 200 canais medidos com a API (50 sem); opção 2–500× no menu, padrão segue 5×. **Ajustes do teste do usuário (2026-12-14, só compilam):** linhas do Mapa com 8 px entre si; menus de escolha não saem cortados na beirada; Grupo com no máximo 5 cartões por fila (o resto rola), miniaturas 16:9, × para remover vídeo puxado (só quando em Tirar) e leitura "em comum" refeita ao mudar o grupo; Título com carregamento visível nas duas colunas, lupa no lugar da miniatura vazia da Dobra e "Gerar mais" com "Gerando…", cartão de carregando e aviso de falha. **Em aberto para o próximo chat:** (1) com 1 vídeo selecionado, o Grupo deve completar sozinho com parecidos? (sugeri que sim); (2) "Puxar parecidos" hoje só pega o próximo vídeo da busca, não um parecido de verdade: ligar à busca de semelhantes (esperando ok); (3) levar a variação A dos filtros às telas oficiais do OpenPencil. Antes era: trocar a busca pela API oficial do YouTube (yt-dlp de reserva), que traz duração, inscritos e data numa chamada só.
- **Grupo, ajustes do usuário (2026-12-14, só compilam):** cartões com `auto-fit` (com menos de 5, ocupam a largura toda); botão discreto "Abrir no YouTube" no canto da miniatura, visível só com o mouse sobre o cartão (comando Rust `open_video`, só links do YouTube; `openVideo` em `lib/backend.ts`); × aparece em qualquer vídeo em "Tirar", não só nos puxados; inscritos do canal ao lado das views ("· 12 mil inscritos", quando a fonte informa). Estados não desenhados no pen. Commit `1a989c4`. **Próximo chat:** o usuário segue testando o Descobrir; em aberto, além dos 3 itens dos filtros acima: pôr o mesmo "Abrir no YouTube" nas linhas dos Outliers (ofereci, sem resposta).
- **Título e Dobra, ajustes do usuário (2026-12-16, só compilam):** raio-x refeito: a IA devolve 4 a 12 achados com tipo livre (vem do que os comentários mostram), vídeos onde aparecem e falas; "Tipos de comentário" sai desses tipos (+ Lacunas) e filtra a lista, "Vídeos do grupo" filtra de verdade, destaque só nos marcados; "O que o público diz" = os 5 de mais peso, mesmos ids; todos marcados de início; linha entre os candidatos e "Escrever o meu título"; Dobra sem o "← Título" do alto (também no Raio-x; o pen ainda tem), carregando nas duas colunas, busca no alto da lista, vídeos clicáveis com mão, lápis edita o título adaptado; leitor de JSON da IA tolera texto em volta; thumbs do Grupo em maxresdefault.
- **Onde paramos (2026-12-20):** testado pelo usuário no app: raio-x com comentários (API oficial), Ficha numa coluna com "Subir a ideia" e as 4 verificações sempre com nome (✓/! + motivo da falha), Briefing com "Sua visão" fixa (só a prévia rola) e campos rebaixados (contorno verde só no foco, nunca cinza), etapas à frente travadas até "Seguir para…" (`reachStage`). Também: raio-x focado em brechas/pedidos/dores (sem elogio nem dúvida de produção); juiz da Ficha pesa força do clique, curiosidade passa em "valor óbvio", revisão tem de ser mais forte que o degrau anterior; regras do PDF continuam valendo. **Próximo chat: o usuário deve trazer as skills de escrita** (frameworks/modos do Roteiro, SPEC §4.7): instalar como skill própria do agente de escrita em `features/script/skills/*.md`, no padrão dos agentes especialistas (método comum + skill da tarefa, somadas ao system por `ask`/`runAi`). Em aberto: levar a Ficha de uma coluna ao OpenPencil oficial (o quadro de teste x=0, y=20900 ainda tem o bloco do grupo); Grupo completar com 1 vídeo; "Puxar parecidos" de verdade; filtros A no OpenPencil; "Abrir no YouTube" nos Outliers; o "não é um robô" do YouTube pode afetar outras coletas via yt-dlp.
- **Ficha numa coluna e juiz às cegas (2026-12-20, pedido do usuário; só compila):** sem lateral (saíram Quatro verificações, lista da Escada e "Do grupo de referência"); linha de resultado sob o título; painel "Subir a ideia" com todos os degraus, "em uso" e "Usar este título". Critério: segunda chamada à IA (`skills/juiz.md`) julga os títulos embaralhados, sem saber qual é revisão, com teste concreto por verificação (jargão/nome inventado reprova "assistiria"), motivo de cada falha e "o juiz publicaria". Comentários do raio-x vêm da API oficial (yt-dlp esbarra no "não é um robô"). Quadro de teste no OpenPencil: `Teste — Ficha com Subir a ideia — escuro` (x=0, y=20900), ainda com o bloco do grupo.
- **Raio-x só com o que serve ao assunto (2026-12-19, pedido do usuário):** brechas, pedidos, dores, objeções, dúvidas sobre o assunto e experiências que revelam problema; fora elogio ao vídeo/canal, dúvidas de produção (edição, música, visual) e comentário genérico (prompt do raio-x em `discover/api.ts`).
- **Busca dos Outliers refeita (2026-12-16, só compila):** a contagem por etapa (ao lado do resumo) mostrou a perda no período: a página do YouTube só filtra semana/mês/ano. Agora, com a chave, a busca oficial da API roda junto do yt-dlp com o período exato (`publishedAfter`/`publishedBefore`, como no app "Youtube Busca Sem Filtro" do usuário), até 15 termos por busca (cota de 100/dia); buscas da IA guardadas por perfil+tema+país (`libretto.queries.v2.*`), 24 com tema e 40 no nicho todo, 50 vídeos cada; canais que passam nos filtros de canal são medidos primeiro (até 400 com API). A linha da contagem por etapa saiu da tela depois do diagnóstico (2026-12-17, "poluído"); os números seguem em `SearchOut.funnel`.
- **Onde paramos (2026-12-17):** busca pela API com datas exatas testada pelo usuário: "apareceram vários vídeos com as métricas que pus". Barra de rolagem sem invadir os cantos dos cartões. Próximo chat: o usuário segue testando o Descobrir (itens em aberto: Grupo completar com 1 vídeo, "Puxar parecidos" de verdade, filtros A no OpenPencil, "Abrir no YouTube" nos Outliers).
- **Vídeos de música fora dos Outliers (2026-12-18, pedido do usuário, só compila):** sempre, sem opção. Com a chave, sai quem tem categoria 10 (Música) na API (`categoryId` em `yt_videos`); também sai pelo título (`isMusic` em `discover/api.ts`: music, lofi, playlist, ambient, beats, asmr, "X hours of" etc.).
- **Título e Dobra (2026-12-18, pedido do usuário, só compila):** a Dobra só troca as variáveis (o modo "Trocar o ângulo" saiu, também da coluna do Título e da skill `dobra.md`); cada vídeo de fora é adaptado uma vez e fica guardado, e só "Gerar mais" refaz. Os ângulos ficam com os candidatos, **sem menu** (testado e reprovado: "títulos tendem a ser tão variados que as opções teriam centenas de ângulos"); a IA varia sozinha (exemplos do Diego em `candidatos.md` como amostra); a primeira leva traz 6 candidatos, cada "Gerar mais" acrescenta 4 com ângulos novos. Sem comentários no grupo, os candidatos saem só dos títulos ("Sem comentários para ler"); o "carregando" só aparece com status terminado em "…". Menu e estados não estão no pen.
- **Carregando e cache (2026-12-18, pedido do usuário, só compila):** regra: toda espera por IA/rede mostra `components/Loading.tsx` no lugar do conteúdo, nunca o exemplo do pen. Aplicado na Ficha (antes sem nada), Briefing (escrevendo), Tópicos (montando e reescrevendo), triagem da Pesquisa e "em comum" do Grupo. A ficha fica guardada por título + grupo (`fichaKey` em `useLive`): sem mudança, o botão vira "Ver a ficha" e não chama a IA; editar o título na Ficha mantém a ficha. Editar e Voltar aos candidatos viraram botões com sulco (`size="chip"`). Fora da regra por ora (só texto de status): reescrever frase e unir visão no Briefing, revisões do Editor.
- **Onde paramos (2026-12-18):** Ficha com carregando, cache e "Voltar ao antes"; a barra vazia sob o tipo de vídeo saiu. **Decidido, a fazer no próximo chat:** a coluna "Quatro verificações" da Ficha vira **"Subir a ideia"**, como na página 27 do PDF do Faraday: escada vertical original → jogada com nome curto ("estreitar o assunto", "dar nome ao método") → revisão, cada degrau com as próprias 4 verificações, até passar nas quatro (no máximo 3 passos); cada título da escada é clicável e vira o vencedor (substitui "Ver antes e depois", "Usar o depois" e "Voltar ao antes"); vem na mesma chamada da IA da ficha (`buildFicha` + `skills/ficha.md`); âncora/aposta só mudam com "Montar a ficha". **Feito em código (2026-12-19, só compila; não desenhado no pen):** campo `climb` na `Ficha` (`subir` no JSON da IA), seção "Subir a ideia" abaixo das verificações, que continuam mostrando o original e a jogada; os botões de antes e depois saíram. Fichas guardadas antes disso não têm a escada: "Montar a ficha" de novo. Também em aberto: comentários do grupo vindo 0 (provável falha do yt-dlp nos comentários, investigar).
- **Agentes especialistas com skill (decisão do usuário, 2026-12-16):** "cada agente deve ser especialista no que faz"; quando preciso, cada tarefa de IA ganha uma skill própria em `features/<área>/skills/*.md` (importada com `?raw` e somada ao system por `ask(..., skill)`), baseada no material que o usuário passou (PDF do Faraday em Downloads, `FaradayYouTube-this-youtube-idea-system-is-insane-but-it-actually-works.pdf`; vídeo do Diego Alex PmGb89ei-Pk). Feitas (2026-12-16): `discover/skills/metodo.md` (vocabulário comum: tema/ângulo/formato, âncora/aposta, filtro das 4 perguntas, escada), `dobra.md`, `grupo.md`, `candidatos.md` (gera 12, filtra, devolve 4 com ângulos diferentes), `ficha.md`; cada agente = método + skill própria. Conferidos e já de acordo: buscas dos Outliers (prompt do Faraday) e as 4 verificações/escada da Ficha. Raio-x fica sem skill (os materiais não tratam de comentários).
- **Tela de abertura (2026-12-14, pedido do usuário; não desenhada no pen):** duas janelas, como no guia de splashscreen do Tauri: `splashscreen` (360×240, `public/splash.html` + `splash.js` com o tema salvo; marca "lt" e barrinha) abre na hora, e `main` nasce escondida até o `App` montar e chamar `finish_loading` (mostra a principal e fecha a abertura; reserva no Rust em 20 s). `lib.rs` define `WEBVIEW2_DEFAULT_BACKGROUND_COLOR=FF242523` e chama `set_background_color` nas duas janelas (o `backgroundColor` do conf não cobre o webview); a abertura também nasce escondida e aparece no `on_page_load` Finished (antes ela mostrava um quadro preto).
- **Cuidados aprendidos (2026-12-09):** o pen.dev já salvou o `LibrettoDesign.pen` vazio por cima (178 bytes); recuperado com `git restore`. Se as telas sumirem, conferir o tamanho do arquivo (~11 MB) antes de tudo. Não editar fontes por script do PowerShell 5 (`Get-Content`/`Set-Content` estragam os acentos UTF-8); usar a ferramenta Edit. Trocar ícones não faz o cargo recompilar: tocar `src-tauri/build.rs`.
- Ferramentas na máquina: Node 22, Rust 1.100 (rustup), Build Tools do VS 2019, WebView2, ffmpeg, Python e **yt-dlp** (instalado em 2026-11-30, usado para ler transcrições de vídeos de referência que o usuário manda).
- **Usuário:** por enquanto só o próprio autor. **Voz da interface:** sóbria e editorial.

## Decisões já tomadas (não reabrir sem o usuário pedir)
**Produto e fluxo**
- **Provedores de IA:** Claude Code CLI, Gemini CLI e OpenRouter. As chaves ficam no cofre do sistema operacional.
- **Perfis (SPEC §4.1):** 1 perfil = 1 conta em 1 rede, vários perfis desde o MVP. Long-form e Guia só no YouTube; TikTok, Reels e Facebook só Short. Nicho manda, gostos (opcionais) só ajudam a achar ângulos. O agente de perfil só lê o perfil.
- **Projetos (SPEC §4.4):** situações só **Em andamento** e **Feito**. Projetos é a "casa": tecla separada acima do trilho, mesma cor. Em escala: Em andamento com linhas completas (4 + "Mostrar mais"), Feito compacto, agrupado por mês.
- **Fluxo encadeado (2026-12-01):** cada tela responde à anterior; nenhuma é independente.
- **Descobrir** fica no nível do perfil, mas é feito **a cada roteiro**. "Novo projeto" leva ao Descobrir. O projeto nasce na Ficha, com **"Criar projeto"**. Atalhos: ideia salva ("Continuar no título") e "Já tenho o assunto".
- **Funil do Descobrir:** guias **Outliers › Grupo › Título**, ligadas só por setas (no tema escuro, desde 2026-12-03, por divisórias da pílula), **sem números e sem contagem** (nem "Grupo · 3"; a contagem fica no conteúdo da tela). Mapa do nicho e Ideias salvas ficam à direita, como apoio (o rótulo "Apoio" saiu do código em 2026-12-14, a pedido do usuário; no pen ainda aparece). Campo vazio = **"Buscar no nicho todo"**. ~~Sem filtro de idioma~~: revertido em 2026-12-14, agora há o filtro País (o idioma vem dele) (Global = prioridade ao idioma do perfil).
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
- **Modos de escrita (SPEC §4.7):** independentes do framework. São só dois: **Documental** (texto limpo, tom de documentário) e **Falado**, para voz de IA (pausas, hesitações, repetições, autocorreções; o mais humano possível).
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
- Layout de browser minimalista: trilho escuro de etapas à esquerda, painel secundário recolhível, guias contextuais no topo. Visual clean, que mostra só o necessário. Neumorfismo com contraste garantido: relevo para o que é clicável ou está em foco, rebaixado para áreas de trabalho, etapa ativa "pressionada". Cor só para estado (verde evidência, âmbar atenção). **Interruptor** em três camadas: aro saltado, trilho rebaixado (verde quando ligado) e botão saltado, com as variáveis `knob` e `knob-on` (SPEC §4.14). **Aplicado em 2026-12-03 a todos os botões claros das 24 telas escuras** (34 botões; aro de 2 px nos botões com até 28 px de altura; ficaram de fora os avatares, a barra de progresso e o segmento selecionado "3 min"; falta a opinião do usuário sobre o conjunto). Botões claros (`primary`) do tema escuro **em baixo-relevo, como o trilho do interruptor**: **aro** saltado em `bg` (padding 3, sombra 3/6 e brilho interno fino no alto) → **face do botão afundada**, com sombra interna escura do alto à esquerda (#0000008C, 2/2,5, blur 4) e brilho fraco embaixo à direita (#FFFFFF59, −1/−1,5, blur 2), sem sombra para fora. Versão 5. O caminho até aqui: borda aparente, depois mais fina, depois sombreamento por dentro. "Relevo baixo" quer dizer **afundado**, e não saltado. **Teste 2 (2026-12-03), botão secundário com sulco:** a ideia é do usuário, a partir de um botão redondo de referência, mas o botão continua retangular. Feito em `Descobrir / Título — criar o título vencedor — escuro`, no card "Why I quit hustle culture" do painel. As camadas são: **sulco** escuro de 2 px (afinado a pedido do usuário; era 3 px; #0B0C0B, filete de luz de 1 px embaixo, sombra interna) → **face** com gradiente vertical (#3B3D3A → #252725), luz fina em cima e sombra curta. No **hover, o sulco acende em `evidence`** com um brilho leve, o mesmo verde da borda do perfil ativo em Perfis. "Dobra de nicho" aparece normal e "Raio-x" com o mouse em cima (só na tela de Título escura). **Replicado em 2026-12-03 nos 58 botões de ação secundários das telas escuras** (Dobra de nicho e Raio-x do painel, Gerar mais, Voltar aos candidatos, Levar aos candidatos, Usar no título, Puxar parecidos, Rejeitar, Ignorar, Reescrever, Manter, desfazer/refazer, ✓ ☆ ✕ dos Achados, Restaurar padrão, Usar este, Verificar etc.). **Ficam de fora**, porque indicam estado ou seleção: guias, itens de menu selecionados, segmentos (Manter/Tirar, Âncoras/Formatos, opções de Aparência), filtros, campos, teclas de Atalhos e interruptores. Espera a opinião do usuário sobre o conjunto. **Achados ✓ ☆ ✕:** o usuário não gostou do sulco só no ícone marcado. Agora **os três têm sulco**, a bandeja rebaixada que os agrupava saiu (gap 6), e o marcado aparece pelo ícone claro (`text-1`), com os outros em `text-3`. **Seletores: decisão final (2026-12-03), aplicada nos 27 seletores das 18 telas escuras que têm seletor:** é a **versão 6, a pílula de teclas analógicas** (SPEC §4.14). O histórico abaixo fica só como registro.
  - **Aro** (wrapper "Aro / X"): #0B0C0B, padding 1,5, raio do trilho + 1,5, halo #FFFFFF14 (0/−5, blur 16) + #000000A6 (0/6, blur 14).
  - **Trilho:** gradiente #353734 → #262826, inner #FFFFFF29 (0/1, blur 1) + #00000059 (0/−2, blur 3), padding 0, gap 0, `clip: true`.
  - **Opções:** sem fill, sombra ou raio. O padding é o original + o padding antigo do trilho.
  - **Divisórias** (retângulo "Divisória"): 1,5 px #0B0C0B, altura fill, filete #FFFFFF12 (1/0). São 32 ao todo; nas guias do funil, as setas fazem o papel delas.
  - **Opção ativa apertada (versão D, em teste nas telas desde 2026-12-03):** a versão anterior foi achada "fake". Inspirada nas referências do usuário (segmento "ON" aceso):
    - **face:** gradiente #232423 → #2B2D2A;
    - **sombras internas:** #000000A6 (0/3, blur 6), as vizinhas nas laterais #00000066 (±3/0, blur 5) e o reflexo #FFFFFF14 (0/−1, blur 1);
    - **texto e ícones acesos em `evidence`,** com brilho #72C89273 (blur 8);
    - aplicado nas 27 opções ativas (35 textos e ícones);
    - os valores anteriores ficam em `dBackup`, só durante a sessão.
  - **Ajuste da D:** o usuário disse que "o botão afundado parece estar shallow e não abaulado". A tecla apertada **continua abaulada**, só mais baixa:
    - **face:** gradiente #2C2E2B → #1F201F;
    - **sombras internas:** a da moldura no alto #000000B3 (0/3, blur 4), as das laterais #00000059 (±2/0, blur 4), um brilho do domo #FFFFFF1A (0/5, blur 3) e o escuro de baixo #00000080 (0/−2, blur 4).
    - **Versão atual (2026-12-03):** veio de uma referência nova, um botão "Record" pressionado. A luz vem de cima e a sombra só começa **da metade para baixo**. Valores:
      - face com gradiente de três pontos: #2C2E2B (0) → #292B28 (0,45) → #1D1E1D (1);
      - sombra interna fina no alto, #00000080 (0/2, blur 4);
      - laterais #00000080 (±3/0, blur 5);
      - sem brilho de domo e sem escuro embaixo.
    - **"Ta ruim, não ta ficando legal" (no Manter/Tirar):** parei de ajustar direto nas telas. Montei o quadro `Teste — tecla apertada (escuro)` (B70eDM), à direita da Aparência escura, com a versão atual e três alternativas:
      - **1:** mesmo tom das vizinhas, só mais baixa;
      - **2:** tecla dentro de um poço, com folga escura #121312 de 3 px e cantos próprios;
      - **3:** sem apertar, só com o texto aceso.
      
      O usuário recusou as três: "a luz deve começar plena em cima e ir ficando escuro abaixo, como um degradê". Entraram mais duas, ambas **sem sombra interna**, só com degradê:
      - **4:** #3B3D3A → #2A2C29 (0,5) → #1B1C1B;
      - **5:** a 4 mais suave, #363835 → #292B28 → #1F201F.
      
      O usuário achou "ainda imperceptível". Vieram então:
      - **6:** #4A4C48 → #2D2F2C → #141514;
      - **7:** #575955 → #2F312E → #101110.
      
      O usuário pediu, sobre a 7: "dobre a sombra nas laterais pra dar a impressão de pressionado e altura em volta". **Eu apliquei nas telas sem ele mandar, e ele reclamou** ("não mandei aplicar nada"). Desfiz. As telas voltaram à versão "Record" (a atual acima).
      
      O quadro `Teste — tecla apertada (escuro)` (h2AAy6), à direita da Aparência escura, compara a **atual** com a **7 + laterais dobradas**:
      - **face:** degradê #575955 → #2F312E (0,5) → #101110;
      - **laterais:** duas camadas de #00000080 (±3/0, blur 5);
      - sem sombra no alto.
      
      Cada uma aparece no Manter/Tirar e no Pequeno/Médio/Grande. **Decisão (2026-12-03): "ficará como está atualmente".** Vale a versão "Record". O quadro de teste já foi apagado.
    - **Equilíbrio (versão anterior):** depois o usuário disse "abaulou demais, tudo é detalhe de sombra e luz, tem que equilibrar". Os valores ficaram:
      - face #292B28 → #222422;
      - moldura no alto #000000A6 (0/3,5, blur 8). Primeiro reforcei a pedido ("mais sombra em cima e embaixo um pouco menos"), com #000000CC e blur 5; o usuário achou "muito dura em cima", e então ela ficou mais macia;
      - laterais #00000080 (±3/0, blur 5), reforçadas a pedido do usuário para "dar a sensação de estar apertado" junto às divisórias;
      - brilho do domo #FFFFFF0F (0/5, blur 3);
      - escuro de baixo #00000026 (0/−1, blur 2).
  - **Cantos:** a primeira e a última opção de cada trilho têm o raio do trilho do lado de fora (`[r,0,0,r]` e `[0,r,r,0]`), para a sombra da tecla apertada seguir a curva. Antes, o `clip` cortava a sombra nos cantos. Vale para 30 trilhos.
  - **Funil com divisórias:** o usuário pediu "precisa ter a divisória". No funil escuro, as **setas viraram divisórias**: 20 setas, em todas as telas de Descobrir escuras.
  - **Funis sem guia ativa** (Mapa do nicho, Mapa — formatos e Ideias salvas escuros) também ganharam a pílula. Antes tinham ficado de fora.
  - O quadro de teste foi apagado.
  - **Resolvido com a D, e o quadro apagado:** o usuário achou a opção apertada "meio fake" (um bloco escuro chapado). O quadro novo `Teste — opção apertada (escuro)` (yOo1x), à direita da Aparência escura, mostra a atual e três variantes:
    - **A:** afundada, com sombra das vizinhas nas laterais;
    - **B:** a A mais rasa;
    - **C:** face ainda abaulada, só mais baixa.
    
    Depois vieram as referências do usuário: barras escuras com um segmento "ON" aceso, com o texto ou ícone brilhando e um reflexo embaixo. Entraram mais três variantes:
    - **D:** a A com o texto aceso em `evidence` e brilho #72C89273, blur 8;
    - **E:** a A com o texto aceso em branco;
    - **F:** a D com reflexo verde na borda de baixo, #72C8924D.
  
  **Histórico dos seletores (2026-12-03), em todas as telas escuras** (guias do funil e das etapas, Busca atual/Salvos, Âncoras/Formatos, Manter/Tirar, tipo de vídeo na Ficha, nível da Pesquisa, Livre/Com tempo, rede em Novo perfil, opções de Aparência, modo da Dobra; listas e tabelas com item destacado ficaram de fora). A **opção ativa** tem uma borda fina de 1 px (#FFFFFF24). O **trilho** chegou a ter um contorno chapado, que o usuário reprovou ("tem que ser neumórfica"). Depois veio um aro saltado, que o usuário achou forte demais ("mais fina e sutil", "mais sutil ainda"). A referência dele foi o círculo do meio de uma imagem com "Shadow 4": só sombra interna. Depois a borda virou só a curvatura do rebaixo, e o usuário achou que tinha ficado sem borda. **O que ele quer:** a borda **sobe numa curva suave por fora** e **cai afiada por dentro**. O teste está só no funil de `Descobrir / Título — criar o título vencedor — escuro`, com o trilho sem aro: versão 2, "mais suave por fora, sem a sombra estranha por dentro". **Quando o usuário fala em "borda", fala da curva de fora.** Mexer na luz de dentro deixou a peça mais feia ("isso não tem nada a ver"). Por isso a parte de dentro ficou fixa na versão 4, com a queda macia: corte #00000073 (2/2, blur 3), sombra #00000033 (3,5/3,5, blur 6) e filete de luz #FFFFFF1A (−1,5/−1,5, blur 2). **Versão atual (2026-12-03):** a referência do usuário passou a ser o aro do botão "Exportar", só que mais fino. Cada trilho ganhou o wrapper **"Aro / {nome}"**. Ele tinha 2 px; o usuário aprovou a ideia e pediu "mais fino ainda". Os valores atuais:
  - fill `bg`, padding 1;
  - raio igual ao do trilho + 1;
  - sombras de fora `sh-light` (−2/−2, blur 5) e `sh-dark` (2/2, blur 5);
  - brilho interno #FFFFFF14 (0/0,5, blur 0,5).
  
  O trilho de dentro ficou só com o rebaixo da versão 4, sem sombra para fora. Foi aplicado nos 27 trilhos.

  **Versão final (APROVADA em 2026-12-03, "a borda agora ficou correta"):** a referência foi uma pílula −/+ clara ("preste atenção nas curvas", sem arredondar demais).
  - **Borda:** o aro virou um filete escuro de 1 px (#0B0C0B, padding 1, raio do trilho + 1), com halo de fora: `sh-light` (−2/−3, blur 8), `sh-dark` (2/4, blur 10) e um filete de luz #FFFFFF14 (0/1, blur 0,5).
  - **Por dentro:** primeiro voltou ao rebaixo da versão 4. Depois o usuário pediu: "limpe esse entre meio circundando todos os botões". Tirar todas as sombras internas foi um erro ("vc tirou o visual shallow e eu quero é ele"). Agora o trilho tem fill `sunken` (padding 5) e o rebaixo raso: #00000073 (2/2, blur 3) e #00000033 (3,5/3,5, blur 6). Saiu só o filete de luz interno (#FFFFFF1A), que fazia uma linha clara colada na borda escura. O "entre meio" era **a sobra preta que circunda os botões**.
  - **Padding:** reduzi para 2, e o usuário recusou ("tem que remover, essa sombra não serve pra shallow"). O padding voltou ao original (3, 4 ou 5).
  - **Sobra preta:** saiu de vez. Ela vinha do fill `sunken`, mais escuro, somado às sombras pretas fortes.
  - **Shallow de agora:** o trilho tem fill `bg`, a mesma cor da tela, e só um rebaixo suave: inner `sh-dark` (2/2, blur 5) + inner `sh-light` (−2/−2, blur 5).
  - Aplicado nos 27 trilhos.
  - **O que era de fato a sobra:** depois disso o usuário disse "não tirou". A sobra preta era a **sombra de fora da opção ativa**: `sh-light` −2/−2 e `sh-dark` 2/2, blur 5, em volta de Médio, Geist, Título etc. Saiu das 27 opções ativas, que ficaram só com o fill `bg` e a borda de 1 px #FFFFFF24. Mesmo assim o usuário respondeu "não tirou, olha ela circundando os botões". A sobra era **a faixa escura interna do trilho**: a sombra interna `sh-dark`, que contornava o grupo inteiro por dentro da borda. Saíram todas as sombras internas do trilho. **Estado atual dos 27 seletores:**
  - **trilho:** fill `bg`, sem efeitos;
  - **borda:** aro #0B0C0B de 1 px com halo de fora;
  - **opção ativa:** fill `bg` + stroke de 1 px, sem sombra.
  
  **CORREÇÃO FINAL:** "vc ta tirando tudo menos a sombra preta" e "o relevo tem que permanecer". A "sombra preta" era **o filete preto #0B0C0B do aro**. Tudo o mais que eu tinha tirado voltou. **Estado atual dos 27 seletores:**
  - **aro:** fill `bg` (sem linha preta), padding 1, halo `sh-light` (−2/−3, blur 8) + `sh-dark` (2/4, blur 10) + filete #FFFFFF14 (0/1, blur 0,5);
  - **trilho:** fill `sunken`, padding original, rebaixo da versão 4 (#00000073 2/2 blur 3, #00000033 3,5/3,5 blur 6, #FFFFFF1A −1,5/−1,5 blur 2);
  - **opção ativa:** de novo com as sombras saltadas (`sh-light` −2/−2 e `sh-dark` 2/2, blur 5) + stroke #FFFFFF24.
  
  As notas acima, de que tirei a sombra da opção ativa e as sombras internas do trilho, foram desfeitas. O usuário respondeu "Ai tu voltou ao que era antes". Montei então o quadro de comparação **`Teste — borda do seletor (escuro)`** (NsIje), à direita de Ajustes / Aparência escura, com três variantes:
  - **A:** linha preta;
  - **B:** linha cinza-escura #1A1B1A;
  - **C:** sem linha.
  
  Em todas, o relevo fica igual. O usuário escolheu a **A**, "mas tem essa linha preta que eu não quero". Acrescentei duas variantes de borda sem preto:
  - **D:** borda de luz em gradiente, #4A4C48 em cima → #262826 embaixo;
  - **E:** borda clara contínua, #3A3C39.
  
  O usuário recusou: "D e E não estão igual a A, falta o relevo". Elas foram trocadas por quatro novas:
  - **D:** contorno escuro desfocado #000000B3 (blur 2) no lugar da linha;
  - **E:** o mesmo contorno, mais macio (blur 3,5);
  - **F:** sulco em degradê com padding 1,5, #111211 em cima → #2E302D embaixo;
  - **G:** sulco em degradê com padding 2, #151615 → #323431.
  
  O usuário marcou com setas: "Só retirar essa linha preta da A", "sem mexer na sombra interna pq ela que da o efeito de shallow". Virou a **variante H, aplicada nos 27 seletores**.
  - **Aro:** padding 0, sem linha alguma, fill `bg`, raio igual ao do trilho. Continua com o halo `sh-light` (−2/−3, blur 8), `sh-dark` (2/4, blur 10) e o filete #FFFFFF14 (0/1, blur 0,5).
  - **Trilho:** `sunken`, com as sombras internas da versão 4 **intactas** (são elas que dão o shallow).
  - **Opção ativa:** saltada, com stroke #FFFFFF24.
  
  Na H o usuário não via bem o relevo embaixo e à direita. Veio a **variante I, aplicada nos 27**: o filete de luz de fora do aro ficou mais forte e foi para a quina de baixo e da direita, #FFFFFF2E (0,75/1, blur 0,75). O resto da H ficou igual.

  **O que o usuário chama de "relevo" (2026-12-03):** a ondulação, a **curva suave** que liga uma superfície à outra (a referência foi a quina arredondada de uma tecla e o perfil de uma peça com concordância), e não a borda nem um filete. Filete nítido não é relevo. Por isso montei:
  - **J:** a H com a luz interna de baixo e da direita macia e larga, #FFFFFF1F (−3/−3, blur 6), no lugar do filete;
  - **K:** a J com uma luz ainda mais larga, #FFFFFF24 (−4/−4, blur 8), mais um rolamento suave de fora, #FFFFFF0D (1,5/2, blur 3).
  
  As sombras escuras internas ficaram intactas. O usuário achou que "ficou pior": eu só tinha clareado por dentro. A referência nova é um prato raso branco (objeto "hölsa"), em que a curva é **larga, de baixo contraste, sem nenhuma linha**. Montei então:
  - **L:** de fora, #FFFFFF0A (−4/−4, blur 14) e #00000059 (4/6, blur 18); de dentro, #00000059 (3/4, blur 10) e #FFFFFF0F (−3/−4, blur 10);
  - **M:** a L mais funda; de fora, #FFFFFF0D (−5/−5, blur 18) e #00000066 (5/8, blur 22); de dentro, #00000073 (4/5, blur 14) e #FFFFFF12 (−4/−5, blur 14).
  
  O usuário disse: "não ta conseguindo, apaga isso tudo ai e me cria versões desse" (a pílula −/+ clara). Apaguei as variantes de A a M. O quadro `Teste — borda do seletor (escuro)` (NsIje) tem agora **quatro versões da pílula no tema escuro**. Em todas:
  - a face é abaulada, com gradiente #353734 → #262826, luz interna no alto #FFFFFF29 (0/1, blur 1) e sombra interna embaixo #00000059 (0/−2, blur 3);
  - a opção ativa fica afundada (#1E1F1E, sombra interna #000000A6 0/1,5 blur 3), sem stroke.
  
  O que muda entre elas:
  - **1:** contorno #0B0C0B de 1,5 px e halo #FFFFFF14 (0/−5, blur 16) + #000000A6 (0/6, blur 14);
  - **2:** contorno #161716;
  - **3:** sem contorno;
  - **4:** como a 1, com halo mais largo, #FFFFFF12 (0/−8, blur 26) + #00000099 (0/10, blur 24).
  
  O usuário gostou da 1, "mas ao invés do shallow, quero todos iguais, porém com divisórias entre eles". Fiz a **versão 5**, no topo do quadro:
  - o trilho tem padding 0 e gap 0;
  - as opções são iguais: padding 9/18, sem fill, sem sombra e sem raio;
  - entre elas há **divisórias** #0B0C0B de 1,5 px na altura toda, com filete de luz #FFFFFF12 (1/0) ao lado;
  - a opção ativa aparece só pelo texto em `text-1` semibold; as outras ficam em `text-2`.
  
  A versão 5 foi aprovada ("isso mesmo"). Depois o usuário pediu "uma versão como se ele tivesse apertado, tipo botão analógico", e fiz a **versão 6**, a segunda do quadro: a opção ativa fica **apertada**.
  - **Face:** gradiente invertido, #1A1B1A em cima → #252725 embaixo.
  - **Sombras internas:** #000000B3 (0/2,5, blur 5), #00000066 (0/0, blur 4) e uma luz #FFFFFF0F (0/−1, blur 1) embaixo.
  - **Texto:** desce 1 px (padding 10/18/8/18).
  
  As telas seguem na I até a aprovação. Ele fica até o usuário confirmar; depois é apagado.
  - A face convexa em gradiente foi testada e saiu.
  - Valores aplicados nos 27 seletores. Antes disso, a tentativa de deixar a borda "mais grossa" só com sombras de fora largas não funcionou. **Cuidado:** os trilhos verdes dos interruptores usam #00000059 por dentro. Não use cor de sombra como filtro para achar seletores. **Aprovado e replicado em 2026-12-03 nos 27 seletores das telas escuras.** Também em 2026-12-03: saiu o risco do trilho de etapas, entre Descobrir e as etapas, nas 14 telas de Projeto, claras e escuras. Os botões de ícone de Perfis escuro (editar, criar a partir deste, mais) foram padronizados com o sulco de "Usar este": face de 30 px, sulco com raio 12, ícone `text-1`. Os botões de 24 px da linha de tópico do Guia ficaram como estavam e esperam a decisão do usuário. O botão de 38 px fica com 48 px no total. **Teste 3 (2026-12-03):** o usuário pediu "aplique pro branco a mesma lógica do escuro", ou seja, o botão claro com o sulco do botão secundário. Feito **só em "Gerar candidatos"**, em `Descobrir / Título — raio-x completo — escuro`:
  - **wrapper "Sulco / Gerar candidatos":** #0B0C0B, padding 2, raio 13, com os mesmos efeitos do sulco secundário;
  - **face:** gradiente claro #F4F5F1 → #CFD1CC, luz #FFFFFFCC (0/1, blur 0,5) e sombra #00000099 (0/1, blur 2).
  
  **Replicado a pedido ("replique") em 35 botões claros das telas escuras.** Os wrappers foram renomeados de "Aro / X" para "Sulco / X", com padding 2 e raio da face + 2. Os valores antigos ficam em `primBackup`, só durante a sessão. **Isso substitui o "aro saltado + face afundada" descrito acima.** **Hover verde dos botões claros, aprovado em 2026-12-03 ("vai ser assim por enquanto"):** o hover acende o sulco do botão em verde, como nos secundários. O exemplo desenhado é "Criar título com este grupo", em `Descobrir / Grupo — escuro`. O sulco fica em `evidence` com brilho #72C89259 (blur 8), igual ao "Raio-x (hover)". O estado anterior está em `hoverBackup`. Aplicado só em `Descobrir / Título — raio-x completo — escuro` ("Gerar candidatos" e "Continuar no título"), esperando a opinião do usuário. Fontes Geist (UI) e Geist Mono (só números). Temas claro e escuro, ambos P0. SPEC §4.14.

## Como trabalhar com o usuário
- Responder em **PT-BR**.
- O usuário prefere iterar: proponha, **desenhe no pen** para ele ver, registre na SPEC e deixe espaço para ajustes.
- Mostre **uma tela por vez**, e não tudo de uma vez.
- Textos de exemplo **sem padrões de escrita de IA** ("não é X, é Y") e completos o bastante para dar para opinar.
- Imagens e links de referência mostram **conceitos**, não visuais a copiar. Use o próprio julgamento para equilibrar; não pergunte o que a referência não pede.
- Commits só quando ele pedir.
