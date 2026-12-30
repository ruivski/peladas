# Decisões

Formato: o que se escolheu, alternativas, motivo.

## As principais, em resumo

| Decisão | Alternativa | Motivo |
|---|---|---|
| Colar a lista do WhatsApp | Inscrições na app | Tirar o pessoal do grupo era a parte mais difícil |
| Lógica em TypeScript, a correr no telemóvel | Java num servidor | O jogo tem de funcionar sem rede, e em Java era preciso um servidor ou repetir a lógica |
| Calcular sempre tudo a partir dos jogos | Ir somando totais | Corrigir ou apagar um jogo acerta tudo sozinho |
| Níveis por regressão sobre a diferença de golos | Sistema tipo Elo | O anterior mexia demasiado em cada jogo corrido |
| React com Vite | Sem biblioteca, muito mais leve | Atualizar o ecrã à mão já tinha obrigado a remendos |
| Só o meio da página desliza | Prender a barra com `position: fixed` | No Chrome do iPhone, a barra continuava a sair do sítio |

O resto, por ordem de data, está a seguir.

## Dezembro de 2026, versão de referência

- **Colar a lista do WhatsApp** em vez de inscrições na app. Tirar o pessoal do grupo era a parte mais difícil.
- **Equilibrar pela média**, não pela soma. O jogador a mais roda, por isso não há vantagem numérica. Chegou a estar pela soma e foi corrigido.
- **Equipas por tentativa aleatória** (4000 divisões, fica a melhor; revisto, agora sorteia entre as melhores, ver "Baralhar") em vez de solução exata. Chega para 15 jogadores e dá equipas diferentes de cada vez.
- **Pontos totais** para decidir a pelada, em vez de média por jogo. Quem fica em campo joga mais, mas isso faz parte do bota-fora.
- **Níveis recalculados do histórico.** Corrigir ou apagar um jogo corrige tudo, e mudar a fórmula não estraga dados.
- **Corrido vale 3 a 5 jogos curtos** (já não se usa, ver "Níveis novos"). É uma escolha, não saiu de dados. Na simulação quase não melhora a ordem dos jogadores (0,63 contra 0,62 ao fim de 10 peladas); serve para os níveis mexerem a um ritmo parecido nos dois formatos.

## O que as simulações mostraram

15 jogadores inventados, 12 jogos por pelada, todos a começar no mesmo nível (escala 1 a 10, 30 repetições):

| Peladas | Correlação com o nível real | Diferença entre melhor e pior equipa |
|---|---|---|
| 1 | 0,20 | 2,11 |
| 5 | 0,46 | 1,83 |
| 10 | 0,57 | 1,66 |
| 20 | 0,73 | 1,46 |
| 40 | 0,85 | 0,91 |

Limites: jogadores sem dias maus, e os resultados foram gerados com a mesma fórmula que o modelo usa, o que o favorece. Falta comparar com dados reais.

## 27 de dezembro de 2026, fase 1

- **TypeScript para a lógica.** Alternativas: JavaScript puro (zero dependências, sem verificação de tipos) ou Java (obrigava a ter servidor ou a repetir a lógica no browser). O jogo tem de correr no telemóvel, sem rede.
- **Testes do próprio Node** em vez de Vitest. O Node 24 já corre testes em TypeScript, por isso o Vitest era uma peça a mais. Dependências, só de desenvolvimento: `typescript` e `@types/node`.
- **Estado + ação → novo estado**, com funções puras. Alternativa: guardar todos os eventos e recalcular, melhor para ver o jogo em vários telemóveis, mas mais complexo e ainda sem necessidade.
- **Corrigir na lógica nova os erros da referência**, em vez de os copiar: trocas depois do fim, pausa contada ao anular, "foi engano" com o tempo esgotado e nomes perdidos na lista.
- **Escrever em `REGRAS.md` o que só estava no código**: fim antecipado, 2 equipas com limite, trocas, jogadores de nível 8,5 ou mais e o significado de `jogos` na fórmula.
- **`SOBRE-MIM.md` fora do git**, por ser pessoal. O repositório há de ser público.
- **Um PR por passo**, com o merge feito por mim depois de o ler. Alternativa: commits diretos no `main`, mais rápido, mas sem momento de revisão.
- **GitHub Actions antes do resto da lógica**, para cada PR mostrar os testes a passar. Corre nos PRs e no `main`, não em todos os ramos, para não correr tudo a dobrar.
- **O resultado conta-se da lista de golos**, em vez de guardar os dois números à parte como na referência. Assim nunca podem discordar.
- **Um golo depois de o tempo acabar não conta** (revisto a 28 de dezembro, ver abaixo). Na referência ainda contava se fosse tocado antes de o ecrã dar pelo fim (até 0,2 segundos, ou mais ao desbloquear o telemóvel). Agora decide o relógio, não o ecrã.

