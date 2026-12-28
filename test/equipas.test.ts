import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { desequilibrio, fazerEquipas, media, numeroDeEquipas } from '../src/equipas.ts';

/** Sorteio repetível: a mesma semente dá sempre a mesma sequência. */
function sorteioCom(semente: number): () => number {
  let s = semente;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
const jogadores = (n: number) => Array.from({ length: n }, (_, i) => `J${i + 1}`);
/** Níveis variados, de 1 a 10. */
const nivelDe = (nome: string) => 1 + (Number(nome.slice(1)) * 7) % 19 / 2;
const tamanhos = (equipas: string[][]) => equipas.map((e) => e.length);

describe('Número de equipas', () => {
  test('10 a 12 jogadores dá 2 equipas; mais de 12 dá 3', () => {
    assert.deepEqual([10, 11, 12, 13, 15].map(numeroDeEquipas), [2, 2, 2, 3, 3]);
  });
});

describe('Equipas equilibradas', () => {
  test('todos jogam, cada um numa só equipa, e os tamanhos diferem no máximo em um', () => {
    for (const [n, k, esperado] of [[10, 2, [5, 5]], [11, 2, [6, 5]], [12, 2, [6, 6]], [14, 3, [5, 5, 4]], [15, 3, [5, 5, 5]]] as const) {
      const equipas = fazerEquipas(jogadores(n), k, nivelDe, sorteioCom(n));
      assert.deepEqual(tamanhos(equipas), esperado);
      assert.deepEqual(equipas.flat().sort(), jogadores(n).sort());
    }
  });

  test('com 11 equilibra pela média, não pela soma', () => {
    const [seis, cinco] = fazerEquipas(jogadores(11), 2, () => 5, sorteioCom(1)).map((e) => e.map(() => 5));
    assert.equal(desequilibrio([seis!, cinco!]), 0, 'todos iguais: 6 contra 5 já está equilibrado');
    const equipas = fazerEquipas(jogadores(11), 2, nivelDe, sorteioCom(2)).map((e) => media(e.map(nivelDe)));
    assert.ok(Math.abs(equipas[0]! - equipas[1]!) < 0.15, `médias ${equipas}`);
  });

  test('com 15, as três médias ficam próximas', () => {
    for (let semente = 1; semente <= 5; semente++) {
      const medias = fazerEquipas(jogadores(15), 3, nivelDe, sorteioCom(semente)).map((e) => media(e.map(nivelDe)));
      assert.ok(Math.max(...medias) - Math.min(...medias) <= 0.3, `médias ${medias}`);
    }
  });

  test('com médias iguais, separa os jogadores de nível 8,5 ou mais', () => {
    const niveis: Record<string, number> = { A: 9, B: 9, C: 5, D: 5, E: 5, F: 5, G: 1, H: 1 };
    const equipas = fazerEquipas(Object.keys(niveis), 2, (n) => niveis[n]!, sorteioCom(3));
    assert.deepEqual(equipas.map((e) => e.filter((n) => niveis[n]! >= 8.5).length), [1, 1]);
  });

  test('um jogador de nível alto a mais pesa como 0,1 de diferença na média', () => {
    assert.equal(desequilibrio([[8.5, 5], [6.75, 6.75]]), 1);
    assert.ok(Math.abs(desequilibrio([[5.1], [5]]) - 1) < 1e-9);
    assert.equal(desequilibrio([[8.4, 5.1], [6.75, 6.75]]), 0, 'abaixo de 8,5 não conta');
  });

  test('o mesmo sorteio dá as mesmas equipas; outro sorteio dá outras', () => {
    const com = (semente: number) => fazerEquipas(jogadores(15), 3, () => 5, sorteioCom(semente));
    assert.deepEqual(com(1), com(1));
    assert.notDeepEqual(com(1), com(2));
  });
});
