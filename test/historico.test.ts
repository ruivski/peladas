import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { comNomesCertos, juntarPessoa, separarPessoa } from '../src/alcunhas.ts';
import { fazerCopia, reporCopia } from '../src/copia.ts';
import {
  chegouAlguem, colarLista, comecarPelada, corrigirJogo, ESTADO_INICIAL, estiveramJuntos, historicoCerto, mesmaPessoa,
  type Estado, type PeladaGuardada,
} from '../src/estado.ts';
import { golo as umGolo, type Golo, type Lado } from '../src/jogo.ts';
import {
  acabarJogo, anular, apitar, chegou, equipaParaEntrar, foiEmbora, jogosFeitos, novaPelada, proximoJogo, terminarPelada, type JogoFeito,
} from '../src/pelada.ts';
import { classificacao, tabelaDeJogadores, vencedor } from '../src/tabela.ts';
import { golos, sorteioCom } from './ajuda.ts';

const EQUIPAS = [['Ana', 'Beto'], ['Caio', 'Duda'], ['Edu', 'Flor']];
const de = (lado: Lado, marcador: string): Golo => ({ ...umGolo(lado), marcador });
const jogo = (a: number, b: number, marcados: Golo[], extra: Partial<JogoFeito> = {}): JogoFeito =>
  ({ a, b, golos: marcados, ouro: null, corrido: false, jogadores: { a: EQUIPAS[a]!, b: EQUIPAS[b]! }, ...extra });
const pelada = (quando: number, ...jogos: JogoFeito[]): PeladaGuardada => ({ quando, equipas: 3, terminada: true, jogos });
const com = (...historico: PeladaGuardada[]): Estado => ({ ...ESTADO_INICIAL, historico });
const linha = (e: Estado, nome: string) =>
  tabelaDeJogadores(historicoCerto(e), { coluna: 'vitorias', crescente: false }).find((l) => l.nome === nome);

describe('Quem chega ou sai a meio', () => {
  const p = apitar(novaPelada([['A1', 'A2', 'A3'], ['B1', 'B2'], ['C1', 'C2']], { golos: 2, minutos: 5 }), 0);

  test('quem chega entra na equipa com menos jogadores; em caso de empate, na que está de fora', () => {
    assert.equal(equipaParaEntrar(p), 2);
    const um = chegou(p, 'Novo');
    assert.deepEqual(um.equipas[2], ['C1', 'C2', 'Novo']);
    assert.deepEqual(chegou(um, 'Outro').equipas[1], ['B1', 'B2', 'Outro']);
  });

  test('também dá para escolher a equipa em que entra', () => {
    assert.deepEqual(chegou(p, 'Novo', 0).equipas[0], ['A1', 'A2', 'A3', 'Novo']);
  });

  test('não entra quem já lá está, nem um nome vazio', () => {
    assert.equal(chegou(p, 'a1'), p);
    assert.equal(chegou(p, '  '), p);
  });

  test('quem sai a meio conta nesse jogo, mas não nos seguintes', () => {
    const sem = foiEmbora(p, { equipa: 0, posicao: 0 });
    assert.deepEqual(sem.equipas[0], ['A2', 'A3']);
    const primeiro = acabarJogo({ ...sem, jogo: { ...sem.jogo, golos: golos('a') } }, 1000);
    assert.deepEqual(jogosFeitos(primeiro)[0]!.jogadores.a, ['A2', 'A3', 'A1']);
    const segundo = acabarJogo(apitar(proximoJogo(primeiro), 2000), 3000);
    assert.deepEqual(jogosFeitos(segundo)[1]!.jogadores.a, ['A2', 'A3']);
  });

  test('no corrido, sair antes do fim não apaga a pelada a quem a jogou', () => {
    const corrido = apitar(novaPelada([['A1', 'A2'], ['B1', 'B2']], null), 0);
    assert.deepEqual(terminarPelada(foiEmbora(corrido, { equipa: 1, posicao: 0 }), 1000)[0]!.jogadores.b, ['B2', 'B1']);
  });

  test('sair antes do apito, depois do fim ou de fora não conta para o jogo seguinte', () => {
    const pronta = novaPelada(p.equipas, p.limites);
    assert.deepEqual(foiEmbora(pronta, { equipa: 0, posicao: 0 }).sairam, []);
    assert.deepEqual(foiEmbora(p, { equipa: 2, posicao: 0 }).sairam, []);
    const acabado = acabarJogo({ ...p, jogo: { ...p.jogo, golos: golos('a') } }, 1000);
    const depois = foiEmbora(acabado, { equipa: 0, posicao: 0 });
    assert.deepEqual(jogosFeitos(depois)[0]!.jogadores.a, ['A1', 'A2', 'A3']);
    assert.deepEqual(depois.sairam, []);
  });

  test('quem sai e volta no mesmo jogo não aparece duas vezes', () => {
    const voltou = chegou(foiEmbora(p, { equipa: 1, posicao: 0 }), 'B1');
    assert.deepEqual(jogosFeitos(acabarJogo({ ...voltou, jogo: { ...voltou.jogo, golos: golos('a') } }, 1000))[0]!.jogadores.b, ['B2', 'B1']);
  });

  test('uma equipa nunca fica vazia, e anular não desfaz a saída', () => {
    const so = foiEmbora(p, { equipa: 1, posicao: 0 });
    assert.equal(foiEmbora(so, { equipa: 1, posicao: 0 }), so);
    assert.deepEqual(anular(acabarJogo(so, 1000), 2000).equipas[1], ['B2']);
  });
});

