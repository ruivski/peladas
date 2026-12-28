import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { copiaDeUma, fazerCopia, reporCopia } from '../src/copia.ts';
import { ESTADO_INICIAL, type PeladaGuardada } from '../src/estado.ts';
import { golo as umGolo, type Golo, type Lado } from '../src/jogo.ts';
import { textoDaPelada, textoDasEquipas, textoDaTabela } from '../src/textos.ts';

const nomeDa = (equipa: number) => ['Laranja', 'Azul', 'Amarelo'][equipa]!;
const de = (lado: Lado, marcador: string): Golo => ({ ...umGolo(lado), marcador });
const pelada = (golos: Golo[], quando = 1): PeladaGuardada => ({
  quando, equipas: 2, terminada: true,
  jogos: [{ a: 0, b: 1, golos, ouro: null, corrido: true, jogadores: { a: ['Ana', 'Beto'], b: ['Caio', 'Duda'] } }],
});

describe('Textos para o grupo', () => {
  test('equipas, uma por bloco', () => {
    assert.equal(textoDasEquipas([['Ana', 'Beto'], ['Caio']], nomeDa), '*Laranja*\nAna, Beto\n\n*Azul*\nCaio');
  });

  test('pelada com vencedor, pontos e marcadores, do que marcou mais para o que marcou menos', () => {
    assert.equal(textoDaPelada(pelada([de('a', 'Beto'), de('b', 'Duda'), de('a', 'Beto')]), '28/12', nomeDa), [
      '*Pelada de 28/12*', 'Ganhou: *Laranja* (Ana, Beto)', '',
      'Laranja: 3 pontos, 1V 0E 0D', 'Azul: 0 pontos, 0V 0E 1D', '',
      '*Marcadores*', 'Beto: 2', 'Duda: 1',
    ].join('\n'));
  });

  test('pelada empatada e sem golos', () => {
    const texto = textoDaPelada(pelada([]), '28/12', nomeDa);
    assert.match(texto, /Empate, ninguém ganhou/);
    assert.match(texto, /Laranja: 1 ponto, 0V 1E 0D/);
    assert.match(texto, /Sem golos registados$/);
  });

  test('tabela, com singular e plural', () => {
    assert.equal(textoDaTabela([{ nome: 'Ana', vitorias: 1, peladas: 3, golos: 2 }, { nome: 'Beto', vitorias: 0, peladas: 1, golos: 1 }]),
      '*Desde sempre*\nAna: 1 pelada ganha em 3, 2 golos\nBeto: 0 peladas ganhas em 1, 1 golo');
  });
});

describe('Juntar peladas de outro telemóvel', () => {
  test('uma pelada enviada junta-se às que lá estão, por ordem, e só uma vez', () => {
    const meu = { ...ESTADO_INICIAL, historico: [pelada([], 1), pelada([], 3)] };
    const depois = reporCopia(meu, copiaDeUma(pelada([], 2)))!;
    assert.deepEqual(depois.historico.map((p) => p.quando), [1, 2, 3]);
    assert.equal(reporCopia(depois, copiaDeUma(pelada([], 2)))!.historico.length, 3);
  });

  test('nomes juntos ao contrário nos dois telemóveis não se trocam um pelo outro', () => {
    const meu = { ...ESTADO_INICIAL, alcunhas: { ana: 'Ana S.' } };
    const copia = fazerCopia({ historico: [], alcunhas: { 'ana-s': 'Ana', beto: 'Beto R.' } });
    const { alcunhas } = reporCopia(meu, copia)!;
    assert.equal(alcunhas.ana, 'Ana S.');
    assert.equal(Object.values(alcunhas).includes('Ana'), false);
    assert.equal(alcunhas.beto, 'Beto R.');
  });
});
