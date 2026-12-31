# Spec: Libretto

> Status: **rascunho v3 para revisão** · Fase 1 (Specify) · 2026-11-29

## 1. Objetivo

Libretto é um app desktop que ajuda um **criador solo** a ir de uma ideia até um roteiro pronto para gravar, com foco principal em **YouTube** (long-form e Shorts) e suporte a TikTok, Instagram Reels e Facebook.

Por enquanto, o app é de uso pessoal do autor. Distribuir para outros criadores é uma possibilidade futura, ainda não decidida. A voz da interface é **sóbria e editorial**.

O diferencial não é "gerar texto com IA". É gerar roteiros que **soam como escritos por um humano**:

- O ponto de partida é o **perfil do canal**: nicho, gostos, assuntos e idioma.
- A etapa de **assunto** é tratada como crítica, porque um assunto ruim faz o vídeo não ser visto.
- A IA faz uma **pesquisa extensa** no idioma do canal, com o inglês como apoio.
- O criador pode, **se quiser**, escrever a própria opinião. Sem ela, o roteiro segue como narração neutra, no estilo de documentário.
- Cada roteiro tem **forma própria**, criada a partir do material do vídeo e diferente da dos últimos roteiros. As técnicas de grandes escritores são repertório do agente, nunca molde (2026-12-23, §4.7).
- Uma **equipe de agentes** revisa o roteiro: história, hooks, fatos e traços de IA.
- O criador ajusta tudo num **editor** com comentários direcionados à IA e com um modo de tradução para conferir o texto.

### Sucesso, em uma frase

O criador consegue sair de "qual vídeo eu faço?" para "roteiro que eu leria em voz alta sem vergonha" em uma única sessão, sem sair do app.

## 2. Fluxo principal (pipeline)

```
Perfil do canal (uma vez) → Assunto (tema, o que funciona, ângulo, título) → Pesquisa (só se necessária) → Briefing → Opinião (opcional) → Geração + Revisão por agentes → Editor → Exportar / Mapa mental narrado
```

Tudo o que define **o que** o vídeo vai ser (tema, o que está funcionando, raio-x de comentários, ângulo e título) acontece **antes** do roteiro.

| Etapa | O que acontece | Saída |
|---|---|---|
| **Perfil** | Feito uma vez por conta (1 perfil = 1 rede): nicho, formato de conteúdo, gostos (opcional), público e idioma. Ver §4.1 | Contexto aplicado a todos os projetos desse perfil, e formatos liberados conforme a rede |
| **Assunto** | Descobrir, avaliar e lapidar o assunto a partir de outliers, mais o raio-x dos comentários. **Etapa crítica** (ver §4.3) | Assunto, ângulo e insights do público |
| **Pesquisa** | Um agente de triagem decide **se** é preciso pesquisar e com que profundidade. Se for, o pesquisador consulta as fontes no idioma do canal e em inglês e sintetiza | Notas de pesquisa com fontes citadas, ou nenhuma, se não houver necessidade |
| **Briefing** | Pontos principais, ângulos, dados, controvérsias e perguntas | Briefing em que o usuário mantém, descarta ou destaca cada ponto |
| **Opinião** | **Opcional.** O criador escreve o que pensa sobre o tema | Se houver: o roteiro sai na voz do criador. Se não houver: narração no estilo documentário |
| **Geração + Revisão** | O roteirista cria a forma do vídeo a partir do material, e os agentes revisores conferem e corrigem | Roteiro estruturado e revisado |
| **Editor** | Edição manual, ações de IA, comentários em trechos e modo de tradução | Roteiro final |
| **Exportar** | Copiar ou salvar o roteiro em arquivo | Arquivo ou área de transferência |

Cada etapa pode ser **revisitada**. Por exemplo, se o criador muda a opinião, gera o roteiro de novo sem refazer a pesquisa.

## 3. Modos de roteiro

| Modo | Plataformas | Duração | Forma |
|---|---|---|---|
| **Short** | YouTube Shorts, TikTok, Reels, Facebook | 15–90 s (ajustável) | Hook nos primeiros 1–3 s, um único ponto, loop ou CTA |
| **Long-form** | Só YouTube | 3–60 min (ajustável) | Hook, intro, blocos com re-hooks, clímax e CTA. Sem opinião, vira narração de documentário |
| **Guia em tópicos** | Só YouTube | — | **Não é um roteiro corrido.** O agente pesquisa e traz os pontos principais em tópicos, o criador itera sobre eles, e a partir dos tópicos finais se gera a **apresentação / mapa mental** (ver §4.11), que o criador conduz na tela enquanto narra de improviso |

- A duração alvo é convertida em uma contagem de palavras com base em um **ritmo de fala configurável por idioma**.
- O editor mostra o tempo estimado por seção e o total, recalculando enquanto você edita.

## 4. Escopo

Legenda: **P0** = sem isso não há MVP · **P1** = entra no MVP se o prazo permitir · **Fora** = descartável por agora.

### 4.1 Perfis (decidido em 2026-11-29)
O **perfil** é a entidade central do app. Todo projeto pertence a um perfil, e os agentes o consultam para personalizar a busca de assuntos, a pesquisa e a escrita.

- **P0** **1 perfil = 1 conta em 1 rede.** Se o mesmo canal estiver no YouTube e no TikTok, são dois perfis. Dá para criar um perfil a partir de outro, copiando a descrição.
- **P0** **Vários perfis** desde o MVP, numa tela própria de gerenciamento. O seletor de perfil no topo do painel lateral troca o perfil ativo e dá acesso a essa tela.
- **P0** **Campos do perfil**, preenchidos pelo usuário em um formulário estruturado:
  - Nome e **rede**: YouTube, TikTok, Instagram (Reels) ou Facebook
  - Link da conta (no YouTube, é usado na coluna Lacuna, §4.3)
  - **Idioma** do perfil, que é o idioma do roteiro e da pesquisa principal
  - **Nicho**, que é o fator principal e obrigatório
  - **Formato de conteúdo / estilo de apresentação**: talking head, narração faceless, UGC, influencer de IA etc. Muda como o roteiro é escrito.
  - Público-alvo
  - **Gostos e posições pessoais**, opcional. Exemplo: libertário, bitcoin, economia.
  - O que evitar, opcional (assuntos recorrentes saiu em 2026-12-13: nenhum agente usava)
- **P0** **A rede define os formatos liberados:**

  | Rede | Formatos |
  |---|---|
  | YouTube | Long-form, Short e Guia em tópicos |
  | TikTok, Instagram (Reels), Facebook | Só Short |

  O Facebook aceita vídeo longo, mas o consumo ali é majoritariamente curto, então fica só com Short. O Guia em tópicos exigiria uma adaptação para vertical, que não é viável agora.
- **P0** **Nicho manda; gostos ajudam.** Na busca de assuntos, o nicho é sempre o território principal. Os gostos, quando existem, servem para achar ângulos, ideias e conexões que deixem o roteiro mais autêntico, como na dobra de nicho. Eles **nunca** desviam o perfil do nicho.
- **P0** **Agente de perfil:** é um ajudante, não um entrevistador. Ele não preenche o perfil. Ele lê o perfil e entrega aos outros agentes (estrategista de assunto, pesquisador, roteirista) o contexto certo para cada tarefa.
- **P1** Perfil de voz: aprender o estilo do criador a partir de roteiros e textos antigos
- **Perfis e IA são telas independentes, dentro de Ajustes (decisão do usuário, 2026-12-02).** Não existe um onboarding encadeado (a versão "Conectar a IA → Criar perfil → Começar" foi descartada), porque criava uma dependência entre a tela de perfil e a de IA. **Ajustes** tem um painel de seções: **Perfis · Inteligência artificial · Fontes de pesquisa · Aparência · Atalhos**. Cada seção é uma tela própria.
  - **Primeira abertura (pedido do usuário, 2026-12-24):** antes do primeiro perfil, o app abre **"Conecte a sua IA"**, com os três provedores e um botão de conectar em cada um. Uma basta para continuar; "Agora não" pula, e tudo pode ser feito depois em Ajustes. É só a conexão da IA: perfil e IA seguem sem depender um do outro. **Regra: o app nunca manda ninguém abrir um terminal.** O app instala o que faltar, abre a página de cada empresa no navegador e percebe sozinho quando terminou.
  - **Ajustes / Inteligência artificial:** três cartões, um por provedor, cada um com a sua situação detectada:
    - **Claude Code:** **Conectar com o Claude** (instala o Claude Code oficial, sem alteração, e abre a página da Anthropic) ou **Usar conta de API** (Console). Conectado, mostra o modelo padrão, a versão e "Usar outra conta". A entrada é sempre na página da Anthropic, com a conta da própria pessoa; o app não vê nem guarda a conta.
    - **Antigravity CLI** (era Gemini CLI): botão **Conectar com o Google** (2026-12-24), que sempre deixa escolher a conta (qualquer conta Google serve; a que já estava no `agy` não é imposta): o app instala, abre a página do Google no navegador e percebe sozinho quando a conta está liberada; "Usar outra conta". Nenhum passo pede terminal.
    - **OpenRouter:** **Conectar com o OpenRouter** (autorização no navegador, PKCE; a chave volta sozinha para o cofre do Windows) ou "Já tenho uma chave", que abre o campo para colar. Pago por uso, na conta da pessoa.
    - "IA principal" só aparece nas conectadas. A primeira conectada vira a principal se a atual não estiver pronta.
    
    Um dos provedores fica marcado como **IA principal**. Abaixo vem **IA por tarefa** (opcional): busca de assuntos e pesquisa, escrita do roteiro e do briefing, revisores, design da apresentação, cada tarefa com o seu seletor e um aviso quando o provedor escolhido não está pronto. Botão: "Verificar de novo".
  - **Ajustes / Perfis (lista, desenho de 2026-12-02, em validação):** título e o botão **Novo perfil**. Cada perfil aparece num cartão com:
    - ícone da rede, nome e o selo **ativo** (o perfil ativo tem borda verde);
    - rede, link e idioma;
    - nicho e formato de apresentação;
    - os formatos liberados pela rede;
    - números (projetos, ideias, temas) e último uso.
    
    Ações: **Usar este** (nos perfis inativos), **Editar**, **Criar a partir deste** e um menu com mais opções. Uma nota explica que "Criar a partir deste" copia nicho, público e gostos para outra rede, por exemplo para fazer o perfil de cortes no TikTok a partir do canal do YouTube. A troca rápida continua no seletor no topo do painel lateral.
  - **Ajustes / Fontes de pesquisa (desenho de 2026-12-02, em validação):** o resumo no topo mostra quantas fontes estão prontas, quantas faltam chave e quantas estão desligadas. Logo abaixo ficam os avisos (ex.: "Serper: restam 190 consultas e elas não renovam. Quando acabarem, a triagem passa a usar Tavily e Exa"). Depois vem uma tabela agrupada como na §6.3 (YouTube · coleta, Busca na web, Acadêmicas, Notícias e dados), com uma linha por fonte:
    - **situação:** pronta, aviso, falta chave ou desligada;
    - **para que serve,** em uma linha;
    - **uso do mês:** barra + texto, em âmbar quando passa de 85%, ou "sem cota";
    - **chave:** "•••• no cofre", "colar chave", "sem chave" ou "embutido";
    - **ligada / desligada.**
    
    **Fontes próprias, sem IA (decisão do usuário em 2026-12-12, substitui a de 2026-12-02):** conectar fontes é sempre o mesmo trabalho, então é feito por **algoritmo**, sem agente nem MCP ("não quero gasto com IA desnecessário no app"). Cada fonte da tabela tem conector fixo no Rust. O criador **cola a chave**, e o app **testa sozinho** com uma busca curta e avisa: na coluna de uso aparece "funcionando · N resultados no teste" ou o motivo da falha ("a chave foi recusada", "cota esgotada"), e um aviso no topo lista as fontes que falharam. O teste roda também ao abrir a tela e ao ligar uma fonte. **Adicionar fonte** (a única entrada, no topo; decisão de 2026-12-14) pede **nome da API, link da documentação (opcional) e chave (opcional)**. O app lê a documentação (pelo link ou, só com o nome, achando a página pelas buscas web ligadas), a IA monta o conector **uma vez** (GET em JSON) e o app testa com a chave; se o teste falhar, a IA corrige uma vez com o erro. Daí em diante a busca roda como script, sem IA. A chave vai para o cofre. As fontes importantes chegam como conector fixo nas atualizações do app. As adicionadas vão para **Suas fontes** e valem para a triagem como as outras. Os números de cota do pen (ex.: "340 de 1.000 créditos") saíram: as APIs não informam a cota de forma uniforme. O card do catálogo não está desenhado no pen.

    A triagem só usa as fontes ligadas. O idioma da pesquisa não aparece aqui: é automático, o idioma do perfil como principal e o inglês como apoio. Os pedidos personalizados continuam na triagem de cada projeto.
  - **Ajustes / Aparência (desenho de 2026-12-02, em validação):** vale só para o app; o visual de cada apresentação fica no painel Estilo dela.
    - **Tema:** Claro · Escuro · Seguir o sistema, com prévias.
    - **Leitura:** tamanho do texto (Pequeno · Médio · Grande) e fonte do editor de roteiro e do briefing (Geist · Serifada · Mono).
    - Não há seção "Conforto" (contraste alto, reduzir animações): o usuário a considerou descartável (2026-12-02). O contraste mínimo continua garantido pelo próprio design (§4.14).
  - **Ajustes / Atalhos (desenho de 2026-12-02, em validação):** busca de atalhos, **Restaurar padrão** e quatro grupos editáveis (clicar na combinação para trocar; o atalho trocado ganha o selo "alterado"):
    - **Geral:** Ctrl+K busca e comandos, Ctrl+N novo projeto, Ctrl+B painel, Ctrl+1–3 etapas, Ctrl+, ajustes.
    - **Editor de roteiro:** Ctrl+M comentar, Ctrl+Enter aceitar, Ctrl+Del rejeitar, Ctrl+Z / Ctrl+Y.
    - **Apresentação:** → ou Espaço avança etapa ou passo da cena, ← volta, ↓/↑ capítulo, F5 apresentar, Esc sair.
    - **Canvas:** V/H, T/R/N, C/P, L biblioteca, Shift+1 enquadrar.
    
    Na apresentação, um **passador de slides (clicker)** também funciona.
  - **Ajustes / Perfis — novo perfil:** os campos ficam em quatro cartões:
    - **Canal:** rede, com a nota dos formatos liberados; nome; idioma; link opcional, usado na Lacuna.
    - **Como você aparece nos vídeos:** talking head, narração faceless, UGC, influencer de IA, tela + voz, outro.
    - **Nicho e público:** nicho obrigatório e público-alvo. **Sem territórios sugeridos** (decisão do usuário, 2026-12-02): o que for além do nicho, a pessoa coloca em gostos. Os territórios do "Buscar no nicho todo" continuam existindo no Descobrir, mas o agente os deriva do nicho por conta própria, sem campo no perfil.
    - **Seu jeito** (opcional): gostos e posições ("tudo o que vai além do nicho entra aqui") e o que evitar. "Assuntos recorrentes" foi cortado em 2026-12-13.
  - **Botões:** Cancelar · **Criar perfil**. Não há frase de apoio ao lado do botão.

### 4.2 Idiomas
- **P0** **O idioma do roteiro é o idioma do canal**, qualquer que seja (inglês, português, polonês…)
- **P0** A pesquisa usa o idioma do canal como **principal** e o **inglês como secundário**. Fontes no idioma local trazem as particularidades culturais do país, e o inglês amplia a cobertura.
- **P0** A interface do app fica em **PT-BR**
- **P0** **Modo de tradução:** ver o roteiro traduzido para PT-BR lado a lado com o original, só para conferência. O texto que vale continua sendo o original.
- **P1** Traduzir também o briefing e as notas de pesquisa

### 4.3 Assunto (etapa crítica)
Baseado no método de Daniel Faraday ("This YouTube Idea System Is INSANE", X, nov/2026). A ideia central: **não inventar do zero e não copiar sem entender**. As ideias vêm de evidência de demanda, ou seja, de vídeos que performaram muito acima da média do próprio canal.

**Conceito-chave: Âncora + Aposta**
- **Âncora:** o assunto que o público **já** quer. Teste: tire tudo o que é único do vídeo. O espectador ainda se importaria com o assunto?
- **Aposta:** o que torna o **seu** vídeo diferente. Teste: ela muda algo significativo? Trocar o título por "O GUIA DEFINITIVO de…" não é uma aposta.
- Exemplo: "Passei 50 horas enterrado vivo". A âncora é o desafio de sobrevivência e a aposta são as 50 horas debaixo da terra.

- "A âncora dá ao público um motivo para se **importar**. A aposta dá um motivo para escolher o **seu** vídeo."
- Cada vídeo analisado também tem uma **tensão**, a pergunta que ele cria no espectador ("Ele aguenta?"), e um **movimento**, o tipo de jogada que ele usa ("um grande resultado numa idade surpreendentemente jovem").

**Formas de começar (P0)**

| Modo | Como funciona |
|---|---|
| **Explorar um tema** | O usuário escolhe um tema (por exemplo, "produtividade"), e o agente vai ao YouTube ver o que está funcionando nos últimos tempos dentro dele |
| **Mapear o nicho** | Varredura ampla do nicho do canal inteiro, com territórios e ângulos (passos 1 a 4 abaixo) |
| **Dobra de nicho** | Pegar uma ideia que funcionou **em outro nicho** e adaptá-la para o seu (passos 5 e 6 abaixo) |
| **Assunto pronto** | O usuário já sabe o assunto, e a IA só avalia a âncora, a aposta e as quatro verificações |

Todos os modos terminam no mesmo lugar: uma ideia escolhida, com título, antes de qualquer roteiro.

**Fluxo da etapa**

**1. Gerar as buscas (P0).** A partir do perfil do canal, um agente gera as buscas seguindo este roteiro:
1. Entender o nicho e o público: quem assiste, o que importa para essa pessoa e sobre o que **o criador pode falar com credibilidade**.
2. Dividir o nicho em **6 a 10 territórios de busca**, para que o tópico mais óbvio não domine.
3. Buscar na **linguagem dos vídeos que já existem**, com 2 a 5 palavras ("hábitos de pessoas de sucesso", não "otimização de estilo de vida de alta performance").
4. Atacar cada território por vários **ângulos**: tópico, resultado, dor, contrário, pessoal, transformação, mecanismo e identidade.
5. Expandir para **3 a 5 nichos vizinhos**, onde estão alguns dos outliers mais fáceis de transferir.
6. Equilibrar buscas amplas e específicas, **preferindo as amplas** e usando as específicas para cobrir lacunas.

Todas as buscas ficam **no idioma do canal**, combinando com o nível de consciência do público: o problema que ele já reconhece, não soluções que ele nem conhece. O usuário vê as buscas agrupadas por território, cada uma com a etiqueta do ângulo, e pode editá-las antes de rodar.

**2. Caçar outliers (P0).** As buscas rodam no YouTube, por meio das ferramentas de coleta (ver §6.3). Para cada vídeo, o app calcula o **multiplicador de outlier**: as views do vídeo divididas pela mediana de views dos vídeos recentes do canal. Por exemplo, um canal com média de 10 mil views e um vídeo com 300 mil dá **30×**.
- Filtros padrão, iguais aos do autor: **multiplicador de 5× a 500×**, **publicado nos últimos 6 meses** e **mais de 10 mil views**. Todos são ajustáveis.
- Os Shorts são separados dos vídeos longos, conforme o modo do projeto.
- Cada vídeo recebe a etiqueta **"mesmo nicho"** ou **"nicho vizinho"**.
- Vídeos duplicados e indisponíveis são descartados, e um filtro por título remove o ruído (por exemplo, "storytelling" que traz canais de histórias de terror).
- O resultado é um **banco de vídeos** do canal, que cresce a cada nova coleta.

