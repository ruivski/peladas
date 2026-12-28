import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { type Golo, type Lado } from '../src/jogo.ts';
import type { JogoFeito } from '../src/pelada.ts';
import { classificacao, tabelaDeJogadores, vencedor, type PeladaJogada } from '../src/tabela.ts';
import { golos } from './ajuda.ts';

const EQUIPAS = [['Ana', 'Beto'], ['Caio', 'Duda'], ['Edu', 'Flor']];

/** Um jogo acabado entre duas equipas. `jogo(0, 1, 2, 1)` é 2-1. */
function jogo(a: number, b: number, golosA: number, golosB: number, extra: Partial<JogoFeito> = {}): JogoFeito {
  const lados: Lado[] = [...Array<Lado>(golosA).fill('a'), ...Array<Lado>(golosB).fill('b')];
  return {
    a, b, golos: golos(...lados), ouro: null, corrido: false,
    jogadores: { a: EQUIPAS[a]!, b: EQUIPAS[b]! }, ...extra,
  };
}
const de = (lado: Lado, marcador: string): Golo => ({ lado, marcador, autogolo: false });
const pelada = (...jogos: JogoFeito[]): PeladaJogada => ({ equipas: 3, jogos, terminada: true });
const ganhou = (...jogos: JogoFeito[]) => vencedor(classificacao(jogos, 3))?.equipa ?? null;

describe('Quem ganha a pelada', () => {
  test('3 pontos por vitória, 1 por empate, 0 por derrota', () => {
    const tabela = classificacao([jogo(0, 1, 2, 0), jogo(0, 2, 1, 1)], 3);
    assert.deepEqual(tabela.map((l) => [l.equipa, l.pontos]), [[0, 4], [2, 1], [1, 0]]);
    assert.deepEqual(tabela[0], {
      equipa: 0, jogos: 2, vitorias: 1, empates: 1, derrotas: 0, marcados: 3, sofridos: 1, pontos: 4,
      plantel: ['Ana', 'Beto'],
    });
  });

  test('mesmos pontos: ganha quem tem melhor diferença de golos', () => {
    assert.equal(ganhou(jogo(0, 2, 2, 1), jogo(1, 2, 2, 0)), 1);
  });

  test('mesmos pontos e diferença: ganha quem marcou mais', () => {
    assert.equal(ganhou(jogo(0, 2, 1, 0), jogo(1, 2, 2, 1)), 1);
  });

  test('tudo igual: ninguém ganha', () => {
    assert.equal(ganhou(jogo(0, 2, 1, 0), jogo(1, 2, 1, 0)), null);
    assert.equal(ganhou(), null);
  });

  test('empate mais atrás na tabela não tira a vitória a quem vai à frente', () => {
    assert.equal(ganhou(jogo(0, 1, 2, 0), jogo(0, 2, 2, 0)), 0);
  });

  test('o golo de ouro não conta para o resultado: continua a ser empate', () => {
    const tabela = classificacao([jogo(0, 1, 1, 1, { ouro: de('a', 'Ana') })], 2);
    assert.deepEqual(tabela.map((l) => [l.pontos, l.marcados]), [[1, 1], [1, 1]]);
  });

  test('ganha quem fez pelo menos metade dos jogos da equipa', () => {
    const com = (...a: string[]) => jogo(0, 1, 1, 0, { jogadores: { a, b: EQUIPAS[1]! } });
    const metade = classificacao([com('Ana', 'Beto'), com('Ana', 'Edu')], 2);
    assert.deepEqual(vencedor(metade)?.plantel, ['Ana', 'Beto', 'Edu']);
    const menos = classificacao([com('Ana', 'Beto'), com('Ana', 'Edu'), com('Ana', 'Edu')], 2);
    assert.deepEqual(vencedor(menos)?.plantel, ['Ana', 'Edu']);
  });
});

