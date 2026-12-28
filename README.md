# Peladas

App de telemóvel para organizar peladas de futsal entre amigos: https://ruivski.github.io/peladas

Cola-se a lista do WhatsApp e a app faz equipas equilibradas, conta o tempo, regista os golos, diz que equipa sai e quem ganhou no fim. Foi feita para se usar com uma mão, à beira do campo, e funciona sem rede.

## Porquê

Num grupo de amigos há sempre as mesmas discussões: equipas desequilibradas, quem sai quando empata e quem é que ganhou afinal. As [regras](REGRAS.md) são as do grupo, e cada uma que se pode testar tem um teste.

## Como está feita

- **`src/`**: a lógica, em funções puras. Não conhece o ecrã, a rede nem o relógio: o tempo e o sorteio entram como parâmetros, por isso tudo se testa sem simular nada.
- **`app/`**: os ecrãs, em React.
- **`simulacao/`**: compara maneiras de calcular os níveis dos jogadores.
- **Os totais não se guardam.** Tabela, níveis e vencedores calculam-se sempre a partir dos jogos, por isso corrigir ou apagar uma pelada antiga nunca deixa contas erradas.
- **Sem rede:** um service worker guarda a app no telemóvel. Uma versão nova nunca entra a meio de uma pelada.

O porquê de cada escolha, com as alternativas, está em [DECISOES.md](DECISOES.md).

## Níveis

As equipas equilibram-se por um nível de 1 a 10, ajustado pela diferença de golos entre equipas com uma regressão ridge. Em simulação, sem níveis dados à mão, a correlação com o nível verdadeiro ao fim de 20 peladas é de 0,68, contra 0,57 do Elo que havia antes. Falta validar com peladas reais. Repete-se com `npm run simular`.

## Correr

Precisa do Node 24.

```
npm install
npm run dev      # abre a app
npm test         # testes das regras
npm run tipos    # verificação de tipos
npm run simular  # comparação dos níveis
```

## Limites

- Os dados ficam só no telemóvel de quem regista. Dá para guardar uma cópia num ficheiro e juntá-la noutro telemóvel. O próximo passo é uma base de dados partilhada.
- Quem entra a meio de um jogo conta como se o tivesse feito todo.

## Como foi feito

A maior parte do código foi escrita com IA (Claude Code). As regras e as decisões são minhas, e estão escritas neste repositório.
