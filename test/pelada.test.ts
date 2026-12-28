import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { LIMITES_NORMAIS, resultado, tempoJogado, type Lado } from '../src/jogo.ts';
import {
  acabarJogo, alterarResultado, anular, apitar, golo, foiAutogolo, jogosFeitos, mudarQuemComeca, novaPelada, pausar,
  proximoJogo, quemMarcou, quemSaiDoJogo, terminarPelada, trocarJogadores, verTempo, type Pelada,
} from '../src/pelada.ts';
import { golos, lados } from './ajuda.ts';

const TRES = [['Ana', 'Beto'], ['Caio', 'Duda'], ['Edu', 'Flor']];
const DUAS = TRES.slice(0, 2);
const seg = (s: number) => s * 1000;
const MIN = 60;
const FIM = 5 * MIN;

/** Joga um jogo inteiro: apito em `inicio` (segundos), golos aos 10, 20... e, se for preciso, até ao fim do tempo. */
function jogar(p: Pelada, inicio: number, ...golos: Lado[]): Pelada {
  p = apitar(p, seg(inicio));
  golos.forEach((lado, i) => { p = golo(p, lado, seg(inicio + 10 * (i + 1))); });
  return verTempo(p, seg(inicio + FIM));
}
const emCampo = (p: Pelada) => [p.jogo.a, p.jogo.b];

describe('A rodar: fila', () => {
  test('quem sai vai para o fim da fila e entra a que estava à espera, para o mesmo lado', () => {
    let p = jogar(novaPelada(TRES, LIMITES_NORMAIS), 0, 'b', 'b');
    assert.equal(quemSaiDoJogo(p), 0);
    p = proximoJogo(p);
    assert.deepEqual([emCampo(p), p.fila], [[2, 1], [0]]);
    p = proximoJogo(jogar(p, 1000, 'a', 'a'));
    assert.deepEqual([emCampo(p), p.fila], [[2, 0], [1]]);
  });

  test('empate depois do primeiro jogo: sai a que está há mais tempo, sem golo de ouro', () => {
    let p = proximoJogo(jogar(novaPelada(TRES, LIMITES_NORMAIS), 0, 'a', 'a'));
    p = jogar(p, 1000, 'a', 'b');
    assert.equal(quemSaiDoJogo(p), 0);
    p = jogar(proximoJogo(p), 2000);
    assert.deepEqual(emCampo(p), [1, 2]);
    assert.equal(quemSaiDoJogo(p), 2);
  });

  test('não se avança com o jogo a meio', () => {
    const p = apitar(novaPelada(TRES, LIMITES_NORMAIS), 0);
    assert.equal(proximoJogo(p), p);
    assert.equal(quemSaiDoJogo(p), null);
  });

  test('mudar quem começa roda as equipas, mas só antes do primeiro apito', () => {
    const p = mudarQuemComeca(novaPelada(TRES, LIMITES_NORMAIS));
    assert.deepEqual([emCampo(p), p.fila], [[1, 2], [0]]);
    assert.equal(quemSaiDoJogo(jogar(p, 0)), 'golo-de-ouro');
    const aJogar = apitar(p, 0);
    assert.equal(mudarQuemComeca(aJogar), aJogar);
    const segundo = proximoJogo(jogar(p, 0, 'a', 'a'));
    assert.equal(mudarQuemComeca(segundo), segundo);
    const duas = novaPelada(DUAS, LIMITES_NORMAIS);
    assert.equal(mudarQuemComeca(duas), duas);
  });
});

describe('Golo de ouro', () => {
  const empatado = () => jogar(novaPelada(TRES, LIMITES_NORMAIS), 0, 'a', 'b');

  test('empate no primeiro jogo: passa logo ao golo de ouro, e não se avança sem ele', () => {
    const p = empatado();
    assert.equal(quemSaiDoJogo(p), 'golo-de-ouro');
    assert.equal(proximoJogo(p), p);
  });

  test('quem marca fica, e o jogo conta como empate', () => {
    const p = golo(empatado(), 'b', seg(400));
    assert.equal(quemSaiDoJogo(p), 0);
    assert.deepEqual(resultado(p.jogo), { a: 1, b: 1 });
    const [feito] = proximoJogo(p).feitos;
    assert.deepEqual([lados(feito!), feito?.ouro?.lado], [['a', 'b'], 'b']);
  });

  test('só há um golo de ouro', () => {
    const p = golo(empatado(), 'b', seg(400));
    assert.equal(golo(p, 'a', seg(401)), p);
  });

  test('se afinal não havia empate, o golo de ouro deixa de contar', () => {
    const p = alterarResultado(golo(empatado(), 'b', seg(400)), golos('a', 'b', 'a'));
    assert.equal(p.ouro, null);
    assert.equal(quemSaiDoJogo(p), 1);
    assert.equal(quemSaiDoJogo(alterarResultado(p, golos('a', 'b'))), 'golo-de-ouro');
  });

  test('se continua empate, o golo de ouro mantém-se', () => {
    assert.equal(quemSaiDoJogo(alterarResultado(golo(empatado(), 'b', seg(400)), golos())), 0);
  });
});