**3. Classificar (P0).** Para cada outlier, a IA lê o título, a thumbnail e, quando houver, a transcrição. Com isso ela registra:
- **Âncora** e **aposta**
- **Tensão**, a pergunta que o vídeo cria
- **Movimento**, o padrão de jogada
- **Formato**, a "roupa" do vídeo: estrutura (documentário narrado, aula de quadro, lista de 7 itens, relato em primeira pessoa…), **fórmula do título** (ex.: "Se você [situação], provavelmente tem estas [número] características raras ([pensador])") e **padrão da thumbnail**. Referência: método tema/ângulo/formato de Diego Alex, que complementa o de Faraday (tema = âncora; ângulo = aposta + tensão, "o que a pessoa pensa ao ver o título"; formato = "format copied"). "O que satura não é o nicho, é o formato."
- **Ingrediente**, o tipo de força que a âncora ou a aposta usa:
  - **Tópico:** um assunto
  - **Promessa:** um resultado
  - **Zeitgeist:** um momento cultural
  - **Mecanismo:** um método ou sistema
  - **Originalidade**, **valor**, **densidade** e **formato**, que se aplicam às apostas

**4. Mapa do nicho (P0).** O app mostra duas tabelas, uma de **Âncoras** e outra de **Apostas**, que agrupam os vídeos por semelhança. As colunas são:

| Coluna | Significado |
|---|---|
| Grupo | Nome do agrupamento (por exemplo, "Começar um negócio") |
| Ingrediente | Tópico, Promessa, Zeitgeist ou Mecanismo |
| Vídeos | Quantos vídeos caem no grupo |
| Canais | De **quantos canais diferentes** eles vêm. Vários canais indicam demanda real, e não sorte de um vídeo só |
| Outliers | Quantos dos vídeos são outliers (por exemplo, 10 de 15) |
| Fracassos | Quantos ficaram abaixo da média |
| Mediana | O multiplicador mediano do grupo |
| Lift | O desempenho do grupo comparado com o banco todo |
| Score | Uma nota que combina tudo isso e serve para ordenar a tabela |
| Lacuna | Se o **canal do usuário** já usa essa âncora ou aposta nos últimos 15 vídeos longos. Se não usa, é uma **lacuna comprovada** |

- Clicar num grupo mostra a descrição dele, a situação do canal do usuário e os vídeos que se destacaram, cada um com âncora, aposta, tensão e movimento.
- **Oportunidade:** o app destaca as âncoras com muitos outliers em que poucos criadores usaram uma determinada aposta.
- **Terceira tabela, Formatos (P0):** agrupa os outliers pela roupa (estrutura + fórmula do título + padrão de thumbnail), com vídeos, canais, mediana e uma situação: **em alta**, **estável** ou **saturando** (muitos vídeos recentes com multiplicador caindo). Mostra quais roupas estão funcionando e quais já cansaram.

**5. Banco de inspiração (P0).** É uma coleção de outliers salvos pelo usuário. Podem vir do banco de vídeos ou de qualquer link do YouTube, inclusive de nichos totalmente diferentes, e ficam salvos ao longo do tempo.

**6. Dobra de nicho / tradução de inspiração (P0).** Só **troca as variáveis** (Faraday, "Translating inspiration"): mantém a fórmula e o ângulo e troca só as variáveis (ex.: "A nova invenção do [país] pode tornar [objeto que você tem em casa] obsoleto" → Japão/ar-condicionado, Coreia do Sul/máquina de lavar). É o passo a passo abaixo. Cada vídeo de fora é adaptado uma vez; "Gerar mais" refaz.
- **Trocar o ângulo saiu da Dobra (decisão de 2026-12-18):** ele parte de um tema do próprio nicho, e o vídeo de fora não ajudava. Ficou com os **Títulos candidatos**, sem menu (um menu de ângulos foi testado e saiu: os ângulos possíveis são centenas, e uma lista fechada não faz justiça). A IA varia o ângulo sozinha: a primeira leva traz 6 candidatos, cada "Gerar mais" acrescenta 4, todos com ângulos diferentes entre si e dos que já existem. Cada ângulo vem com "o que a pessoa pensa" ao ver o título.
- **Agente especialista (2026-12-16):** a dobra roda com uma skill própria (`src/features/discover/skills/dobra.md`), escrita a partir do PDF do Faraday (Translating inspiration + Levelling up: estrutura transferível, troca com a mesma carga, filtro genérico / clicaria de ressaca / jeito mais simples / escada um degrau acima) e do vídeo do Diego Alex (tema, ângulo, formato e os ângulos com exemplos). Trocar o modo refaz a adaptação. Cada título mostra o ângulo e o que a pessoa pensa.

Passo a passo do modo "Trocar as variáveis", para cada inspiração escolhida:
1. A IA entende **por que alguém clicaria**, analisando o título, a thumbnail e a transcrição.
2. Ela transforma a ideia num **template reutilizável**, por exemplo "Vale a pena o [PRODUTO PREMIUM] de [PREÇO]?".
3. Ela troca as variáveis por **âncoras da tabela do nicho**, **preservando a curiosidade** original. Trocar um produto caríssimo por um comum destrói o apelo.
4. Ela gera **muitas** ideias, cada uma com o template, a âncora e a aposta à vista.

O autor dá como referência de proporção, sem que seja um número fixo: de 100 ideias, cerca de 20 merecem consideração e cerca de 5 são empolgantes. **Ideação boa exige volume.**

**7. Lapidar (P0).** Cada ideia passa por **quatro verificações**, que aparecem como selos:
- **Específica, não genérica:** o que eu aprendo aqui que não está nos outros cem vídeos?
- **Eu assistiria de verdade:** o "teste da ressaca". Domingo de manhã, cansado na cama, eu ainda clicaria? Separa ideias que parecem **intelectualmente** interessantes das que criam curiosidade **genuína**.
- **O valor é óbvio:** é o jeito mais simples de comunicar a promessa? Dá para entender sem pensar?
- **É novo para este público:** a promessa já foi ouvida cem vezes?

Quando uma ideia reprova, a IA sugere uma **jogada de revisão**, como "estreitar a habilidade" ou "dar nome ao método". O app mostra o antes e o depois, com os selos de cada versão.

**Mesmo título, mesma análise (pedido do usuário, 2026-12-28).** A ficha fica guardada por perfil + título, também depois de fechar o app e mesmo que o grupo mude; um título que é revisão de uma ficha guardada reaproveita essa ficha. Só **Analisar de novo** refaz. Quem decide as quatro verificações é sempre o juiz, com um teste e uma prova para cada uma; só o que ele reprovar é revisado, e revisão que não melhora o original não aparece.

**Escada de sofisticação.** Para a quarta verificação, o app situa o nicho num destes degraus:

```
Resultado cru → Resultado com restrição → Mecanismo com nome → Corrida de mecanismos → Colapso da promessa → Nova promessa
```

Exemplo: "Como ter 1.000 inscritos" → "1.000 inscritos em 9 dias" → "o método X" → "copiei a estratégia do Hormozi" → o público já viu de tudo → "Como conseguir clientes pelo YouTube (sem mais views)". A regra é deixar a ideia **um degrau** mais interessante do que o público está acostumado, nem repetida nem complicada demais. (É a mesma lógica dos níveis de sofisticação de mercado de Eugene Schwartz.)

**Raio-x de comentários (P0).** Faz parte da escolha do assunto, antes do roteiro. O usuário seleciona vídeos do YouTube no banco de vídeos ou no banco de inspiração, como no artigo. As ferramentas de coleta integradas (ver §6.3) baixam os comentários, e um agente analisa e organiza o que encontra:

| O que o raio-x extrai | Para que serve |
|---|---|
| **Perguntas recorrentes** | Novos títulos e seções que respondem a elas |
| **Desejos e "faz um vídeo sobre…"** | Ideias pedidas pelo próprio público |
| **Objeções e discordâncias** | Ângulos contrários e pontos que o roteiro precisa enfrentar |
| **Dores e histórias pessoais** | Exemplos reais e ganchos emocionais |
| **Críticas ao vídeo** ("faltou falar de…", "enrolou demais") | O que o seu vídeo deve fazer diferente, ou seja, apostas melhores |
| **Linguagem do público** | Palavras e expressões que o público usa, para títulos e para o roteiro |
| **Momentos citados** (timestamps comentados) | Quais partes do vídeo prenderam mais |

- Cada item do raio-x mostra quantas vezes aparece e traz exemplos de comentários reais, com link.
- Os achados geram **novos títulos e novos ângulos** para o mesmo assunto, e alimentam a tradução de inspiração e a lapidação.
- O raio-x fica **salvo no projeto** e entra no **briefing** e na **escrita do roteiro**: perguntas a responder, objeções a enfrentar e a linguagem do público.
- Há um limite configurável de comentários por vídeo (por padrão, os 300 mais relevantes), e os resultados ficam em cache.
- **P1** Raio-x de comentários do **próprio canal** do usuário, para descobrir o que o público dele pede.

**8. Escolher (P0).** O usuário escolhe uma ideia: âncora, aposta, tensão e título provisório. Ela segue para a Pesquisa, e as outras ficam no **banco de ideias** do canal.

**Também**
- **P0** O perfil do canal inclui o **link do canal do YouTube** do usuário, que é usado para calcular a coluna Lacuna
- **P0** Exportar as tabelas e o banco de ideias (CSV)
- **P1** Análise de thumbnails de referência (por que funcionou e qual o apelo), adaptando o apelo e não o design
- **P1** Expandir a busca de outliers para TikTok e Reels, se houver uma fonte gratuita viável
- **Coleta:** a busca, as estatísticas e os comentários usam ferramentas de coleta do YouTube (§6.3). A coleta é feita com **cache local**, de forma incremental e respeitando limites de taxa.

### 4.4 Projeto e biblioteca
- **Excluir projeto (pedido do usuário, 2026-12-24):** lixeira na linha, visível com o mouse ou o foco, com confirmação na própria linha: título e etapa ficam no lugar, a segunda linha vira "Excluir de vez? Não dá para desfazer." e à direita entram Cancelar e Excluir. As linhas da lista têm 8 px entre si. Apaga de vez o briefing, a pesquisa e o roteiro. Sem nenhum projeto feito, a seção Feito não aparece em Todos.

**Dois níveis (proposta de 2026-11-29, em validação visual no pen.dev):**
- **Descobrir** (nível do perfil): é o trabalho de assunto da §4.3 (coletar outliers, mapa do nicho, raio-x, gerar e lapidar ideias). É feito **a cada roteiro** (cada vídeo pede pesquisa e título próprios), mas fica no nível do perfil porque não exige projeto e as ideias que sobram ficam guardadas. Resultado: o **banco de ideias** do perfil.
- **Guias do Descobrir (proposta de 2026-11-29, em validação visual):**
  - **Outliers:** com o campo vazio, o botão principal vira **"Buscar no nicho todo"**: o agente monta as buscas a partir do perfil (territórios + nichos vizinhos; os gostos entram como ângulos), roda todas e mostra **direto** os outliers, com filtro por território e o território de cada vídeo (pedido do usuário: "coloca a ferramenta pra pesquisar e ela busca tudo que tá dando certo e me mostra"). As buscas podem ser vistas e editadas, mas isso é opcional. Mostra também a última varredura. Com um tema digitado, a busca fica restrita ao tema. Alternância "Busca atual / Salvos" para ver todos os vídeos salvos. O seletor "Começar por" foi eliminado.
  - **Dobra de nicho** deixa de ser modo inicial e vira ação sobre um vídeo salvo (junto com "Raio-x").
  - **Mapa do nicho:** tabelas de Âncoras / Apostas (grupo, ingrediente, vídeos, canais, outliers, mediana, lift, situação do seu canal com "Lacuna"), com o grupo selecionado mostrando descrição e as ações "Ver outliers" e "Gerar ideias com este grupo".
  - **Ideias:** o banco de ideias em tela cheia (**três thumbnails de referência por ideia, como no sistema do Faraday: formato, âncora e aposta, cada uma com o seu multiplicador**, ideia com origem, âncora, aposta, 4 verificações como pontos, situação Nova/Lapidada/Em projeto), filtros, "Gerar ideias", "Lapidar" e "Transformar em projeto".
  - **Raio-x:** vídeos analisados no topo, categorias à esquerda (perguntas, pedidos, objeções, dores, críticas, linguagem, momentos) e achados com contagem e citações reais com link; "Raio-x atual / Anteriores".
  - O painel lateral (banco de ideias e vídeos salvos) é só acesso rápido, com "Ver tudo".
  - **Revisão de 2026-12-01 (tela Outliers aprovada com ajustes):** as guias do topo viram as **etapas do funil: Outliers → Grupo → Título**, ligadas só por setas, sem números e sem contagem nas guias (desde 2026-12-02, a guia Grupo também ficou só com "Grupo"; as contagens ficam no conteúdo da tela). Mapa do nicho e Ideias salvas ficam à direita, como **apoio**. O Raio-x entra na etapa Título. No painel, a ideia salva tem **"Continuar no título"** em vez de "Transformar em projeto". O filtro **"português + inglês" saiu**: a busca mostra o que a pessoa pesquisar ou o que for relevante, sem um seletor de idioma.
  - **Resultados dos outliers (aprovado em 2026-12-01):** cada linha tem uma **caixa de seleção**. Ao selecionar, aparece uma barra embaixo ("4 vídeos selecionados · de 3 territórios · 17× a 48×", Limpar, **Comparar no Grupo →**). **A guia não mostra contagem** (decisão de 2026-12-02): ela se chama só "Grupo", e os números ficam no conteúdo de cada tela (barra de seleção, "3 vídeos no grupo", "Grupo: 3 vídeos · 2.140 comentários"). A seleção é solta, só leva os candidatos adiante. A comparação e a escolha final do grupo ficam na etapa Grupo.
  - **Etapa Grupo (desenho de 2026-12-01, em validação):** os vídeos selecionados ficam lado a lado, em cartões com thumb, título, canal e território, multiplicador e views. Cada cartão tem as peças do título, separadas pelo agente: **Tema, Ângulo, Formato (fórmula do título) e Gatilho** (contradição, curiosidade, alerta…). Cada vídeo tem **Manter / Tirar**; o vídeo tirado fica rebaixado e apagado. "Puxar parecidos" traz outros outliers semelhantes. O quadro **"O que os títulos têm em comum"** mostra a leitura do agente sobre os mantidos, inclusive o **espaço livre** para o ângulo do criador. A barra final diz quantos vídeos, comentários e transcrições seguem para a etapa Título, com o botão **Criar título com este grupo →**. Aviso na tela: nada do grupo é copiado.
  - **Etapa Título (desenho de 2026-12-01, em validação):** duas colunas. À esquerda ficam os **ingredientes**. O primeiro é "O que o público diz", o raio-x do grupo: achados por tipo (dor, pedido, objeção, pergunta) com contagem de comentários, cada um com um botão para usar no título, além de "Ver o raio-x completo". O segundo é a **Dobra de nicho**, que pega um vídeo **de outro nicho, completamente diferente** (ex.: "Why I quit hustle culture", de Finanças pessoais, 48×, salvo) e o adapta para o seu, com os dois modos (trocar as variáveis / trocar o ângulo), um exemplo e a opção de trocar o vídeo. Nunca é feita com um vídeo do próprio nicho (lembrete do usuário, 2026-12-01). À direita ficam os **títulos candidatos**. Cada um mostra etiquetas de origem (o formato do grupo e o achado usado), Editar e escolha única. Também há "Gerar mais", o campo "Escrever o meu título" e a **leitura do agente sobre o escolhido**: um agente **identifica a âncora** (o que o público já assiste) **e a aposta** (o elemento novo que gera o clique), além dos pontos fortes e dos riscos, com alternativa. A barra final mostra o título escolhido e o botão **Montar a ficha →**.
  - **Raio-x completo, dentro da etapa Título (desenho de 2026-12-02, em validação):** substitui a antiga guia solta "Raio-x" (arquivada). Abre por "Ver o raio-x completo" e continua na guia Título, com "← Título" no alto. Lê os comentários do **grupo** (ex.: 3 vídeos · 2.140 comentários). À esquerda ficam os **tipos de comentário** com contagem: Pedidos, Dores, Objeções, Perguntas, Elogios (o que funcionou nos vídeos) e **Lacunas** (o que nenhum vídeo do grupo cobriu, em âmbar). Embaixo, um filtro por vídeo do grupo. À direita ficam os achados do tipo escolhido, ordenados por "Mais citados". Cada achado mostra a frase, a contagem, em quantos vídeos aparece e comentários reais. Quando nenhum vídeo do grupo responde ao achado, aparece o aviso "nenhum vídeo do grupo responde". O botão **Usar no título** vira "No título" quando o achado está marcado, e o achado mostra em quantos candidatos foi usado. Na barra final ficam os sinais marcados (removíveis), **Voltar aos candidatos** e **Gerar candidatos**.
  - O raio-x completo foi **aprovado pelo usuário em 2026-12-02**.
  - **Dobra de nicho, dentro da etapa Título (desenho de 2026-12-02, em validação):** substitui a antiga guia "Dobra de nicho" (arquivada). Abre pelo bloco Dobra da tela Título, com "← Título" no alto, e lembra que vídeos do próprio nicho não entram. À esquerda ficam os **vídeos de outros nichos** sugeridos pela fórmula do grupo (título, nicho, multiplicador, "salvo") e a busca "Buscar em outro nicho…". À direita fica o **vídeo escolhido**, com canal, nicho, views, **Por que clicaram** e **Fórmula** (ex.: Why I quit [prática que todo mundo valoriza]). Abaixo vem o seletor **Trocar as variáveis / Trocar o ângulo**, com a explicação do modo. Depois vêm os **títulos adaptados**, com etiquetas de origem (âncora do nicho e o sinal do raio-x usado), Editar e **Levar aos candidatos**, que vira "Nos candidatos". Também há "Gerar mais". A barra final mostra os adaptados escolhidos (removíveis) e **Voltar aos candidatos**.
  - A Dobra de nicho foi **aprovada pelo usuário em 2026-12-02**.
  - **Mapa do nicho como apoio (ajuste de 2026-12-02, em validação):** as duas telas (Âncoras/Apostas e Formatos) passam a usar o topo do funil (Outliers › Grupo › Título), com **Mapa do nicho** ativo em "Apoio", à direita. As guias antigas (Outliers · Mapa · Ideias · Raio-x) saíram. Um cabeçalho "Mapa do nicho" com uma linha de explicação recebe o seletor Âncoras / Apostas / Formatos. No grupo selecionado, as ações viram **Ver os 12 outliers** (volta ao funil, filtrado por esse grupo) e **Salvar como ideia** (vai para Ideias salvas, de onde sai "Continuar no título"). As tabelas não mudaram.
  - O Mapa do nicho foi **aprovado em 2026-12-02**. Na tabela de Formatos, o formato selecionado ganhou uma descrição curta e **Ver os N vídeos deste formato**, que leva aos Outliers filtrados.
  - **Ideias salvas como apoio (ajuste de 2026-12-02, em validação):** a tela passa a se chamar "Ideias salvas" e usa o topo do funil, com **Ideias salvas** ativo em "Apoio". O cabeçalho diz de onde vêm as ideias: candidatos não usados de outros roteiros, o Mapa ("Salvar como ideia") e a dobra de nicho. **Saíram** "Gerar ideias", "Lapidar" e a situação "Lapidada", porque o refinamento acontece na etapa Título. Ficaram as situações **Salva / Em projeto** (filtros Todas · Salvas · Em projeto). A ação da ideia é **Continuar no título**, que substitui "Transformar em projeto". O resto ficou igual: as três thumbs de referência, âncora · aposta, origem, as 4 verificações e a busca com o filtro de origem.
  - As Ideias salvas foram **aprovadas em 2026-12-02**. Com isso, todo o Descobrir está no formato do funil.
  - **Ficha do título + tipo de vídeo (desenho de 2026-12-01, em validação):** fecha o Descobrir, ainda na guia Título. No topo ficam o **título vencedor** (Editar · Voltar aos candidatos) e o botão **Criar projeto**. Logo abaixo vem o seletor de **tipo de vídeo**: **Short** (até 60 s, gancho e um ponto), ou **Long-form** (roteiro corrido, com duração). **A apresentação saiu daqui em 2026-12-30** (o usuário: "tela de ficha não tem absolutamente nada a ver"): ela se escolhe na etapa Roteiro, em "Antes de escrever" (§4.11). Depois vêm âncora, aposta, tensão, movimento e formato (com a fórmula vinda do grupo) e "Do grupo de referência" (vídeos, comentários, transcrições e as falas mais citadas). Na coluna lateral ficam as quatro verificações e a escada de sofisticação. A **caixa de opinião saiu daqui** e vai para o Briefing.