## 28 de dezembro de 2026, depois de pensar em quem usa o telemóvel

- **Alterar o resultado depois do fim**, em vez de deixar o relógio decidir sozinho. Quem tem o telemóvel é a equipa de fora, que às vezes está distraída e só marca o golo depois do apito. Alternativas: um botão só para o golo atrasado (não resolvia os golos marcados por engano) ou deixar o marcador ativo depois do fim (um toque sem querer mudava o resultado, e confundia-se com o golo de ouro).
- **Um golo tocado com o tempo já esgotado conta, se o ecrã ainda mostrava o jogo.** Substitui a decisão de 27 de dezembro: a hora do toque não é a hora do golo. Se for engano, altera-se o resultado.
- **O empate no primeiro jogo passa logo ao golo de ouro**, com "Alterar resultado" à mão. Alternativa: confirmar primeiro o resultado, que obrigava a mais um toque sempre, por causa de um caso raro.
- **O jogo guarda porque acabou** (golos, tempo ou pedido). Sem isso, não se sabia se continua quando se tira um golo.
- **Anular repõe o estado anterior, mas nunca o relógio.** Na referência repunha tudo, e uma pausa a seguir a um golo passava a contar como tempo jogado. Alternativa: escrever o inverso de cada ação, com mais código e mais sítios para errar.
- **Quem jogou fica registado quando o jogo acaba**, e não quando se passa ao seguinte. Assim, trocar jogadores entre jogos não altera o jogo anterior.
- **A classificação e a tabela calculam-se sempre a partir dos jogos**, nunca se guardam. Alternativa: ir somando totais, mais rápido, mas corrigir ou apagar um jogo obrigava a acertar tudo à mão. Com algumas centenas de jogos, a velocidade não é problema.
- **Quem marcou guarda-se dentro do próprio golo**, em vez de numa lista à parte. Anular o golo leva também o marcador.
- **Quem tem "?" na lista entra como os outros.** Alternativa: ficar em dúvida até alguém confirmar. Era mais um passo, sem necessidade, porque a lista só se cola quando já é a final.
- **O sorteio das equipas entra como parâmetro.** Na app será sempre diferente; nos testes é repetível.
- **O guarda-redes emprestado não fica registado** quando há equipas de 4. Alternativa: escolher na app quem foi à baliza em cada jogo, o que era mais um passo a meio da pelada, para um caso pouco comum. Mostra também que equilibrar pela média serve para 13 e 14.
- **A fórmula dos níveis fica igual à da referência** (revisto no mesmo dia, ver abaixo). Só mudou de sítio. Qualquer alteração espera pela simulação (fase 4), para comparar antes e depois.

### Níveis novos, pela diferença de golos

Em vez do sistema tipo Elo, os níveis passam a ser os que melhor explicam as diferenças de golos de todos os jogos, sem fugir muito dos dados à mão (regressão regularizada). `npm run simular` compara os dois em grupos inventados. Acerto na ordem dos jogadores (1 é tudo):

