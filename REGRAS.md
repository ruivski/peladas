# Regras

## Número de jogadores

| Jogadores | Normal | Notas |
|---|---|---|
| 10 a 12 | 2 equipas, jogo corrido | Com 11 ou 12, quem está a mais fica de fora a rodar |
| 15 | 3 equipas de 5, a rodar | Cerca de hora e meia, muitos jogos curtos |

A app escolhe sozinha, mas dá sempre para trocar o número de equipas e, com duas, pôr limite. Na versão atual, mais de 12 jogadores dá 3 equipas.

## A rodar (3 equipas)

- O jogo acaba aos 2 golos ou aos 5 minutos (os dois valores são configuráveis).
- Com vencedor, incluindo 1-0 aos 5 minutos, sai quem perdeu.
- Empate aos 5 minutos: sai a equipa que está há mais tempo em campo.
- Empate no primeiro jogo do dia: golo de ouro só para ver quem fica. Conta como empate na tabela.
- Quem sai vai para o fim da fila.

## Corrido (2 equipas)

- Um só jogo por pelada, sem limite de golos nem de tempo. Termina quando se carrega em "Terminar pelada".

## Quem ganha a pelada

- 3 pontos por vitória, 1 por empate.
- Desempate: diferença de golos, depois golos marcados. Tudo igual: ninguém ganha.
- Ganha o conjunto de jogadores que fez pelo menos metade dos jogos dessa equipa.

## Golos

- O golo de ouro conta para o marcador, mas não para o resultado.
- Autogolo conta para a equipa e para ninguém na lista de marcadores.

## Níveis

- De 1 a 10, de meio em meio. O nível dado à mão é só o ponto de partida; sem nada, 5.
- As equipas equilibram-se pela média.
- Ajustam-se pelos resultados, tipo Elo (`rate` e `peso` em `referencia/index.html`):
  - `esperado = 1 / (1 + 10^((média adversária - média própria) / 4,5))`
  - `ajuste = peso × max(0,135; 0,55 / (1 + jogos/15)) × (resultado - esperado)`
  - peso: 1 num jogo com limite; 3 a 5 num corrido, conforme a diferença de golos.
- São sempre recalculados a partir do histórico todo, nunca guardados.
