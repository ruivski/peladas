# Peladas

[English](#english) | [Português](#português)

**[Demo](https://ruivski.github.io/peladas/?demo)** | **[App](https://ruivski.github.io/peladas)**

<p>
  <img src="docs/equipas.png" width="240" alt="Equipas feitas a partir da lista / Teams made from the pasted list">
  <img src="docs/jogo.png" width="240" alt="Jogo a decorrer, com tempo e marcador / Live game with clock and score">
  <img src="docs/tabela.png" width="240" alt="Tabela de jogadores / Player standings">
</p>

## English

Mobile web app that organises futsal games between friends. Paste the WhatsApp list and it makes balanced teams, runs the clock, records goals, decides which team leaves the pitch and who won. It is made for one-handed use at the side of the pitch and works offline. The interface is in Portuguese.

- **Try it:** the [demo](https://ruivski.github.io/peladas/?demo) opens with invented players and past games. Nothing is saved.
- **Stack:** TypeScript, React, Vite, a hand-written service worker, the Node.js test runner and GitHub Actions, which runs the tests before every release.
- **Design:** the game logic is pure functions, with time and randomness passed in as parameters, so the rules can be tested without a browser. Standings and ratings are always recalculated from the games, never stored.
- **Hardest problem:** rating players when only team results are known. Ratings come from a ridge regression on goal difference. In simulations, with no initial ratings, their correlation with the true ratings after 20 sessions was 0.66, against 0.57 for the previous Elo-style system. This still has to be checked with real games.
- **How it was built:** most of the code was written with AI (Claude Code). The rules and decisions are mine, and are recorded in [DECISOES.md](DECISOES.md) (in Portuguese).

## Português

App de telemóvel para organizar peladas de futsal entre amigos. O [exemplo](https://ruivski.github.io/peladas/?demo) abre com jogadores inventados e não guarda nada.

Cola-se a lista do WhatsApp e a app faz equipas equilibradas, conta o tempo, regista os golos, diz que equipa sai e quem ganhou no fim. Foi feita para se usar com uma mão, à beira do campo, e funciona sem rede.

### Porquê

Num grupo de amigos há sempre as mesmas discussões: equipas desequilibradas, quem sai quando empata e quem é que ganhou afinal. As [regras](REGRAS.md) são as do grupo, e cada uma que se pode testar tem um teste.

### Como está feita

- **`src/`**: a lógica, em funções puras. Não conhece o ecrã, a rede nem o relógio: o tempo e o sorteio entram como parâmetros, por isso tudo se testa sem simular nada.
- **`app/`**: os ecrãs, em React.
- **`simulacao/`**: compara maneiras de calcular os níveis dos jogadores.
- **Os totais não se guardam.** Tabela, níveis e vencedores calculam-se sempre a partir dos jogos, por isso corrigir ou apagar uma pelada antiga nunca deixa contas erradas.
- **Sem rede:** um service worker guarda a app no telemóvel. Uma versão nova nunca entra a meio de uma pelada.

O porquê de cada escolha, com as alternativas, está em [DECISOES.md](DECISOES.md).

### Níveis

As equipas equilibram-se por um nível de 1 a 10, ajustado pela diferença de golos entre equipas com uma regressão ridge. Em simulação, sem níveis dados à mão, a correlação com o nível verdadeiro ao fim de 20 peladas é de 0,66, contra 0,57 do Elo que havia antes. Falta validar com peladas reais. Repete-se com `npm run simular`.

### Correr

Precisa do Node 24.

```
npm install
npm run dev      # abre a app
npm test         # testes das regras
npm run tipos    # verificação de tipos
npm run simular  # comparação dos níveis
```

### Limites

- Os dados ficam só no telemóvel de quem regista. Dá para guardar uma cópia num ficheiro e juntá-la noutro telemóvel. O próximo passo é uma base de dados partilhada.
- Quem entra a meio de um jogo conta como se o tivesse feito todo.

### Como foi feito

A maior parte do código foi escrita com IA (Claude Code). As regras e as decisões são minhas, e estão escritas neste repositório.