| Cenário | Peladas | Só níveis à mão | Anterior | Novo |
|---|---|---|---|---|
| Mistura de 10 e 15 | 10 | 0,75 | 0,77 | 0,80 |
| Mistura de 10 e 15 | 40 | 0,75 | 0,84 | 0,87 |
| Só peladas de 10 | 10 | 0,75 | 0,73 | 0,79 |
| Só peladas de 10 | 40 | 0,75 | 0,81 | 0,86 |
| Só peladas de 15 | 40 | 0,75 | 0,87 | 0,87 |
| Sem níveis à mão | 40 | 0,00 | 0,72 | 0,80 |

- **Porquê:** o anterior mexia demasiado em cada corrido. Só com peladas de 10, nas primeiras 10 ficava pior do que não mexer nos níveis dados à mão.
- **Alternativas:** o anterior com metade do ajuste (muda um só número e resolve quase tudo no início, mas acerta menos sem níveis à mão), o anterior a contar os golos (não melhorou) e o conjunto só com vitórias e derrotas (um pouco pior do que com golos).
- **Sem limite para goleadas:** experimentou-se, e não mudava nada que se visse.
- **Limites:** o ganho é modesto e, só com peladas de 15, quase nulo. Os golos da simulação são gerados com regras parecidas com as que o sistema novo assume, o que o favorece. Os valores `golosPorNivel` e `variancia` são estimativas, a acertar com peladas reais.

### Os ecrãs

- **React com Vite.** A lógica já recebia o estado e uma ação e devolvia um estado novo, que é o que o React desenha. Alternativa: sem biblioteca, muito mais leve (3 KB contra 71 KB na experiência que fiz), mas com o ecrã atualizado à mão, que na referência obrigou a remendos.
- **O golo marca-se tocando em quem o marcou.** Um toque em vez de dois. Alternativas: duas zonas grandes com as cores das equipas (difícil falhar, mas dois toques) e uma lista de jogos com dois botões. Autogolos e golos sem marcador ficam em "Outro golo".
- **Três separadores (jogo, tabela e peladas anteriores), em vez de um ecrã por passo.** A lista e as equipas estão juntas, e o fim do jogo aparece por cima do campo. A informação fica mais organizada e está sempre acessível: dá para consultar a tabela a meio de um jogo, com o relógio a contar.
- **Vitórias são peladas ganhas, não jogos.** A pelada de 15 é como um campeonato: ganha quem estiver na equipa com mais pontos no fim. Contar jogos favorecia quem vai às de 15, onde se jogam muitos.
- **A tabela ordena-se ao tocar no título da coluna**, para cima ou para baixo. Substitui os dois botões que havia por cima dela.
- **Toques protegidos:** dois golos em menos de 0,8 segundos contam como um, e sempre que os botões mudam de sítio os toques esperam 0,6 segundos. Sem isso, dois toques seguidos em "Terminar pelada" passavam por cima da confirmação.
- **O estado inteiro guarda-se no telemóvel a cada mudança** (`localStorage`, em `app/guardar.ts`). Chega até haver base de dados. Se a app estiver aberta em duas janelas, vale o que foi guardado por último.
- **Juntar nomes não altera os jogos.** Guarda-se à parte que "Tiago" é o "Tiago S.", e a troca faz-se ao ler. Alternativa: reescrever o histórico, mais simples, mas sem volta atrás se fosse engano.
- **Repor uma cópia só junta o que falta.** Alternativa: substituir tudo, que podia apagar peladas mais recentes do que a cópia. O ficheiro é verificado antes de entrar.
- **Corrigir um jogo antigo não refaz os seguintes.** Os jogos que se seguiram aconteceram mesmo, com aquelas equipas.
- **Quem sai a meio conta no jogo em que estava.** Senão, numa pelada de 10, que é um só jogo, quem saísse 5 minutos antes ficava sem a pelada.
- **Publicar no GitHub Pages, com o repositório público.** Alternativa: Cloudflare, que deixava o código privado mas pedia outra conta. O projeto é para mostrar, e assim fica tudo no mesmo sítio.
- **Service worker escrito à mão**, com cerca de 30 linhas. Alternativa: a biblioteca `vite-plugin-pwa`, que faz mais do que é preciso e seria outra dependência para manter.
- **As versões novas só entram com a app em segundo plano ou ao abrir**, e a página nunca se recarrega sozinha com uma pelada a decorrer. Alternativa: atualizar logo, que podia recarregar a página a meio de um golo. Como o browser pode demorar a trocar de versão, a app confirma outra vez antes de recarregar.
- **A cópia é um `.txt` com JSON lá dentro.** O Android não deixa partilhar ficheiros `.json`.
- **Perfil do jogador calculado do histórico**, como a tabela: nada de novo guardado, e corrigir uma pelada antiga corrige o perfil. Um teste compara os dois em 60 peladas ao acaso.
- **O perfil é um ecrã inteiro, não uma folha.** A lista de peladas cresce, e abrir uma pelada dentro de uma folha ficava apertado. Entra no histórico do browser, para o "voltar" do telemóvel o fechar em vez de sair da app.
- **Desempates da pelada sem confronto direto.** No bota-fora as equipas não jogam todas o mesmo número de vezes entre si.
- **"Baralhar" sorteia entre as divisões até 0,2 da melhor**, em vez de ficar sempre com a melhor. Com 10 jogadores só há 126 divisões (462 com 11 ou 12), e as 4000 tentativas encontravam sempre a mesma. Medido com 24 listas, 20 toques em cada e 3 jogos no histórico:

  | Jogadores | Divisões diferentes, antes | Depois | Diferença de média, antes | Depois |
  |---|---|---|---|---|
  | 10 | 1,1 | 11,1 | 0,02 | 0,11 |
  | 11 | 1,4 | 17,1 | 0,01 | 0,10 |
  | 12 | 1,6 | 17,1 | 0,01 | 0,11 |
  | 15 | 17,3 | 19,8 | 0,04 | 0,16 |

  Alternativas: 0,3 dava só mais uma ou duas divisões e equipas cerca de 50% mais desequilibradas; 0,1 às vezes só dava duas divisões com 10 jogadores. Só entram divisões com a mesma diferença de jogadores de nível alto que a melhor, porque um a mais pesa menos do que a margem. Nunca ficaram juntos sem ser preciso.
