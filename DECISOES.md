# Decisões

Formato: o que se escolheu, alternativas, motivo.

## Dezembro de 2026, versão de referência

- **Colar a lista do WhatsApp** em vez de inscrições na app. Tirar o pessoal do grupo era a parte mais difícil.
- **Equilibrar pela média**, não pela soma. O jogador a mais roda, por isso não há vantagem numérica. Chegou a estar pela soma e foi corrigido.
- **Equipas por tentativa aleatória** (4000 divisões, fica a melhor) em vez de solução exata. Chega para 15 jogadores e dá equipas diferentes de cada vez.
- **Pontos totais** para decidir a pelada, em vez de média por jogo. Quem fica em campo joga mais, mas isso faz parte do bota-fora.
- **Níveis recalculados do histórico.** Corrigir ou apagar um jogo corrige tudo, e mudar a fórmula não estraga dados.
- **Corrido vale 3 a 5 jogos curtos.** É uma escolha, não saiu de dados. Na simulação quase não melhora a ordem dos jogadores (0,63 contra 0,62 ao fim de 10 peladas); serve para os níveis mexerem a um ritmo parecido nos dois formatos.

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

## Por decidir

- Onde guardar os dados: serviço pronto (tipo Supabase, mais rápido) ou API própria em Java com PostgreSQL (mais trabalho, mostra mais num CV).
- Se os amigos têm conta ou só um link para ver.