- **Fluxo encadeado (decisão de 2026-12-01, substitui a de 2026-11-30):** cada tela **responde à anterior**, nenhuma é independente.
  1. **Descobrir → título vencedor.** O roteiro começa pelo **título**, porque é nele que se definem ângulo e formato. O caminho é um funil: **descobrir** os vídeos que estão dando certo (outliers) → **comparar** os títulos, garimpando os melhores → **selecionar um grupo de vídeos** (a bifurcação) → **criar o título vencedor** a partir desse grupo, com ferramentas como o raio-x dos comentários do grupo e a dobra de nicho para achar títulos novos. A **ficha da ideia** (âncora, aposta, tensão, formato, título, 4 verificações), que antes abria o projeto, passa a ser o fim do Descobrir. Aqui também se escolhe o **tipo de vídeo** (Short ou Long-form; a apresentação se escolhe em "Antes de escrever", desde 2026-12-30). O projeto nasce quando o título está criado e leva junto o **grupo de vídeos de referência** e os comentários.
  2. **Projeto / Briefing** (a antiga etapa "Ideia", renomeada). É uma **prévia do conteúdo**, feita com os dados do grupo de vídeos e dos comentários. Exemplos do que entra, sem ser regra: ideia central, problema ou pergunta abordada, assuntos explorados, argumentos, a mensagem que o espectador deve levar. Os dados dos vídeos **não são copiados**: servem para estruturar um roteiro melhor e para **achar oportunidade** (o que o público mais comenta, pede e reclama, e o que os vídeos do grupo não cobriram). O criador lê, dá a **opinião** e conta **experiências de vida**, e o roteiro sai com a visão dele. O **modo de escrita** saiu do Briefing em 2026-12-30: escolhe-se em "Antes de escrever" (ver §4.7).
  3. **Projeto / Pesquisa**, depois do briefing revisado. Aprofunda o conteúdo com fontes, estudos e casos reais que o enriquecem. Tem a **pesquisa personalizada**: o criador aponta o que o agente deve buscar, e isso passa pela triagem. A pesquisa parte dos pontos do briefing, e a guia final deixa de se chamar "Briefing" (ver §4.5).
  4. **Projeto / Roteiro.** **Escrita (decisão de 2026-12-01):** depois de "Escrever roteiro", o editor abre com um **loading simples** (2026-12-24: a etapa atual em uma frase, barra de 4 partes, tempo e Cancelar) e o texto aparece quando o roteiro fica pronto, mesmo que o criador tenha saído da tela. Não há tela de acompanhamento dos agentes, nem registro do que cada um fez. O criador pode navegar por outras partes do programa enquanto espera; a etapa Roteiro mostra que está escrevendo. Tela "Antes de escrever" revisada em 2026-12-01: **o modo de escrita se escolhe aqui desde 2026-12-30** (antes ficava no Briefing). As escolhas ficam numa barra só: "O que criar" sozinho em cima e, abaixo de uma divisória, modo de escrita, duração e tempos, sem que "Livre | Com tempo" mude de lugar ao trocar; com Apresentação, entram os passos Tópicos › Seus ajustes › Apresentação. O aviso de tempo curto é um bloco próprio, embaixo da barra. "O que o roteirista vai usar" fica em coluna à direita (embaixo, em janela estreita), e os botões crescem um pouco em janela larga. O modo não aparece mais como item em "O que o roteirista vai usar", que lista Briefing, Formato, Sua visão, Achados e Grupo. O aviso de duração conta argumentos e evidências. Fluxo: começa em "Antes de escrever" (duração, modo de escrita e o que criar), segue com os agentes escrevendo e termina no **editor**, que é a mesma etapa. O roteiro depende da pesquisa, do briefing, das skills de escrita e do modo.
- **Tela do Briefing (desenho de 2026-12-01, revisado no mesmo dia, em validação):** o botão principal é **Seguir para a Pesquisa →**. A tela no pen é mais alta (1340 px) para mostrar o briefing inteiro, como se estivesse rolada.
  - **O briefing precisa ser completo** (pedido do usuário): frases curtas não deixam entender do que se trata, e sem isso não dá para opinar. Cada seção tem uma frase-síntese e um parágrafo que explica, com dados do grupo e dos comentários.
  - **Coluna "Prévia":** seções com rótulo à esquerda.
    - **Ideia central:** síntese + o que o vídeo conta e o que precisa entregar.
    - **Problema:** com a contagem nos comentários.
    - **Assuntos:** cada um com uma linha que explica.
    - **Argumentos:** numerados, cada um com uma explicação.
    - **Mensagem final** e **Oportunidade** (em verde: o que o grupo não cobriu e o que os comentários pedem).
    
    Cada seção tem as ações **Sua visão** (anexar opinião ou experiência àquele ponto, que aparece rebaixada logo abaixo, como "Você: …") e **Editar**. O rodapé mostra a base ("Feito com 3 vídeos, 2.140 comentários e 3 transcrições") e o contador do detector.
  - **Detector de escrita de IA no briefing** (pedido do usuário): marca no texto, em âmbar, padrões de IA como **"não é X, é Y"** ("Desligar não é preguiça. É estratégia."), com uma sugestão e as ações **Usar sugestão · Reescrever · Manter**. O briefing é revisado antes da pesquisa e do roteiro, e esses padrões não podem chegar até lá.
  - **Coluna "Sua visão":** **Opinião sobre o assunto** (opcional), **Suas experiências** (lista + "Adicionar experiência"). O **modo de escrita saiu daqui em 2026-12-30** (o usuário: "isso não pertence a essa tela, e sim na tela antes de criar o roteiro").
  - **"Unir minha visão ao briefing"** (no lugar de "Refazer com a sua visão"). O briefing já está praticamente pronto: o agente **junta** a opinião e as experiências ao que existe e **ajusta os pontos para o lado do criador**, sem refazer tudo. Cada mudança aparece para o criador aceitar.
- **Etapas do projeto no trilho:** **Briefing → Pesquisa → Roteiro** (ou **Tópicos**, quando o criador escolhe Apresentação em "Antes de escrever").
  - **Exportar** deixa de ser etapa e vira um botão no Roteiro (e na Apresentação).
- **Tela Projetos:** mostra os projetos do perfil ativo, por situação: **Em andamento** ou **Feito** (simples, sem "gravado" ou "publicado"). Cada projeto mostra título, formato, etapa atual, duração estimada e última edição. **"Novo projeto" leva ao Descobrir** (decisão de 2026-11-30), porque cada roteiro começa por lá; dali o projeto nasce com "Transformar em projeto". Atalhos na mesma tela: usar uma ideia já pronta do banco ou "Já tenho o assunto". O formato é escolhido na criação, filtrado pela rede do perfil.
  - **Em escala (dezenas de projetos):** "Em andamento" fica no topo com linhas completas (etapa e progresso), mostrando os 4 mais recentes e um "Mostrar mais N". "Feito" vira lista compacta de uma linha (título, formato, duração, data), agrupada por mês. O mês atual vem aberto e os anteriores recolhidos, com contagem ("Agosto e anteriores" junta o resto). A lista rola com virtualização. O filtro do painel (situação e formato) e a busca reduzem a lista. Aprovado pelo usuário em 2026-11-29 (frame `Projetos — claro (50 roteiros)`), podendo ser refinado depois.
- **Trilho:** **Projetos é a "casa"** e fica numa tecla separada, acima do trilho, com a mesma cor (decisão do usuário, 2026-11-29). Descobrir abre o trilho e fica sempre visível. As etapas do projeto só aparecem com um projeto aberto, e Ajustes fica embaixo.

- **P0** Criar, abrir, renomear e excluir projetos, com um projeto por vídeo
- **P0** Salvamento local automático
- **P1** Busca e filtros por canal, plataforma, modo e data
- **P1** Duplicar um projeto (reaproveitar a pesquisa em outro formato, por exemplo transformar um long-form em Shorts)

### 4.5 Pesquisa
- **P0** **Triagem antes de pesquisar:** antes de chamar qualquer API de pesquisa, um agente de triagem avalia o assunto e decide entre três níveis:
  - **Nenhuma:** o assunto é direto e já está coberto pelo que o criador (opinião), o raio-x e a etapa de Assunto trouxeram
  - **Leve:** de 1 a 3 buscas por ponto do briefing que precise de evidência (decisão do usuário, 2026-12-23; a profunda vai até 5)
  - **Profunda:** um tema que depende de dados, estudos ou acontecimentos

  **Ter opinião não impede a pesquisa.** Quando o criador escreve uma opinião, a triagem avalia se há algo que **complemente** essa visão: dados que a sustentem, contrapontos que valha enfrentar, um exemplo concreto. Se houver, pesquisa. Se não houver, o roteiro segue só com a opinião.

  A triagem diz **quais** fontes pretende usar e **por quê**, e estima o custo em cota. O usuário pode aceitar, trocar o nível ou pular a pesquisa. **Nenhuma API de pesquisa é chamada sem passar pela triagem.**
- **P0** Durante a escrita, se o roteirista precisar de um dado que não está no briefing, ele **pede** uma pesquisa pontual, que passa de novo pela triagem, em vez de chamar as fontes por conta própria
- **P0** Agente pesquisador que consulta várias APIs gratuitas (ver §6.3), no idioma do canal e em inglês
- **P0** **Roteamento por propósito:** o agente escolhe as fontes conforme o tema. Um tema de saúde ou de comportamento usa as bases acadêmicas e biomédicas, um acontecimento recente usa as de notícias, um assunto histórico usa os arquivos e livros, e assim por diante. O usuário pode ligar ou desligar fontes por projeto.
- **P0** **Só se pesquisa o que vai ser usado (2026-12-30, usuário: "se não vai usar, não pesquisa", "ficar gastando crédito à toa com pesquisa pra depois nem usar é ruim"):** a decisão vem antes da busca ("se ele vai descartar a notícia, pra que pegou ela?"). O agente acha os momentos do vídeo que não se sustentam sem prova e escreve, em `use`, a frase que o vídeo diria com a resposta; busca sem `use` não roda, e a leitura dos resultados recebe esse uso. Em cada busca, a IA põe as fontes em ordem e só a primeira é chamada; a seguinte só entra se a anterior não respondeu (menos de 3 resultados no assunto, contado por script). Vale para qualquer fonte, tenha custo ou não. Pedido do criador também passa por essa escolha, em vez de ir a todas. A nuvem do Firecrawl só busca se nada veio. A triagem mostra o número de buscas e marca a reserva com "se precisar". Achado sem uso claro no vídeo é descartado na leitura.
- **P0** Só fontes **gratuitas ou com cota gratuita**. Cada fonte é opcional: o app funciona com as que estiverem configuradas e mostra a cota usada de cada uma.
- **P0** O raio-x de comentários do projeto, quando existir, entra como fonte do briefing
- **P1** Dados e estatísticas (World Bank, Our World in Data) viram tabelas prontas para citar no roteiro
- **P0** Síntese com **fontes citadas** e com link
- **P0** O usuário pode adicionar fontes próprias (URL ou texto colado)
- **P1** Analisar transcrições de vídeos do YouTube sobre o tema
- **P0** **Transcrições do grupo** (decisão de 2026-12-06): o yt-dlp baixa as legendas dos vídeos do Grupo para o agente ver o que esses vídeos já cobriram antes do Briefing. **Com gestão de memória** ("não dá pra ficar guardando texto em cima de texto"):
  - **O que fica salvo:** um **resumo de cobertura** curto por vídeo, com os tópicos e argumentos cobertos, o gancho, os trechos citáveis curtos com o tempo e o que ficou de fora. O alvo é poucos KB por vídeo.
  - **O texto bruto não fica:** ele vive num cache temporário e é apagado depois de resumido. Para reler, basta o id do vídeo, e o app baixa de novo.
  - **Comentários:** valem as mesmas regras. Ficam os padrões e as citações escolhidas; não fica o despejo inteiro.
  - **O agente lê os resumos,** não as transcrições inteiras. Isso também economiza a cota da IA.
  - Em Ajustes, há um limite de tamanho do cache e um botão "Limpar cache".
  - **Como falam no grupo (2026-12-24, feito):** no modo Falado, o roteirista recebe um estudo da **organização da fala** desses vídeos (caminho, desvios com volta, o que ficou fora de ordem, passagens, fim, e se é improviso ou texto lido), com medidas feitas por algoritmo. Serve de ideia, nunca de molde: ele não vê a transcrição, não refaz o caminho de nenhum vídeo e não usa o conteúdo deles. O plano escolhe onde a fala sai da linha reta, com material da pesquisa, do briefing ou um raciocínio, e a promessa do título continua cumprida. A transcrição fica só na memória; nada a limpar em cache. Vídeo sem legenda fica de fora e não trava a escrita. O resumo de cobertura antes do Briefing continua por fazer.
  - **Quem lê a fala (decisão de 2026-12-26, com redundância):** só quando falta o estudo de um vídeo, um de cada vez, e a fonte seguinte só entra se a anterior falhar:
    1. **Navegador interno:** o Edge instalado, no modo sem janela (nada na tela, na barra de tarefas nem no foco), com perfil só do Libretto e sem conta; abre o vídeo e lê o painel "Mostrar transcrição" por script, sem IA. Sem Edge no PC, usa uma janela do WebView2 fora da tela. Um navegador só por vídeo. Se o YouTube pedir "confirme que não é um robô", ele para por 3 h, sem tentar passar.
    2. **API do Gemini:** ouve o vídeo pelo link (chave em Ajustes › Fontes; plano grátis, até 8 h de vídeo por dia). Serve **só** para isto: não escreve nem pesquisa.
    3. **Monid:** transcrição gratuita.
    4. **yt-dlp:** legendas.
    
    Fonte desligada em Ajustes não é usada. O grupo é estudado inteiro, sem limite de vídeos.
  - **Fala por tipo (2026-12-26; revisto em 2026-12-28):** o script conta as marcas só para saber se a transcrição de um vídeo do grupo é solta ou lida. No roteiro, só aponta defeito que se ouve (expressão que virou tique, conectivo de texto, interrupção anunciada, ressalva), nunca quantidade.
  - **Conversa em vez de artigo (2026-12-26):** no modo Falado, o texto usa jeitos variados de fala (palavra repetida, gaguejo, fala encenada entre aspas, recomeço, aparte), com "um" e reticências quase ausentes; fala com uma pessoa só; cita estudo pelo nome só quando quem fez importa e não arrasta a mesma metáfora. Nenhum número muda (só o ano de um estudo pode sair). Fala encenada é de situação, nunca atribuída a pesquisador ou pessoa real.
  - **O que pesa mais que as marcas (2026-12-26, a partir de pesquisa):** vocabulário pequeno e repetido, intensidade, afeto (também o ruim), cena contada por dentro, explicação com "porque", avanço desigual e interrupção sem aviso. A passada de fala roda uma vez só.
  - **O acaso da fala (2026-12-28; o usuário: "tem que ser aleatório, nunca um número fixo", "sempre bem natural, nunca algo rígido"):** nenhum recurso tem quantidade, mínimo ou alvo. Um script (`script/chance.ts`) sorteia, a cada roteiro, um falante diferente (o que ele faz muito, pouco e nunca) e onde cada coisa pode acontecer, em rajadas, com trechos limpos: "um" antes de formular um pensamento, pausa, gaguejo, palavra repetida, frase largada, fala encenada, pergunta, aparte, reação. É impulso, e não ordem: se não soar natural, muda ou some. A estrutura do vídeo também passa por um sorteio, e o plano cria o jeito de falar do vídeo. Tropeço no meio de uma frase que já corre sai por script. Recurso que chama a atenção (gaguejo, conserto de palavra, lista que passa do ponto) quase não volta depois de aparecer. O texto conta em vez de se apresentar: sem tirada no fim do parágrafo, sem pergunta com resposta pronta, sem frases secas em série, sem lista de opções para servir a todo mundo ("a leitura, o e-mail ou o projeto, seja o que for": um exemplo só), com emendas simples e palavras comuns; gaguejo com letra cortada nunca aparece (comparação trazida pelo usuário). O checador também confere se as ideias centrais do criador estão no roteiro, e a que faltar volta no reparo. No fim, uma leitura do texto inteiro procura moldes (a mesma coisa feita sempre do mesmo jeito: apresentar estudo, dar nome a conceito, dar razão a quem erra) e desfaz. Cada roteiro ganha a muleta de um falante ("um", "like", "you know"…), sorteada, porque uma pessoa repete a dela e quase não usa as outras. A pausa ("…") é o recurso mais comum e cai depois da emenda ou no meio da frase, enquanto a pessoa procura o resto, e não no ponto final. O briefing dá as ideias, e não a ordem, as cenas ou o fechamento do vídeo. Base: Shriberg 2001; McDougall & Duckworth 2017.
  - **"So" / "então" (2026-12-29):** o encaixe "isto, so aquilo" em cada raciocínio é defeito, apontado por script e desfeito na leitura final; "so" para retomar a conversa continua valendo. **Equilíbrio:** nenhuma palavra carrega o texto ("and" abrindo frase, "because", "you know", "just", a muleta). O usuário: "tem que ter variedade mesmo, mas 22 ocorrências disso é demais". O script percebe a que pesa, e a leitura final tira o excesso sem zerar.
  - **Certinha ou ao acaso (2026-12-26):** o que se compara é o espaço entre as marcas de fala ("um", "you know", repetições). Em vídeos reais do grupo a irregularidade (desvio ÷ média dos intervalos) deu de 0,93 a 1,13; abaixo de 0,7 as marcas caem de tanto em tanto. Serve só para estudar os vídeos.
