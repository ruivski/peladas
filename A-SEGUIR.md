# A seguir

**Próximo passo (cerca de 30 minutos):** passo 2c, só a primeira parte: golo de ouro e fila. Ligar `jogo.ts` a `quemSai.ts` e criar o jogo seguinte.

Para ver o que já existe: `npm test` (regras) e `npm run tipos` (erros de tipos).

## Fase 1, passo a passo

- [x] 1. Repositório e "quem sai".
- [x] GitHub Actions a correr os testes em cada PR e no `main`.
- [x] 2a. O jogo: golos, tempo e fim do jogo.
- [x] 2b. Alterar o resultado depois do fim.
- [ ] 2c. O jogo: golo de ouro, fila, pausa, anular e trocas.
- [ ] 3. Quem ganha a pelada: pontos, desempates, plantel e marcadores.
- [ ] 4. Níveis: fórmula, pesos e recálculo do histórico.
- [ ] 5. Lista do WhatsApp e equipas equilibradas.

## Para a fase 2 (ecrãs)

- Botão "Alterar resultado" no ecrã de fim e no do golo de ouro: juntar ou tirar golos e, ao juntar, perguntar quem marcou.

## Erros da referência a corrigir na lógica nova

- Trocar jogadores depois de o jogo acabar, mas antes de "Próximo jogo", altera quem o jogou (passo 2).
- Anular um golo depois de uma pausa conta a pausa como tempo jogado (passo 2).
- "Foi engano" com o tempo já esgotado anula o fim do jogo em vez do golo (passo 2).
- Em listas sem "1.", nomes como "Rui Campos" e "Domingos" desaparecem, e "1 Tiago" fica com o número no nome (passo 5).

## Fases

Cada uma acaba com algo a funcionar.

1. **Lógica separada e testada.** TypeScript e testes do Node. Passar `parse`, `balance`, `rate`, `rank`, `stats` e as regras de `finish`/`next` para funções puras. Cada linha de `REGRAS.md` tem um teste.
2. **App igual à atual**, em cima dessa lógica, a guardar no telemóvel. Instalável e a funcionar sem rede. Online num endereço meu.
3. **Dados a sério.** Base de dados própria, com login. Os amigos veem a tabela sem ver os níveis.
4. **Simulação no repositório**, reproduzível com um comando e com gráfico no README.
5. **Validação com peladas reais.** O modelo adivinha melhor do que dizer sempre 50/50? E do que os níveis dados à mão?
6. **README** com o problema, a arquitetura, os resultados e os limites.

Exames no fim de janeiro: parar depois da fase 1 ou 2 é uma boa paragem.

## Problemas conhecidos da versão de referência

- O apito não toca se o ecrã bloquear.
- O jogo a decorrer só existe no browser onde começou.
- Quem está de fora a rodar conta como tendo feito o jogo todo.
- A base de dados só funciona dentro do claude.ai. O histórico real está lá e terá de ser importado.
- Nunca foi usada numa pelada real.
