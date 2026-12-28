import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { fazerEquipas } from '../src/equipas.ts';
import type { Lado } from '../src/jogo.ts';
import { calcularNiveis, esperado, passo, pesoDoJogo } from '../src/niveis.ts';
import type { JogoFeito } from '../src/pelada.ts';
import { golos, sorteioCom } from './ajuda.ts';

function jogo(a: string[], b: string[], golosA: number, golosB: number, corrido = false): JogoFeito {
  const lados: Lado[] = [...Array<Lado>(golosA).fill('a'), ...Array<Lado>(golosB).fill('b')];
  return { a: 0, b: 1, golos: golos(...lados), ouro: null, corrido, jogadores: { a, b } };
}
const perto = (real: number, certo: number) => assert.ok(Math.abs(real - certo) < 1e-9, `${real} devia ser ${certo}`);

describe('Níveis: ponto de partida', () => {
  test('sem nada, 5; com nível dado à mão, esse, com ou sem acentos no nome', () => {
    const nivel = calcularNiveis([], { 'Zé': 7.5 });
    assert.deepEqual([nivel('Ana'), nivel('Zé'), nivel('ze')], [5, 7.5, 7.5]);
  });

  test('o nível dado à mão é só o ponto de partida: os jogos mexem nele', () => {
    assert.ok(calcularNiveis([jogo(['Ana'], ['Rui'], 1, 0)], { Ana: 7 })('Ana') > 7);
  });
});

describe('Níveis: fórmula', () => {
  test('resultado esperado: 50% entre iguais, 10 para 1 com 4,5 de diferença', () => {
    assert.equal(esperado(5, 5), 0.5);
    perto(esperado(9.5, 5), 10 / 11);
    perto(esperado(5, 9.5), 1 / 11);
  });

  test('entre iguais, o primeiro jogo dá ou tira 0,275; o empate não mexe', () => {
    const nivel = calcularNiveis([jogo(['Ana', 'Zé'], ['Rui', 'Eva'], 2, 0)], {});
    ['Ana', 'Zé'].forEach((n) => perto(nivel(n), 5.275));
    ['Rui', 'Eva'].forEach((n) => perto(nivel(n), 4.725));
    assert.equal(calcularNiveis([jogo(['Ana'], ['Rui'], 1, 1)], {})('Ana'), 5);
  });

  test('ganhar a uma equipa mais forte sobe mais do que ganhar a uma mais fraca', () => {
    const subida = (adversario: number) => calcularNiveis([jogo(['Ana'], ['Rui'], 1, 0)], { Rui: adversario })('Ana') - 5;
    perto(subida(9.5), 0.55 * 10 / 11);
    perto(subida(1), 0.55 * (1 - esperado(5, 1)));
    assert.ok(subida(9.5) > subida(1));
  });

  test('conta a média da equipa, não a soma: um jogador a mais não muda o que se espera', () => {
    assert.equal(calcularNiveis([jogo(['A', 'B', 'C'], ['D', 'E'], 1, 1)], {})('A'), 5);
  });

  test('quanto mais jogos, menos mexe, até ao mínimo de 0,135', () => {
    assert.equal(passo(0), 0.55);
    assert.equal(passo(15), 0.275);
    assert.equal(passo(1000), 0.135);
    const veterano = Array.from({ length: 30 }, () => jogo(['Ana'], ['Rui'], 0, 0));
    const nivel = calcularNiveis([...veterano, jogo(['Ana'], ['Eva'], 1, 0)], {});
    perto(nivel('Ana') - 5, 0.55 / 3 / 2);
    perto(5 - nivel('Eva'), 0.275);
  });

  test('peso: 1 com limite; no corrido, 3 a 5 conforme a diferença de golos', () => {
    assert.equal(pesoDoJogo(jogo([], [], 2, 0)), 1);
    const corrido = (a: number, b: number) => pesoDoJogo(jogo([], [], a, b, true));
    [[0, 0, 3], [4, 3, 3], [3, 5, 3.4], [6, 0, 5], [15, 0, 5]].forEach(([a, b, peso]) => perto(corrido(a!, b!), peso!));
  });

  test('ganhar um corrido por um golo mexe o triplo de ganhar um jogo curto', () => {
    perto(calcularNiveis([jogo(['Ana'], ['Rui'], 4, 3, true)], {})('Ana') - 5, 3 * 0.275);
  });

  test('um corrido também conta como vários jogos na experiência', () => {
    const nivel = calcularNiveis([jogo(['Ana'], ['Rui'], 0, 0, true), jogo(['Ana'], ['Eva'], 1, 0)], {});
    perto(nivel('Ana') - 5, 0.55 / (1 + 3 / 15) / 2);
  });

  test('nunca passa de 10 nem desce de 1', () => {
    const muitos = Array.from({ length: 300 }, () => jogo(['Ana'], ['Rui'], 9, 0, true));
    const nivel = calcularNiveis(muitos, { Ana: 9.9, Rui: 1.1 });
    assert.deepEqual([nivel('Ana'), nivel('Rui')], [10, 1]);
  });

  test('o golo de ouro não conta: para os níveis é empate', () => {
    const comOuro: JogoFeito = { ...jogo(['Ana'], ['Rui'], 1, 1), ouro: { lado: 'a', marcador: 'Ana', autogolo: false } };
    assert.equal(calcularNiveis([comOuro], {})('Ana'), 5);
  });
});

describe('Níveis: recalculados do histórico', () => {
  test('corrigir um jogo antigo muda os níveis de hoje; sem jogos, volta-se ao ponto de partida', () => {
    const depois = [jogo(['Ana', 'Rui'], ['Eva', 'Zé'], 1, 0), jogo(['Ana', 'Eva'], ['Rui', 'Zé'], 0, 2)];
    const errado = calcularNiveis([jogo(['Ana', 'Zé'], ['Rui', 'Eva'], 2, 0), ...depois], {});
    const corrigido = calcularNiveis([jogo(['Ana', 'Zé'], ['Rui', 'Eva'], 0, 2), ...depois], {});
    assert.notEqual(errado('Ana'), corrigido('Ana'));
    assert.equal(calcularNiveis([], { Ana: 6 })('Ana'), 6);
  });

  test('não altera os níveis dados à mão nem os jogos', () => {
    const iniciais = { Ana: 7 };
    const jogos = [jogo(['Ana'], ['Rui'], 1, 0)];
    const copia = structuredClone(jogos);
    calcularNiveis(jogos, iniciais);
    assert.deepEqual([iniciais, jogos], [{ Ana: 7 }, copia]);
  });

  test('serve para fazer as equipas: quem ganha sempre acaba separado', () => {
    const historico = Array.from({ length: 10 }, () => jogo(['Ana', 'Rui'], ['Eva', 'Zé'], 2, 0));
    const equipas = fazerEquipas(['Ana', 'Rui', 'Eva', 'Zé'], 2, calcularNiveis(historico, {}), sorteioCom(1));
    assert.ok(equipas.every((e) => e.filter((n) => n === 'Ana' || n === 'Rui').length === 1));
  });
});
