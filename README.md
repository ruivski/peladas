# Peladas

English | [Português](README.pt.md)

Mobile web app that organises futsal games between friends ("peladas" in Portuguese). Paste the WhatsApp list and it makes balanced teams, runs the clock, records goals, decides which team leaves the pitch and says who won.

**[Try the demo](https://ruivski.github.io/peladas/?demo)**, with invented players and nothing saved, or [open the app](https://ruivski.github.io/peladas). The interface is in Portuguese.

<p>
  <img src="docs/equipas.png" width="240" alt="Teams made from the pasted list">
  <img src="docs/jogo.png" width="240" alt="Live game with clock and score">
  <img src="docs/tabela.png" width="240" alt="Player standings">
</p>

When it ends, the result can be shared with the WhatsApp group as an image, drawn on the phone itself. Each player has a profile with their latest sessions, wins, draws, losses and goals.

<p>
  <img src="docs/imagem.png" height="480" alt="Result image with the winner, the standings and the scorers">
  <img src="docs/perfil.png" height="480" alt="Player profile with recent form, totals and past sessions">
</p>

## Why

A group of friends always has the same arguments: unbalanced teams, who leaves after a draw, and who won in the end. The app follows [the group's own rules](REGRAS.md) (in Portuguese). It is made for one-handed use at the side of the pitch and works offline.

## How it is built

TypeScript, React and Vite. React is the only library in the app itself.

- **`src/`**: the logic, as pure functions. It knows nothing about the screen, the network or the clock: time and randomness are passed in as parameters, so the rules can be tested without a browser.
- **`app/`**: the screens, in React.
- **`simulacao/`**: compares ways of rating the players.
- **`referencia/`**: the first version, in a single HTML file made with Claude. Kept for comparison, not used by the app.
- **Totals are never stored.** Standings, ratings and winners are always calculated from the games, so correcting or deleting an old session never leaves wrong totals.
- **Offline:** a hand-written service worker keeps the app on the phone. The page never reloads itself to update during a session.
- **Tests:** 197 automated tests cover the logic. GitHub Actions runs them, with type checking and the build, on every pull request and before every release.

The main decisions, with alternatives and reasons, are in [DECISOES.md](DECISOES.md) (in Portuguese).

## Hardest problem: rating the players

Teams are balanced with a rating from 1 to 10 for each player, but only team results are known. Ratings come from a ridge regression on goal difference: the ones that best explain all the results without moving far from the starting values.

`npm run simular` compares it with the Elo-style system used before, in 100 invented groups of 18 players. This is the correlation between calculated and true ratings after 40 sessions (1 is perfect):

| Scenario | Elo-style | Regression |
|---|---|---|
| No starting ratings | 0.72 | 0.79 |
| Starting ratings, sessions of 10 players | 0.81 | 0.84 |
| Starting ratings, sessions of 15 players | 0.87 | 0.85 |

It is better in the first two and slightly worse in the last. The simulated goals follow rules similar to the ones the regression assumes, which favours it. It still has to be checked with real games.

## Running it

Needs Node 24.

```
npm install
npm run dev      # opens the app
npm test         # tests of the rules
npm run tipos    # type checking
npm run simular  # comparison of the rating systems
```

## Limits

- It has not been used in a real session yet.
- Data stays only on the phone that records it. It can be saved to a file and merged on another phone. The next step is a shared database.
- If someone joins a team halfway through a game, the result of the whole game counts for them, including what happened before they arrived.

## How it was made

Most of the code was written with AI (Claude Code). My role was to make almost all the decisions, based on the group's real needs and in agreement with the players. They are recorded in this repository.