- **Travão dos níveis a 1, em vez de 1,5:** os resultados mexem um pouco menos. As 16 respostas ao formulário concordam muito, por isso confia-se mais nelas. Diferença real entre a melhor e a pior equipa em 300 grupos inventados, da 21.ª à 40.ª pelada (menos é melhor):

  | Níveis iniciais | Sem ajuste | 1,5 | 1 |
  |---|---|---|---|
  | Muito certos (falham 0,6) | 0,38 | 0,43 | 0,36 |
  | Razoáveis (falham 1) | 0,56 | 0,49 | 0,48 |
  | Fracos (falham 1,5) | 0,74 | 0,59 | 0,62 |

  Contra: com níveis iniciais fracos demora mais a corrigir e, só com peladas de 15, acerta um pouco menos do que o sistema anterior (0,85 contra 0,87 ao fim de 40). A tabela de "Níveis novos" foi feita com 1,5. O grupo concordar não prova que acerte: a rever com peladas reais.
- **Separar os jogadores de nível 7,5 ou mais**, em vez de 8,5. Com as notas do formulário, os melhores ficam perto de 8 e a regra nunca se aplicava. Com 8 só resultava até ao primeiro jogo perdido. Em peladas de 15 simuladas, com os três melhores presentes, dois deles ficavam juntos em 43% das vezes com 8,5, em 35% com 8 e em nenhuma com 7,5 (da 2.ª à 10.ª pelada, já com o travão a 1), com as equipas igualmente equilibradas.
- **Níveis iniciais por formulário, com a média simples das notas.** Alternativa: descontar a quem dá sempre notas altas ou baixas. Em grupos inventados acertava o mesmo (0,90 contra 0,91 com 8 respostas), por isso ficou a conta que se explica numa frase. Com 8 respostas, a diferença real entre a melhor e a pior equipa de uma pelada de 15 desce de 1,2 níveis para 0,5, face a começarem todos em 5. São simulações, falta confirmar com peladas reais.
- **Notas de 1 a 5 no formulário, uma pergunta por jogador.** De 1 a 10 acertava pouco mais (0,92 contra 0,90 com 8 respostas). Em tabela, a última coluna ficava escondida nos telemóveis.
- **Exemplo num endereço próprio (`?demo`), só em memória.** Quem abre a app pela primeira vez via só uma caixa vazia. Assim o exemplo não lê nem escreve as peladas verdadeiras, e começa sempre limpo. Alternativa: guardá-lo à parte no telemóvel, para recarregar não perder o que se fez, com mais código e um exemplo que podia ficar desarrumado.
- **As peladas do exemplo jogam-se com as funções da app**, em vez de virem de um ficheiro. Se uma regra mudar, o exemplo muda com ela. Do exemplo não se guardam cópias nem se enviam peladas, para nada inventado ir parar aos dados verdadeiros.
- **A página não desliza, só o meio.** Ao deslizar a página, o browser escondia as barras dele e a barra dos separadores ficava fora do sítio no jogo. Prendê-la ao ecrã com `position: fixed` resolveu no Safari, mas não no Chrome do iPhone. Contra: no browser, as barras dele ficam sempre à vista e há um pouco menos de espaço. Com a app instalada não muda nada.
- **O exemplo vai sempre buscar a página à rede**, e só sem ela usa a que está guardada. Não se pode recarregar a meio, por isso ficava preso à versão antiga. Alternativa: trocar de versão ao abrir, mas o browser chegou a demorar 30 segundos a fazê-lo e recarregava com o exemplo já a ser usado.
- **README em dois ficheiros com o mesmo conteúdo:** inglês em `README.md` e português em `README.pt.md`. Alternativa: um só ficheiro, com o inglês resumido, como esteve no início. Ao resumo faltavam os limites e como correr. Contra: é preciso mudar os dois de cada vez.
- **Os níveis são privados.** Só os vê quem organiza. Alternativa: mostrá-los a todos, o que podia criar desconforto e discussões no grupo.
- **A maior parte do código é escrita com IA** (Claude Code), com mais qualidade do que eu conseguiria sozinho. O meu papel foi tomar quase todas as decisões, a partir das necessidades reais do grupo e em acordo com quem joga. Alternativa: escrever tudo à mão.
- **`src/` não conhece o browser.** Os tipos do ecrã só existem em `app/`, por isso usar o DOM na lógica dá erro de tipos.