- **Telas da etapa Pesquisa (desenho de 2026-12-01, em validação):** uma etapa com três guias no topo, **Triagem · Fontes · Briefing**. Guia concluída ganha um check verde.
  - **Triagem:** seletor de nível (Nenhuma / Leve / Profunda, com a recomendada marcada) e o **porquê**, que cita a opinião e o raio-x. Abaixo vem **"O que a pesquisa vai procurar"**: cada busca tem um tipo (Dado, Contraponto, Caso, Objeções), a pergunta e o motivo. Depois vêm as **fontes previstas**, cada uma com propósito, idioma, cota e caixa para desligar, e o total de chamadas dentro da cota. A coluna lateral mostra o que a triagem leu (ideia, opinião, raio-x, idiomas) (a saída "Pular e seguir só com a opinião" saiu em 2026-12-28: repetia o nível **Nenhuma**, em que o botão principal vira "Seguir sem pesquisar"; ele aparece também se a triagem falhar). O botão principal é **Pesquisar**. Nenhuma API é chamada antes do clique.
    - **Revisão de 2026-12-01 (fluxo encadeado):** a triagem **lê o briefing**. O "porquê" cita os argumentos que dependem de números e a oportunidade. "O que a pesquisa vai procurar, ponto a ponto" liga cada busca a um ponto do briefing (Argumento 1, Argumento 2, Oportunidade, Contraponto). A lateral "O que a triagem leu" mostra Briefing, Opinião e Experiências. A **pesquisa personalizada** fica dentro da lista "O que a pesquisa vai procurar": embaixo dela há o campo livre **"Observações e pedidos de pesquisa"**, onde o criador diz o que mais quer que seja pesquisado, cola links ou textos. Cada pedido vira uma linha da lista, marcada **"Você"** (seu pedido / seu link) e com a opção de remover, e passa pela triagem e pela conta da cota. Nas fontes previstas, o raio-x virou "Comentários do grupo".
  - **Fontes:** progresso por chamadas. **Revisão de 2026-12-01:** as fontes ficam agrupadas **por ponto do briefing** (Argumento 1, Argumento 2, Oportunidade, **Seus pedidos**, Contraponto), cada grupo com a busca que o responde. O idioma vira só uma etiqueta discreta em cada fonte (PT, EN). Os documentos marcados vão "para os achados". Cada achado em tempo real mostra a que ponto pertence. A versão anterior agrupava por idioma (**Português · principal**, **Inglês · apoio**). Cada fonte tem situação, o que trouxe e a contagem. Os documentos podem ser abertos, com a marca "vai para o briefing" ou "descartado: motivo". A coluna lateral mostra **"O que já apareceu"**, os achados em tempo real com fonte, e o campo **"Faltou algo?"**, cujo pedido passa pela triagem. O botão é **Parar busca** (2026-12-23; antes "Parar e ver os achados"): termina a busca em andamento, pula as que faltam, organiza os achados com o que chegou e fica em Fontes, onde aparece "Ver os achados". **Achados por ponto (2026-12-23):** a IA lê uma parte igual dos resultados de cada ponto, alternando as fontes. O ponto pesquisado que ficar vazio ganha, sozinho, uma segunda rodada com buscas por outro caminho; se ainda assim não vier nada, a tela diz isso. "Pesquisar mais" fica nos Achados: só aquele ponto mostra o carregando e se atualiza no fim, e vários pontos podem pesquisar ao mesmo tempo. Roda antes as buscas previstas e não feitas; depois, monta outras no idioma do canal. Ponto que a triagem dispensou, ou cuja busca ainda não rodou, é avisado como tal. **Triagem seletiva (pedido do usuário, 2026-12-28; substitui "1 a 3 buscas por ponto"):** o agente julga cada ponto antes de pensar em buscas: o que o vídeo perde se ele for ao ar sem fonte? Cada um sai como **Principal** (a tese depende dele), **Apoio** (aguenta sem fonte, mas melhora com uma) ou **Dispensa pesquisa** (opinião, raciocínio, vivência), em ordem de importância e com o motivo. **Leve** pesquisa só os principais; **Profunda**, também os de apoio. Não há número fixo de buscas nem de achados: depende do que falta provar. O criador marca ou desmarca qualquer ponto; um ponto dispensado que ele inclua ganha buscas na hora de pesquisar. Sem ponto marcado nem pedido, o botão vira "Seguir sem pesquisar". Voltar à triagem e incluir um ponto não repete as buscas já feitas. A segunda rodada automática vale só para os principais, os que o criador incluiu e as pesquisas antigas. Nos Achados entra só a evidência que mudaria o roteiro; o ponto mostra "N buscas · N achados", e o que não foi pesquisado diz o motivo, sem alerta âmbar. **Nomes na tela, em linguagem comum (2026-12-28; "um usuario comum não vai entender" principais e apoio):** cada ponto aparece como Essencial, Opcional ou Não precisa; os níveis, como Nenhuma (não pesquisar), Leve (só o essencial) e Profunda (mais completa); uma frase diz quantos pontos serão pesquisados. **Fontes por busca (2026-12-28):** a IA escolhe, para cada busca, só as fontes ligadas que podem respondê-la (antes, toda busca ia a todas); a quantidade varia com a dúvida. O Firecrawl acompanha sempre, porque lê as páginas achadas. Pedido escrito pelo criador e pesquisa antiga usam todas. "Fontes previstas" lista as fontes reais, com quantas buscas cada uma recebe. Não desenhado no pen.
  - **Achado no ponto certo (2026-12-28):** quem separa as evidências lê o que cada ponto afirma e o que se quis saber dele, e não só o título; o achado fica no ponto para o qual foi buscado, salvo se provar diretamente outro. O achado diz só o que a fonte encontrou: sem conclusão da IA, sem trocar associação por causa e sem repetir o mesmo tipo de número. Ponto com achados e sem busca própria mostra "não foi pesquisado · N achados de buscas dos outros pontos". Na Triagem, o motivo é da recomendação, e a tela diz quando o criador escolheu outro nível.
  - **Refazer a pesquisa (2026-12-29):** se o texto do briefing muda depois da pesquisa, a tela avisa e oferece "Manter esta" ou "Refazer a pesquisa"; nada é refeito sozinho, porque buscar gasta cota. Refazer volta à triagem com o briefing atual, e a pesquisa substituída fica guardada ("Voltar à pesquisa anterior"). Com a pesquisa em dia, "Refazer a pesquisa" e "Voltar à pesquisa anterior" ficam no pé do cartão "O que a triagem leu", com as duas pesquisas em linhas ("Pesquisa em uso · N achados" e "Guardada · N achados", que troca ao clicar) e o botão de refazer na largura do cartão; a faixa no alto aparece apenas se o briefing mudou. Triagem ainda não pesquisada se refaz sozinha. Opinião, experiências e notas só contam depois de unidas ao texto.
  - **Estudos com resumo (2026-12-29):** as fontes acadêmicas entregam o resumo do artigo, e não só título e revista; o OpenAlex ordena por relevância. O achado conta o que foi feito, com quem e no que deu; título não é achado. Nos Achados não aparecem as perguntas das buscas (ficam em Fontes), e a Oportunidade ocupa no máximo duas linhas.
  - **Achados (revisão de 2026-12-01; antes a guia se chamava "Briefing"):** as evidências ficam **encaixadas nos pontos do briefing**. Cada grupo traz o rótulo do ponto e a frase do argumento, e os filtros são por ponto, com contagem. Um ponto sem evidência fica em âmbar, com o aviso "Nenhum estudo encontrado. O ponto segue apoiado na sua experiência" e o botão **Pesquisar mais**. Cada evidência mantém manter / destacar / descartar, Editar e o número da fonte. Entre as fontes citadas aparecem o link do criador e os comentários do grupo. O botão é **Seguir para o Roteiro**. Versão anterior, por tipo: filtros por tipo (Todos, Pontos principais, Dados, Ângulos, Controvérsias, Perguntas). Cada ponto tem estado, texto, números das fontes e três ações (manter, destacar, descartar), além de Editar. O ponto destacado fica rebaixado e em negrito. As perguntas do raio-x podem ficar **a decidir**. A coluna lateral lista as **fontes citadas**, numeradas, com veículo, ano e idioma, e tem o campo **"Aprofundar um ponto"**, que também passa pela triagem. O botão é **Seguir para o Roteiro**, que leva a "Antes de escrever".

### 4.6 Briefing e opinião
- **P0** Briefing estruturado: pontos principais, dados, ângulos, controvérsias e perguntas
- **P0** Marcar cada ponto como manter, descartar ou destacar
- **P0** Caixa de opinião **opcional**:
  - **Preenchida:** o roteiro é escrito a partir da visão do criador, em primeira pessoa e com posição clara
  - **Vazia:** narração neutra, no estilo documentário (long-form) ou informativo (short)
- **P0** **Perguntas ao criador (2026-12-28), opcionais:** "Sugerir perguntas", em "Sua visão". Só roda quando o criador clica. Dois agentes acham o que falta no vídeo e perguntam a partir daí, um pelo **lado da ideia** (o que ela supõe, de onde vem, para quem não vale, quem discorda, aonde leva), que é o principal, e outro pelo lado da vida dele; um terceiro imagina a resposta provável de cada pergunta e corta as que não mudariam o roteiro. **Sem número fixo:** a quantidade depende do tema e do tamanho do briefing, e pode ser nenhuma. Nada trava sem resposta. Cada pergunta pode ser dispensada, com **Desfazer** no mesmo lugar por 6 segundos, com uma barra fina que encolhe mostrando o tempo, e depois a linha some; as respondidas ficam quando ele troca as outras. As perguntas partem da opinião e das experiências já escritas e vão ao que falta. Se elas já existem e ele **confirma** uma opinião, experiência ou nota, as sem resposta disputam lugar com novas: ficam só as melhores, e as que o agente tirar voltam com um Desfazer. As perguntas soam como conversa: um script (`questionMolds`) acusa começo repetido, "uma vez em que" e segunda pergunta emendada, e a IA reescreve. **Confirmar** é uma seta discreta dentro do campo (Ctrl+Enter), que acende quando há texto novo; o texto é guardado mesmo sem ela. Confirmado, o campo encolhe para uma ou duas linhas, e o clique abre de novo. Visão já usada (unida ao briefing, ou com o projeto na pesquisa) vira um resumo ("Opinião e 7 respostas") com **Ver e editar**. **Ao mandar a visão (unir ou seguir para a Pesquisa), as perguntas sem resposta saem de vez e não voltam a ser feitas**; só aparecem outras se ele pedir. A resposta chega à união da visão, à pesquisa e ao roteiro **separada das experiências**, como opinião dele, salvo o que ela conta que aconteceu com ele (2026-12-28; antes entrava como "relato"); pergunta sem resposta não chega à IA.

### 4.7 Escrita com forma própria
- **Texto pronto para a voz (2026-12-28):** o roteiro nunca sai com lacuna ou marcador ("[VERIFICAR: …]"); um script cobra o reparo e, em último caso, tira a frase. Dado, hábito ou caso pessoal que o criador não contou não entra, nem como sugestão do briefing: a demonstração é feita com quem assiste ou com uma pessoa hipotética.
- **Nenhuma ressalva no meio do texto (regra do usuário, 2026-12-28: "tem que ser escrito como se um humano falasse"):** o texto nunca para para explicar o que o estudo não diz ou não prova, de quem é a conclusão ou que limite ela tem. O rigor fica na escolha da frase: quem foi estudado e o verbo exato entram dentro dela, e conclusão do criador sai como opinião. Um script (`footnotes`) acusa as fórmulas conhecidas e cobra o reparo.
- **A abertura soa como começo (2026-12-28):** passa no "Teste do ouvido" (dá para entender só com o título, a pessoa se vê ali, ninguém pergunta "quem?"); estudo é prova e vem depois. O revisor-espectador diz em que parágrafo se reconheceu, e passar de ~50 s sem isso vira pedido de reparo. "So…", "And…", "Então…" no início saem por script. Sem jeito fixo de abrir.
- **Barra de progresso da escrita (2026-12-28):** uma barra só, que enche do começo ao fim, com a etapa atual embaixo do título, sem contador. O ritmo vem dos tempos do último roteiro do mesmo tipo e modo; se uma etapa atrasa, a barra desacelera e só passa adiante quando a etapa termina.
- **Decisão (2026-12-22, terceira rodada):** o critério é tudo o que ajuda a construir o roteiro, e não só o que o usuário citou. Entram sempre (Long-form e Guia): construção (premissa, ideia controladora, cena, ritmo, gênero), personagem (protagonista real ou o espectador, força contrária, elenco, conflito, arco) e loops (quem sabe o quê e quando; abrir, segurar e fechar; livro de loops no plano, conferido pelo espectador). Técnicas de autor de cinema e literatura (Tchekhov, Ozu, Kurosawa, Miyazaki, Wilder/Lubitsch, Tolstói, Kafka, Borges) e estilos: o plano vê todos e escolhe no máximo um estilo e duas técnicas; só os escolhidos chegam à escrita, para não misturar vozes. Tudo adaptado à não ficção. **Real e hipotético (decisão do usuário, 2026-12-22):** cena, fala e persona hipotéticas podem ser criadas de propósito quando servem ao roteiro ("imagine que você é um astronauta…", alguém com um problema comum do dia a dia, experimento mental), desde que se mostrem como hipótese; nunca autoridade, estudo, número, citação, caso ou experiência do criador inventados apresentados como reais para sustentar algo sério.
- **Decisão (2026-12-22):** as skills são do agente. O roteirista decide como contar (revisto em 2026-12-23: sem framework nem propósito, ver "Forma própria" abaixo). Toda skill vem de fonte lida (repositórios em `FONTES.md`), nunca escrita do nada. Base: roteiro-youtube (motores, escada, abertura, espectador leigo, checador, medidor), youtube-agent-skill (21 fórmulas de hook, Shorts), humanizer, stop-slop e humanizar-ptbr (anti-IA). A escrita roda em equipe: plano (forma própria + contrato + mapa de blocos + 5 hooks → 2) → rascunho → espectador, checador (contra a pesquisa) e medidor por script em paralelo → até 2 reparos → revisor anti-IA do idioma em modo detectar. Núcleo independente de idioma + um arquivo anti-IA por idioma (pt-BR, en; outros usam só os padrões comuns). Arquivos em `src/features/script/skills/`.
- **Forma própria, sem framework (decisão do usuário, 2026-12-23):** "é necessário que cada roteiro tenha suas peculiaridades"; escrever tudo em framework é linha de produção, e o YouTube reconhece canais assim. Saiu da tela "Antes de escrever" o cartão **Propósito e framework**, e o agente deixou de escolher um motor ou uma fórmula de hook numa lista:
  - **P0** O plano imagina três jeitos bem diferentes de contar, cada um partindo de algo específico do material, e fica com o que mais ajuda a entender e mais se afasta dos **últimos 5 roteiros** (seções, abertura, final e forma gravados em `script.doc.shape`).
  - **P0** Um algoritmo (`script/variety.ts`, sem IA) compara o rascunho com esses roteiros e manda reescrever frases de 5 palavras ou mais e nomes de seção repetidos.
  - As estruturas, os hooks e as técnicas das skills continuam como **repertório** para o agente pensar, nunca como molde. Blocos variam de tamanho, ritmo e desenho.
  - Não muda: a voz do canal, a clareza, os fatos com fonte e a promessa do título.
  - **P0** **Promessa do título (2026-12-28):** uma parte concreta chega cedo, sem lugar nem jeito marcados ("um humano falando não seguiria uma linha exata"). O plano decide como, foge do que usou nos últimos roteiros, e o texto nunca anuncia. O espectador diz onde recebeu a primeira parte; passando de 35% do texto, o medidor pede reparo. É um alarme, e não uma meta.
  - **P0** **Desenho dos blocos (2026-12-28):** o plano diz o que acontece dentro de cada bloco, conforme o que ele tem para contar, e o espectador aponta quando todos fazem o mesmo caminho. Gancho no fim de todo bloco deixou de ser regra.
  - **P0** **Fatos depois da fala (2026-12-28):** a conferência só chama a IA quando um parágrafo que mudou traz número, estudo ou fonte. Ela olha se o fato foi mantido e se continua ligado ao que o roteiro conta ali. Sem correção que sirva, volta o parágrafo já conferido.
- **P0** **Modos de escrita** (decisão de 2026-12-01, enxugada em 2026-12-06), escolhidos no **Briefing**. São independentes do framework: o framework define a estrutura, e o modo define **como o texto soa**. O usuário quer poucos modos ("faça como for mais conciso"). Por isso, são **dois**:
  - **Documental:** texto limpo, em tom de documentário. Absorve o antigo "Formal" e é o que sai quando não há opinião.
  - **Falado:** escrito como um humano fala, com pausas, hesitações, travadas, repetições, autocorreções e frases incompletas. O criador usa voz de IA para ler o roteiro e quer o resultado o mais humano possível, porque ninguém fala tudo certinho, como um robô. Quem fala é o criador, em **primeira pessoa**. Desde 2026-12-24, uma etapa final própria passa o texto para a fala (sem quantidades: ver "O acaso da fala"), depois de todos os revisores; experiência e gosto pessoal só entram se estiverem no briefing.
  - Um modo "falado para a própria voz" foi sugerido e ficou de fora, para manter a lista curta.
  - **Skills de escrita:** o usuário manda quando o resto estiver no jeito, depois de garimpar as que valem a pena.

### 4.8 Agentes
Toda a criação acontece **em etapas**, e o usuário avança de uma para a outra.
- **Em conjunto (automático):** na etapa de **escrita do roteiro**, o roteirista e os revisores de roteiro, de história/assunto, de hooks e anti-IA trabalham juntos, com idas e voltas, até o roteiro estar bem montado. Só então o roteiro é entregue ao usuário.
- **Sob demanda:** depois de entregue, o usuário pede revisões quando quiser, chamando um agente específico para o roteiro todo ou para um trecho.

Os agentes são:

| Agente | Papel |
|---|---|
| **Agente de perfil** | Lê o perfil ativo (nicho, rede, formato, gostos, público) e entrega o contexto certo aos outros agentes. Não preenche nem altera o perfil |
| **Estrategista de assunto** | Gera as buscas, classifica outliers (âncora, aposta, tensão, movimento), traduz inspirações e lapida ideias |
| **Analista de comentários** | Faz o raio-x de comentários |
| **Triagem** | Decide se é preciso pesquisar, com que profundidade e em quais fontes. É a única porta de entrada para as APIs de pesquisa |
| **Pesquisador** | Escolhe as fontes por propósito, busca, lê e sintetiza a pesquisa e monta o briefing |
| **Roteirista** | Cria a forma do vídeo e escreve o roteiro com o perfil do canal, o briefing e a opinião |
| **Revisor de roteiro** | Confere a coerência geral, o modo, a duração e se segue o briefing (pontos descartados não aparecem) |
| **Revisor de história/assunto** | Confere a construção da narrativa ou do argumento: arco, ritmo e progressão |
| **Revisor de hooks** | Avalia o hook inicial e os re-hooks de retenção, e propõe alternativas |
| **Revisor anti-IA** | Detecta traços de texto de IA e os **reescreve mantendo a voz do canal** |
| **Designer de apresentação** | Transforma os tópicos do modo Guia numa apresentação ou mapa mental: estrutura, layout, estilo visual e ordem de revelação. Ajusta partes sob comentário |
| **Checador de fatos** (P1) | Confere as afirmações do roteiro contra as fontes da pesquisa |

- **P0** O usuário vê o progresso de cada agente: o que fez, o que mudou e por quê
- **P0** O usuário pode rodar um revisor isoladamente, no roteiro todo ou num trecho
- **P1** Escolher qual provedor e modelo cada agente usa

### 4.9 Anti-traços de IA
- **P0** Lista de padrões **editável**, por exemplo:
  - "Não é sobre X, é sobre Y"
  - Listas de três itens usadas como tique
  - Aberturas genéricas ("No mundo de hoje…", "Você já se perguntou…?")
  - Travessões em excesso, conclusões moralistas e excesso de "incrível" ou "fascinante"
  - Frases de efeito vazias e simetria artificial
