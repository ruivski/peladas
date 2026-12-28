import { NIVEL_NORMAL } from './niveis.ts';
import { chave } from './nomes.ts';

/** O que o formulário diz de um jogador. */
export type Avaliado = {
  nome: string;
  /** Outros nomes da mesma pessoa: a pergunta "Ana / Nani" dá "Ana", com "Nani" aqui. */
  outros: readonly string[];
  /** De 1 a 10, de meio em meio. */
  nivel: number;
  respostas: number;
};

/** Quantos níveis vale um ponto de nota acima ou abaixo da média do grupo. */
const NIVEIS_POR_NOTA = 2;
/** Como se cada jogador já tivesse uma resposta igual à média. Com poucas respostas, o nível afasta-se menos do meio. */
const PESO_DO_MEIO = 1;

/**
 * Lê o CSV do Google Forms, com uma coluna por jogador e uma linha por pessoa, e calcula o nível de cada jogador.
 * A média do grupo dá 5, que é onde começa quem não está no formulário.
 * Devolve `null` se o ficheiro não tiver notas de 1 a 5.
 */
export function lerRespostas(csv: string): { jogadores: Avaliado[]; pessoas: number } | null {
  const [titulos = [], ...linhas] = lerCsv(csv);
  // As colunas com outras coisas (a data, por exemplo) não têm só notas.
  const colunas = titulos.map((titulo, i) => ({ titulo: titulo.trim(), notas: linhas.map((linha) => (linha[i] ?? '').trim()) }))
    .filter(({ titulo, notas }) => /\p{L}/u.test(titulo) && notas.some((nota) => nota !== '') && notas.every((nota) => /^[1-5]?$/.test(nota)));
  if (colunas.length === 0) return null;
  const todas = colunas.flatMap(({ notas }) => notas.filter((nota) => nota !== '').map(Number));
  const media = somar(todas) / todas.length;
  return {
    pessoas: linhas.filter((_, pessoa) => colunas.some(({ notas }) => notas[pessoa] !== '')).length,
    jogadores: colunas.map(({ titulo, notas }) => {
      const dadas = notas.filter((nota) => nota !== '').map(Number);
      const desvio = somar(dadas.map((nota) => nota - media)) / (dadas.length + PESO_DO_MEIO);
      const [nome = titulo, ...outros] = titulo.split('/').map((parte) => parte.trim()).filter((parte) => parte !== '');
      return {
        nome, outros: outros.filter((outro) => chave(outro) !== chave(nome)),
        nivel: acertarNivel(NIVEL_NORMAL + NIVEIS_POR_NOTA * desvio),
        respostas: dadas.length,
      };
    }),
  };
}

/** De 1 a 10, de meio em meio. */
export function acertarNivel(nivel: number): number {
  return Math.min(10, Math.max(1, Math.round(nivel * 2) / 2));
}

function somar(numeros: readonly number[]): number {
  return numeros.reduce((x, y) => x + y, 0);
}

/** CSV com aspas: vírgulas e mudanças de linha dentro delas fazem parte do texto. */
function lerCsv(texto: string): string[][] {
  const linhas: string[][] = [[]];
  let campo = '';
  let entreAspas = false;
  const fechar = () => { linhas.at(-1)!.push(campo); campo = ''; };
  const limpo = texto.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < limpo.length; i++) {
    const c = limpo[i]!;
    if (entreAspas) {
      if (c !== '"') campo += c;
      else if (limpo[i + 1] === '"') { campo += c; i++; } else entreAspas = false;
    } else if (c === '"') entreAspas = true;
    else if (c === ',') fechar();
    else if (c === '\n') { fechar(); linhas.push([]); } else campo += c;
  }
  fechar();
  return linhas.filter((linha) => linha.some((valor) => valor.trim() !== ''));
}