describe('Alterar um jogo do histórico', () => {
  const e = com(pelada(1, jogo(0, 1, [de('a', 'Ana')]), jogo(0, 2, golos('b'))), pelada(2, jogo(0, 1, golos('a'))));

  test('os golos novos mudam quem ganhou a pelada e a tabela', () => {
    assert.equal(linha(e, 'Caio')?.vitorias, 0);
    const depois = corrigirJogo(e, 1, 0, { golos: [de('b', 'Caio'), de('b', 'Caio')], jogadores: e.historico[0]!.jogos[0]!.jogadores });
    assert.deepEqual([linha(depois, 'Caio')?.vitorias, linha(depois, 'Caio')?.golos, linha(depois, 'Ana')?.golos], [1, 2, 0]);
    assert.equal(depois.historico[1], e.historico[1], 'a outra pelada fica igual');
    assert.deepEqual(depois.historico[0]!.jogos[1], e.historico[0]!.jogos[1], 'e os outros jogos também');
  });

  test('dá para corrigir quem jogou', () => {
    const depois = corrigirJogo(e, 2, 0, { golos: golos('a'), jogadores: { a: ['Ana', 'Gil'], b: ['Caio', 'Duda'] } });
    assert.deepEqual([linha(depois, 'Gil')?.vitorias, linha(depois, 'Beto')?.peladas], [1, 1]);
  });

  test('o mesmo nome escrito de outra forma não dá duas vitórias', () => {
    const duas = com(pelada(1, jogo(0, 1, golos('a')), jogo(0, 1, golos('a'))));
    const depois = corrigirJogo(duas, 1, 0, { golos: golos('a'), jogadores: { a: ['ana', 'Beto'], b: ['Caio', 'Duda'] } });
    assert.deepEqual([linha(depois, 'ana')?.vitorias, linha(depois, 'ana')?.peladas], [1, 1]);
    assert.deepEqual(vencedor(classificacao(depois.historico[0]!.jogos, 3))?.plantel, ['ana', 'Beto']);
  });

  test('o golo de ouro só fica se o jogo continuar empatado', () => {
    const { jogadores } = jogo(0, 1, []);
    const empate = com(pelada(1, jogo(0, 1, [], { ouro: de('a', 'Ana') })));
    assert.equal(corrigirJogo(empate, 1, 0, { golos: golos('a'), jogadores }).historico[0]!.jogos[0]!.ouro, null);
    assert.ok(corrigirJogo(empate, 1, 0, { golos: golos('a', 'b'), jogadores }).historico[0]!.jogos[0]!.ouro);
  });
});