- **P0** As listas de padrões são **por idioma**, porque cada idioma tem os próprios vícios
- **P0** O revisor anti-IA usa essa lista e substitui os trechos mantendo a voz do canal
- **P1** Destacar no editor os trechos suspeitos antes de reescrever

### 4.10 Editor de roteiro
- **P0** Editor de texto rico, dividido em seções
- **P0** Selecionar um trecho e escolher uma ação: reescrever, encurtar, expandir, deixar mais casual ou mais sério, ou rodar um revisor
- **P0** **Comentário em trecho:** o criador seleciona uma frase ou parágrafo, escreve o que pensa sobre ela, e a IA reescreve o trecho seguindo o comentário. Funciona como a caixa de opinião, só que depois do texto pronto.
- **P0** Ver a sugestão da IA como **diff** e aceitar ou rejeitar
- **P0** Edição manual livre
- **P0** Desfazer e refazer
- **P0** Modo de tradução lado a lado (ver §4.2)
- **P0** **"Escrever de novo" (2026-12-28):** o clique abre uma confirmação ali mesmo, num cartão flutuante (Cancelar · Confirmar; Esc e clique fora fecham), e confirmar já começa, com a duração atual (passar por "Antes de escrever" era redundante); para mudar a duração, clica-se nela no topo do editor. Gera outro roteiro com o mesmo briefing e a mesma pesquisa, contado de outro jeito. O atual fica guardado: a barra "Ver a anterior / Usar a nova" alterna entre os dois, ambos editáveis, até o criador escolher. Cancelar ou falhar não perde o atual. Difere de "Comentar" (ajusta este roteiro), "Outra versão" (um trecho) e "Fala mais humana" (só o jeito de dizer).
- **P0** **Refazer é outro roteiro (2026-12-29):** "Escrever de novo" troca o ângulo, a perspectiva, o hook, os exemplos, a ordem e o fim. Ficam a opinião, a vivência e a mensagem do criador e os estudos; da versão anterior, só uma coisa ou outra, se for o melhor que havia. O que cada versão usou fica gravado, para a seguinte não voltar a ela.
- **P1** Histórico de versões do roteiro
- **P1** Marcações sem ação, para revisar depois
- **P0** **Duração em dois modos** (decisão de 2026-11-30), escolhidos **depois da pesquisa**, na tela **"Antes de escrever"**, que abre a etapa Roteiro (junto com um resumo do que o roteirista vai usar). Só ali já se sabe quanto material existe:
  - **Livre:** a IA vai até onde o assunto se sustenta com coerência, sem alvo.
  - **Com tempo:** o criador define um alvo aproximado (atalhos de 1, 3, 8, 12 e 20 min, ou outro valor), e a IA resume ou amplia conforme a necessidade. Não precisa ser exato.
  - **O agente intervém** quando o alvo não combina com o material. Ex.: pesquisa profunda e 6 pontos mantidos no briefing com alvo de 3 min geram o aviso "3 min é pouco para este material", com o mínimo coerente estimado e as opções **usar ~9 min**, **manter 3 min só com os pontos destacados** ou **transformar em Short**. O mesmo vale no sentido contrário (alvo longo demais para pouco material).
  - O editor mostra só um indicador (alvo e duração estimada). Se ficar longe do alvo, o revisor de roteiro aponta onde cortar ou expandir.
  - No Short, o alvo é em segundos e respeita o limite da rede.
- **P0** **Tudo o que a IA gera é editável à mão** (pedido do usuário, 2026-11-30): títulos (ficha da ideia, banco de ideias, ideias geradas na dobra), âncora, aposta, tensão, briefing e roteiro. Onde houver um título, há a ação **Editar** ao lado de "Ver alternativas".
- **P0** **Hook curto:** por padrão, o hook tem **no máximo ~10 segundos**. Hooks mais longos só se justificam quando são uma cena com carga alta de emoção (dopamina, tensão), e o revisor de hooks avisa quando o hook passa disso sem esse motivo.
- **Layout (proposta de 2026-11-30, em validação visual, frame `Projeto / Editor de roteiro — claro`):**
  - **Painel:** bloco do projeto, **Seções** com o tempo de início de cada uma (clicar leva até ela e acende a seção por um instante, com uma cor suave que some: assim dá para ver qual é mesmo no fim do texto, onde não há mais o que rolar; 2026-12-29) e **Pendências dos revisores** (trechos com vício de IA e seus comentários; cada linha só aparece quando há o que ver, desde 2026-12-29), além de "Rodar um revisor…".
  - **Topo:** guias **Roteiro · Fontes** (a guia "Alterações dos agentes" saiu em 2026-12-01: o criador não precisa ver o que os agentes fazem; as pendências dos revisores continuam na margem; sem comentário nem pendência, a margem some e o texto fica centrado, desde 2026-12-24. O texto traz só a fala, sem indicação de tela ou edição, e o botão **Copiar** leva a narração sem títulos nem fontes) (a guia **Tradução PT-BR** só aparece quando o idioma do perfil não é português), contagem de palavras e tempo falado estimado, desfazer/refazer e "Seguir para Exportar".
  - **Documento** rebaixado, com largura de leitura confortável e seções numeradas com o tempo. Ao selecionar um trecho, aparece uma barra flutuante (sem empurrar o texto): **Comentar · Reescrever · Encurtar · Expandir · Revisor**. O menu Tom saiu em 2026-12-29, sem uso real: mudança de tom se pede em Comentar, com as próprias palavras. Revisor abre um menu na abertura (vícios de IA, força do hook), e nas outras seções é o botão direto Anti-IA (ritmo e clareza saíram em 2026-12-29: a escrita já cuida dos dois); "Reescrevendo…" e as falhas aparecem no próprio parágrafo. **Comentar** (2026-12-24) abre uma caixa flutuante logo abaixo do parágrafo, com o trecho marcado aceso no texto, Cancelar e Enviar (Enter envia, Shift+Enter quebra a linha, Esc cancela; clicar fora não envia). **Vários parágrafos (2026-12-29):** arrastar de um parágrafo a outro marca os parágrafos inteiros, e clicar no nome da seção, no texto, marca a seção toda. A mesma barra vale para tudo o que foi marcado, com um pedido só: a IA lê a parte como um bloco. Esc desmarca; Ctrl+C copia. O resultado volta como **um bloco só**: o texto novo corrido, "Ver como era" para alternar com o antigo, e uma decisão para tudo (Aceitar · Outra versão · Rejeitar); o que mudou fora da parte aparece à parte, como ajuste. Minimizar a janela não desfaz a seleção.
  - **Versão inteira (2026-12-26):** quando um pedido muda mais de 5 parágrafos ("Fala mais humana", comentário sobre o roteiro todo), o texto novo aparece limpo, para ler corrido, com uma barra no alto: "Ver a anterior" alterna as duas versões e "Usar a nova" ou "Ficar com a anterior" decide tudo de uma vez.
  - **Guia Fontes (2026-12-29):** cada fonte tem o nome e o link (Abrir no navegador · Copiar link), o que a pesquisa achou nela e os trechos do roteiro que a usam, com a seção e o tempo; clicar no trecho volta ao roteiro nele. As pesquisadas que ficaram fora do roteiro vêm no fim.
  - **Diff no próprio texto:** o trecho antigo aparece apagado com "−", o novo em verde com "+", e os botões Aceitar / Rejeitar, com a origem ("Reescrito a partir do seu comentário"). **O resto acompanha (2026-12-24):** a IA lê o roteiro inteiro, e cada parágrafo que dependia do trecho antigo vira um diff ligado a ele ("3 ajustes no resto do texto"). Aceitar vale para um; "Aceitar tudo", para todos; Rejeitar no principal desfaz os ajustes. **Outra versão** descarta a atual e escreve de outro jeito, sem voltar às recusadas. **Comentar** (no topo) vale para o roteiro todo. O roteiro nunca cita comentários de espectadores nem supõe histórico do canal.
  - **Margem direita:** seus comentários já enviados (com o trecho, a resposta do agente e × para remover) e as pendências dos revisores. O anti-IA marca o trecho com uma barra âmbar, nomeia o padrão encontrado e propõe a troca (Aplicar / Ignorar).
  - **Fontes** ficam só na guia Fontes, cada uma pelo nome e endereço, com os trechos que a usam. A etiqueta no fim do parágrafo saiu em 2026-12-28 (o usuário: "esses números aleatórios entre textos, o que é isso?").
  - **Hook à parte (2026-12-28; o usuário: "sempre com essas analogias estranhas"):** um agente só escreve 6 aberturas, sem ver a forma do vídeo, e um espectador às cegas escolhe; se nenhuma passa, vem outra leva. Sem encenação: nada de personagem inventado, assunto virado em conta, loja ou máquina, nem cenário arrumado. O hook escolhido não é mexido pelas revisões, salvo fato errado.

### 4.11 Apresentação / mapa mental (Guia, ou Long-form convertido)
**A apresentação é um modo com o mesmo caminho dos outros (reafirmado pelo usuário, 2026-12-30):** Descobrir (títulos) → Briefing → Pesquisa → Antes de escrever → Tópicos → **Gerar apresentação**. **A escolha é na tela "Antes de escrever"**, indicada pelo usuário ("essa é a tela"): a barra "O que criar" oferece Roteiro ou Apresentação; com Apresentação, modo de escrita e duração somem, aparecem os passos seguintes e o botão vira "Seguir para os Tópicos". Em Tópicos, "Antes de escrever" volta à escolha sem perder nada. Na interface o modo se chama **Apresentação**, e "Guia em tópicos" saiu. Ela não se escolhe na Ficha nem na Pesquisa, nunca nasce em Projetos e não pula etapa: "primeiro tem que fazer o mesmo caminho dos outros modos, pesquisar títulos, fazer o briefing etc". Cada tópico vira um capítulo.

**Um Long-form também pode virar apresentação:** com o roteiro pronto, Exportar › "Gerar apresentação". Cada seção vira um capítulo, e o roteiro não muda.

Short não gera apresentação. Ela pertence ao projeto: abre pelo mesmo botão e é excluída junto com ele. Se os tópicos ou o roteiro mudarem depois, a apresentação avisa e pergunta: "Montar de novo" ou "Manter esta".

**Como o designer trabalha (2026-12-30):** a IA escolhe o conteúdo dos cartões, a ordem e o desenho de cada capítulo; a posição é calculada por script com o tamanho real dos cartões. Ela propõe várias direções de cor e letra e o **app sorteia uma**, longe das dos últimos 5 vídeos, porque sozinha a IA repetia o mesmo verde com amarelo. Os rótulos dos cartões saem no idioma do conteúdo, e a fonte aparece pelo nome, nunca como "fonte 2". Cartão com valor que não está no material (título, capítulos ou itens, em algarismo ou por extenso) é tirado por script, sem aviso: a conferência é do app, não do criador (2026-12-30). As cenas são desenhos montados a partir de dados conferidos, com passos que vão e voltam pelas setas.

**Ficou de fora por enquanto:** controle "Movimento" do fundo (ainda não fazia nada) e os itens P1 (notas em segunda janela, exportar HTML).

**Fluxo**
1. **Pesquisa e pontos principais:** depois da triagem, o agente pesquisa e entrega os pontos principais em **tópicos** hierárquicos (capítulos, tópicos e subtópicos, com dados e fontes).
2. **Iteração nos tópicos (P0):** o criador edita, reordena, aprofunda, corta e comenta os tópicos, e pode pedir mais pesquisa sobre um deles. É o mesmo ciclo de "comentar e a IA ajusta" do editor de roteiro.

**Tela de Tópicos (desenho de 2026-12-01, em validação).** No fluxo encadeado, o tipo Guia tem as mesmas etapas Briefing e Pesquisa. No lugar de Roteiro entra a etapa **Tópicos**. A apresentação faz parte dela e abre por cima do app, na mesma janela. Trilho: Briefing → Pesquisa → Tópicos.
- **Painel:** lista de tópicos (5, com 14 itens).
- **Topo:** guias Tópicos · Fontes e o botão **Gerar apresentação**. A contagem só aparece com o painel recolhido. A guia Fontes traz nome, link, achado e os tópicos que usam cada fonte.
- **Centro:** os tópicos numerados, cada um com alça para arrastar. Os itens são **lembretes, não falas prontas** e trazem marcadores por origem: dado dos achados (verde, com etiqueta da fonte), sua experiência do briefing (ícone de pessoa) ou ponto livre. O tópico selecionado mostra as ações Aprofundar · Pesquisar mais · Comentar · Apagar (lixeira; era "Cortar" até 2026-12-30). No fim fica "Adicionar tópico".
- **Coluna do tópico (2026-12-30):** acompanha o tópico selecionado. Traz os comentários (com a proposta do agente, Aplicar / Ignorar; aplicado, o comentário some; caixa vazia some ao mudar de tópico, com texto ela fica) e as **fontes do tópico** com link. Não há lista de achados sem uso (reprovada em 2026-12-30). Sem legenda de marcadores.
- **Comentar no topo (2026-12-30, pedido do usuário):** um comentário sobre todos os tópicos. A IA propõe mudar, criar, apagar ou reordenar só o que o pedido exige; Aplicar troca tudo de uma vez, e um Desfazer volta.
- **Apagar (2026-12-30, pedido do usuário):** a lixeira abre uma caixa de confirmação sob ela (Cancelar · Apagar). Depois, no lugar do tópico, fica uma linha com Desfazer e a barra de tempo do Briefing. Vale para o app: nenhuma lixeira apaga no primeiro clique.
- **Em branco sai sozinho (2026-12-30, pedido do usuário):** item sem texto, ou tópico sem título e sem itens, some ao sair do campo e nunca é gravado. O Enter abre quantas linhas em branco a pessoa quiser; elas só saem quando a caixa perde o foco.
- **Reordenar:** arrastar pela alça, com uma linha verde onde o tópico vai cair; Esc desiste.
- **O que é um bom tópico (2026-12-30, usuário: "nada de ficar citando 500 estudos, sempre manter equilíbrio", "aqui não é um roteiro exatamente"):** pista curta que puxa a memória, nunca frase pronta nem resumo. A conversa é a espinha, e um achado só entra quando muda alguma coisa; o resto não aparece. Nada de comentário de outro vídeo, estatística de artigo, ressalva, recado ao criador ou espaço para ele preencher. Item "voce" só com algo que ele contou no briefing. Cada tópico tem um caminho próprio, sem etiqueta em série.
- **Como são montados:** rascunho → conferência por script → revisor, que lista os defeitos e corrige só eles. Skills próprias, porque as de prosa do Roteiro não servem a lembrete.
- **Montar de novo:** outros tópicos, por outro ângulo, com confirmação; Desfazer traz os anteriores enquanto a tela está aberta.
- **Pesquisar mais** busca sobre o tópico sem sair da tela; a IA encaixa no próprio tópico o achado que o melhora (dá para desfazer), e só esse entra na pesquisa do projeto. Se nada serve, o tópico diz isso e nada é guardado.
3. **Apresentação / mapa mental (P0):** a partir dos tópicos finais, gera-se uma apresentação visual que o criador conduz na tela enquanto narra e grava o vídeo.

**Duas formas de criar (P0)**
- **Do zero, à mão:** um editor de canvas livre em que o criador monta tudo sozinho: blocos, conectores, textos, formas, imagens, cores, fontes e fundo, posicionados onde quiser.
- **Com o agente de apresentação:** um agente especializado em design monta a apresentação a partir dos tópicos, escolhendo a estrutura, o layout, o estilo visual e a ordem de revelação. Depois o criador ajusta à mão ou pede alterações por comentário ("deixa este bloco mais dramático", "muda o tema para algo mais sóbrio").
- As duas formas podem se misturar: o agente gera, o criador edita, e o agente refaz só uma parte.

**A apresentação faz parte dos Tópicos e ocupa a janela do Libretto (2026-12-30; o usuário: "o modo de apresentação tá numa tab separada, isso não era pra acontecer").** Isto substitui a janela independente de 2026-12-01. Ela **não é uma etapa do trilho**: o trilho do Guia é Briefing → Pesquisa → Tópicos. Em Tópicos, **Gerar apresentação** cobre o app inteiro, sem trilho nem painel, porque o criador grava a tela; Apresentar põe em tela cheia. Voltar mostra os Tópicos como estavam. Voltar durante a montagem não a interrompe: ela segue, e o botão vira "Abrir apresentação". Cancelar volta aos Tópicos. **Não há "Montar à mão"** (usuário, 2026-12-30: "se eu já cheguei até ali com os tópicos, não tem por que ter essa opção"); os cartões continuam editáveis depois de prontos.

**Janela de apresentação (desenho de 2026-12-01, em validação):**
- **Janela:** só uma barra de título fina. O resto é canvas escuro e infinito, com os quadros 16:9 de cada capítulo (os **capítulos vêm dos tópicos**).
- **Elementos:** cada um tem um selo numerado da sua **etapa de revelação**. As **anotações** ficam fora do quadro, porque só o criador vê.
- **Barra de ferramentas flutuante (topo):** ← Tópicos · selecionar, texto, forma, cartão, conector, desenho à mão, mídia, anotação · **Designer** (abre a conversa com o designer como painel flutuante) · **Estilo** (cores e fontes desta apresentação) · **Apresentar**.
- **Navegação flutuante (base):** capítulo anterior / próximo ("Cap. 3 de 5 · …") e as etapas do capítulo (Título › Número › Citação › História, +).
- **Modo Apresentar:** tela cheia, sem nenhuma barra.
- Não há painéis fixos. Designer e Estilo só aparecem quando são abertos.
- A versão anterior, com o trilho, o painel de capítulos e a lateral fixa do designer, foi substituída.

**Iteração visual (2026-12-01, a partir de referências do usuário: FigJam, Miro, editores de fluxo com nós e objetos de design industrial).** Os conceitos aproveitados, sem copiar visual:
- **Mapa de nós em vez de slides.** Cada capítulo é um nó central ligado por **conectores curvos com pontos nas pontas** aos nós de conteúdo: dado, comentário do público, sua história. Os capítulos vizinhos aparecem esmaecidos, ligados ao atual.
- **Material.** Grafite com **grade de pontos perfurada** e cartões claros e táteis (cabeçalho com ícone + título + "…", linhas internas rebaixadas).
- **Cor.** **Um único acento laranja**, usado no caminho ativo, nos selos das etapas e no número em destaque.
- ~~Quadro da gravação 16:9~~: removido em 2026-12-01, porque a tela inteira é gravada. A câmera percorre os nós a cada etapa.
- **Anotações e ferramentas.** As anotações aparecem como bilhetes fora do quadro, e a barra de ferramentas fica **vertical, flutuando à esquerda**.
- **Barras flutuantes restantes.** ← Tópicos no canto superior esquerdo. Designer · Estilo · **Apresentar** no superior direito. Navegação de capítulos e etapas embaixo, e zoom.
- **Ainda vale:** nada de quadro branco padrão. O exemplo é só um estilo possível; cada apresentação pode ter identidade própria.

