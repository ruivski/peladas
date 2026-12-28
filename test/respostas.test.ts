import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { nomesCertos } from '../src/alcunhas.ts';
import { fazerCopia, reporCopia } from '../src/copia.ts';
import { baralhar, colarLista, conhecidos, ESTADO_INICIAL, mesmaPessoa, mudarInicial, niveisDe, usarRespostas } from '../src/estado.ts';
import { lerRespostas } from '../src/respostas.ts';
import { sorteioCom } from './ajuda.ts';

const csv = (titulos: string[], ...linhas: (number | '')[][]) =>
  [['Carimbo de data/hora', ...titulos], ...linhas.map((l, i) => [`2026/12/2${i} 9:00:00 PM GMT`, ...l])]
    .map((l) => l.map((v) => `"${v}"`).join(',')).join('\r\n');
const niveis = (texto: string) => Object.fromEntries(lerRespostas(texto)!.jogadores.map((j) => [j.nome, j.nivel]));

describe('Respostas do formulário', () => {
  test('mais nota dá mais nível, e o médio fica em 5', () => {
    const n = niveis(csv(['Ana', 'Beto', 'Caio'], [5, 3, 1], [5, 3, 1], [5, 3, 1], [5, 3, 1]));
    assert.equal(n.Beto, 5);
    assert.ok(n.Ana! > 7 && n.Caio! < 3);
  });

  test('se o grupo der notas altas a todos, o médio continua em 5', () => {
    assert.deepEqual(niveis(csv(['Ana', 'Beto', 'Caio'], [5, 4, 3], [5, 4, 3])), niveis(csv(['Ana', 'Beto', 'Caio'], [4, 3, 2], [4, 3, 2])));
  });

  test('uma só resposta afasta menos do meio do que quatro iguais', () => {
    const n = niveis(csv(['Ana', 'Beto', 'Caio', 'Duda'], [5, 5, 3, 1], [5, '', 3, 1], [5, '', 3, 1], [5, '', 3, 1]));
    assert.ok(n.Ana! > n.Beto! && n.Beto! > 5);
  });

  test('conta as pessoas, ignora respostas em branco e jogadores sem notas', () => {
    const r = lerRespostas(csv(['Ana', 'Beto', 'Caio'], [4, '', ''], ['', '', ''], [2, 3, '']))!;
    assert.equal(r.pessoas, 2);
    assert.deepEqual(r.jogadores.map((j) => [j.nome, j.respostas]), [['Ana', 2], ['Beto', 1]]);
  });

  test('os níveis são de meio em meio, entre 1 e 10', () => {
    for (const nivel of Object.values(niveis(csv(['Ana', 'Beto', 'Caio'], [5, 1, 2], [5, 1, 4], [4, 1, 3])))) {
      assert.ok(nivel >= 1 && nivel <= 10 && Number.isInteger(nivel * 2));
    }
  });

  test('um ficheiro que não é do formulário é recusado', () => {
    for (const texto of ['', 'lixo', '{"app":"pelada"}', csv(['Ana'], [7 as number]), 'Nome,Idade\nAna,20']) assert.equal(lerRespostas(texto), null);
  });
});

describe('Níveis iniciais', () => {
  const respostas = lerRespostas(csv(['Ana / Nani', 'Beto', 'Caio', 'Duda'], [5, 5, 1, 1], [5, 5, 1, 1], [5, 5, 1, 1]))!;
  const estado = usarRespostas(ESTADO_INICIAL, respostas.jogadores);

  test('dois nomes na mesma pergunta contam como uma pessoa desde a primeira lista', () => {
    assert.equal(nomesCertos(['Nani'], estado.alcunhas)('Nani'), 'Ana');
    assert.deepEqual(colarLista(estado, '1. nani\n2. Beto\n3. Caio\n4. Duda', sorteioCom(1)).nomes, ['Ana', 'Beto', 'Caio', 'Duda']);
  });

  test('as equipas separam os dois melhores', () => {
    for (let semente = 1; semente <= 20; semente++) {
      const { equipas } = baralhar({ ...estado, nomes: ['Ana', 'Beto', 'Caio', 'Duda'] }, 2, sorteioCom(semente));
      assert.ok(!equipas!.some((e) => e.includes('Ana') && e.includes('Beto')));
    }
  });

  test('acertar à mão muda só esse jogador, também com outra maneira de escrever', () => {
    const novo = mudarInicial(estado, 'BETO', 11);
    assert.equal(niveisDe(novo).inicial('Beto'), 10);
    assert.equal(niveisDe(novo).inicial('Ana'), niveisDe(estado).inicial('Ana'));
    assert.equal(conhecidos(novo).length, 4);
  });

  test('ao juntar dois nomes vale o nível do nome certo, ou o do outro se ele não tiver', () => {
    const base = { ...ESTADO_INICIAL, iniciais: { Rita: 8, Zeca: 3 } };
    assert.equal(niveisDe(mesmaPessoa(base, 'Rita', 'Ritinha')).inicial('Ritinha'), 8);
    assert.equal(niveisDe(mesmaPessoa(base, 'Rita', 'Zeca')).inicial('Zeca'), 3);
    assert.deepEqual(conhecidos(mesmaPessoa(base, 'Rita', 'Zeca')), ['Zeca']);
  });

  test('não vão na cópia, e repor uma cópia não mexe neles', () => {
    assert.ok(!fazerCopia(estado).includes('iniciais'));
    assert.deepEqual(reporCopia(estado, fazerCopia(ESTADO_INICIAL))!.iniciais, estado.iniciais);
  });
});
