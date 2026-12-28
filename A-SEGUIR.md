# A seguir

**Próximo passo (cerca de 30 minutos):** começar a fase 2. Escolher com que se fazem os ecrãs (2 opções e uma recomendação) e pôr o primeiro a funcionar: colar a lista e ver os nomes.

Para ver o que já existe: `npm test` (regras) e `npm run tipos` (erros de tipos).

## Fase 1, passo a passo (acabada)

- [x] 1. Repositório e "quem sai".
- [x] GitHub Actions a correr os testes em cada PR e no `main`.
- [x] 2a. O jogo: golos, tempo e fim do jogo.
- [x] 2b. Alterar o resultado depois do fim.
- [x] 2c. O jogo: golo de ouro, fila, pausa, anular e trocas.
- [x] 3. Quem ganha a pelada: pontos, desempates, plantel e marcadores.
- [x] 4. Níveis: primeiro iguais aos da referência, depois pela diferença de golos.
- [x] 5. Lista do WhatsApp e equipas equilibradas.

## Para a fase 2 (ecrãs)

- Botão "Alterar resultado" no ecrã de fim e no do golo de ouro: juntar ou tirar golos e, ao juntar, perguntar quem marcou.
- Escolher 2 ou 3 equipas e, com 2, pôr limite. Dar o nível de cada um, de meio em meio.
- Botão para ligar e desligar o ajuste dos níveis pelos resultados: desligado, é calcular os níveis sem jogos.
- Guardar a data de cada pelada.
- Textos para copiar para o grupo, iguais aos de agora e sem níveis.
- Pedir confirmação quando "Anular" volta ao jogo anterior e o novo já começou ou acabou, porque esse jogo perde-se.

## Erros da referência

Os quatro que encontrámos estão corrigidos na lógica nova. Falta ligá-la aos ecrãs, na fase 2.

## Fases

Cada uma acaba com algo a funcionar.

1. **Lógica separada e testada.** TypeScript e testes do Node. Passar `parse`, `balance`, `rate`, `rank`, `stats` e as regras de `finish`/`next` para funções puras. Cada regra de `REGRAS.md` tem um teste, menos as que são só de ecrã.
2. **App igual à atual**, em cima dessa lógica, a guardar no telemóvel. Instalável e a funcionar sem rede. Online num endereço meu.
3. **Dados a sério.** Base de dados própria, com login. Os amigos veem a tabela sem ver os níveis.
4. **Simulação no repositório**, reproduzível com um comando (`npm run simular`, já feito) e com gráfico no README (falta).
5. **Validação com peladas reais.** O modelo adivinha melhor do que dizer sempre 50/50? E do que os níveis dados à mão? Acertar também `golosPorNivel` e `variancia` em `src/niveis.ts`.
6. **README** com o problema, a arquitetura, os resultados e os limites.

Exames no fim de janeiro: parar depois da fase 1 ou 2 é uma boa paragem.

## Problemas conhecidos da versão de referência

- O apito não toca se o ecrã bloquear.
- O jogo a decorrer só existe no browser onde começou.
- Quem está de fora a rodar conta como tendo feito o jogo todo.
- A base de dados só funciona dentro do claude.ai. O histórico real está lá e terá de ser importado. Os níveis mais antigos (`level`) estão de 1 a 5 e têm de ser convertidos, como em `base` na referência.
- Nunca foi usada numa pelada real.