**Barras da janela seguem o tema do app (decisão de 2026-12-06).** A janela de apresentação é a interface padrão que abre, então as barras (topo, ferramentas, zoom e minimapa) usam o tema claro/escuro do Libretto e a linguagem neumórfica (§4.14). Só o conteúdo do canvas tem o estilo de cada vídeo. Venceu a **variação C · trilho escuro**, nos dois temas:
- **Topo** em `bg`, contínuo (60 px): voltar com sulco + título · **pílula de capítulos** (‹ · nome · › · 1 2 3…, um número por **capítulo**, o atual apertado e aceso; com muitos, só os vizinhos do atual, e a lista inteira abre no nome. Nunca um número por cartão: o usuário reprovou em 2026-12-30, porque com 100 cartões não caberia) · desfazer/refazer, Biblioteca, Fundo, Estilo e Designer com sulco · **Apresentar** como botão primário · controles da janela.
- **Ferramentas** numa coluna à esquerda, no **trilho escuro `rail`**, igual à navegação do app, com a ferramenta ativa afundada.
- **Canvas embutido** e rebaixado (raio 18), como a área principal das outras telas.
- **Zoom** em pílula pequena e **minimapa** em card com relevo; a vista atual aparece em `evidence`, sem o laranja do conteúdo.

**Personalização das barras (aprovada em 2026-12-06).** O tema do app é o padrão, mas as barras podem **acompanhar o conteúdo**: a mesma estrutura da C, com o fundo, as superfícies e o acento do estilo do vídeo (no exemplo, grafite e laranja; a etapa atual, a ferramenta ativa, o minimapa e "Apresentar" passam para o acento).
- **Ajustes › Aparência › Barras da apresentação:** Tema do app (padrão) · Acompanhar o conteúdo. Vale para todas as apresentações. Fica num cartão "Apresentação", abaixo de Leitura, desenhado nas telas de Aparência clara e escura.
- **Apresentação › Estilo › Barras nesta apresentação:** Tema do app · Do conteúdo. Muda só aquela apresentação; enquanto nada for escolhido ali, vale o de Ajustes › Aparência, já marcado. "Dos Ajustes" saiu (usuário, 2026-12-31): repetia uma das outras duas.
- Ao acompanhar o conteúdo, as barras mudam junto quando um capítulo tem estilo próprio.
- **Proteção de contraste:** se as cores do conteúdo deixarem ícones ou textos ilegíveis, as barras voltam ao tema do app, e o painel Estilo avisa.

**Variações desenhadas (2026-12-01, em validação),** para mostrar os tipos de nó em situações diferentes:
- **Capítulo com imagens (cap. 1):**
  - foto com legenda e recorte;
  - foto pequena inclinada, estilo polaroide;
  - cartão que imita uma notificação de celular;
  - cartão escuro de "frase do capítulo";
  - anotação do tipo "mostrar a foto em silêncio por 2 s".
- **Capítulo com vídeo (cap. 4):**
  - player com play, linha do tempo com o trecho cortado marcado e opções (Corte 0:12–0:24 · Sem som na gravação · Em loop);
  - cartão de comparação por país (França 2017 ✓, Portugal 2021 ✓, Brasil em tramitação, em âmbar);
  - número grande;
  - cartão de link (o link do criador).
- **Formatos de card (cap. 2):**
  - tipografia solta, sem cartão;
  - Antes × depois em duas colunas, com o "depois" invertido em escuro;
  - anel de dado (+48,5 min por dia);
  - linha do tempo de uma noite, com o marco das 23h07 em destaque;
  - checklist.
- **Modo Apresentar (gravação):**
  - sem nenhuma interface: a câmera dá zoom no nó da etapa atual, e o resto fica fora de foco;
  - o conector ativo fica em laranja;
  - um **cursor do apresentador** em anel laranja;
  - uma dica discreta que some em 3 s ("Esc sai · ← → etapas · 2/4").

**Visual maleável, nunca estático (decisão de 2026-12-01).** Cada vídeo sai com um visual próprio, para os vídeos não ficarem todos iguais e para evitar problemas com o YouTube (conteúdo repetitivo).
- O designer varia cores, fontes, formato dos cartões e layout dos capítulos.
- O painel **Estilo da apresentação** (o usuário, 2026-12-31: na tela o termo é "apresentação"; o vídeo só é gravado depois) mostra as variações geradas e marca as já usadas ("usado nos últimos 3"). Tem o botão **Gerar outra variação**. As chaves "Não repetir", "Variar o layout" e "Variar fontes" saíram (usuário, 2026-12-31: "não sei se faz muito sentido ter essas opções aqui"): variar é o comportamento de sempre, e não uma opção.
- O app guarda o histórico de estilos por perfil.
- **Temas salvos (decisão de 2026-12-01):** qualquer estilo usado numa apresentação pode ser **salvo como tema**, com cores, fontes, cartões, fundo e animações, para usar depois em outros vídeos. No painel Estilo ficam a seção **Meus temas salvos** e o botão **Salvar este estilo como tema**. Usar um tema salvo é uma escolha consciente do criador: a regra "não repetir os últimos 5" vira só um aviso, não um bloqueio.

**Biblioteca de ícones, templates e mockups (P0).** Fica num painel que abre pela barra de ferramentas.
- **Ícones:** ícones em círculo, no estilo das marcas e dos apps das referências.
- **Templates:** fluxo com seções, linha do tempo, antes × depois, comparação, mapa de nós, número gigante, mockups de tela. Basta arrastar para o canvas.
- **Mockups:** janela de navegador ou app com os três pontos, celular, checkout.
- O template "fluxo com seções" agrupa os nós em áreas tracejadas com rótulo e valor ("Seção · A mensagem · 23h07"), ligadas por conectores tracejados.

**Cenas animadas interativas e controladas (P0).** O criador pede ao designer uma animação ligada a uma fala. Exemplo: em "porta de entrada", uma porta que se abre e a câmera atravessa.
- **A cena é dividida em passos:** Fechada › Maçaneta gira › Porta abre › Atravessa. **→ avança um passo e ← volta um passo.** Nada roda sozinho.
- **Ajustes:** duração por passo, suavização, o que acontece no fim (ex.: entra no próximo capítulo) e a fala a que a cena está ligada.
- **Conversa com o designer:** ele explica o que fez e tem as ações Manter / Refazer / Desfazer. Também sugere outras cenas para a mesma apresentação (celular vibrando, relógio girando até 23h07…).
- As cenas são geradas pelo agente designer, que pode usar skills de animação.
- **Como funciona no app (2026-12-31):** o pedido é feito no painel Designer. Ele decide se é caso de cena e passa a encomenda a um especialista (`skills/cena.md`, tirada das skills do HyperFrames), que desenha o cenário em camadas, com degradê, grupos, perspectiva, mudança de forma e câmera que se aproxima e atravessa. Um script confere a cena (texto cortado, passo em que nada muda, forma que nunca aparece) e, havendo defeito, o especialista corrige uma vez. Leva de meio a dois minutos.
- **Ida e volta:** a cena é um ponto no tempo que → e ← levam para a frente e para trás; a volta refaz o mesmo caminho. Tecla apertada no meio de um passo acelera o que falta, sem salto.
- **No cartão da cena:** "passo 2 de 5" com ← e →, miniatura e nome de cada passo (editáveis), textos da cena editáveis e "Depois da cena, mostrar": Palavra, Imagem, Vídeo ou Próximo cartão. A revelação conta como um passo a mais.
- **Na barra do cartão:** duração e movimento do passo atual (Suave, Chega devagar, Acelera, Com mola, Constante), "Usar em todos" e a fala a que a cena está ligada. No modo Apresentar a cena ocupa quase a tela toda, sem moldura de cartão.
- **Mudar uma cena pronta:** com o cartão selecionado, o pedido ao Designer mexe só no que foi pedido. A IA devolve só as mudanças, e o app as aplica: o resto da cena fica igual.
- **Marcar o que mudar (2026-12-31, pedido do usuário: "circular o que eu quero que mude, selecionar partes"):** botão na barra do cartão da cena. No palco, clicar marca o objeto (clicar de novo desce para a peça; mais um clique desmarca) e arrastar circula à mão; o que está escondido atrás de outra coisa não entra. Uma caixa ao lado do cartão lista as partes marcadas e recebe o pedido, que vai direto ao especialista com a marca desenhada por cima do quadro. "Tentar outra" repete a mesma marca. As partes têm nome em português nas cenas novas.
- **O especialista vê o que desenhou:** depois de desenhar, ele recebe os quadros da cena em imagem (cada passo e o caminho até ele), procura defeitos e conserta. Vale para o Claude e o OpenRouter; o Antigravity CLI só recebe texto e fica com a conferência por script.
- **Skill de animação (`skills/animacao.md`):** os doze princípios da Disney aplicados às cenas por passos, e um diagnóstico do que se vê → causa → conserto. Fontes em `skills/FONTES.md`.
- **Revelação de palavra:** nasce por cima do último quadro da cena, que se aproxima e sai de foco, em vez de um cartão liso. Número no começo da frase vem grande, com a unidade ("4 hours / of scroll"). Frase pedida como parte da animação é desenhada dentro da cena.
- **Painel Designer:** a caixa do pedido cresce com o texto (Enter envia, Shift+Enter quebra a linha). Durante a espera, uma barra só mostra a parte atual e quanto falta, estimado pelos pedidos anteriores. Dá para seguir editando: a cena entra no capítulo sem desfazer o que mudou nele.

**Barras organizadas (decisão de 2026-12-01, a partir de referência do usuário).** As barras flutuantes espalhadas saíram. Agora há duas barras fixas e um canto:
- **Barra de cima,** que é também a barra da janela:
  - **à esquerda:** voltar aos tópicos e o título;
  - **no centro:** navegação de capítulos ("‹ Cap. 3 de 5 · … ›") e as etapas como círculos numerados;
  - **à direita:** desfazer/refazer, botões de painel em ícone (**Biblioteca, Fundo, Estilo, Designer**; o aberto fica destacado), **Apresentar** e os controles da janela.
- **Barra lateral esquerda,** com as ferramentas: selecionar · texto solto, forma, cartão de texto, ligar ou desligar dois cartões, desenho, borracha · imagem, vídeo · lembrete (só o criador vê).
- **Revisão dos botões (2026-12-30, pedido do usuário: "veja se cada um faz o que se propõe", "procure por redundâncias também"):** cada função tem um lugar só. Ícone e Template ficam na Biblioteca, e a cena animada se pede no Designer; os três saíram da barra lateral. A Mão também saiu (o usuário: "seta e mão teoricamente fazem a mesma coisa"): arrastar o fundo com Selecionar, ou o botão do meio do mouse em qualquer lugar, já anda pela tela. "Antes × depois" e "Comparação" viraram um cartão. O "Desfazer" do Designer saiu, porque o do topo faz o mesmo, e "Refazer" ali virou "Tentar outra". Regras de comportamento:
  - criar ou editar um texto já põe o cursor nele; clicar fora grava; texto vazio some;
  - a forma sai do tamanho arrastado; o conector põe ou tira a linha entre dois cartões, clicando nos dois ou arrastando de um ao outro, e um aviso no alto explica;
  - a borracha (E) apaga só o pedaço do desenho à mão em que passa, e uma passada é um Desfazer;
  - **opções por ferramenta, quando necessário (usuário):** ao escolher a ferramenta, uma barra no alto do canvas traz o que dá para ajustar, e o último ajuste fica guardado. Texto e cartão de texto: tamanho da letra e cor. Forma: retângulo, círculo ou seta, preenchida, traço e cor. Linha: tracejada, seta na ponta, traço e cor. Caneta: traço e cor. Borracha: tamanho. Seta, imagem e lembrete não têm opções. O item selecionado mostra as mesmas opções na barra dele; vídeo tem som e repetir;
  - **painéis (Biblioteca, Fundo, Estilo, Designer) seguem o tema do app,** como as barras; o usuário reprovou o Designer branco no app escuro. Com as barras acompanhando o conteúdo, eles acompanham também;
  - **texto do cartão é conteúdo do vídeo (usuário achou a legenda "meio apagada"):** legenda da imagem, autor da fala, evento da linha do tempo e detalhe do passo usam a cor do texto, com 15 ou 16 px; o tom de apoio fica só para rótulo e fonte;
  - **cartão de imagem (usuário, "exatamente como no exemplo" do design):** texto em cima, com o ícone, imagem, texto embaixo e o ícone de recorte. Os dois textos são opcionais e somem se ficarem vazios; ao pôr a imagem, eles já abrem para escrever. Em cima é sempre o **Título** (nasce maior e em negrito) e embaixo o **Texto**, com esses nomes também na barra. O recorte tem moldura com pontos de puxar, "Imagem inteira", Cancelar (Esc) e Concluir (Enter ou clique fora), e nunca altera o arquivo. O vídeo tem os textos, sem recorte;
  - **letra e cor de qualquer cartão com texto (usuário, com a barra do EdrawMind como exemplo, 2026-12-30):** na segunda fila da barra escolhe-se Título ou Texto, cada um independente, e aí fonte, tamanho, negrito, itálico, sublinhado, riscado e cor da letra; depois a cor do cartão e "copiar o visual" para outro cartão. Imagem e vídeo têm ainda recortar (ou som e repetir) e trocar o título e o texto de lugar;
  - **cores (usuário: "as cores da referência são mais completas"):** uma paleta só para letra, cartão, forma, desenho e linha: cores do vídeo e básicas, grade de tons, usadas há pouco, conta-gotas e "Mais cores" (quadro, faixa de tom, código e R G B). O fundo do cartão tem ainda degradê e "Sem fundo". A letra do cartão se ajusta sozinha para ficar legível sobre a cor escolhida;
  - **borda (usuário):** qualquer cartão com texto, inclusive o texto solto, pode ter borda, com espessura, cor e tracejado; "Tirar" remove. Na mesma caixa ficam os cantos e a sombra do cartão, e na barra o alinhamento do texto (referência do usuário: painel do EdrawMind). O texto solto ocupa só a largura do que está escrito, e a borda fica rente a ele;
  - **formato do cartão (direção do usuário, com o EdrawMind de referência):** "Formato" troca o cartão por um de 21 contornos (retângulo e quadrado de cantos retos, pílula, oval, círculo, losango, estrela, nuvem, explosão, coração, balão…). O texto fica sempre dentro do contorno, que cresce junto; fundo, borda, tracejado e sombra seguem o formato, e as linhas terminam nele. Vale para os cartões de texto e, em "Outros formatos", para a ferramenta Forma. Comparação, linha do tempo, imagem e vídeo ficam de fora, porque precisam da largura toda. A cor da borda e a da linha são independentes (decisão do usuário, 2026-12-30);
  - **números da ordem nos cartões (usuário, 2026-12-30):** opcionais e desligados por padrão; liga e desliga no botão "Ordem dos cartões", ao lado do zoom, e a escolha fica guardada. Na gravação nunca aparecem;
  - **fundo (usuário, 2026-12-31: "faltou uma opção pra colocar e retirar o fundo de cards ou textos"):** o botão "Fundo do cartão" (ou "do texto") fica na barra do item, com as cores e, em primeiro, "sem cor" (quadradinho riscado; "prefiro algo mais visual"; igual na borda). No texto solto, sem cor de letra escolhida, a letra se ajusta ao fundo; formato em texto com fundo não ganha borda;
  - **cantos (usuário, 2026-12-31, com o "Corner" do EdrawMind):** dentro da caixinha do formato, abaixo das formas (pedido dele; antes era um botão à parte), com oito cantos desenhados, do reto ao bem redondo, e o número exato. Vale para cartões, texto com fundo ou borda, forma desenhada e formatos de quina viva (`soften` em `shapes.ts`); trocar de formato volta ao canto dele. A caixinha fica aberta depois da escolha, para ajustar os dois; em formato sem quina, os cantos ficam apagados. Item sem formato (imagem, por exemplo) tem só os cantos;
  - **borda (usuário, 2026-12-31: "mais estilos de borda e o peso de cada uma"):** nove estilos desenhados (contínua, traços, curtos, longos, pontos, traço e ponto, traço e dois pontos, longo e curto, dupla), seis espessuras desenhadas e o número exato até 40; valem para cartão, texto e formatos (`dashes` em `shapes.ts`, traço no `CardShape.tsx`);
  - **prévia ao vivo (usuário, 2026-12-31):** passar o mouse por uma cor, formato, fonte, alinhamento ou caminho de linha mostra o resultado no próprio cartão ou linha, sem gravar; sair da opção volta ao que estava. Em "Mais cores", a cor acompanha o arraste. O conta-gotas também (usuário: "falta o conta-gotas ter modo live"): é do app, com lupa, e lê uma foto da tela tirada na hora (`screen.rs`, só na memória); segurar o botão e arrastar pega cor de fora da janela; Esc ou botão direito cancela. A tela e a barra ficam paradas durante a prévia;
  - **cartão novo só com o cursor (usuário, 2026-12-31):** sem a palavra "Texto" escrita; vazio, some ao sair e não deixa passo no Desfazer;
  - **"+" no cartão marcado (usuário, 2026-12-31, a partir do EdrawMind):** o do lado cria um cartão ligado a este (do lado oposto ao da origem); o de baixo cria outro ligado à mesma origem, e só aparece quando o cartão tem uma. O novo já abre para escrever, herda o visual do cartão de texto e da linha, desce até achar vaga e entra na apresentação logo depois; a tela só anda se ele cair fora dela;
  - **selecionar vários (usuário, 2026-12-31: "senti falta de uma opção de seleção com o mouse"):** **segurar o botão direito e arrastar** marca os cartões que a área toca (Shift soma ao que já está); soltar sem arrastar abre o menu. Sem botão na barra lateral, a pedido dele. Shift + clique soma ou tira um cartão; Ctrl+A marca todos. **Sem barra do grupo** (ele achou descartável): o botão direito num dos marcados abre o menu com copiar, duplicar, frente/trás, alinhar na horizontal ou na vertical e apagar (com confirmação; o título do capítulo fica); mover, copiar, colar e apagar valem para o grupo, e um Desfazer volta tudo;
  - **botão direito (usuário, 2026-12-30: no lugar do menu do navegador):** no canvas, colar, criar ali texto, imagem, vídeo ou lembrete, enquadrar, ordem dos cartões, fundo, estilo e "Apresentar daqui"; no cartão, editar, recortar, ligar, copiar, duplicar, copiar o visual, frente/trás, designer e apagar (com confirmação); na linha, apagar; num texto em edição, recortar, copiar, colar e selecionar tudo. Ctrl+C, Ctrl+V e Ctrl+D valem para o cartão, também de um capítulo ou projeto para outro. Frente/trás não muda a ordem em que os cartões aparecem;
  - **cursor no canvas (usuário, 2026-12-30):** seta parada; mão fechada só enquanto segura para mover a tela;
  - **cor da linha (usuário, 2026-12-30):** selecionar um cartão não muda a cor das linhas dele; ela só muda nas opções da própria linha. Na gravação, a linha da etapa atual segue acesa no destaque;
  - **opções da ferramenta (usuário, 2026-12-30: "fazer como um notch de celular"):** saem da moldura, no alto do canvas, na cor dela, com cantos redondos embaixo e curva para fora nas pontas. A barra do cartão continua flutuando;
  - **linha já feita:** clicar nela abre o tipo (curva, reta ou em degraus), traço, tracejado, seta, cor e apagar;
  - **limite do canvas (usuário, como no Excalidraw):** a tela para a meia tela de distância dos cartões; sem nenhum à vista, aparece "Voltar aos cartões". O minimapa sempre mostra em que lado a vista está;
  - **Shift ao arrastar anda devagar (usuário):** no fundo, no minimapa e ao mover ou esticar um cartão;
  - **Ctrl ao mover um cartão alinha com os outros (usuário):** bordas e centros dos cartões à vista, e também espaços iguais entre vizinhos, com linhas-guia enquanto se arrasta. Sem Ctrl, o movimento é livre;
  - **Alt + arrastar duplica (usuário, 2026-12-31):** o cartão de partida fica no lugar e a cópia segue o mouse; vale para um ou vários (com as linhas entre eles) e junto com Ctrl e Shift. Apertar ou soltar o Alt no meio troca entre mover e copiar. O cartão do título não se copia;
  - **item novo só nasce ligado ao cartão que estiver marcado (usuário);** sem nenhum marcado, fica sem linha. Vale para texto, imagem, vídeo e cartão da Biblioteca;
  - escrevendo, aparece um contorno só, nunca o do cartão e o do campo juntos;
  - cartão da Biblioteca entra na disposição do capítulo, sem cair em cima de outro;
  - a barra do cartão não tem setas de ordem (o usuário não viu motivo, 2026-12-30): os cartões aparecem na ordem da bolinha, e mudar a ordem se pede ao designer;
  - clicar no minimapa leva a tela até lá; clicar fora fecha a lista de capítulos;
  - as lixeiras do cartão e do capítulo pedem confirmação; a tecla Del apaga direto, e dá para desfazer.
