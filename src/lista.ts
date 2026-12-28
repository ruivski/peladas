import { chave } from './nomes.ts';

/** Lê os nomes de uma mensagem do WhatsApp. Quem tem "?" entra na mesma, só com o nome. */
export function lerLista(mensagem: string): string[] {
  const linhas = mensagem.split(/\r?\n/).map(limparLinha).filter((linha) => linha !== '' && !CONTAGEM.test(linha));
  const numeradas = linhasNumeradas(linhas);
  const comNomes = numeradas.length >= 2 ? numeradas : linhas.filter((linha, i) => !eConversa(linha, i, linhas.length));
  return comNomes.map(limparNome).filter((nome) => /\p{L}/u.test(nome));
}

/** Junta nomes à lista. Os que já lá estão não entram outra vez e vêm em `repetidos`, para avisar. */
export function juntarNomes(lista: readonly string[], novos: readonly string[]): { nomes: string[]; repetidos: string[] } {
  const nomes = [...lista];
  const repetidos: string[] = [];
  const chaves = new Set(lista.map(chave));
  for (const nome of novos) {
    if (chaves.has(chave(nome))) repetidos.push(nome);
    else nomes.push(nome);
    chaves.add(chave(nome));
  }
  return { nomes, repetidos };
}

/** "10/12": certos em possíveis. Também apanha datas. Nunca é um jogador. */
const CONTAGEM = /\d\s*\/\s*\d/;

/** "1.", "2)" ou "3 -", mas não "21:00" nem "21.30". */
const NUMERO = /^\W*(\d{1,2})\s*[.)\-–:ºª]+\s*/;
const HORA = /^\W*\d{1,2}[:.\-]\d{2}/;
/** "1 Ana", sem ponto. Só vale se vier na sequência, para "10 confirmados" não ser um jogador. */
const NUMERO_SEM_PONTO = /^\W*(\d{1,2})(?:\s+|$)/;

/** Números em emoji: 4️⃣, 1️⃣0️⃣ ou 🔟. */
const NUMERO_EMOJI = /^\W*?((?:\d\ufe0f?\u20e3){1,2}|🔟)/u;

/** Tira caracteres invisíveis e o "[27/12, 21:03] Ana:" de quando se copiam várias mensagens. */
function limparLinha(linha: string): string {
  return linha.replace(/[\u200e\u200f\u2060\ufeff]/g, '').replace(/^\s*\[\d[^\]]*\]\s*[^:]{1,40}:\s*/, '')
    .replace(NUMERO_EMOJI, (_, numero: string) => (numero === '🔟' ? '10' : numero.replace(/\D/g, '')) + '. ')
    .trim();
}

function linhasNumeradas(linhas: readonly string[]): string[] {
  let ultimo = 0;
  return linhas.filter((linha) => {
    if (HORA.test(linha)) return false;
    const comPonto = NUMERO.exec(linha);
    const numero = Number((comPonto ?? NUMERO_SEM_PONTO.exec(linha))?.[1]);
    if (comPonto === null && numero !== ultimo + 1) return false;
    ultimo = numero;
    return true;
  });
}

const PALAVRAS_DE_CONVERSA = new Set([
  'pelada', 'pelado', 'futsal', 'jogo', 'campo', 'hoje', 'amanha', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado',
  'domingo', 'quem', 'alguem', 'falta', 'faltam', 'certos', 'confirmados',
  'total', 'somos', 'jogadores', 'vagas',
]);

/** Numa lista sem números: a linha é um título, uma hora ou uma pergunta, e não um nome? */
function eConversa(linha: string, posicao: number, total: number): boolean {
  // Compara palavras inteiras: "Campos" e "Domingos" são nomes.
  const palavras = chave(linha).split('-');
  return palavras.some((palavra) => PALAVRAS_DE_CONVERSA.has(palavra))
    || /\d{1,2}\s*[h:]/i.test(linha)
    || linha.endsWith(':')
    || (palavras.length > 3 && (linha.endsWith('?') || (posicao === 0 && total > 3)));
}

function limparNome(linha: string): string {
  return linha
    .replace(NUMERO, '').replace(NUMERO_SEM_PONTO, '')
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\ufe0f\u200d\u20e3*_~]/gu, '')
    .replace(/\(\s*\?+\s*\)|\?/g, '')
    .replace(/^[\s\-–•·.]+/, '').replace(/\s+/g, ' ').trim()
    .slice(0, 28);
}
