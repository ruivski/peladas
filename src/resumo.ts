import { resultado } from './jogo.ts';
import { classificacao, tabelaDeJogadores, vencedor, type LinhaEquipa, type LinhaJogador, type PeladaJogada } from './tabela.ts';

/** O que se mostra ao grupo de uma pelada, em texto ou em imagem. Aqui nunca entram níveis. */
export type Resumo = {
  /** `null` se acabou empatada. */
  ganhou: Pick<LinhaEquipa, 'equipa' | 'plantel'> | null;
  /** O resultado, se foi um só jogo entre duas equipas. Aí os pontos não dizem nada. */
  placar: { a: number; b: number; golosA: number; golosB: number } | null;
  linhas: readonly LinhaEquipa[];
  /** Quem marcou, do que marcou mais para o que marcou menos. */
  marcadores: readonly Pick<LinhaJogador, 'nome' | 'golos'>[];
};

export function resumoDaPelada(pelada: PeladaJogada): Resumo {
  const linhas = classificacao(pelada.jogos, pelada.equipas);
  const primeira = vencedor(linhas);
  const [jogo, segundo] = pelada.jogos;
  const golos = jogo && resultado(jogo);
  return {
    ganhou: primeira && { equipa: primeira.equipa, plantel: primeira.plantel },
    placar: pelada.equipas === 2 && jogo && golos && !segundo ? { a: jogo.a, b: jogo.b, golosA: golos.a, golosB: golos.b } : null,
    linhas,
    marcadores: tabelaDeJogadores([pelada], { coluna: 'golos', crescente: false })
      .filter((l) => l.golos > 0).map(({ nome, golos }) => ({ nome, golos })),
  };
}
