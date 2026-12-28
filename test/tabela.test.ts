import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { type Golo, type Lado } from '../src/jogo.ts';
import { apitar, golo, jogosComOAtual, jogosFeitos, novaPelada, quemMarcou, type JogoFeito } from '../src/pelada.ts';
import { classificacao, tabelaDeJogadores, vencedor, type Ordem, type PeladaJogada } from '../src/tabela.ts';
import { golos } from './ajuda.ts';

const VITORIAS: Ordem = { coluna: 'vitorias', crescente: false };
const GOLOS: Ordem = { coluna: 'golos', crescente: false };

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
    tabelaDeJogadores(peladas, GOLOS).find((l) => l.nome === nome);

  test('o golo de ouro conta para quem o marcou', () => {
    const p = pelada(jogo(0, 1, 0, 0, { golos: [de('a', 'Ana'), de('b', 'Caio')], ouro: de('a', 'Ana') }));
    assert.equal(linha('Ana', p)?.golos, 2);
  });

  test('autogolos e golos sem marcador não contam para ninguém', () => {
    const autogolo: Golo = { lado: 'a', marcador: null, autogolo: true };
    const p = pelada(jogo(0, 1, 0, 0, { golos: [autogolo, ...golos('a')] }));
    const tabela = tabelaDeJogadores([p], GOLOS);
    assert.deepEqual(tabela.map((l) => l.golos), [0, 0, 0, 0]);
    assert.equal(classificacao(p.jogos, 3)[0]?.marcados, 2, 'mas contam para a equipa');
  });

  test('uma vitória é uma pelada ganha, por muitos jogos que a equipa ganhe', () => {
    const p1 = pelada(jogo(0, 1, 2, 0), jogo(0, 2, 2, 1), jogo(0, 1, 1, 0));
    const p2 = pelada(jogo(0, 1, 0, 1));
    assert.deepEqual(linha('Ana', p1, p2), { nome: 'Ana', vitorias: 1, peladas: 2, golos: 0 });
  });

  test('ganhar jogos não chega: a vitória é da equipa com mais pontos no fim', () => {
    const p = pelada(jogo(0, 1, 2, 0), jogo(1, 2, 2, 0), jogo(1, 2, 1, 0));
    assert.deepEqual(['Ana', 'Caio', 'Edu'].map((nome) => linha(nome, p)?.vitorias), [0, 1, 0]);
  });

  test('numa pelada empatada em tudo, ninguém fica com a vitória', () => {
    assert.deepEqual(tabelaDeJogadores([pelada(jogo(0, 1, 1, 1))], VITORIAS).map((l) => l.vitorias), [0, 0, 0, 0]);
  });

  test('da pelada a decorrer só contam os golos', () => {
    const p = pelada(jogo(0, 1, 0, 0, { golos: [de('a', 'Ana')] }));
    assert.deepEqual(linha('Ana', { ...p, terminada: false }), { nome: 'Ana', vitorias: 0, peladas: 0, golos: 1 });
  });

  test('os golos do jogo a meio já aparecem, mas o jogo ainda não conta', () => {
    const pronta = novaPelada(EQUIPAS.slice(0, 2), null);
    assert.deepEqual(jogosComOAtual(pronta), []);
    const p = quemMarcou(golo(apitar(pronta, 0), 'b', 1000), 'Duda');
    assert.deepEqual(jogosFeitos(p), []);
    assert.equal(linha('Duda', { equipas: 2, jogos: jogosComOAtual(p), terminada: false })?.golos, 1);
  });

  test('o mesmo nome com ou sem acento é o mesmo jogador', () => {
    const com = (nome: string) => pelada(jogo(0, 1, 1, 0, { jogadores: { a: [nome], b: ['Caio'] } }));
    assert.equal(linha('Zé Tó', com('Zé Tó'), com('ze to '))?.peladas, 2);
    const outro = tabelaDeJogadores([com('Лев'), com('Иван')], GOLOS);
    assert.equal(outro.length, 3, 'nomes noutros alfabetos não se confundem');
  });

  test('com 13, o jogo não conta para quem está de fora, mesmo que vá à baliza', () => {
    const equipas = [['A1', 'A2', 'A3', 'A4', 'A5'], ['B1', 'B2', 'B3', 'B4'], ['C1', 'C2', 'C3', 'C4']];
    const p = pelada(jogo(1, 2, 1, 0, { jogadores: { a: equipas[1]!, b: equipas[2]! } }));
    assert.deepEqual(tabelaDeJogadores([p], GOLOS).map((l) => l.nome).sort(), [...equipas[1]!, ...equipas[2]!]);
  });

  test('ordena por vitórias ou por golos', () => {
    const p = [pelada(jogo(0, 1, 0, 0, { golos: [de('a', 'Ana'), de('b', 'Caio'), de('b', 'Caio'), de('a', 'Ana'), de('a', 'Beto')] })),
      pelada(jogo(0, 1, 0, 0, { golos: [de('b', 'Caio'), de('a', 'Ana'), de('a', 'Beto')] }))];
    assert.deepEqual(tabelaDeJogadores(p, VITORIAS).map((l) => l.nome), ['Ana', 'Beto', 'Caio', 'Duda']);
    assert.deepEqual(tabelaDeJogadores(p, GOLOS).map((l) => l.nome), ['Ana', 'Caio', 'Beto', 'Duda']);
  });

  test('ordena por peladas jogadas, e qualquer coluna também do menor para o maior', () => {
    const so = (a: string, b: string) => pelada(jogo(0, 1, 1, 0, { jogadores: { a: [a], b: [b] } }));
    // Peladas: Rui 3, Ana 2, Eva 1. Vitórias: Ana 2, Rui 1, Eva 0.
    const p = [so('Ana', 'Rui'), so('Ana', 'Rui'), so('Rui', 'Eva')];
    const nomes = (ordem: Ordem) => tabelaDeJogadores(p, ordem).map((l) => l.nome);
    assert.deepEqual(nomes({ coluna: 'peladas', crescente: false }), ['Rui', 'Ana', 'Eva']);
    assert.deepEqual(nomes({ coluna: 'peladas', crescente: true }), ['Eva', 'Ana', 'Rui']);
    assert.deepEqual(nomes({ coluna: 'vitorias', crescente: true }), ['Eva', 'Rui', 'Ana']);
    assert.deepEqual(nomes({ coluna: 'golos', crescente: true }), ['Ana', 'Rui', 'Eva'], 'empatados: o desempate não se inverte');
  });

  test('empatados: mais vitórias, depois menos peladas, depois mais golos, depois o nome', () => {
    const so = (a: string, b: string, ...g: Golo[]) => pelada(jogo(0, 1, 0, 0, { golos: g, jogadores: { a: [a], b: [b] } }));
    const nomes = (ordem: Ordem, ...p: PeladaJogada[]) => tabelaDeJogadores(p, ordem).map((l) => l.nome);
    assert.deepEqual(nomes(GOLOS, so('Rui', 'Eva', ...golos('a'))), ['Rui', 'Eva'], 'mais vitórias');
    assert.deepEqual(nomes(VITORIAS, so('Ana', 'Rui'), so('Ana', 'Rui'), so('Zé', 'Rui')), ['Zé', 'Ana', 'Rui'], 'menos peladas');
    assert.deepEqual(nomes(VITORIAS, so('Ana', 'Zé', de('b', 'Zé'), ...golos('a'))), ['Zé', 'Ana'], 'mais golos');
    assert.deepEqual(nomes(VITORIAS, so('Rui', 'Eva')), ['Eva', 'Rui'], 'por nome');
  });
});