describe('Nomes da mesma pessoa', () => {
  const outra = (nome: string) => jogo(0, 1, [de('a', nome)], { jogadores: { a: [nome, 'Beto'], b: ['Caio'] } });
  const e = com(pelada(1, outra('Tiago')), pelada(2, outra('Tiago S.')));

  test('juntar dois nomes soma tudo no nome certo, e separar volta ao que era', () => {
    const juntos = mesmaPessoa(e, 'Tiago', 'Tiago S.');
    assert.deepEqual(linha(juntos, 'Tiago S.'), { nome: 'Tiago S.', vitorias: 2, peladas: 2, golos: 2 });
    assert.equal(linha(juntos, 'Tiago'), undefined);
    const separados = { ...juntos, alcunhas: separarPessoa(juntos.alcunhas, 'tiago') };
    assert.equal(linha(separados, 'Tiago')?.peladas, 1);
  });

  test('a lista da semana seguinte e quem chega a meio já usam o nome certo', () => {
    const juntos = mesmaPessoa(e, 'Tiago', 'Tiago S.');
    const lista = colarLista(juntos, 'Tiago\nBeto\nCaio\nDuda', sorteioCom(1));
    assert.deepEqual(lista.nomes, ['Tiago S.', 'Beto', 'Caio', 'Duda']);
    const semEle = comecarPelada(colarLista(juntos, 'Ana\nBeto\nCaio\nDuda', sorteioCom(1)));
    assert.ok(chegouAlguem(semEle, ' tiago ').pelada!.equipas.flat().includes('Tiago S.'));
  });

  test('quem esteve na mesma pelada não é a mesma pessoa', () => {
    assert.ok(estiveramJuntos(e, 'Tiago', 'beto'));
    assert.equal(mesmaPessoa(e, 'Tiago', 'Beto'), e);
  });

  test('se um dia vierem os dois, nesse dia são duas pessoas', () => {
    const juntos = mesmaPessoa(e, 'Tiago', 'Tiago S.');
    const lista = colarLista(juntos, 'Tiago\nTiago S.\nCaio\nDuda', sorteioCom(1));
    assert.deepEqual([lista.nomes.length, lista.repetidos], [4, []]);
    const dia = pelada(3, jogo(0, 1, [], { jogadores: { a: ['Tiago'], b: ['Tiago S.'] } }));
    assert.deepEqual(comNomesCertos(dia, juntos.alcunhas), dia);
  });

  test('juntar em cadeia vai sempre dar ao último, e nunca em círculo', () => {
    const cadeia = juntarPessoa(juntarPessoa({}, 'A', 'B'), 'B', 'C');
    assert.deepEqual(cadeia, { a: 'C', b: 'C' });
    assert.deepEqual(juntarPessoa(cadeia, 'C', 'A'), { b: 'A', c: 'A' });
  });

  test('corrigir um jogo não separa quem estava junto', () => {
    const duplo = com(pelada(1, outra('Tiago'), outra('Tiago')));
    const juntos = { ...duplo, alcunhas: juntarPessoa({}, 'Tiago', 'Tiago S.') };
    const certo = historicoCerto(juntos)[0]!.jogos[0]!;
    const depois = corrigirJogo(juntos, 1, 0, { golos: [], jogadores: certo.jogadores });
    assert.deepEqual([linha(depois, 'Tiago S.')?.golos, linha(depois, 'Tiago')], [1, undefined]);
  });
});

describe('Cópia de segurança', () => {
  const e: Estado = { ...com(pelada(1, jogo(0, 1, [de('a', 'Ana')], { ouro: null })), pelada(3, jogo(0, 1, [], { ouro: de('b', 'Caio') }))), alcunhas: { ze: 'Zé Tó' } };

  test('num telemóvel novo, repõe tudo', () => {
    assert.deepEqual(reporCopia(ESTADO_INICIAL, fazerCopia(e)), e);
  });

  test('só junta as que faltam, por ordem, e não mexe nas que lá estão', () => {
    const daqui = com(pelada(1, jogo(0, 1, golos('b'))), pelada(2, jogo(0, 1, golos('b'))));
    const depois = reporCopia(daqui, fazerCopia(e))!;
    assert.deepEqual(depois.historico.map((p) => p.quando), [1, 2, 3]);
    assert.equal(depois.historico[0], daqui.historico[0]);
  });

  test('recusa um ficheiro que não é uma cópia, ou que está estragado', () => {
    const copia = JSON.parse(fazerCopia(e));
    const estragar = (mudar: (c: typeof copia) => void) => { const c = structuredClone(copia); mudar(c); return JSON.stringify(c); };
    const maus = [
      '', '{', 'null', '[]', '{"app":"outra"}',
      estragar((c) => { c.versao = 2; }), estragar((c) => { c.historico = {}; }), estragar((c) => { c.alcunhas = null; }),
      estragar((c) => { delete c.historico[0].quando; }), estragar((c) => { c.historico[0].jogos[0].b = 5; }),
      estragar((c) => { c.historico[0].jogos[0].golos = [{ lado: 'x' }]; }), estragar((c) => { c.historico[0].jogos[0].jogadores.a = [1]; }),
    ];
    for (const texto of maus) assert.equal(reporCopia(ESTADO_INICIAL, texto), null, texto.slice(0, 60));
  });
});
