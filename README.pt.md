# Peladas

[English](README.md) | Português

App de telemóvel para organizar peladas de futsal entre amigos. Cola-se a lista do WhatsApp e a app faz equipas equilibradas, conta o tempo, regista os golos, decide que equipa sai e diz quem ganhou.

**[Experimentar o exemplo](https://ruivski.github.io/peladas/?demo)**, com jogadores inventados e sem guardar nada, ou [abrir a app](https://ruivski.github.io/peladas).

<p>
  <img src="docs/equipas.png" width="240" alt="Equipas feitas a partir da lista">
  <img src="docs/jogo.png" width="240" alt="Jogo a decorrer, com tempo e marcador">
  <img src="docs/tabela.png" width="240" alt="Tabela de jogadores">
</p>

No fim, partilha-se o resultado no grupo do WhatsApp numa imagem, desenhada no próprio telemóvel. Cada jogador tem um perfil com as últimas peladas, vitórias, empates, derrotas e golos.

<p>
  <img src="docs/imagem.png" height="480" alt="Imagem do resultado com quem ganhou, a classificação e os marcadores">
  <img src="docs/perfil.png" height="480" alt="Perfil de um jogador, com a forma recente, os totais e as peladas">
</p>

## Porquê

Num grupo de amigos há sempre as mesmas discussões: equipas desequilibradas, quem sai quando empata e quem é que ganhou afinal. A app segue [as regras do grupo](REGRAS.md). Foi feita para se usar com uma mão, à beira do campo, e funciona sem rede.

## Como está feita

TypeScript, React e Vite. O React é a única biblioteca dentro da app.

- **`src/`**: a lógica, em funções puras. Não conhece o ecrã, a rede nem o relógio: o tempo e o sorteio entram como parâmetros, por isso as regras testam-se sem browser.
- **`app/`**: os ecrãs, em React.
- **`simulacao/`**: compara maneiras de calcular os níveis dos jogadores.
- **`referencia/`**: a primeira versão, num só ficheiro HTML feito com o Claude. Fica para comparar, a app não a usa.
- **Os totais não se guardam.** Tabela, níveis e vencedores calculam-se sempre a partir dos jogos, por isso corrigir ou apagar uma pelada antiga nunca deixa contas erradas.
- **Sem rede:** um service worker escrito à mão guarda a app no telemóvel. A página nunca se recarrega sozinha para atualizar a meio de uma pelada.
- **Testes:** 197 testes automáticos cobrem a lógica. O GitHub Actions corre-os, com a verificação de tipos e o build, em cada pull request e antes de cada publicação.

As principais decisões, com alternativas e motivos, estão em [DECISOES.md](DECISOES.md).

## O problema mais difícil: os níveis dos jogadores

As equipas equilibram-se por um nível de 1 a 10 para cada jogador, mas só se sabem os resultados das equipas. Os níveis saem de uma regressão ridge sobre a diferença de golos: são os que melhor explicam todos os resultados sem fugir muito dos valores iniciais.

`npm run simular` compara-a com o sistema tipo Elo que havia antes, em 100 grupos inventados de 18 jogadores. Esta é a correlação entre os níveis calculados e os verdadeiros ao fim de 40 peladas (1 é perfeito):

| Cenário | Tipo Elo | Regressão |
|---|---|---|
| Sem níveis iniciais | 0,72 | 0,79 |
| Com níveis iniciais, peladas de 10 | 0,81 | 0,84 |
| Com níveis iniciais, peladas de 15 | 0,87 | 0,85 |

É melhor nos dois primeiros e um pouco pior no último. Os golos simulados seguem regras parecidas com as que a regressão assume, o que a favorece. Falta confirmar com peladas reais.

## Correr

Precisa do Node 24.

```
npm install
npm run dev      # abre a app
npm test         # testes das regras
npm run tipos    # verificação de tipos
npm run simular  # comparação dos sistemas de níveis
```

## Limites

- Ainda não foi usada numa pelada a sério.
- Os dados ficam só no telemóvel de quem regista. Dá para os guardar num ficheiro e juntá-los noutro telemóvel. O próximo passo é uma base de dados partilhada.
- Se alguém entrar numa equipa a meio de um jogo, o resultado do jogo inteiro conta para ele, mesmo o que aconteceu antes de chegar.

## Como foi feito

A maior parte do código foi escrita com IA (Claude Code). O meu papel foi tomar quase todas as decisões, a partir das necessidades reais do grupo e em acordo com quem joga. Estão registadas neste repositório.