describe('Quem marcou', () => {
  const comGolo = () => golo(apitar(novaPelada(TRES, LIMITES_NORMAIS), 0), 'a', seg(10));

  test('fica no último golo, e "não sei" deixa-o sem marcador', () => {
    const p = quemMarcou(golo(quemMarcou(comGolo(), 'Ana'), 'b', seg(20)), 'Caio');
    assert.deepEqual(p.jogo.golos.map((g) => g.marcador), ['Ana', 'Caio']);
    assert.equal(quemMarcou(p, null).jogo.golos[1]?.marcador, null);
    assert.equal(p.jogo.fase, 'a-jogar');
  });

  test('autogolo conta para a equipa que o ganhou, sem marcador', () => {
    const p = foiAutogolo(comGolo());
    assert.deepEqual(p.jogo.golos, [{ lado: 'a', marcador: null, autogolo: true }]);
    assert.deepEqual(resultado(p.jogo), { a: 1, b: 0 });
    assert.equal(quemMarcou(p, 'Ana').jogo.golos[0]?.autogolo, false);
  });

  test('no golo de ouro fica no de ouro, e não no último do jogo', () => {
    const empate = verTempo(golo(comGolo(), 'b', seg(20)), seg(FIM));
    const p = quemMarcou(golo(empate, 'b', seg(400)), 'Duda');
    assert.deepEqual([p.jogo.golos[1]?.marcador, p.ouro?.marcador], [null, 'Duda']);
  });

  test('anular tira o golo e o marcador de uma vez, e guarda o marcador do anterior', () => {
    const p = anular(quemMarcou(golo(quemMarcou(comGolo(), 'Ana'), 'a', seg(20)), 'Beto'), seg(30));
    assert.deepEqual(p.jogo.golos.map((g) => g.marcador), ['Ana']);
  });

  test('sem golos, nada muda', () => {
    const p = apitar(novaPelada(TRES, LIMITES_NORMAIS), 0);
    assert.equal(quemMarcou(p, 'Ana'), p);
  });
});

