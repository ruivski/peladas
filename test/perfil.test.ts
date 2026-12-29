import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Golo, Lado } from '../src/jogo.ts';
import {
  acabarJogo, apitar, golo, jogosFeitos, novaPelada, quemMarcou, trocarJogadores, type JogoFeito,
} from '../src/pelada.ts';
import { perfilDe } from '../src/perfil.ts';
import { tabelaDeJogadores } from '../src/tabela.ts';
import { golos, sorteioCom } from './ajuda.ts';

const EQUIPAS = [['Ana', 'Beto'], ['Caio', 'Duda'], ['Edu', 'Flor']];
const de = (lado: Lado, marcador: string): Golo => ({ lado, marcador, autogolo: false });
/** `jogo(0, 1, 2, 1)` é 2-1, sem se saber quem marcou. */
function jogo(a: number, b: number, golosA: number, golosB: number, extra: Partial<JogoFeito> = {}): JogoFeito {
  const lados: Lado[] = [...Array<Lado>(golosA).fill('a'), ...Array<Lado>(golosB).fill('b')];
  return { a, b, golos: golos(...lados), ouro: null, corrido: false, jogadores: { a: EQUIPAS[a]!, b: EQUIPAS[b]! }, ...extra };
}
const pelada = (quando: number, ...jogos: JogoFeito[]) => ({ quando, equipas: 3, jogos, terminada: true });
const desfecho = (nome: string, ...jogos: JogoFeito[]) => perfilDe([pelada(1, ...jogos)], nome).peladas[0]?.desfecho;

