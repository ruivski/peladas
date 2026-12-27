import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { quemSai, type EquipaEmCampo } from '../src/quemSai.ts';

const LARANJA = 0;
const AZUL = 1;
const AMARELO = 2;
const emCampo = (equipa: number, golos: number, entrouApos: number): EquipaEmCampo => ({ equipa, golos, entrouApos });

describe('A rodar: quem sai', () => {
  test('com vencedor, sai quem perdeu', () => {
    assert.equal(quemSai(emCampo(LARANJA, 2, 0), emCampo(AZUL, 1, 0)), AZUL);
    assert.equal(quemSai(emCampo(LARANJA, 0, 0), emCampo(AZUL, 2, 0)), LARANJA);
  });

  test('1-0 aos 5 minutos: sai quem perdeu, mesmo que tenha acabado de entrar', () => {
    assert.equal(quemSai(emCampo(LARANJA, 1, 0), emCampo(AMARELO, 0, 1)), AMARELO);
  });

  test('empate: sai a equipa que está há mais tempo em campo, esteja de que lado estiver', () => {
    assert.equal(quemSai(emCampo(LARANJA, 1, 0), emCampo(AMARELO, 1, 1)), LARANJA);
    assert.equal(quemSai(emCampo(AZUL, 0, 4), emCampo(LARANJA, 0, 2)), LARANJA);
  });

  test('empate no primeiro jogo do dia: pede golo de ouro', () => {
    assert.equal(quemSai(emCampo(LARANJA, 0, 0), emCampo(AZUL, 0, 0)), 'golo-de-ouro');
  });

  test('golo de ouro: quem marca fica, sai a outra', () => {
    assert.equal(quemSai(emCampo(LARANJA, 1, 0), emCampo(AZUL, 1, 0), LARANJA), AZUL);
    assert.equal(quemSai(emCampo(LARANJA, 1, 0), emCampo(AZUL, 1, 0), AZUL), LARANJA);
  });
});
