# Fontes das skills de escrita

Lidas nos repositórios originais em 2026-12-22 (clone raso do branch principal). Cada skill daqui condensa e adapta o arquivo indicado ao fluxo do Libretto; as adaptações estão descritas no topo de cada arquivo.

| Skill do Libretto | Repositório | Arquivos lidos | Licença |
|---|---|---|---|
| `roteiro.md` | paullabs/roteiro-youtube | `skills/roteiro-youtube/SKILL.md`, `references/estrutura.md` | MIT |
| `roteiro.md`, `abertura.md`, `short.md` | Jakeschincariol/youtube-agent-skill | `skills/yt-script/SKILL.md`, `skills/yt-script/hooks.json`, `skills/yt-shorts/SKILL.md` | MIT |
| `abertura.md` | paullabs/roteiro-youtube | `references/abertura.md` | MIT |
| `voz.md` | paullabs/roteiro-youtube; rics/humanizar-ptbr | `references/voz-e-oralidade.md`; `references/perfis.md` | MIT; Apache 2.0 |
| `espectador.md` | paullabs/roteiro-youtube | `agents/espectador-leigo.md` | MIT |
| `checador.md` | paullabs/roteiro-youtube | `agents/checador-de-fatos.md` | MIT |
| `anti-ia.md` | blader/humanizer; hardikpandya/stop-slop; rics/humanizar-ptbr; conorbronsdon/avoid-ai-writing (desenho do modo detectar) | `SKILL.md`; `SKILL.md`, `references/structures.md`; `SKILL.md` | MIT; MIT; Apache 2.0; MIT |
| `anti-ia.pt-BR.md` | rics/humanizar-ptbr | `references/padroes.md` | Apache 2.0 |
| `anti-ia.en.md` | blader/humanizer; hardikpandya/stop-slop | `SKILL.md`; `references/phrases.md`, `references/structures.md` | MIT |
| `narrativa.md` | e06084/claude-screenwriting; jtydhr88/screenwriting-skills | `skills/screenwriting/references/theory-mckee.md`, `theory-vogler.md`, `theory-save-the-cat.md` (em chinês, traduzidos); `plugins/screenwriting/skills/sw-scene-craft/SKILL.md` | MIT; MIT |
| `narrativa.md` (acréscimos) | nuwa-skills/mckee-skill; nuwa-skills/campbell-skill; Nanako0129/sepia | `SKILL.md` (em chinês); `SKILL.md` (em chinês); `references/model-fingerprints.md` | MIT (c) 2026 Panmax; idem; MIT (c) 2026 Nanako Tsai |
| `estilos.md` (Stephen King) | nuwa-skills/stephenking-skill | `SKILL.md` (em chinês) | MIT (c) 2026 Panmax |
| `anti-ia.md` (calibragem) | Nanako0129/sepia | `skills/sepia/SKILL.md`, `references/style-pass.md` §1–7, `references/model-fingerprints.md` | MIT (c) 2026 Nanako Tsai |
| `estilos.md` | saofraga/humanizador-pt | `references/estilos/` machadiano, hemingway, graciliano, orwell, gladwell, didatico, conversacional, jornalistico | MIT (c) 2026 Sergio Fraga |
| `personagem.md` | jtydhr88/screenwriting-skills; nuwa-skills/kurosawa-skill, tolstoy-skill | `sw-character-conflict/SKILL.md`, `chekhov-dramaturgy/SKILL.md` §3, `ozu-screenplay-style/SKILL.md` §2; `SKILL.md` (em chinês) | MIT (c) 2026 Terry Jia; MIT (c) 2026 Panmax |
| `loops.md` | jtydhr88/screenwriting-skills; nuwa-skills/kafka-skill, hemingway-skill, kurosawa-skill | `sw-series-structure/SKILL.md` §3 e `reference.md` §5–6, `sw-truby-anatomy/SKILL.md` §5, `sw-dialogue/SKILL.md` §2, `sw-story-structure/SKILL.md` §6 e §9, `sw-american-case-studies/SKILL.md`, `chekhov-dramaturgy`, `ozu-screenplay-style`; `SKILL.md`, `references/research.md` (em chinês) | idem |
| `construcao.md` | jtydhr88/screenwriting-skills | `sw-premise-theme/SKILL.md` §1–5, `sw-truby-anatomy/SKILL.md` §2 e §9, `sw-scene-craft/SKILL.md` §3, `sw-genre-anatomy/SKILL.md` §1 e §17, `sw-japanese-screenwriting/SKILL.md` §2, `sw-story-structure/SKILL.md` §6 | MIT (c) 2026 Terry Jia |
| `autores.md` | jtydhr88/screenwriting-skills; nuwa-skills/kurosawa-, miyazaki-, tolstoy-, kafka-, borges-skill | `chekhov-dramaturgy/SKILL.md` §0–4, `ozu-screenplay-style/SKILL.md` §0–2, `sw-american-case-studies/SKILL.md` §3–4 e §15; `SKILL.md` + `references/research.md` (em chinês) | MIT (c) 2026 Terry Jia; MIT (c) 2026 Panmax |
| `estilos.md` (Hemingway e Orwell, diagnóstico) | nuwa-skills/hemingway-skill, orwell-skill | `SKILL.md` (em chinês) | MIT (c) 2026 Panmax |
| `fala.md` | jzq2000/MoonCast; artigos | `en_llmprompt_script_gen.py` §3; arXiv:2503.14345 §3.3 e §4.2.2 (Tabela 3); Fraundorf & Watson 2014 (PMC4203439); Imo 2005 (InLiSt 42); guia de texto para voz da ElevenLabs (pontuação). Clark & Fox Tree 2002, Fox Tree 1995 e Bortfeld 2001 lidos por citação e resumo, não o artigo inteiro | MIT (c) 2025 Zeqian Ju; artigos citados, sem cópia |
| `fala.md` (Repertório, Conversa e Medida) | vídeos do YouTube, só medidas e mecanismos (nenhuma frase copiada) | cinco vídeos do grupo de um projeto e a transcrição de um tutorial de web design de 21 min trazida pelo criador; lidos em 2026-12-26 | só números e observação |
| `fala.md` (Por baixo das marcas) | artigos | arXiv:2604.22142 (resumo, §4.1 a §4.5), arXiv:2611.00492 (resultados), arXiv:2410.16107 (resumo e resultados), Applied Sciences 16(9):4176 (§5.3 a 5.5), arXiv:2412.12710 (resultados e discussão), PMC12401190 (discussão), Hilliard 2014 (as seis características). Chafe só por resumo de aula. Lidos em 2026-12-26 | citados, sem cópia |
| `ordem-falada.md` | artigos | Labov 1997, "Some further steps in narrative analysis" (§3–5, cópia da página do autor); Martínez Caro 2024 (CLAC 97, §2 e §4); Heeman, Byron & Allen 1998 (arXiv cmp-lg/9801002, introdução). Lidos em 2026-12-24 | citados, sem cópia |
| `voz.md` (Tamanho das frases), `script/rhythm.ts` | TED, transcrições oficiais, só medidas (nenhum texto copiado) | Tim Urban, Brené Brown, Dan Gilbert, Ken Robinson, Barry Schwartz, Matt Cutts; lidas em 2026-12-24 | só números |
| `script/measure.ts` (algoritmo, sem IA) | paullabs/roteiro-youtube | `scripts/medir_roteiro.py` | MIT |
| `briefing/skills/perguntas.md` | artigos e páginas | NN/g, "Critical Incident Technique" e "Open-Ended vs. Closed Questions"; StoryCorps, "Great Questions"; The Moth, "Storytelling Tips & Tricks"; Nieman Storyboard (Kim Cross); Pacific Content (Rob Rosenthal); Animalz (Ryan Law); criticalthinking.org, TILT (Colorado State) e Wikipédia sobre perguntas socráticas. Sawatsky só por resumo de busca. Lidos em 2026-12-28 | citados, sem cópia |

Avisos de licença: MIT (c) dos respectivos autores; Apache 2.0 (rics/humanizar-ptbr), com as modificações descritas acima.

Terceira rodada (2026-12-22, pedido do usuário: "use tudo o que for favorável à construção do roteiro"): personagem, loops, construção (premissa, tema, cena, ritmo, gênero) e técnicas de autor de cinema e literatura (Tchekhov, Ozu, Kurosawa, Miyazaki, Wilder/Lubitsch, Tolstói, Kafka, Borges), adaptados à não ficção. Das skills de pessoa do nuwa entrou só o que serve para construir narrativa, não a imitação de voz. Não puxados, por não servirem a roteiro de vídeo: ópera chinesa (banqiang, qupai), negócios da indústria, sala de roteiristas, bíblia de série, sitcom e formato de página. O nuwa-skill (alchaincyf, gerador) ainda não rodou: Tolkien, Martin e Tarantino não têm skill pronta, e gerar exige pesquisa própria. McKee, Vogler e Snyder vêm do claude-screenwriting; Machado e os outros estilos, do humanizador-pt (achados na segunda busca, com o `gh` logado). Os scripts Python não rodam no app; o medidor foi portado para TypeScript.
