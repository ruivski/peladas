import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  apagarPelada, colarLista, comecarPelada, ESTADO_INICIAL, escolherEquipas, guardarPelada, mudarLimites, tirarNome, trocarAntes, type Estado,
} from '../src/estado.ts';
import { LIMITES_NORMAIS } from '../src/jogo.ts';
import { acabarJogo, apitar, golo } from '../src/pelada.ts';
import { tabelaDeJogadores } from '../src/tabela.ts';
import { sorteioCom } from './ajuda.ts';

const sorteio = sorteioCom(1);
const mensagem = (n: number) => Array.from({ length: n }, (_, i) => `${i + 1}. J${String.fromCharCode(65 + i)}`).join('\n');
const com = (n: number) => colarLista(ESTADO_INICIAL, mensagem(n), sorteio);
const tamanhos = (e: Estado) => e.equipas?.map((equipa) => equipa.length);

describe('Preparar a pelada', () => {
  test('colar a lista faz logo as equipas: 10 em corrido, 15 a rodar', () => {
    assert.deepEqual([tamanhos(com(10)), com(10).limites], [[5, 5], null]);
    assert.deepEqual([tamanhos(com(15)), com(15).limites], [[5, 5, 5], LIMITES_NORMAIS]);
  });

  test('com 13 dá para escolher duas equipas, e fica corrido', () => {
    const e = escolherEquipas(com(13), 2, sorteio);
    assert.deepEqual([tamanhos(e), e.limites], [[7, 6], null]);
  });

  test('colar outra vez junta os novos, avisa dos repetidos e não mexe nas equipas se não entrou ninguém', () => {
    const antes = com(10);
    const igual = colarLista(antes, mensagem(10), sorteio);
    assert.equal(igual.equipas, antes.equipas);
    assert.equal(igual.repetidos.length, 10);
    assert.equal(colarLista(antes, mensagem(11), sorteio).nomes.length, 11);
  });

  test('tirar um nome refaz as equipas; com poucos, não há equipas', () => {
    assert.deepEqual(tamanhos(tirarNome(com(10), 'JA', sorteio)), [5, 4]);
    assert.equal(com(3).equipas, null);
    assert.equal(escolherEquipas(com(5), 3, sorteio).equipas?.length, 2, 'cinco não chegam para três equipas');
  });

  test('o limite escolhido com duas equipas mantém-se quando muda a lista; com três há sempre', () => {
    const e = mudarLimites(com(10), { golos: 3, minutos: 7 });
    assert.deepEqual(tirarNome(e, 'JA', sorteio).limites, { golos: 3, minutos: 7 });
    assert.deepEqual(mudarLimites(com(15), null).limites, LIMITES_NORMAIS);
  });

  test('trocar dois jogadores antes de começar', () => {
    const antes = com(10);
    const depois = trocarAntes(antes, { equipa: 0, posicao: 0 }, { equipa: 1, posicao: 2 });
    assert.equal(depois.equipas![0]![0], antes.equipas![1]![2]);
    assert.equal(depois.equipas![1]![2], antes.equipas![0]![0]);
  });
});

describe('Guardar a pelada', () => {
  const aJogar = (n: number) => {
    const e = comecarPelada(com(n));
    return { ...e, pelada: golo(apitar(e.pelada!, 0), 'a', 1000) };
  };

  test('o corrido fica no histórico e a app fica pronta para a próxima', () => {
    const e = guardarPelada(aJogar(10), 5000);
    assert.deepEqual([e.nomes, e.equipas, e.pelada], [[], null, null]);
    assert.equal(e.historico.length, 1);
    assert.deepEqual([e.historico[0]!.quando, e.historico[0]!.terminada, e.historico[0]!.jogos.length], [5000, true, 1]);
  });

  test('a rodar, sem nenhum jogo acabado, não guarda nada', () => {
    assert.deepEqual(guardarPelada(aJogar(15), 5000).historico, []);
    const acabado = aJogar(15);
    assert.equal(guardarPelada({ ...acabado, pelada: acabarJogo(acabado.pelada, 2000) }, 5000).historico.length, 1);
  });

  test('começar com uma pelada a decorrer não a apaga', () => {
    const e = aJogar(10);
    assert.equal(comecarPelada(e), e);
  });

  test('apagar uma pelada tira só essa, e a tabela deixa de a contar', () => {
    const primeira = guardarPelada(aJogar(10), 5000);
    const duas = guardarPelada({ ...aJogar(10), historico: primeira.historico }, 9000);
    const depois = apagarPelada(duas, 5000);
    assert.deepEqual(depois.historico.map((p) => p.quando), [9000]);
    const peladas = (e: Estado) => tabelaDeJogadores(e.historico, { coluna: 'peladas', crescente: false })[0]?.peladas;
    assert.deepEqual([peladas(duas), peladas(depois)], [2, 1]);
  });

  test('sobrevive a ser guardado como texto', () => {
    const e = aJogar(15);
    assert.deepEqual(JSON.parse(JSON.stringify(e)), e);
  });

  test('os resultados do histórico contam para as equipas seguintes', () => {
    const base = com(4);
    const jogo = { a: 0, b: 1, ouro: null, corrido: true, jogadores: { a: ['JA', 'JB'], b: ['JC', 'JD'] },
      golos: Array.from({ length: 9 }, () => ({ lado: 'a' as const, marcador: null, autogolo: false })) };
    const historico = Array.from({ length: 8 }, () => ({ equipas: 2, jogos: [jogo], terminada: true, quando: 0 }));
    const equipas = escolherEquipas({ ...base, historico }, 2, sorteio).equipas!;
    assert.ok(equipas.every((e) => e.filter((n) => n === 'JA' || n === 'JB').length === 1));
  });
});
