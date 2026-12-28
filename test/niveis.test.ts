import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { fazerEquipas } from '../src/equipas.ts';
import type { Lado } from '../src/jogo.ts';
import { calcularNiveis } from '../src/niveis.ts';
import type { JogoFeito } from '../src/pelada.ts';
import { golos, sorteioCom } from './ajuda.ts';

function jogo(a: string[], b: string[], golosA: number, golosB: number, corrido = false): JogoFeito {
  const lados: Lado[] = [...Array<Lado>(golosA).fill('a'), ...Array<Lado>(golosB).fill('b')];
  return { a: 0, b: 1, golos: golos(...lados), ouro: null, corrido, jogadores: { a, b } };
}
const corrido = (a: string[], b: string[], golosA: number, golosB: number) => jogo(a, b, golosA, golosB, true);
const perto = (real: number, certo: number) => assert.ok(Math.abs(real - certo) < 1e-6, `${real} devia ser ${certo}`);
const vezes = (n: number, j: JogoFeito) => Array.from({ length: n }, () => j);

describe('Níveis: ponto de partida', () => {
  test('sem nada, 5; com nível dado à mão, esse, com ou sem acentos no nome', () => {
    const nivel = calcularNiveis([], { 'Zé': 7.5 });
    assert.deepEqual([nivel('Ana'), nivel('Zé'), nivel('ze')], [5, 7.5, 7.5]);
  });

  test('o nível dado à mão é só o ponto de partida: os jogos mexem nele', () => {
    assert.ok(calcularNiveis([corrido(['Ana'], ['Rui'], 9, 0)], { Ana: 7 })('Ana') > 7);
  });

  test('com um jogo curto quase não mexe; com muitos, mandam os resultados', () => {
    const equipas = [['A1', 'A2', 'A3', 'A4', 'A5'], ['B1', 'B2', 'B3', 'B4', 'B5']] as const;
    const curto = jogo([...equipas[0]], [...equipas[1]], 2, 0);
    const depoisDe = (n: number) => calcularNiveis(vezes(n, curto), {})('A1') - 5;
    assert.ok(depoisDe(1) > 0 && depoisDe(1) < 0.2, `${depoisDe(1)}`);
    assert.ok(depoisDe(100) > 2, `${depoisDe(100)}`);
  });
});

describe('Níveis: diferença de golos', () => {
  test('valores certos num caso que se faz à mão', () => {
    // 1 contra 1, corrido, 10 golos de diferença. Os dois afastam-se o mesmo (x), um para cada lado:
    // x/1,5² + 2,3 × (2 × 2,3x - 10)/14 = 0
    const x = (2.3 * 10 / 14) / (1 / 2.25 + 2 * 2.3 ** 2 / 14);
    const nivel = calcularNiveis([corrido(['Ana'], ['Rui'], 10, 0)], {});
    perto(nivel('Ana'), 5 + x);
    perto(nivel('Rui'), 5 - x);
    const y = (0.19 * 2 / 1.2) / (1 / 2.25 + 2 * 0.19 ** 2 / 1.2);
    perto(calcularNiveis([jogo(['Ana'], ['Rui'], 2, 0)], {})('Ana'), 5 + y);
  });

  test('ganhar por muitos mexe mais do que ganhar por poucos', () => {
    const subida = (golosA: number, golosB: number) =>
      calcularNiveis([corrido(['Ana', 'Zé'], ['Rui', 'Eva'], golosA, golosB)], {})('Ana') - 5;
    assert.ok(subida(4, 3) > 0);
    perto(subida(10, 2), subida(4, 3) * 8);
  });

  test('uma equipa muito mais forte que ganha por pouco desce um bocadinho', () => {
    const iniciais = { Ana: 8, Rui: 4 };
    assert.ok(calcularNiveis([corrido(['Ana'], ['Rui'], 4, 3)], iniciais)('Ana') < 8);
    assert.ok(calcularNiveis([corrido(['Ana'], ['Rui'], 15, 3)], iniciais)('Ana') > 8);
  });

  test('empate entre iguais não mexe, mesmo com um jogador a mais: conta a média', () => {
    assert.equal(calcularNiveis([corrido(['A', 'B', 'C'], ['D', 'E'], 3, 3)], {})('A'), 5);
  });

  test('conta a equipa, não quem marcou, e o golo de ouro não entra', () => {
    const base = corrido(['Ana', 'Zé'], ['Rui', 'Eva'], 2, 2);
    const comMarcadores: JogoFeito = {
      ...base,
      golos: base.golos.map((g) => ({ ...g, marcador: g.lado === 'a' ? 'Ana' : 'Rui' })),
      ouro: { lado: 'a', marcador: 'Ana', autogolo: false },
    };
    const nivel = calcularNiveis([comMarcadores, corrido(['Ana', 'Zé'], ['Rui', 'Eva'], 3, 0)], {});
    assert.equal(nivel('Ana'), nivel('Zé'));
    perto(nivel('Ana'), calcularNiveis([base, corrido(['Ana', 'Zé'], ['Rui', 'Eva'], 3, 0)], {})('Ana'));
  });

  test('ganhar 2-0 em 5 minutos diz mais do que ganhar 2-0 numa hora', () => {
    const curto = calcularNiveis([jogo(['Ana'], ['Rui'], 2, 0)], {})('Ana');
    const longo = calcularNiveis([corrido(['Ana'], ['Rui'], 2, 0)], {})('Ana');
    assert.ok(curto > longo && longo > 5);
  });

  test('nunca passa de 10 nem desce de 1', () => {
    const nivel = calcularNiveis(vezes(100, corrido(['Ana'], ['Rui'], 40, 0)), { Ana: 9, Rui: 2 });
    assert.deepEqual([nivel('Ana'), nivel('Rui')], [10, 1]);
  });
});

