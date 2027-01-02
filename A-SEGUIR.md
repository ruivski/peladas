# A seguir

**Próximo passo (cerca de 30 minutos):** passar o .csv das respostas para o telemóvel, abri-lo em Preparar, Níveis, e fazer a primeira pelada a sério. Antes, em modo de voo, registar um jogo a fingir e apagá-lo no fim. Durante a pelada, apontar onde houve hesitações e toques falhados: isso corrige-se antes de começar a base de dados.

Comandos: `npm run dev` (abre a app), `npm test` (regras), `npm run tipos` (erros de tipos), `npm run simular` (níveis).

## Fase 1, passo a passo (acabada)

- [x] 1. Repositório e "quem sai".
- [x] GitHub Actions a correr os testes em cada PR e no `main`.
- [x] 2a. O jogo: golos, tempo e fim do jogo.
- [x] 2b. Alterar o resultado depois do fim.
- [x] 2c. O jogo: golo de ouro, fila, pausa, anular e trocas.
- [x] 3. Quem ganha a pelada: pontos, desempates, plantel e marcadores.
- [x] 4. Níveis: primeiro iguais aos da referência, depois pela diferença de golos.
- [x] 5. Lista do WhatsApp e equipas equilibradas.

## Fase 2 (ecrãs)

- [x] Colar a lista, fazer equipas, trocar, escolher limites.
- [x] Jogo com golos, pausa, anular, golo de ouro, alterar resultado e terminar.
- [x] Tabela, e tudo guardado no telemóvel.
- [x] Textos para copiar para o grupo, iguais aos da referência e sem níveis.
- [x] Ver, corrigir e apagar peladas anteriores.
- [x] Cópia de segurança num ficheiro.
- [x] Juntar nomes da mesma pessoa.
- [x] Alguém que chega ou se vai embora a meio.
- [x] Instalar no telemóvel, usar sem rede e publicação automática. Online em ruivski.github.io/peladas.
- [x] Níveis à mão, de meio em meio, e a partir das respostas do formulário.
- [x] Separar os jogadores de nível 7,5 ou mais, em vez de 8,5.
- [x] Travão dos níveis a 1, em vez de 1,5.
- [x] Perfil de cada jogador, a partir da tabela.
- [x] Exemplo com jogadores inventados, em ruivski.github.io/peladas/?demo.
- [x] Imagem do resultado para partilhar no grupo, ao lado do texto de sempre e sem níveis.
- [x] Testar a partilha da imagem no Chrome do iPhone.
- [ ] Ao fim de umas 10 peladas: no perfil, com quem ganha mais.
- [ ] Ao fim de 10 a 15 peladas, confirmar o travão e o limite de 7,5 com os resultados verdadeiros.
- [ ] Botão para desligar o ajuste pelos resultados, só se fizer falta.

## Ideias para depois das primeiras peladas

- **A app acerta?** Gráfico só para mim: diferença de golos esperada e real, com os níveis calculados, os dados à mão e 50/50 (fase 5). A decidir: recalcular a previsão com as peladas anteriores ou guardá-la, porque mudar um nível à mão muda as previsões antigas.
- **Evolução dos níveis:** ao tocar num nome em Níveis, uma linha com o nível pelada a pelada, só para mim. Calcula-se do histórico, sem guardar nada. Só a partir de umas 5 a 10 peladas, porque antes quase não mexe. Corrigir uma pelada antiga ou o nível inicial muda a linha toda.
- **Melhores duplas:** quem ganha mais em conjunto, para o grupo todo, só com um mínimo de jogos juntos.

## Fases

Cada uma acaba com algo a funcionar.

1. **Lógica separada e testada.** TypeScript e testes do Node. Passar `parse`, `balance`, `rate`, `rank`, `stats` e as regras de `finish`/`next` para funções puras. Cada regra de `REGRAS.md` tem um teste, menos as que são só de ecrã.
2. **App igual à atual**, em cima dessa lógica, a guardar no telemóvel. Instalável e a funcionar sem rede. Online num endereço meu.
3. **Dados a sério**, em Supabase, por esta ordem: base de dados e API com testes de permissões; login e sincronização; link para os amigos verem sem conta; outra pessoa poder registar quando eu falto. Decidido: só a minha conta vê e muda os níveis; alguém novo começa em 5 até eu o acertar.
4. **Simulação no repositório**, reproduzível com um comando (`npm run simular`, já feito) e com os resultados numa tabela no README.
5. **Validação com peladas reais.** O modelo adivinha melhor do que dizer sempre 50/50? E do que os níveis dados à mão? Acertar também `golosPorNivel` e `variancia` em `src/niveis.ts`.
6. **README** com o problema, a arquitetura, os resultados e os limites. Feito, em inglês e em português.

## Problemas conhecidos da versão de referência

- O apito não toca se o ecrã bloquear.
- O jogo a decorrer só existe no browser onde começou.
- Quem está de fora a rodar conta como tendo feito o jogo todo.
- A base de dados só funciona dentro do claude.ai. O que lá está são testes.
- Nunca foi usada numa pelada real.