describe('Tabela de jogadores', () => {
  const linha = (nome: string, ...peladas: PeladaJogada[]) =>
    tabelaDeJogadores(peladas, 'golos').find((l) => l.nome === nome);

  test('o golo de ouro conta para quem o marcou', () => {
    const p = pelada(jogo(0, 1, 0, 0, { golos: [de('a', 'Ana'), de('b', 'Caio')], ouro: de('a', 'Ana') }));
    assert.equal(linha('Ana', p)?.golos, 2);
    assert.equal(linha('Ana', p)?.empates, 1);
  });

  test('autogolos e golos sem marcador não contam para ninguém', () => {
    const autogolo: Golo = { lado: 'a', marcador: null, autogolo: true };
    const tabela = tabelaDeJogadores([pelada(jogo(0, 1, 0, 0, { golos: [autogolo, ...golos('a')] }))], 'golos');
    assert.deepEqual(tabela.map((l) => l.golos), [0, 0, 0, 0]);
    assert.equal(tabela[0]?.vitorias, 1, 'mas contam para a equipa');
  });

  test('soma jogos, vitórias, empates, derrotas e peladas ganhas', () => {
    const p1 = pelada(jogo(0, 1, 2, 0), jogo(0, 2, 1, 1));
    const p2 = pelada(jogo(0, 1, 0, 1));
    assert.deepEqual(linha('Ana', p1, p2), {
      nome: 'Ana', jogos: 3, vitorias: 1, empates: 1, derrotas: 1, golos: 0, peladas: 2, peladasGanhas: 1,
    });
  });

  test('a pelada a decorrer conta para tudo, menos para as peladas', () => {
    const l = linha('Ana', { ...pelada(jogo(0, 1, 2, 0)), terminada: false });
    assert.deepEqual([l?.jogos, l?.vitorias, l?.peladas, l?.peladasGanhas], [1, 1, 0, 0]);
  });

  test('o mesmo nome com ou sem acento é o mesmo jogador', () => {
    const com = (nome: string) => pelada(jogo(0, 1, 1, 0, { jogadores: { a: [nome], b: ['Caio'] } }));
    assert.equal(linha('Zé Tó', com('Zé Tó'), com('ze to '))?.jogos, 2);
    const outro = tabelaDeJogadores([com('Лев'), com('Иван')], 'golos');
    assert.equal(outro.length, 3, 'nomes noutros alfabetos não se confundem');
  });

  test('com 13, o jogo não conta para quem está de fora, mesmo que vá à baliza', () => {
    const equipas = [['A1', 'A2', 'A3', 'A4', 'A5'], ['B1', 'B2', 'B3', 'B4'], ['C1', 'C2', 'C3', 'C4']];
    const p = pelada(jogo(1, 2, 1, 0, { jogadores: { a: equipas[1]!, b: equipas[2]! } }));
    assert.deepEqual(tabelaDeJogadores([p], 'golos').map((l) => l.nome).sort(), [...equipas[1]!, ...equipas[2]!]);
  });

  test('menos peladas jogadas só desempata na ordem por peladas', () => {
    const so = (nome: string, golosA: number) => pelada(jogo(0, 1, golosA, 0, { jogadores: { a: [nome], b: [] } }));
    // Ana e Zé: 1 vitória em 2 jogos cada. A Ana em 2 peladas, o Zé numa só.
    const numaSo = pelada(...[1, 0].map((g) => jogo(0, 1, g, 0, { jogadores: { a: ['Zé'], b: [] } })));
    const peladas = [so('Ana', 1), so('Ana', 0), numaSo];
    assert.equal(tabelaDeJogadores(peladas, 'vitorias')[0]?.nome, 'Ana', 'empatados em tudo: por nome');
    assert.equal(tabelaDeJogadores(peladas, 'peladasGanhas')[0]?.nome, 'Zé');
  });

  test('ordena pela coluna escolhida e desempata sempre da mesma forma', () => {
    const so = (a: string, b: string, golosA: number, golosB: number, marcador?: string) =>
      pelada(jogo(0, 1, golosA, golosB, {
        jogadores: { a: [a], b: [b] }, ...(marcador ? { golos: [de('a', marcador)] } : {}),
      }));
    const nomes = (ordem: 'peladasGanhas' | 'vitorias' | 'golos', ...p: PeladaJogada[]) =>
      tabelaDeJogadores(p, ordem).map((l) => l.nome);
    // Uma pelada ganha cada: Ana em 2, Beto em 1.
    const p = [so('Ana', 'Caio', 1, 0, 'Ana'), so('Caio', 'Ana', 0, 0), so('Beto', 'Duda', 1, 0)];
    assert.deepEqual(nomes('peladasGanhas', ...p), ['Beto', 'Ana', 'Duda', 'Caio']);
    assert.deepEqual(nomes('golos', ...p)[0], 'Ana');
    assert.deepEqual(nomes('vitorias', ...p).slice(0, 2), ['Beto', 'Ana'], 'mais vitórias por jogo');
    assert.deepEqual(nomes('golos', so('Rui', 'Eva', 0, 0)), ['Eva', 'Rui'], 'no fim, por nome');
    assert.deepEqual(nomes('vitorias', so('Rui', 'X', 1, 0, 'Rui'), so('Eva', 'Y', 1, 0)).slice(0, 2), ['Rui', 'Eva']);
  });
});