describe('Perfil do jogador', () => {
  test('ganha quem é da equipa em primeiro; as outras perdem', () => {
    const jogos = [jogo(0, 1, 2, 0), jogo(0, 2, 0, 1), jogo(2, 1, 0, 1), jogo(0, 1, 3, 0)];
    assert.deepEqual(['Ana', 'Caio', 'Edu'].map((n) => desfecho(n, ...jogos)), ['vitoria', 'derrota', 'derrota']);
    const { equipa, lugar, jogos: dela } = perfilDe([pelada(1, ...jogos)], 'Ana').peladas[0]!;
    assert.deepEqual([equipa, lugar], [0, 1]);
    assert.deepEqual(dela.map((j) => [j.desfecho, j.marcados, j.sofridos, j.contra]),
      [['vitoria', 2, 0, 1], ['derrota', 0, 1, 2], ['vitoria', 3, 0, 1]]);
  });

  test('empatadas em tudo no primeiro lugar: empate para essas, derrota para a outra', () => {
    const jogos = [jogo(0, 2, 1, 0), jogo(1, 2, 1, 0)];
    assert.deepEqual(['Ana', 'Caio', 'Edu'].map((n) => desfecho(n, ...jogos)), ['empate', 'empate', 'derrota']);
  });

  test('quem jogou menos de metade dos jogos da equipa que ganhou não tem vitória nem derrota', () => {
    const com = (...a: string[]) => jogo(0, 1, 1, 0, { jogadores: { a, b: EQUIPAS[1]! } });
    const jogos = [com('Ana', 'Beto'), com('Ana', 'Beto'), com('Ana', 'Gil')];
    assert.equal(desfecho('Gil', ...jogos), 'nao-conta');
    const { vitorias, derrotas, acabadas } = perfilDe([pelada(1, ...jogos)], 'Gil');
    assert.deepEqual([vitorias, derrotas, acabadas], [0, 0, 1]);
  });

  test('quem mudou de equipa fica com aquela em que jogou mais, se não ganhou por outra', () => {
    const trocado = { jogadores: { a: ['Beto', 'Caio'], b: EQUIPAS[2]! } };
    const jogos = [jogo(0, 1, 2, 0), jogo(0, 1, 2, 0), jogo(0, 2, 2, 0, trocado)];
    const { equipa, desfecho: como } = perfilDe([pelada(1, ...jogos)], 'Caio').peladas[0]!;
    assert.deepEqual([equipa, como], [1, 'derrota']);
  });

  test('os golos contam com o de ouro e sem autogolos', () => {
    const j = jogo(0, 1, 0, 0, {
      golos: [de('a', 'Ana'), { lado: 'b', marcador: null, autogolo: true }], ouro: de('a', 'Ana'),
    });
    const [p] = perfilDe([pelada(1, j)], 'ana').peladas;
    assert.deepEqual([p!.golos, p!.jogos[0]!.ouro, p!.jogos[0]!.desfecho], [2, true, 'empate']);
  });

  test('da mais recente para a mais antiga, com a média e a melhor', () => {
    const com = (n: number) => jogo(0, 1, 0, 0, { golos: Array.from({ length: n }, () => de('a', 'Ana')) });
    const perfil = perfilDe([pelada(1, com(3)), pelada(2, com(3)), pelada(3, jogo(1, 2, 1, 0)), pelada(4, com(0))], 'Ana');
    assert.deepEqual(perfil.peladas.map((p) => p.quando), [4, 2, 1], 'na terceira não jogou');
    assert.equal(perfil.golosPorPelada, 2);
    assert.equal(perfil.melhor?.quando, 2);
  });

  test('a pelada a decorrer só soma os golos', () => {
    const atual = { equipas: 3, terminada: false, jogos: [jogo(0, 1, 0, 0, { golos: [de('a', 'Ana')] })] };
    const perfil = perfilDe([pelada(1, jogo(0, 1, 2, 0)), atual], 'Ana');
    assert.deepEqual([perfil.acabadas, perfil.vitorias, perfil.golos, perfil.golosPorPelada], [1, 1, 1, 0]);
    assert.deepEqual([perfil.peladas[0]!.quando, perfil.peladas[0]!.desfecho], [null, null]);
    assert.equal(perfil.melhor, null);
  });

  test('quem marca e é trocado para a equipa de fora fica com o golo, mas não com o jogo', () => {
    const inicio = golo(apitar(novaPelada(EQUIPAS, { golos: 2, minutos: 5 }), 0), 'a', 1000);
    const trocada = trocarJogadores(quemMarcou(inicio, 'Ana'), { equipa: 0, posicao: 0 }, { equipa: 2, posicao: 0 });
    const primeiro = jogosFeitos(acabarJogo(trocada, 2000));
    const golosNaTabela = (p: ReturnType<typeof pelada>) =>
      tabelaDeJogadores([p], { coluna: 'golos', crescente: false }).find((l) => l.nome === 'Ana')?.golos;

    const soMarcou = pelada(1, ...primeiro);
    assert.deepEqual([perfilDe([soMarcou], 'Ana').golos, golosNaTabela(soMarcou)], [1, 1], 'mesmo sem outro jogo');

    const jogouDepois = pelada(1, ...primeiro, jogo(0, 2, 1, 0, { jogadores: { a: ['Edu', 'Beto'], b: ['Ana', 'Flor'] } }));
    const perfil = perfilDe([jogouDepois], 'Ana');
    assert.deepEqual([perfil.golos, perfil.peladas[0]!.golos, golosNaTabela(jogouDepois)], [1, 1, 1]);
    assert.equal(perfil.peladas[0]!.jogos.length, 1);
  });

  test('bate sempre certo com a tabela', () => {
    const sorteio = sorteioCom(4);
    const ate = (n: number) => Math.floor(sorteio() * n);
    const todos = EQUIPAS.flat();
    const peladas = Array.from({ length: 60 }, (_, quando) => pelada(quando, ...Array.from({ length: 1 + ate(7) }, () => {
      const a = ate(3);
      const b = (a + 1 + ate(2)) % 3;
      // De vez em quando, alguém joga por outra equipa.
      const emprestado = todos[ate(6)]!;
      const daB = EQUIPAS[b]!.filter((n) => n !== emprestado);
      const jogadores = { a: [...new Set([...EQUIPAS[a]!, ...(ate(3) === 0 ? [emprestado] : [])])], b: daB };
      return jogo(a, b, 0, 0, { jogadores, golos: Array.from({ length: ate(4) }, () => (ate(2) ? de('a', jogadores.a[0]!) : golos('b')[0]!)) });
    })));
    for (const linha of tabelaDeJogadores(peladas, { coluna: 'golos', crescente: false })) {
      const p = perfilDe(peladas, linha.nome);
      assert.deepEqual([p.vitorias, p.acabadas, p.golos], [linha.vitorias, linha.peladas, linha.golos], linha.nome);
      assert.equal(p.vitorias + p.empates + p.derrotas + p.peladas.filter((x) => x.desfecho === 'nao-conta').length, p.acabadas);
    }
  });
});