describe('Pausa e anular', () => {
  const aJogar = () => apitar(novaPelada(TRES, LIMITES_NORMAIS), 0);

  test('o tempo em pausa não conta', () => {
    let p = pausar(aJogar(), seg(60));
    p = verTempo(p, seg(1000));
    assert.equal(p.jogo.fase, 'a-jogar');
    p = apitar(p, seg(1000));
    assert.equal(tempoJogado(p.jogo, seg(1030)), seg(90));
  });

  test('uma pausa depois de o tempo se esgotar já não para nada', () => {
    assert.equal(pausar(aJogar(), seg(FIM + 5)).jogo.acabouPor, 'tempo');
  });

  test('anular um golo depois de uma pausa não conta a pausa como tempo jogado', () => {
    let p = golo(aJogar(), 'a', seg(60));
    p = anular(pausar(p, seg(70)), seg(250));
    assert.deepEqual(lados(p.jogo), []);
    assert.equal(tempoJogado(p.jogo, seg(250)), seg(70));
  });

  test('anular um golo com o jogo a correr não mexe no relógio', () => {
    const p = anular(golo(aJogar(), 'a', seg(60)), seg(65));
    assert.equal(tempoJogado(p.jogo, seg(80)), seg(80));
  });

  test('"foi engano" com o tempo esgotado tira o golo, e o jogo continua acabado', () => {
    let p = verTempo(golo(aJogar(), 'a', seg(298)), seg(301));
    p = anular(p, seg(302));
    assert.deepEqual(lados(p.jogo), []);
    assert.equal(p.jogo.acabouPor, 'tempo');
    assert.equal(quemSaiDoJogo(p), 'golo-de-ouro');
  });

  test('anular o golo que acabou o jogo volta ao jogo, com o relógio parado', () => {
    let p = golo(golo(aJogar(), 'a', seg(60)), 'a', seg(120));
    p = anular(p, seg(200));
    assert.equal(p.jogo.fase, 'a-jogar');
    assert.equal(tempoJogado(p.jogo, seg(999)), seg(120));
  });

  test('anular "Acabar jogo agora" volta ao jogo', () => {
    const p = anular(acabarJogo(golo(aJogar(), 'a', seg(60)), seg(100)), seg(110));
    assert.equal(p.jogo.fase, 'a-jogar');
    assert.deepEqual(lados(p.jogo), ['a']);
    const tarde = acabarJogo(aJogar(), seg(FIM + 5));
    assert.equal(tarde.jogo.acabouPor, 'tempo', 'o tempo já o tinha acabado');
    assert.equal(tarde.anteriores.length, 0);
  });

  test('anular o golo de ouro volta a esperar por ele', () => {
    const p = anular(golo(jogar(novaPelada(TRES, LIMITES_NORMAIS), 0), 'a', seg(400)), seg(401));
    assert.equal(quemSaiDoJogo(p), 'golo-de-ouro');
  });

  test('anular "Próximo jogo" volta ao fim do anterior, e dá para alterar o resultado', () => {
    const fim = jogar(novaPelada(TRES, LIMITES_NORMAIS), 0, 'a');
    const p = anular(proximoJogo(fim), seg(400));
    assert.deepEqual(p, fim);
    assert.equal(quemSaiDoJogo(alterarResultado(p, golos('b'))), 0);
  });

  test('anular uma alteração repõe os golos, mas não dá tempo a mais ao jogo que tinha continuado', () => {
    const doisZero = golo(golo(aJogar(), 'a', seg(60)), 'a', seg(120));
    const reaberto = apitar(alterarResultado(doisZero, golos('a')), seg(200));
    const aMeio = anular(reaberto, seg(230));
    assert.deepEqual(lados(aMeio.jogo), ['a', 'a']);
    assert.equal(aMeio.jogo.fase, 'acabado');
    assert.equal(tempoJogado(aMeio.jogo, seg(999)), seg(150));
    const noFim = anular(verTempo(reaberto, seg(1000)), seg(1001));
    assert.equal(tempoJogado(noFim.jogo, seg(1001)), seg(FIM));
    assert.equal(alterarResultado(noFim, golos('a')).jogo.fase, 'acabado');
  });

  test('sem nada para anular, nada muda, e guarda no máximo 12 passos', () => {
    assert.deepEqual(anular(aJogar(), seg(5)), aJogar());
    let p = apitar(novaPelada(DUAS, null), 0);
    for (let i = 1; i <= 20; i++) p = golo(p, 'a', seg(i));
    for (let i = 0; i < 20; i++) p = anular(p, seg(30));
    assert.equal(p.jogo.golos.length, 8);
  });
});

describe('Trocar jogadores', () => {
  const troca = (p: Pelada) => trocarJogadores(p, { equipa: 0, posicao: 0 }, { equipa: 2, posicao: 1 });

  test('depois de o jogo acabar, só conta a partir do seguinte', () => {
    const p = proximoJogo(troca(jogar(novaPelada(TRES, LIMITES_NORMAIS), 0, 'a', 'a')));
    assert.deepEqual(p.feitos[0]?.jogadores, { a: ['Ana', 'Beto'], b: ['Caio', 'Duda'] });
    assert.deepEqual(p.equipas, [['Flor', 'Beto'], ['Caio', 'Duda'], ['Edu', 'Ana']]);
  });

  test('a meio do jogo, o jogo inteiro conta para a equipa em que se acabou', () => {
    const p = verTempo(troca(apitar(novaPelada(TRES, LIMITES_NORMAIS), 0)), seg(FIM));
    assert.deepEqual(p.jogadores?.a, ['Flor', 'Beto']);
  });

  test('anular um golo não desfaz a troca, nem muda quem jogou um jogo já acabado', () => {
    const fim = verTempo(golo(apitar(novaPelada(TRES, LIMITES_NORMAIS), 0), 'a', seg(60)), seg(FIM));
    const p = anular(troca(fim), seg(FIM + 5));
    assert.deepEqual(p.equipas[0], ['Flor', 'Beto']);
    assert.deepEqual(p.jogadores?.a, ['Ana', 'Beto']);
  });

  test('quem jogou não muda por se anular ou alterar o resultado depois de uma troca', () => {
    const fim = jogar(novaPelada(TRES, LIMITES_NORMAIS), 0, 'a');
    const voltou = anular(troca(proximoJogo(fim)), seg(400));
    assert.deepEqual(voltou.jogadores?.a, ['Ana', 'Beto']);
    assert.deepEqual(alterarResultado(troca(fim), golos('b')).jogadores?.a, ['Ana', 'Beto']);
  });

  test('se o jogo continuar depois de alterado, as trocas a meio contam', () => {
    const fim = jogar(novaPelada(TRES, LIMITES_NORMAIS), 0, 'a', 'a');
    const p = troca(apitar(alterarResultado(fim, golos('a')), seg(400)));
    assert.deepEqual(verTempo(p, seg(1000)).jogadores?.a, ['Flor', 'Beto']);
  });

  test('anular com o tempo esgotado sem o ecrã ter visto também regista quem jogou', () => {
    const p = anular(golo(apitar(novaPelada(TRES, LIMITES_NORMAIS), 0), 'a', seg(60)), seg(FIM + 60));
    assert.equal(p.jogo.fase, 'acabado');
    assert.deepEqual(p.jogadores?.a, ['Ana', 'Beto']);
  });

  test('na mesma equipa, ou com um lugar que não existe, nada muda', () => {
    const p = novaPelada(TRES, LIMITES_NORMAIS);
    assert.equal(trocarJogadores(p, { equipa: 0, posicao: 0 }, { equipa: 0, posicao: 1 }), p);
    assert.equal(trocarJogadores(p, { equipa: 0, posicao: 0 }, { equipa: 2, posicao: 9 }), p);
  });
});

