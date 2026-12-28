import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { desequilibrio, fazerEquipas, media, numeroDeEquipas } from '../src/equipas.ts';
import { sorteioCom } from './ajuda.ts';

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
    for (const [n, k, esperado] of [[10, 2, [5, 5]], [11, 2, [6, 5]], [12, 2, [6, 6]], [13, 3, [5, 4, 4]], [13, 2, [7, 6]], [14, 3, [5, 5, 4]], [15, 3, [5, 5, 5]]] as const) {
      const equipas = fazerEquipas(jogadores(n), k, nivelDe, sorteioCom(n));
      assert.deepEqual(tamanhos(equipas), esperado);
      assert.deepEqual(equipas.flat().sort(), jogadores(n).sort());
    }
  });

  test('com 11 equilibra pela média, não pela soma', () => {
    const [seis, cinco] = fazerEquipas(jogadores(11), 2, () => 5, sorteioCom(1)).map((e) => e.map(() => 5));
    assert.equal(desequilibrio([seis!, cinco!]), 0, 'todos iguais: 6 contra 5 já está equilibrado');
    const equipas = fazerEquipas(jogadores(11), 2, nivelDe, sorteioCom(2)).map((e) => media(e.map(nivelDe)));
    assert.ok(Math.abs(equipas[0]! - equipas[1]!) <= 0.3, `médias ${equipas}`);
  });

  test('com 15, as três médias ficam próximas', () => {
    for (let semente = 1; semente <= 5; semente++) {
      const medias = fazerEquipas(jogadores(15), 3, nivelDe, sorteioCom(semente)).map((e) => media(e.map(nivelDe)));
      assert.ok(Math.max(...medias) - Math.min(...medias) <= 0.3, `médias ${medias}`);
    }
  });

  test('com médias iguais, separa os jogadores de nível 7,5 ou mais', () => {
    const niveis: Record<string, number> = { A: 7.5, B: 7.5, C: 5, D: 5, E: 5, F: 5, G: 1, H: 1 };
    const equipas = fazerEquipas(Object.keys(niveis), 2, (n) => niveis[n]!, sorteioCom(3));
    assert.deepEqual(equipas.map((e) => e.filter((n) => niveis[n]! >= 7.5).length), [1, 1]);
  });

  test('um jogador de nível alto a mais pesa como 0,1 de diferença na média', () => {
    assert.equal(desequilibrio([[7.5, 6], [6.75, 6.75]]), 1);
    assert.ok(Math.abs(desequilibrio([[5.1], [5]]) - 1) < 1e-9);
    assert.equal(desequilibrio([[7.25, 6.25], [6.75, 6.75]]), 0, 'abaixo de 7,5 não conta');
  });

  describe('Baralhar com 10 jogadores de níveis todos diferentes', () => {
    // Só há uma divisão melhor do que todas as outras. Os dois primeiros são de nível alto.
    const lista = [8.13, 7.71, 6.37, 5.92, 5.48, 4.86, 4.21, 3.67, 3.14, 2.59];
    const nomes = jogadores(10);
    const nivelDe = (nome: string) => lista[nomes.indexOf(nome)]!;
    const vinte = Array.from({ length: 20 }, (_, i) => fazerEquipas(nomes, 2, nivelDe, sorteioCom(i + 1)));
    const diferenca = (equipas: string[][]) => {
      const [a, b] = equipas.map((e) => media(e.map(nivelDe)));
      return Math.abs(a! - b!);
    };

    test('vinte toques dão várias divisões diferentes', () => {
      const divisoes = new Set(vinte.map((equipas) => equipas.map((e) => [...e].sort().join()).sort().join(' | ')));
      assert.ok(divisoes.size >= 5, `só ${divisoes.size}`);
    });

    test('os dois de nível alto nunca ficam juntos', () => {
      for (const equipas of vinte) {
        assert.deepEqual(equipas.map((e) => e.filter((n) => nivelDe(n) >= 7.5).length), [1, 1]);
      }
    });

    test('nenhuma passa 0,2 de diferença na média em relação à melhor', () => {
      // A melhor, vista em todas as divisões possíveis com um de nível alto de cada lado.
      let melhor = Infinity;
      for (let bits = 0; bits < 2 ** 10; bits++) {
        const a = nomes.filter((_, i) => bits & (1 << i));
        const b = nomes.filter((_, i) => !(bits & (1 << i)));
        if (a.length === 5 && a.includes(nomes[0]!) !== a.includes(nomes[1]!)) melhor = Math.min(melhor, diferenca([a, b]));
      }
      for (const equipas of vinte) assert.ok(diferenca(equipas) <= melhor + 0.2 + 1e-9, `${diferenca(equipas)}`);
    });
  });

  test('o mesmo sorteio dá as mesmas equipas; outro sorteio dá outras', () => {
    const com = (semente: number) => fazerEquipas(jogadores(15), 3, () => 5, sorteioCom(semente));
    assert.deepEqual(com(1), com(1));
    assert.notDeepEqual(com(1), com(2));
  });
});
