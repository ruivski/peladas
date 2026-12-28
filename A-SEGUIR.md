# A seguir

**Próximo passo (cerca de 30 minutos):** tornar o repositório público, ligar o Pages (Settings, Pages, Source: GitHub Actions), correr o workflow e instalar a app no telemóvel. Depois, o formulário dos níveis, antes da primeira pelada a sério.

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
- [x] Instalar no telemóvel, usar sem rede e publicação automática. Falta ligar o Pages.
- [ ] Níveis à mão, de meio em meio, e um botão para ligar e desligar o ajuste pelos resultados. Até lá, todos começam em 5.
- [ ] Níveis iniciais por formulário: importar as respostas do Google Forms. Sem se avaliar a si próprio, com "nunca joguei com ele" e com poucas respostas a valerem menos. Rever então o travão em `src/niveis.ts`.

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
