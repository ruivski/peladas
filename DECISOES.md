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

## 27 de dezembro de 2026, fase 1

- **TypeScript para a lógica.** Alternativas: JavaScript puro (zero dependências, sem verificação de tipos) ou Java (obrigava a ter servidor ou a repetir a lógica no browser). O jogo tem de correr no telemóvel, sem rede.
- **Testes do próprio Node** em vez de Vitest. O Node 24 já corre testes em TypeScript, por isso o Vitest era uma peça a mais. Dependências, só de desenvolvimento: `typescript` e `@types/node`.
- **Estado + ação → novo estado**, com funções puras. Alternativa: guardar todos os eventos e recalcular, melhor para ver o jogo em vários telemóveis, mas mais complexo e ainda sem necessidade.
- **Corrigir na lógica nova os erros da referência**, em vez de os copiar. Estão listados em `A-SEGUIR.md`.
- **Escrever em `REGRAS.md` o que só estava no código**: fim antecipado, 2 equipas com limite, trocas, jogadores de nível 8,5 ou mais e o significado de `jogos` na fórmula.
- **`SOBRE-MIM.md` fora do git**, por ser pessoal. O repositório há de ser público.
- **Um PR por passo**, com o merge feito por mim depois de o ler. Alternativa: commits diretos no `main`, mais rápido, mas sem momento de revisão.
- **GitHub Actions antes do resto da lógica**, para cada PR mostrar os testes a passar. Corre nos PRs e no `main`, não em todos os ramos, para não correr tudo a dobrar.
- **O resultado conta-se da lista de golos**, em vez de guardar os dois números à parte como na referência. Assim nunca podem discordar.
- **Um golo depois de o tempo acabar não conta.** Na referência ainda contava se fosse tocado antes de o ecrã dar pelo fim (até 0,2 segundos, ou mais ao desbloquear o telemóvel). Agora decide o relógio, não o ecrã.

## Por decidir

- Onde guardar os dados: serviço pronto (tipo Supabase, mais rápido) ou API própria em Java com PostgreSQL (mais trabalho, mostra mais num CV).
- Se os amigos têm conta ou só um link para ver.