- **Canto inferior direito:** zoom (−, %, +, enquadrar) e **minimapa** com a vista atual.
- O modo Apresentar continua sem nenhuma barra.

**Fundos variáveis (decisão de 2026-12-01).** O fundo também muda. Existe o **padrão do estilo** e uma **biblioteca de fundos**, inclusive animados no estilo **shader**: granulado em degradê, faixas de luz, persianas, brilho, **ASCII**, mosaico e vídeo. Referências do usuário: degradês granulados, faixas de luz verdes e azul-petróleo, brilho azul, mosaico pixelado, cartões de vidro fosco (glassmorphism).
- **Como entra um fundo:**
  - escolher na biblioteca;
  - **importar** um shader (.glsl), um vídeo ou uma imagem;
  - **pedir ao designer** ("ASCII que se desfaz quando a porta abre").
- **Onde ele vale:** **Aplicar em** Tudo · Este capítulo · A partir de uma etapa. A etapa em que o fundo muda ganha um ícone na navegação.
- **Movimento:** Parado · Lento (padrão) · Segue as etapas (anda um trecho a cada etapa e espera; voltar a etapa desfaz). Vale também para vídeo e shader importados.
- **Painel Biblioteca (2026-12-31; o usuário: "o design disso ta fora do padrão, verifique se tudo funciona"):** segue o painel Fundo: cabeçalho com fechar, abas Ícones, Templates e Mockups, grade com miniaturas nas cores da apresentação (`Sketch.tsx`) em duas seções, "Arrumar este capítulo" (5 desenhos) e "Pôr um cartão" (9, com Citação e Seção). A busca ficou só nos ícones, que vêm em grupos por assunto. Arrumar vale também para imagem e vídeo; só ícone, forma, risco e anotação ficam onde estão (`unpin` em `deck.ts`).
- **Barra de rolagem (2026-12-31, usuário):** uma só no app inteiro (`base.css`), fina, sem trilho nem contorno; painel e menu mudam só o tom, com `--scroll`.
- **Biblioteca completa (2026-12-31, o que esta seção já pedia e faltava no app):** clicar ou **arrastar para o canvas**; solto fora do canvas ou com Esc, não entra.
  - **Fluxo com seções:** reparte os cartões do capítulo, na ordem, em áreas tracejadas empilhadas, ligadas por tracejado. O nome vem do título de um cartão da área, e o valor, do número dela; sem isso, ficam para o criador escrever. Cada área tem uma cor. A seção não é uma etapa: aparece com o primeiro cartão dela, e ao apresentar a tela enquadra a área inteira.
  - **Seção avulsa:** pela Biblioteca ou selecionando cartões, botão direito, "Agrupar em uma seção". Mover pelo nome ou pelo contorno leva os cartões de dentro; apagar a seção deixa os cartões. Escolher outro desenho do capítulo tira as seções.
  - **Mockups (ampliados em 2026-12-31; o usuário: "tem poucos ainda"):** 39, por tema (lista abaixo). Tudo se edita no próprio cartão, com letra, cor, borda e cantos como os outros; janela, celular, notebook, publicação, vídeo, podcast e manchete aceitam uma imagem. Os mockups não imitam uma rede específica. O designer não mexe neles.
  - **Seções por tema (2026-12-31, pedido do usuário: "seções por tema, como redes sociais, marketing", com prints de um construtor de funis):** em Ícones e Mockups, busca em cima, temas com a contagem à esquerda e os itens à direita. **Ícones:** 14 temas, 355 itens, 102 deles marcas de verdade (YouTube, Instagram, TikTok, Meta, Google Ads, Pix, ChatGPT…) na cor oficial e com o nome embaixo. **Mockups:** Páginas (vendas, captura, obrigado, webinar, replay, oferta única, produto, carrinho, área de membros), Redes sociais (publicação, perfil, vídeo curto, comentário, enquete), Marketing (anúncio, canais de tráfego, grupos, sequência de e-mails, e-mail, popup, painel), Vendas (checkout, order bump, ingresso, cupom, avaliação), Conversas, Vídeo e áudio, Aparelhos e telas (com aplicativo), Trabalho e notícia. Página sem texto mostra linhas de rascunho.
  - **Ícone com nome e com linha:** o nome fica embaixo (botão Nome ou duplo clique) e o ícone aceita linha feita à mão. Nos grupos de ícones, cada um se troca ou se tira pela barra, e o "+" põe outro (até 8).
  - **Linhas entre cartões (2026-12-31, usuário):** pontas claras com aro escuro, inteiras por cima da borda do cartão, como no desenho original. "Estilo e movimento da linha": contínua e 7 tracejados ou pontilhados; Parada, Para a frente ou Para trás, com prévia. Na contínua, corre um trecho aceso. **Em quais linhas vale** (pedido do usuário: "3 opções"): Apenas esta (padrão) · Todas do capítulo · Da apresentação toda. Escolher uma das duas últimas leva o estilo inteiro (caminho, traço, movimento, seta, espessura e cor) na hora, inclusive às automáticas, e o que mudar depois na barra vale para todas; marcar outra linha volta a Apenas esta. Na barra do Conector, a primeira opção é "Só as próximas"; as próximas linhas nascem iguais, e um Desfazer volta tudo. Sem isso, linha nova feita à mão segue as opções do Conector.
  - **Ícones (2026-12-31, pedido do usuário: mudar "cor, tamanho e fundo"):** nascem na cor dos cartões da apresentação, e não na de destaque (usuário, 2026-12-31); marca nasce na cor dela; busca em português; o resto do pacote aparece buscando em inglês. No ícone marcado: trocar por outro sem perder o visual, tamanho (o centro não sai do lugar), cor e espessura do traço, fundo (com "sem cor" e degradê), formato e cantos, borda e sombra, copiar o visual.
- **No app (2026-12-31; o usuário: "não parecem funcionar como tínhamos combinado", "fundos variados e até que se movessem"):** a biblioteca tem 11 fundos animados, desenhados na tela inteira (`shaders.ts`): granulado, faixas de luz, persianas, brilho, ASCII, mosaico, aurora, ondas, mapa de relevo, estrelas e bolhas. **Cores:** do fundo ou da apresentação. Passar o mouse mostra o fundo no canvas antes de escolher; texto solto e linhas se ajustam à cor do fundo. **Shaders de fora (usuário: "o app precisa suportar shaders, tem alguns do 21st.dev"):** em Importar, por arquivo ou colando o código, em .glsl, Shadertoy ou componente React inteiro. O componente não roda: `shaderImport.ts` tira só o shader e troca os ajustes dele pelos valores padrão do próprio código, sem IA; só entra o que compila e desenha algo. O Shader Builder do 21st.dev anota cores e ajustes só nos comentários do topo; o app lê esses valores (`noted`), testado com o "Smoke" que o usuário colou. **Movimento:** trocar de modo continua do quadro que está na tela; escolher "Segue os cartões" (antes "Segue as etapas") anda um trecho na hora, com uma linha dizendo o que faz (o usuário não via diferença entre ele e "Parado"). **Onde vale (pedido do usuário: "todas as etapas, ou apenas as que eu escolher"):** Todos os capítulos | Escolher capítulos, uma lista com caixa de marcar; marcar leva o canvas até o capítulo. A primeira versão escolhia cartão por cartão, com números, e foi reprovada ("horrível", "por que tem números de 1 a 7 se o fundo é do capítulo?"): **o fundo é do capítulo**, e "etapas", na fala dele, são os capítulos. Cores e Movimento seguem o mesmo alcance. **Seus fundos (pedido do usuário):** todo shader, vídeo ou imagem importado, colado ou feito pelo designer fica guardado com miniatura e nome, para qualquer apresentação, numa seção no alto da **Biblioteca**, acima de "Do app" (ele: o importado não deveria ficar na aba Importar); favoritos na frente, apagar com confirmação e Desfazer. Depois de importar, o painel volta à Biblioteca. Limites: componente que usa biblioteca não traz o shader (o app avisa), e os que montam a imagem em várias passadas podem sair diferentes. **Ainda não feito:** o ícone na navegação da etapa em que o fundo muda e os cartões de vidro fosco
- **Tela no pen:** `Apresentação — fundos (padrão, shaders, importar)`. Capítulo 5 sobre o granulado laranja, com **cartões de vidro fosco** e o painel **Fundo** aberto (guias Biblioteca · Importar · Pedir ao designer).

**Sem estilo fixo.** As referências enviadas (o canal Yohann) servem para mostrar o **conceito**, e não um visual a seguir. Não há palavras, formas, cores ou tipos de bloco obrigatórios. Cada apresentação pode ter uma identidade própria, desenhada para aquele vídeo.

**O que o editor precisa oferecer (P0)**
- Canvas amplo, com limite em volta dos cartões, e elementos livres: caixas de texto, formas, cartões e ícones
- **Desenho à mão livre**
- **Mídia:** imagens, **GIFs** e **vídeos**, arrastados ou colados
- **Ligar blocos** com conectores ou linhas de estilo editável
- **Anotações** sobre qualquer elemento
- Estilo totalmente editável por elemento e por apresentação: cores, tipografia, bordas, sombras, texturas e fundos
- **Sem visual de "quadro branco" padrão.** O canvas segue o tema da apresentação ou do app: escuro por padrão, e claro só se o tema for claro. Nenhum elemento da biblioteca de canvas pode impor a própria aparência.
- O agente de apresentação também pode **criar elementos novos** (não só usar os existentes), e pode usar **skills** de design para isso
- Agrupar elementos em **etapas de revelação**, que definem o que aparece a cada passo e em que ordem
- Dividir em **capítulos** ou seções, opcionalmente
- Salvar estilos, elementos e apresentações como **modelos reutilizáveis** (P1)

**Modo apresentação (P0)**
- **A tela inteira é gravada** (decisão de 2026-12-01). Não existe quadro 16:9 dentro do canvas: os retângulos tracejados "quadro da gravação" saíram das telas.
- Na hora de apresentar, somem as barras de edição (a de cima, a lateral, zoom e minimapa). **O máximo que fica é uma faixa no topo** com os capítulos numerados, o nome de cada um, o atual em destaque e uma **barra de progresso por capítulo**, que enche conforme o criador avança.
- Avanço pelo teclado (→ ou espaço avança, ← volta), como num PowerPoint
- A câmera acompanha cada etapa, com transições e animações de entrada configuráveis
- **Cenas animadas na apresentação ao vivo:** o criador vai passando pelos nós, imagens e slides. Quando chega numa cena (ex.: a porta), cada tecla avança um passo da animação (abrir, atravessar), e **depois da cena pode vir uma revelação**: uma palavra, uma imagem, um vídeo ou o próximo nó. No exemplo, a porta tem 5 passos: Fechada › Maçaneta gira › Porta abre › Atravessa › Revela a palavra "Um horário.", e o seletor "Depois da porta, mostrar" tem as opções Palavra · Imagem · Vídeo · Próximo nó.
- **Motion das cenas com HyperFrames (correção do usuário, 2026-12-02):** a cena **não vira um vídeo**. É uma **animação controlada**: a seta → toca o passo seguinte e a seta ← faz o passo voltar (retrair), exatamente como numa apresentação. Tecnologias como o **HyperFrames** servem para construir o motion das cenas, que roda dentro da apresentação passo a passo e de forma reversível, nunca como um vídeo corrido.
- **P1** Notas do narrador numa segunda janela ou monitor
- **P1** Exportar como página HTML independente ou como imagens

### 4.12 Exportar
- **P0** Copiar para a área de transferência
- **P0** Exportar em Markdown e TXT
- **P1** Exportar em PDF e DOCX

### 4.13 Provedores de IA
- **P0** Abstração de provedor com três implementações:
  - **Claude Code CLI**, que usa a assinatura do usuário rodando o `claude` local
  - **Antigravity CLI**, que usa o `agy` local e a conta Google (2026-12-24, no lugar do Gemini CLI, encerrado pelo Google). Roda sem nenhuma ferramenta; se ainda não estiver pronto, a tarefa segue com a IA principal
  - **OpenRouter**, via API com chave do usuário
- **P0** Tela de configuração: detectar se cada CLI está instalada e autenticada, cadastrar a chave e escolher o modelo padrão
- **P0** Chaves guardadas no **cofre de credenciais do SO** (Windows Credential Manager)

### 4.14 Interface
- **P0** Interface em **PT-BR**
- **P0** Tema escuro e tema claro, equilibrados (nenhum é derivado do outro)
- **P1** Atalhos de teclado

