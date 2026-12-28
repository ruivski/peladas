import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LIMITES_NORMAIS, comecar, marcar, novoJogo, resultado, tempoJogado, terminar, verTempo,
  type Jogo, type Limites,
} from '../src/jogo.ts';

const APITO = 1_000_000;
/** Instante em que o relógio do jogo marca `min:seg`. */
const aos = (min: number, seg = 0) => APITO + (min * 60 + seg) * 1000;
const aJogar = (): Jogo => comecar(novoJogo(0, 1), APITO);

describe('Jogo com limite', () => {
  test('acaba aos 2 golos da mesma equipa', () => {
    let jogo = marcar(aJogar(), 'b', aos(1), LIMITES_NORMAIS);
    assert.equal(jogo.fase, 'a-jogar');
    jogo = marcar(jogo, 'b', aos(2, 30), LIMITES_NORMAIS);
    assert.equal(jogo.fase, 'acabado');
    assert.deepEqual(resultado(jogo), { a: 0, b: 2 });
    assert.equal(tempoJogado(jogo, aos(4)), 150_000, 'o relógio para no segundo golo');
  });

  test('1-1 não acaba: são 2 golos da mesma equipa, não 2 no total', () => {
    const jogo = marcar(marcar(aJogar(), 'a', aos(1), LIMITES_NORMAIS), 'b', aos(2), LIMITES_NORMAIS);
    assert.equal(jogo.fase, 'a-jogar');
    assert.deepEqual(resultado(jogo), { a: 1, b: 1 });
  });

  test('acaba aos 5 minutos, nem um milissegundo antes', () => {
    assert.equal(verTempo(aJogar(), aos(5) - 1, LIMITES_NORMAIS).fase, 'a-jogar');
    assert.equal(verTempo(aJogar(), aos(5), LIMITES_NORMAIS).fase, 'acabado');
  });

  test('se o ecrã esteve bloqueado, o jogo acabou na mesma aos 5 minutos', () => {
    const jogo = verTempo(aJogar(), aos(12), LIMITES_NORMAIS);
    assert.equal(jogo.fase, 'acabado');
    assert.equal(tempoJogado(jogo, aos(20)), 300_000);
  });

  test('um golo depois dos 5 minutos não conta, mesmo que o ecrã ainda não tenha parado o jogo', () => {
    const jogo = marcar(aJogar(), 'a', aos(5), LIMITES_NORMAIS);
    assert.equal(jogo.fase, 'acabado');
    assert.deepEqual(resultado(jogo), { a: 0, b: 0 });
  });

  test('os dois limites são configuráveis', () => {
    const limites: Limites = { golos: 3, minutos: 8 };
    const dois = marcar(marcar(aJogar(), 'a', aos(1), limites), 'a', aos(2), limites);
    assert.equal(dois.fase, 'a-jogar');
    assert.equal(marcar(dois, 'a', aos(3), limites).fase, 'acabado');
    assert.equal(verTempo(dois, aos(7, 59), limites).fase, 'a-jogar');
    assert.equal(verTempo(dois, aos(8), limites).fase, 'acabado');
  });

  test('se o limite de golos baixar a meio, o golo seguinte acaba o jogo, marque quem marcar', () => {
    const tres: Limites = { golos: 3, minutos: 5 };
    const jogo = marcar(marcar(aJogar(), 'a', aos(1), tres), 'a', aos(2), tres);
    assert.equal(marcar(jogo, 'b', aos(3), LIMITES_NORMAIS).fase, 'acabado');
  });

  test('guarda as equipas de cada lado e a ordem dos golos', () => {
    const inicio = comecar(novoJogo(2, 1), APITO);
    const jogo = marcar(marcar(inicio, 'a', aos(1), LIMITES_NORMAIS), 'b', aos(2), LIMITES_NORMAIS);
    assert.deepEqual([jogo.a, jogo.b], [2, 1]);
    assert.deepEqual(jogo.golos, ['a', 'b']);
  });

  test('"Acabar jogo agora" acaba antes do tempo, com o resultado que estiver', () => {
    const jogo = terminar(marcar(aJogar(), 'a', aos(1), LIMITES_NORMAIS), aos(3));
    assert.equal(jogo.fase, 'acabado');
    assert.deepEqual(resultado(jogo), { a: 1, b: 0 });
    assert.equal(tempoJogado(jogo, aos(4)), 180_000);
  });
});

describe('Jogo corrido', () => {
  test('não acaba por golos nem por tempo, só quando se termina', () => {
    let jogo = aJogar();
    for (let min = 1; min <= 9; min++) jogo = marcar(jogo, 'a', aos(min), null);
    jogo = verTempo(jogo, aos(70), null);
    assert.equal(jogo.fase, 'a-jogar');
    assert.deepEqual(resultado(jogo), { a: 9, b: 0 });
    assert.equal(terminar(jogo, aos(70)).fase, 'acabado');
  });
});

describe('Fora do jogo nada muda', () => {
  test('golo antes do apito inicial não conta', () => {
    assert.deepEqual(marcar(novoJogo(0, 1), 'a', APITO, LIMITES_NORMAIS), novoJogo(0, 1));
  });

  test('não se acaba um jogo que ainda não começou', () => {
    assert.deepEqual(terminar(novoJogo(0, 1), APITO), novoJogo(0, 1));
  });

  test('depois do fim não há golos, apito nem outro fim', () => {
    const fim = terminar(aJogar(), aos(2));
    assert.deepEqual(marcar(fim, 'a', aos(3), LIMITES_NORMAIS), fim);
    assert.deepEqual(comecar(fim, aos(3)), fim);
    assert.deepEqual(terminar(fim, aos(3)), fim);
  });

  test('apitar duas vezes não recomeça o relógio', () => {
    assert.equal(tempoJogado(comecar(aJogar(), aos(2)), aos(3)), 180_000);
  });

  test('as funções não alteram o jogo que recebem', () => {
    const antes = aJogar();
    const copia = structuredClone(antes);
    marcar(antes, 'a', aos(1), LIMITES_NORMAIS);
    verTempo(antes, aos(9), LIMITES_NORMAIS);
    terminar(antes, aos(1));
    assert.deepEqual(antes, copia);
  });
});
