import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { presentes } from '../src/alcunhas.ts';
import { fazerCopia, reporCopia } from '../src/copia.ts';
import { ESTADO_INICIAL, comecarPelada } from '../src/estado.ts';
import { estadoDeExemplo } from '../src/exemplo.ts';
import { tabelaDeJogadores } from '../src/tabela.ts';

const AGORA = new Date(2030, 0, 15, 20).getTime();
const exemplo = estadoDeExemplo(AGORA);

describe('Exemplo', () => {
  test('sai sempre igual', () => {
    assert.deepEqual(estadoDeExemplo(AGORA), exemplo);
  });

  test('tem 15 jogadores em 3 equipas, prontos para começar', () => {
    assert.deepEqual(exemplo.equipas?.map((equipa) => equipa.length), [5, 5, 5]);
    assert.notEqual(comecarPelada(exemplo).pelada, null);
  });

  test('as peladas antigas estão por ordem, e no passado', () => {
    const quando = exemplo.historico.map((p) => p.quando);
    assert.equal(quando.length, 6);
    assert.deepEqual(quando, [...new Set(quando)].sort((x, y) => x - y));
    assert.ok(quando.at(-1)! < AGORA);
  });

  test('há peladas de 15 e de 10, e só marca quem jogou', () => {
    assert.deepEqual(exemplo.historico.map((p) => presentes(p).length), [15, 15, 10, 15, 10, 15]);
    for (const { jogos } of exemplo.historico) {
      for (const jogo of jogos) for (const g of jogo.golos) assert.ok(jogo.jogadores[g.lado].includes(g.marcador!));
    }
    assert.equal(tabelaDeJogadores(exemplo.historico, { coluna: 'golos', crescente: false }).length, 17);
  });

  test('o histórico passa na verificação das cópias de segurança', () => {
    assert.deepEqual(reporCopia(ESTADO_INICIAL, fazerCopia(exemplo))?.historico, exemplo.historico);
  });
});
