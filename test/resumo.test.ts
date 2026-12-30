import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { golo as umGolo, type Golo, type Lado } from '../src/jogo.ts';
import type { JogoFeito } from '../src/pelada.ts';
import { resumoDaPelada } from '../src/resumo.ts';
import { golos } from './ajuda.ts';

const de = (lado: Lado, marcador: string): Golo => ({ ...umGolo(lado), marcador });
const EQUIPAS = [['Ana', 'Beto'], ['Caio', 'Duda'], ['Edu', 'Fia']];
const jogo = (a: number, b: number, marcados: Golo[], corrido = false): JogoFeito =>
  ({ a, b, golos: marcados, ouro: null, corrido, jogadores: { a: EQUIPAS[a]!, b: EQUIPAS[b]! } });
const pelada = (equipas: number, ...jogos: JogoFeito[]) => ({ equipas, jogos, terminada: true });

describe('Resumo para a imagem do grupo', () => {
  test('um só jogo: quem ganhou, o resultado e os marcadores por ordem', () => {
    const r = resumoDaPelada(pelada(2, jogo(0, 1, [de('b', 'Duda'), de('a', 'Beto'), de('a', 'Beto')], true)));
    assert.deepEqual(r.ganhou, { equipa: 0, plantel: ['Ana', 'Beto'] });
    assert.deepEqual(r.placar, { a: 0, b: 1, golosA: 2, golosB: 1 });
    assert.deepEqual(r.marcadores, [{ nome: 'Beto', golos: 2 }, { nome: 'Duda', golos: 1 }]);
  });

  test('empate e sem golos', () => {
    const r = resumoDaPelada(pelada(2, jogo(0, 1, [], true)));
    assert.equal(r.ganhou, null);
    assert.deepEqual(r.marcadores, []);
  });

  test('três equipas: classificação por pontos, sem resultado único', () => {
    const r = resumoDaPelada(pelada(3, jogo(0, 1, golos('b', 'b')), jogo(1, 2, golos('a', 'a'))));
    assert.equal(r.placar, null);
    assert.equal(r.ganhou?.equipa, 1);
    assert.deepEqual(r.linhas.map((l) => [l.equipa, l.pontos]), [[1, 6], [0, 0], [2, 0]]);
  });

  test('duas equipas com vários jogos mostram a classificação', () => {
    assert.equal(resumoDaPelada(pelada(2, jogo(0, 1, golos('a')), jogo(0, 1, golos('b')))).placar, null);
  });

  test('o autogolo e o golo sem marcador contam no resultado, mas não têm nome', () => {
    const r = resumoDaPelada(pelada(2, jogo(0, 1, [{ ...umGolo('a'), autogolo: true }, umGolo('a')], true)));
    assert.equal(r.placar?.golosA, 2);
    assert.deepEqual(r.marcadores, []);
  });
});