**Direção visual (decidida em 2026-11-29):**
- **Layout de browser minimalista.** Barra lateral esquerda com as **etapas** do pipeline, como as abas verticais de um navegador. Cada etapa abre a sua função. Na parte de cima ficam **guias contextuais**, que mudam conforme a função (ex.: em Assunto: Explorar tema · Mapear nicho · Dobra de nicho · Banco de vídeos · …).
- **Clean e progressivo.** Cada ação mostra só o necessário. O que não serve para o momento fica escondido: painéis, filtros e opções avançadas aparecem sob demanda.
- **Estilo: neumorfismo.** Superfícies e controles em relevo suave, para fugir do visual padrão. Cuidados: o texto e os estados (foco, selecionado, desabilitado) não dependem só da sombra e precisam de contraste suficiente. O efeito também precisa funcionar no tema escuro (P0).
- **Referência de conceito** (imagem enviada pelo usuário, não é para copiar):
  - **Paleta quase monocromática** de cinzas, que conversa com o logo (#171817 / #f0f0ee). A cor aparece só para sinalizar estado: crescimento, alerta, outlier.
  - **Navegação em dois níveis:** um trilho estreito e escuro de ícones, contrastando com os painéis claros, mais um painel secundário que pode ser recolhido. Proposta para o Libretto: o trilho mostra as etapas e o painel mostra o conteúdo da etapa (listas, banco de ideias, fontes).
  - **Item selecionado em relevo:** uma "pílula" elevada, enquanto o resto fica plano. Isso usa o neumorfismo com moderação, só onde há foco.
  - **Detalhes:** contadores em selos discretos, abas com sublinhado suave, bordas finas ou tracejadas para áreas vazias e números grandes como destaque nos dados.
- **Interruptor (decisão de 2026-12-02, pedido do usuário com uma referência de neumorfismo):** é feito de três camadas. Um **aro saltado** (46×26, sombra de relevo) envolve um **trilho rebaixado** (sombra interna). Dentro do trilho fica um **botão saltado** de 16 px, com sombra. Ligado, o trilho é verde (`evidence`) com sombra interna mais funda, e o botão fica claro à direita (`knob-on`). Desligado, o trilho é `sunken` e o botão fica à esquerda (`knob`). Funciona nos dois temas. Por enquanto, só a tela Fontes de pesquisa tem interruptores. Os próximos interruptores do app seguem este modelo.
- **Botão principal no tema escuro (em validação desde 2026-12-03, pedido do usuário):** o botão claro (`primary`) ficava "chapado" sobre o fundo escuro. Agora segue **a mesma lógica do botão secundário com sulco**: um sulco escuro e fino de 2 px envolve a **face clara e abaulada**, que vai de um branco mais claro em cima a um cinza leve embaixo, com uma luz fina no alto e uma sombra curta embaixo. Isso vale para todos os botões claros das telas escuras e foi aprovado em 2026-12-03. A versão anterior, com aro saltado e face afundada, foi substituída. No **hover**, o sulco acende em verde (`evidence`) com um brilho leve, como nos botões secundários.
- **Botão secundário no tema escuro (em validação desde 2026-12-03, ideia do usuário):** a face do botão continua retangular e fica dentro de um **sulco** escuro de 2 px, o "entremeio" entre o botão e a interface. O sulco tem um filete fino de luz por fora e sombra por dentro. A face ganha um gradiente vertical leve, uma luz fina no alto e uma sombra curta. **Hover: o sulco acende no verde `evidence`**, o mesmo da borda do perfil ativo, com um brilho suave. Vale só para botões de ação. Guias, segmentos, filtros, itens selecionados, teclas e interruptores ficam sem o sulco.
- **Seletores no tema escuro (aprovados em 2026-12-03, pedido do usuário):** nas guias e nos controles segmentados, o seletor é uma **pílula de teclas analógicas**. A referência é uma pílula −/+ com curvas menos arredondadas.
  - **Contorno:** escuro e fino.
  - **Face:** saltada e abaulada, mais clara em cima, com uma luz fina logo abaixo da borda.
  - **Halo:** claro acima da peça e sombra suave embaixo.
  - **Opções:** todas iguais, separadas por **divisórias** escuras de cima a baixo.
  - **Opção ativa:** fica **apertada** como uma tecla de painel. A face é iluminada em cima, e a sombra começa da metade para baixo. Há sombra nas laterais. Está em teste uma versão com degradê mais forte e laterais dobradas. O texto e o ícone ficam **acesos em verde** (`evidence`), com um brilho leve, como uma luz de estado. Está em teste.
    - **Nova direção (2026-12-06), ainda não aplicada nas telas:** o usuário gosta do verde aceso, mas as sombras da tecla apertada incomodam. Depois de cinco rodadas de teste, a preferência é a **tecla num vão de ~1,5 px em volta**: uma folga escura chapada em cima, embaixo e dos lados (#070807 no escuro, #A3A69F no claro). Nas laterais aparece a parede das vizinhas, que continuam em cima (degradê de luz de cima). A tecla tem cantos de 3 px, a face tem degradê invertido suave e não há sombra por cima.
    - **Aprovada e aplicada (2026-12-06)** em todos os seletores das telas claras e escuras (58 teclas), nas barras C da apresentação e nas opções de personalização. Cada pílula virou "Pílula com sombra / X", com um retângulo de sombra por tecla atrás do aro, e a tecla apertada fica dentro de "Vão / X":
      - **Sombra da pílula separada por tecla:** as teclas que estão em cima projetam a sombra normal; a apertada projeta só uma sombra curta (afundada não faz sombra). O aro fica só com o halo de luz no alto.
      - **Escuro** ("ficou muito boa"):
        - **vão:** #070807;
        - **face:** #222322 → #2E302D;
        - **paredes das vizinhas:** #3E403C → #242624;
        - **sombras:** #000000A6 (0/6, blur 14) em cima e #00000038 (0/2, blur 5) na apertada.
      - **Claro**, variação A2, escolhida entre A2, A3 e A4:
        - **vão:** #878A83;
        - **face:** #E8E9E5 → #F5F6F2;
        - **divisórias:** continuam #C2C4BE;
        - **paredes das vizinhas:** #FFFFFF → #D3D4D0;
        - **sombras:** #00000029 (0/6, blur 14) em cima e #0000000F (0/2, blur 5) na apertada.
      - **Verde aceso:** #72C892 nos dois temas.
  - **Guias do funil (Outliers › Grupo › Título):** as setas deram lugar às divisórias, como nos outros seletores. **Navegação (aprovada em 2026-12-03):** para trás é sempre livre e mantém o que já foi feito. Para a frente, a guia só fica ativa quando a etapa anterior tem conteúdo: Grupo depois de escolher vídeos nos Outliers, Título depois de o grupo existir. A guia bloqueada fica apagada, em `text-3` com 55% de opacidade e sem hover. No pen: em Outliers sem tema, Grupo e Título ficam bloqueados; em Outliers nicho todo (com vídeos marcados) e no Grupo, só Título fica bloqueado. Vale para os dois temas.
  - **Tema claro (decisão de 2026-12-03):** segue a mesma linguagem do escuro (sulco, pílula com divisórias, tecla apertada, interruptor em relevo e hover verde). Só as cores mudam. Aplicado nas 24 telas claras em 2026-12-03; falta a opinião do usuário sobre o conjunto.
  
  Antes, foram testados e reprovados: o trilho rebaixado com várias bordas (linha chapada, aro grosso, linha preta, só curvatura, só luz) e o "relevo" feito com filetes nítidos.

**Menu de escolha (aprovado em 2026-12-08, testado no app):** peça que flutua sobre a tela não usa neumorfismo e nunca usa o controle do sistema. São três níveis: a tela, o card do menu e a opção escolhida, cada um projetando sombra suave na diagonal (luz de cima à esquerda).
- **Card:** um tom acima do fundo (#2C2E2B no escuro, #EFF0EC no claro), filete de 1 px, raio 12, sombra larga e macia.
- **Opção escolhida:** bloco em contraste (claro no tema escuro, quase preto no claro), com sombra própria e check verde.
- **Hover das outras:** véu bem leve (#FFFFFF0A / #0000000A).
- Vale para os filtros e o "Ordenar por" dos Outliers e para os seletores de Ajustes.

**Filtros dos Outliers (2026-12-08):** período (1, 3, **6** ou 12 meses), views (mil, **10 mil**, 50 mil, 100 mil), multiplicador mínimo (3, **5**, 10, 20×) e ordem (**multiplicador**, views, mais recentes). Apertar vale na hora; para ampliar, "Buscar de novo".

**Filtros dos Outliers, ampliados (decisão de 2026-12-14; desenho escolhido: variação A, "tudo à mostra", nas telas oficiais de Outliers no OpenPencil).** Abaixo do campo de busca, todos os filtros em botões com ícone, nome e valor, em até duas linhas; "Ordenar por" fica na linha do resumo, acima da lista. Datas abre um menu com atalhos à esquerda e, à direita, os campos De/Até e o calendário do mês (pontas do período na tecla cheia, dias do meio na faixa verde, que começa e termina no meio da ponta; 6 px entre as semanas para as pontas não se encostarem).
- **Formato** (Todos / Longo / Short): no YouTube, que aceita os dois; nas redes só de Short o filtro não aparece.
- **Duração:** Qualquer, menos de 5 min, 5–15, 15–60, mais de 1 h.
- **Inscritos do canal** e **Views do canal**: dois filtros separados, cada um por faixa. Cruzados, mostram se o canal tem constância (views totais contra inscritos), porque um outlier isolado sozinho não diz nada.
- **Datas:** um seletor de datas fácil de entender (de / até, com atalhos de período dentro dele). O nome "filtros rápidos" não serve.
- **País** (só país; o idioma sai, porque vem do país, decisão de 2026-12-14): escolher um país busca o conteúdo daquele lugar mesmo com o termo digitado em outra língua (canal em inglês explorando o nicho russo: o termo é traduzido e a busca vai para o YouTube russo). **Global** busca em toda parte, com prioridade ao idioma do perfil. Isso reverte o "sem filtro de idioma" de 2026-12-01.
- **Ordenar por:** a posição (junto dos filtros ou separado) se decide no desenho.
- **Quantidade** de resultados fica de fora: o app decide.

**Divisão da busca (2026-12-14, para poupar a cota da API):** a **busca** é sempre do yt-dlp (página de resultados do YouTube com o filtro de período e o país, sem cota). Com a chave da YouTube Data API, a API só completa em lote os números, a data e a duração (1 unidade a cada 50 vídeos), os inscritos e as views dos canais (1 a cada 50) e a mediana de cada canal (2 unidades), o que tira a etapa lenta de conferir datas uma a uma. Sem chave, tudo pelo yt-dlp, e os filtros de canal não reprovam ninguém (o dado não existe). A busca da API (cota própria de 100 por dia) e a do **Monid** (pago por chamada) só entram se o yt-dlp não responder. Na Pesquisa, o Monid traz o que se discute no Reddit sobre o assunto. O saldo do Monid vem da carteira (`/v1/wallet/balance`).

#### Estados de vazio, erro e cota (decididos em 2026-12-13)
Desenhados no `LibrettoDesign.fig`, linha **8 · Estados**, nos dois temas, e já no código:
- **Vazio** = área rebaixada no lugar da lista, com ícone, título e uma frase que diz de onde o conteúdo vem; sem botão repetido (a ação já está na tela). Telas: **Projetos** ("Nenhum projeto ainda"), **Outliers** ("Nenhum outlier com esses filtros", com os filtros atuais na frase; filtros e "Buscar de novo" continuam), **Ideias salvas** ("Nenhuma ideia salva", contagens em 0) e **Mapa do nicho** ("O mapa ainda não tem dados": âncoras e apostas do nicho e, ao lado, os formatos em alta).
- **Fonte que falhou** fica na própria linha da Pesquisa, em âmbar: "não respondeu" + **Tentar de novo** (repete só aquela busca naquela fonte); "cota esgotada" ou "chave recusada" + **Ver em Ajustes**. As outras fontes seguem.
- **Erro de IA** = cartão em relevo no topo da área de onde o pedido partiu (ex.: Antes de escrever, Briefing): título âmbar com a IA e o motivo, uma frase que garante que nada se perdeu, **Tentar de novo** e **Trocar a IA em Ajustes**.
- Os exemplos do pen só aparecem na revisão (`?ver=`); no uso real, sem dados, aparece o estado vazio.
- **Perfil vem antes de tudo (2026-12-13):** sem nenhum perfil, Projetos e Descobrir ficam bloqueados no trilho (55%, sem hover, dica "Crie um perfil primeiro") e qualquer caminho até eles leva a Ajustes › Novo perfil. Só Ajustes fica aberto. Ajustes › Perfis vazio mostra "Nenhum perfil ainda".

### 4.15 Fora do MVP (descartável por agora)
- Teleprompter
- Apresentação gerada a partir de Short (Guia e Long-form geram, ver §4.11)
- Mapa de clusters (gráfico de dispersão) no Assunto
- Publicar direto nas redes sociais
- Contas, login, sincronização na nuvem e backend próprio
- Colaboração e equipes
- Geração de áudio (TTS), vídeo ou thumbnails (as cenas animadas da apresentação **não** são vídeo: são animações controladas por passo, ver §4.11)
- Analytics de canal
- Versão mobile ou web
- Interface em outros idiomas
- Modelos locais (Ollama/LM Studio)

## 5. Requisitos não funcionais
- **Programa nativo de Windows:** instalador (.msi ou .exe), ícone na área de trabalho e no menu Iniciar, e janela própria, sem navegador. A interface é renderizada pelo WebView2 do Windows.
- **Leve:** instalador com menos de 30 MB e app ocioso usando menos de 200 MB de RAM
- **Local-first:** os dados ficam na máquina, e o app abre e edita roteiros sem internet
- **Responsivo:** streaming e possibilidade de cancelar em qualquer agente, sem a interface travar
- **Resiliente:** se uma fonte ou provedor falhar, o app avisa com clareza e segue com o resto
- **Privacidade:** nada sai da máquina além das chamadas aos provedores e APIs escolhidos

## 6. Arquitetura proposta

### 6.1 Stack
- **Tauri 2** (núcleo em Rust) + **React + TypeScript**, com Vite
- **SQLite** para canais, projetos, pesquisas e roteiros
- **keyring** (crate Rust) para guardar as credenciais
- Editor de texto rico: **TipTap** ou **Lexical** (a decidir)
- Apresentação / mapa mental: canvas livre a decidir. As candidatas são **tldraw** (canvas livre completo, com desenho, mídia e conectores, e que permite trocar toda a interface e criar formas customizadas) e **React Flow** (nós e conectores). **Requisito:** a aparência padrão de quadro branco tem que ser **totalmente substituída** pelos temas do Libretto. Se não der para fazer isso de forma limpa, descartamos a biblioteca. Também é preciso suportar imagens, GIFs e vídeo e permitir criar elementos customizados. Animações com **Motion**. O formato salvo é um documento JSON (elementos, estilos, etapas) que tanto o editor quanto o agente leem e escrevem.

### 6.2 Provedores e agentes (Rust)
- Um trait `AiProvider` com `stream_completion(request) -> Stream<Chunk>`
- **CLIs:** o app executa `claude` ou `agy` como subprocesso em modo não interativo, com saída em streaming
- **OpenRouter:** HTTP compatível com o formato OpenAI, com SSE
- **Orquestrador de agentes:** cada agente é um prompt de sistema somado às skills e frameworks relevantes. O orquestrador roda a sequência e reenvia ao roteirista quando um revisor reprova, com limite de iterações.

### 6.3 Fontes de pesquisa
Todas são gratuitas ou têm cota gratuita. Cada fonte é implementada como um **conector** independente, com um trait `ResearchSource` em Rust, e declara se precisa de chave, qual é a cota e para que tipo de tema serve. Os limites foram informados pelo usuário (nov/2026) e precisam ser revalidados na implementação.

**YouTube: coleta para o Assunto e o raio-x**

Coleta de dados públicos do YouTube: buscas, estatísticas de vídeos e canais, comentários e transcrições.
| Ferramenta | Uso | Gratuidade | Prioridade |
|---|---|---|---|
| **yt-dlp** (embutido como sidecar) | Metadados, views, lista de vídeos do canal, **comentários** e legendas/transcrições | Grátis, open source, sem chave | P0 |
| **YouTube Data API v3** | Busca e estatísticas de forma oficial e estável, como alternativa ou complemento | Cota diária gratuita, com chave | P0 (opcional) |
| Extrator de transcrições (por exemplo, youtube-transcript) | Transcrições para classificar outliers | Grátis | P1 |

- As ferramentas de coleta podem quebrar quando o YouTube muda. Por isso ficam atrás de um trait `YouTubeSource`, com fallback para a API oficial, e precisam de atualização fácil (o yt-dlp se atualiza sozinho).
- A coleta não oficial vai contra os termos de uso do YouTube. Para um app pessoal e local, o risco é baixo, mas fica registrado.

**Busca web para agentes**
| Fonte | Uso | Gratuidade | Prioridade |
|---|---|---|---|
| **Tavily** | Busca otimizada para agentes, trechos relevantes, extração de páginas | 1.000 créditos/mês | P0 |
| **Exa** | Busca **semântica** (pelo significado) e páginas semelhantes a uma referência | US$ 10/mês em créditos | P0 |
| **Firecrawl** | Ler páginas em Markdown pelo **Firecrawl Local** (binário `firecrawl-local`, sem Docker, grátis; o app o liga sozinho e lê até 4 páginas por busca). A busca na nuvem gasta crédito e só roda **se todas as outras fontes não trouxerem nada** (decisão de 2026-12-13) | 1.000 créditos/mês (só a nuvem) | P0 |
| **Serper** | Resultados do Google, notícias, imagens e vídeos | 2.500 consultas iniciais (não renova) | P1 |
| **SearXNG** | Metabuscador sem cota | Grátis, mas exige hospedagem própria | P1 |

**Acadêmica e científica**
| Fonte | Uso | Gratuidade | Prioridade |
|---|---|---|---|
| **OpenAlex** | Grafo acadêmico amplo, trabalhos mais citados, acesso aberto | US$ 1/dia de uso, com chave | P0 |
| **Europe PMC** | Biomédica, saúde, cérebro e comportamento, com textos completos | Gratuita, sem chave | P0 |
| **Crossref** | Verificar referências, DOI e publicação original | Gratuita, sem cadastro | P0, usada pelo checador de fatos |
| **PubMed (NCBI)** | Estudos médicos | 3 req/s sem chave, 10 com chave | P1 |

**Notícias e dados**
| Fonte | Uso | Gratuidade | Prioridade |
|---|---|---|---|
| **GDELT** | Notícias de vários países, eventos, pessoas e organizações | Gratuita | P0 |
| **World Bank Open Data** | Mais de 16 mil indicadores e séries históricas | Gratuita, sem chave | P1 |
| **Our World in Data** | Dados de saúde, economia, clima e sociedade (CSV/JSON) | Gratuita | P1 |
| **USGS** | Terremotos e fenômenos naturais | Gratuita | P1 |

**Livros, documentos e conhecimento**
| Fonte | Uso | Gratuidade | Prioridade |
|---|---|---|---|
| **Wikipedia** | Visão geral e referências, em várias línguas | Gratuita | P0 |
| **Wikidata** | Fatos estruturados: datas, pessoas, lugares e relações | Gratuita | P0 |
| **Internet Archive** | Livros, documentos e arquivos históricos | Gratuita | P1 |
| **Open Library** | Livros, autores e assuntos | Gratuita, com limites | P1 |
| **Google Books** | Livros e trechos disponíveis | Gratuita, com cotas | P1 |

**Roteamento (exemplos).** O roteamento só é aplicado depois que a triagem decide que a pesquisa é necessária (§4.5).
- Saúde, comportamento ou cérebro → Europe PMC, PubMed e OpenAlex, mais a busca web
- Acontecimento recente → GDELT, Tavily e Exa
- Economia ou sociedade → World Bank, Our World in Data e OpenAlex
- História ou biografia → Wikipedia, Wikidata, Internet Archive e Open Library
- Qualquer tema → Tavily ou Exa para a visão geral, e Firecrawl para ler as páginas a fundo

### 6.4 Estrutura do projeto (proposta)
```
src/                 → Frontend React (TS)
  features/          → channel/, topic/, research/, briefing/, script/, editor/, mindmap/, settings/
  components/        → UI compartilhada
  lib/               → Utilitários, cliente IPC do Tauri
src-tauri/           → Núcleo Rust
  src/providers/     → claude_cli, antigravity_cli, openrouter
  src/agents/        → Orquestrador e definições dos agentes
  src/research/      → Fontes de pesquisa
  src/db/            → SQLite e migrations
skills/
  frameworks/        → Frameworks de escrita por propósito
  agents/            → Prompts dos agentes
  ai-patterns/       → Padrões anti-IA por idioma
docs/                → SPEC, decisões (ADRs)
```

### 6.5 Comandos (quando o projeto existir)
```
Dev:    npm run tauri dev
Build:  npm run tauri build
Test:   npm test            (Vitest)
        cargo test          (em src-tauri/)
Lint:   npm run lint && cargo clippy -- -D warnings
```

## 7. Estratégia de testes
- **Rust:** testes unitários para os provedores e o orquestrador de agentes (com streams simulados), para as fontes de pesquisa e para o cálculo de duração
- **Frontend:** Vitest + Testing Library no editor (seleção → comentário ou ação → diff → aceitar)
- **Anti-IA:** um conjunto fixo de frases "com vício" e "limpas" por idioma, medindo a detecção e os falsos positivos
- **E2E (P1):** o fluxo completo com um provedor simulado

## 8. Limites (para quem implementa)
- **Sempre:** guardar as chaves no cofre do SO, citar as fontes da pesquisa, permitir cancelar, mostrar o que cada agente mudou
- **Perguntar antes:** adicionar dependências pesadas, trocar a stack, adicionar um provedor ou uma API paga, instalar skills de terceiros
- **Nunca:** commitar chaves, enviar dados do usuário a serviços que ele não escolheu

## 9. Critérios de sucesso do MVP
1. A partir do perfil do canal, a etapa de Assunto gera buscas por território e ângulo, encontra outliers com o multiplicador calculado, monta as tabelas de Âncoras e Apostas (com canais, mediana e lacuna) e entrega pelo menos 20 ideias que passaram pelas quatro verificações
2. "Explorar tema" com "produtividade" traz os outliers recentes desse tema, e a "dobra de nicho" transforma um vídeo de outro nicho em ideias para o canal
3. O raio-x de comentários de 3 vídeos selecionados entrega perguntas, objeções e linguagem do público com exemplos reais, gera novos ângulos e aparece no briefing
4. Quando a opinião do criador já cobre um assunto direto, a triagem decide **não pesquisar**, e nenhuma API de pesquisa é chamada. Quando a opinião se beneficia de dados ou contrapontos, a triagem pesquisa só o que complementa. Num tema de saúde, ela escolhe fontes acadêmicas (Europe PMC, PubMed ou OpenAlex). Em todos os casos, a decisão vem justificada.
5. Um canal configurado em polonês gera a pesquisa em polonês e inglês e o roteiro em polonês, e o modo de tradução mostra o texto em PT-BR
6. Quando há pesquisa num Long-form de 10 min, ela cita **pelo menos 3 fontes diferentes**
7. Os pontos descartados no briefing **não aparecem** no roteiro
8. Sem opinião, o Long-form sai como narração de documentário. Com opinião, o roteiro **reflete a posição** do criador (verificação manual com 5 temas)
9. Dois roteiros seguidos do mesmo canal têm estrutura, abertura, final e nomes de seção diferentes
10. A duração estimada fica a **±15%** do alvo (Short de 30 s e Long de 10 min)
11. Depois do revisor anti-IA, o roteiro não contém nenhum padrão da lista ativa daquele idioma
12. Comentar num trecho reescreve **só aquele trecho**, seguindo o comentário, com diff para aceitar ou rejeitar
13. O usuário vê o que cada agente revisor mudou
14. No modo Guia, os tópicos podem ser editados e comentados até a versão final. A partir deles: (a) o agente gera uma apresentação com estilo próprio, que o criador ajusta à mão e por comentário; (b) o criador consegue montar outra apresentação do zero, sem o agente. Em tela cheia, ambas avançam etapa a etapa pelo teclado, com a câmera acompanhando.
15. Funciona com Claude Code CLI, Antigravity CLI e OpenRouter
16. Fechar e reabrir o app preserva perfis, projetos e mapas
17. Num perfil de TikTok, só o formato Short aparece. Num perfil de YouTube, a Ficha oferece Long-form e Short, e "Antes de escrever" oferece Roteiro ou Apresentação.

## 10. Questões em aberto
1. ~~**Frameworks de escrita**~~: resolvido em 2026-12-23, sem frameworks (§4.7)
2. **Fontes de pesquisa:** a divisão entre P0 e P1 da §6.3 está boa?
3. **Editor de texto:** TipTap ou Lexical? E o canvas da apresentação: tldraw ou React Flow? (decisões técnicas, podem ficar comigo)
4. **Assunto fora do YouTube:** o método de outliers (§4.3) usa dados do YouTube. Num perfil de TikTok ou Reels, a busca de outliers usa YouTube Shorts como referência, ou precisa de coleta própria dessas redes? **Encaminhamento:** existem APIs para TikTok, Instagram e Facebook. Quando chegar a hora, fazer uma pesquisa aprofundada (fóruns, repositórios, X) sobre as alternativas viáveis. **Requisito:** API gratuita ou com cota gratuita **renovável**. Não é prioridade agora; será tratada conforme a necessidade.