describe('Níveis: todos os jogos ao mesmo tempo', () => {
  test('ganhar a alguém que depois se mostra forte passa a valer mais', () => {
    const vitoria = corrido(['Ana'], ['Rui'], 5, 3);
    const depois = vezes(5, corrido(['Rui'], ['Eva'], 12, 2));
    assert.ok(calcularNiveis([vitoria, ...depois], {})('Ana') > calcularNiveis([vitoria], {})('Ana'));
  });

  test('a ordem dos jogos não interessa', () => {
    const jogos = [corrido(['Ana', 'Zé'], ['Rui', 'Eva'], 5, 1), corrido(['Ana', 'Rui'], ['Zé', 'Eva'], 2, 4), jogo(['Eva'], ['Ana'], 1, 0)];
    const [direita, avesso] = [jogos, [...jogos].reverse()].map((j) => calcularNiveis(j, { Ana: 7 }));
    for (const nome of ['Ana', 'Zé', 'Rui', 'Eva']) perto(direita!(nome), avesso!(nome));
  });

  test('corrigir um jogo antigo muda os níveis de hoje; sem jogos, volta-se ao ponto de partida', () => {
    const depois = [corrido(['Ana', 'Rui'], ['Eva', 'Zé'], 6, 3)];
    const com = (a: number, b: number) => calcularNiveis([corrido(['Ana', 'Zé'], ['Rui', 'Eva'], a, b), ...depois], {})('Ana');
    assert.ok(com(6, 2) > com(2, 6));
    assert.equal(calcularNiveis([], { Ana: 6 })('Ana'), 6);
  });

  test('o mesmo jogador escrito de duas formas conta como um só', () => {
    const nivel = calcularNiveis([corrido(['Zé'], ['Rui'], 8, 2), corrido(['ze'], ['Rui'], 8, 2)], {});
    assert.equal(nivel('Zé'), nivel('ze'));
    perto(nivel('Zé'), calcularNiveis(vezes(2, corrido(['Zé'], ['Rui'], 8, 2)), {})('Zé'));
  });

  test('não altera os níveis dados à mão nem os jogos', () => {
    const iniciais = { Ana: 7 };
    const jogos = [corrido(['Ana'], ['Rui'], 5, 0)];
    const copia = structuredClone(jogos);
    calcularNiveis(jogos, iniciais);
    assert.deepEqual([iniciais, jogos], [{ Ana: 7 }, copia]);
  });

  test('serve para fazer as equipas: quem ganha sempre acaba separado', () => {
    const historico = vezes(10, corrido(['Ana', 'Rui'], ['Eva', 'Zé'], 9, 2));
    const equipas = fazerEquipas(['Ana', 'Rui', 'Eva', 'Zé'], 2, calcularNiveis(historico, {}), sorteioCom(1));
    assert.ok(equipas.every((e) => e.filter((n) => n === 'Ana' || n === 'Rui').length === 1));
  });
});