describe('Duas equipas', () => {
  test('com limite: ninguém sai, o empate fica empate e jogam as mesmas', () => {
    const p = jogar(novaPelada(DUAS, LIMITES_NORMAIS), 0, 'a', 'b');
    assert.equal(quemSaiDoJogo(p), null);
    const seguinte = proximoJogo(p);
    assert.deepEqual(emCampo(seguinte), [0, 1]);
    assert.equal(seguinte.jogo.fase, 'pronto');
    assert.equal(seguinte.feitos.length, 1);
  });

  test('corrido: um só jogo, que conta com o resultado do momento em que se termina', () => {
    let p = jogar(novaPelada(DUAS, null), 0, 'a', 'b', 'a');
    assert.equal(p.jogo.fase, 'a-jogar');
    p = acabarJogo(p, seg(3600));
    assert.equal(proximoJogo(p), p);
    const [feito] = jogosFeitos(p);
    assert.deepEqual([lados(feito!), feito?.corrido], [['a', 'b', 'a'], true]);
  });
});

test('"Acabar jogo agora" aplica as mesmas regras a quem sai', () => {
  const primeiro = apitar(novaPelada(TRES, LIMITES_NORMAIS), 0);
  assert.equal(quemSaiDoJogo(acabarJogo(golo(primeiro, 'a', seg(10)), seg(20))), 1);
  assert.equal(quemSaiDoJogo(acabarJogo(primeiro, seg(20))), 'golo-de-ouro');
  const segundo = apitar(proximoJogo(jogar(novaPelada(TRES, LIMITES_NORMAIS), 0, 'a', 'a')), seg(1000));
  assert.equal(quemSaiDoJogo(acabarJogo(segundo, seg(1010))), 0);
});

describe('Terminar a pelada', () => {
  const nova = novaPelada(TRES, LIMITES_NORMAIS);
  const quantos = (p: Pelada, agora: number) => terminarPelada(p, seg(agora)).length;

  test('a rodar: o jogo acabado conta; a meio ou à espera do golo de ouro, não', () => {
    assert.equal(quantos(golo(apitar(nova, 0), 'a', seg(10)), 20), 0);
    assert.equal(quantos(jogar(nova, 0), 400), 0);
    assert.equal(quantos(jogar(nova, 0, 'a'), 400), 1);
    assert.equal(quantos(proximoJogo(jogar(nova, 0, 'a')), 400), 1);
  });

  test('se o tempo já se tinha esgotado sem o ecrã ver, o jogo conta', () => {
    assert.equal(quantos(golo(apitar(nova, 0), 'a', seg(10)), FIM + 60), 1);
  });

  test('2 equipas com limite: um jogo a meio também não conta', () => {
    const p = apitar(proximoJogo(jogar(novaPelada(DUAS, LIMITES_NORMAIS), 0, 'a')), seg(1000));
    assert.equal(quantos(golo(p, 'b', seg(1010)), 1020), 1);
  });

  test('corrido: conta com o resultado desse momento', () => {
    const [feito] = terminarPelada(golo(apitar(novaPelada(DUAS, null), 0), 'b', seg(3000)), seg(3600));
    assert.deepEqual(lados(feito!), ['b']);
    assert.equal(quantos(novaPelada(DUAS, null), 10), 0, 'sem apito não houve jogo');
  });
});
