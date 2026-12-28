import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { juntarNomes, lerLista } from '../src/lista.ts';

const ler = (...linhas: string[]) => lerLista(linhas.join('\n'));

describe('Lista do WhatsApp', () => {
  test('lista numerada: ignora o título e tudo o que não tem número', () => {
    assert.deepEqual(ler('Pelada amanhã 21h', '1. Ana', '2) Rui', '3 - Zé Tó', '4️⃣ Eva', '', 'Levem coletes'),
      ['Ana', 'Rui', 'Zé Tó', 'Eva']);
  });

  test('quem tem "?" entra, só com o nome', () => {
    assert.deepEqual(ler('1. Ana', '2. Rui ?', '3. Zé?', '4. ? Gil', '5. Eva (?)', '6. Lia ??'),
      ['Ana', 'Rui', 'Zé', 'Gil', 'Eva', 'Lia']);
    assert.deepEqual(ler('Ana', 'Rui ?', 'Zé Tó?'), ['Ana', 'Rui', 'Zé Tó']);
  });

  test('"10/12" nunca é um jogador, com ou sem texto e números', () => {
    for (const contagem of ['10/12', '10 / 12', '*10/12*', '10/12 certos', '10/12 para já', 'Certos: 10/12', '3. 10/12', '✅ 10/12']) {
      assert.deepEqual(ler('1. Ana', '2. Rui', contagem), ['Ana', 'Rui'], contagem);
      assert.deepEqual(ler('Ana', 'Rui', contagem), ['Ana', 'Rui'], contagem);
    }
  });

  test('números em emoji, incluindo os de dois algarismos', () => {
    assert.deepEqual(ler('9️⃣ Ana', '🔟 Rui', '1️⃣1️⃣ Zé ?', '1️⃣2️⃣- Eva', '1️⃣3️⃣'), ['Ana', 'Rui', 'Zé', 'Eva']);
  });

  test('vagas por preencher não contam', () => {
    assert.deepEqual(ler('1. Ana', '2. Rui', '3.', '4. ', '5. ?'), ['Ana', 'Rui']);
  });

  test('números sem ponto: tira o número, e "10 confirmados" não é um jogador', () => {
    assert.deepEqual(ler('1 Tiago', '2 Gui', '3', '4 Leo', '10 confirmados'), ['Tiago', 'Gui', 'Leo']);
  });

  test('lista sem números: nomes parecidos com palavras de título não desaparecem', () => {
    assert.deepEqual(ler('Pelada domingo', 'Rui Campos', 'Domingos', 'Ana', 'Marco Quintas'),
      ['Rui Campos', 'Domingos', 'Ana', 'Marco Quintas']);
  });

  test('lista sem números com título a brincar, espaços a mais e o total no fim', () => {
    assert.deepEqual(ler('Ficar pelado 22H', 'Ana', 'rui', 'Zé ', 'Inês', '', 'Total: 4'), ['Ana', 'rui', 'Zé', 'Inês']);
    for (const total of ['Total 4', '*Total:* 4', 'Somos 4', '4 jogadores', 'Vagas: 2']) {
      assert.deepEqual(ler('Ana', 'Rui', total), ['Ana', 'Rui'], total);
    }
  });

  test('lista sem números: ignora títulos, horas e perguntas', () => {
    assert.deepEqual(ler('Boas malta bora lá jogar', 'Terça às 21h', '21:30', 'Quem vem?', 'Vens mesmo jogar connosco?',
      'Confirmados', 'Suplentes:', '- Ana', '• Rui'), ['Ana', 'Rui']);
  });

  test('horas e datas numa lista numerada não são jogadores', () => {
    assert.deepEqual(ler('21:00 no pavilhão', '21.30 fim', '27/12 pelada', '1. Ana', '2. Rui'), ['Ana', 'Rui']);
  });

  test('tira emojis, negrito e caracteres invisíveis', () => {
    assert.deepEqual(ler('1. *Ana* ⚽', '2. \u200eRui 👍🏽', '3. 🇵🇹 Zé ✅'), ['Ana', 'Rui', 'Zé']);
  });

  test('várias mensagens copiadas: tira a hora e quem escreveu', () => {
    assert.deepEqual(ler('[27/12, 21:03] Gil: 1. Ana', '[27/12, 21:04] Eva Sá: 2. Rui'), ['Ana', 'Rui']);
  });

  test('um texto sem nomes dá uma lista vazia', () => {
    assert.deepEqual(lerLista(''), []);
    assert.deepEqual(ler('10/12', '⚽⚽', '21h'), []);
  });

  test('nomes repetidos contam como um só e vêm à parte, para avisar', () => {
    assert.deepEqual(juntarNomes(['Zé', 'Ana'], ['ze', 'Rui', 'RUI', 'Tiago S.', 'Tiago']),
      { nomes: ['Zé', 'Ana', 'Rui', 'Tiago S.', 'Tiago'], repetidos: ['ze', 'RUI'] });
  });
});