## 29 de dezembro de 2026, dois acertos nas contas

- **O golo é sempre de quem o marcou, também no perfil.** Quem marca e é trocado para a equipa de fora não fica com o jogo, mas fica com o golo, como já acontecia na tabela. Alternativa: tirar-lho também da tabela, mas o golo aconteceu.
- **Quem ganha a pelada conta-se por pessoa, e não pelo nome escrito.** "Zé" num jogo e "ze" noutro dava duas vitórias. Alternativa: acertar o nome ao corrigir, que não resolvia as peladas já guardadas.

## 30 de dezembro de 2026, da app no telemóvel à app do grupo

- **Supabase para guardar os dados**, com tabelas, permissões e API nossas no repositório. Alternativa: API em Java com PostgreSQL, também possível de graça (Render e Neon), mas a adormecer ao fim de 15 minutos e a obrigar a repetir em Java a validação que já existe em TypeScript. Contra: no plano grátis, o projeto fica em pausa ao fim de uma semana com pouca atividade, e não há cópias automáticas.
- **Os amigos veem por um link, sem conta.** Só quem regista tem conta. Alternativa: conta para todos, mais um passo que o grupo não ia dar.
- **Imagem do resultado desenhada no telemóvel, em canvas.** Funciona sem rede e sem bibliotecas. Alternativa: tirar uma imagem do ecrã com uma biblioteca, mais fácil de mudar, mas outra dependência.
- **A imagem aparece ao lado do texto de sempre, não em vez dele.** Mostra todos os marcadores e cresce em altura se forem muitos.
- **O texto e a imagem partem do mesmo resumo** (`src/resumo.ts`), para nunca dizerem coisas diferentes.
