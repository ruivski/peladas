import { resultado } from './jogo.ts';
import { chave } from './nomes.ts';
import type { JogoFeito } from './pelada.ts';

export const NIVEL_NORMAL = 5;
const MINIMO = 1;
const MAXIMO = 10;

/**
 * O que se assume de cada tipo de jogo. São estimativas, a confirmar com peladas reais.
 * `golosPorNivel`: golos de diferença que se esperam quando a média de uma equipa é 1 nível acima da outra.
 * `variancia`: quanto o resultado foge disso só por sorte. Quanto maior, menos o jogo mexe nos níveis.
 */
const CURTO = { golosPorNivel: 0.19, variancia: 1.2 };
const CORRIDO = { golosPorNivel: 2.3, variancia: 14 };

/** Quanto o nível inicial, do formulário ou dado à mão, costuma falhar. É o travão: com poucos jogos, os níveis quase não saem dele. */
const ERRO_INICIAL = 1;

/**
 * Níveis atuais, calculados a partir de todos os jogos ao mesmo tempo. Nunca se guardam.
 * São os que melhor explicam as diferenças de golos sem fugir muito dos `iniciais`, que são os dados à mão, por nome.
 * Quem não tem começa em 5.
 * Devolve uma função que dá o nível de cada jogador, pronta a usar em `fazerEquipas`.
 *
 * É uma regressão linear regularizada (ridge): minimiza a soma de
 *   (diferença de golos - diferença esperada)² / variância, em cada jogo, e
 *   (nível - nível inicial)² / ERRO_INICIAL², em cada jogador.
 * O mínimo encontra-se resolvendo um sistema com uma equação por jogador.
 */
export function calcularNiveis(
  jogos: readonly JogoFeito[],
  iniciais: Readonly<Record<string, number>>,
): (jogador: string) => number {
  const dados = new Map(Object.entries(iniciais).map(([nome, nivel]) => [chave(nome), nivel]));
  const inicial = (id: string) => dados.get(id) ?? NIVEL_NORMAL;

  const nomes = [...new Set(jogos.flatMap((jogo) => [...jogo.jogadores.a, ...jogo.jogadores.b]))];
  const ids = [...new Set(nomes.map(chave))];
  const posicaoDoId = new Map(ids.map((id, i) => [id, i]));
  const posicao = new Map(nomes.map((nome) => [nome, posicaoDoId.get(chave(nome))!]));

  // Incógnitas: quanto cada jogador se afasta do nível inicial.
  const matriz = ids.map((_, i) => ids.map((_, j) => (i === j ? 1 / ERRO_INICIAL ** 2 : 0)));
  const termos = ids.map(() => 0);
  for (const jogo of jogos) {
    const { golosPorNivel, variancia } = jogo.corrido ? CORRIDO : CURTO;
    const { a, b } = resultado(jogo);
    // Quanto pesa cada jogador na diferença de golos: positivo na equipa A, negativo na B. Divide-se pelo tamanho
    // da equipa porque conta a média.
    const pesos = [
      ...jogo.jogadores.a.map((nome) => [posicao.get(nome)!, golosPorNivel / jogo.jogadores.a.length] as const),
      ...jogo.jogadores.b.map((nome) => [posicao.get(nome)!, -golosPorNivel / jogo.jogadores.b.length] as const),
    ];
    const esperada = pesos.reduce((soma, [i, peso]) => soma + peso * inicial(ids[i]!), 0);
    const surpresa = a - b - esperada;
    for (const [i, peso] of pesos) {
      termos[i]! += peso * surpresa / variancia;
      for (const [j, outro] of pesos) matriz[i]![j]! += peso * outro / variancia;
    }
  }

  const desvios = resolver(matriz, termos);
  return (jogador) => {
    const id = chave(jogador);
    const i = posicaoDoId.get(id);
    return Math.min(MAXIMO, Math.max(MINIMO, inicial(id) + (i === undefined ? 0 : desvios[i]!)));
  };
}

/**
 * Resolve o sistema `matriz × x = termos` por eliminação de Gauss. Altera os dois.
 * Não precisa de trocar linhas: o travão garante que a diagonal nunca chega a zero.
 */
function resolver(matriz: number[][], termos: number[]): number[] {
  const n = termos.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const fator = matriz[j]![i]! / matriz[i]![i]!;
      if (fator === 0) continue;
      for (let k = i; k < n; k++) matriz[j]![k]! -= fator * matriz[i]![k]!;
      termos[j]! -= fator * termos[i]!;
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let k = i + 1; k < n; k++) termos[i]! -= matriz[i]![k]! * termos[k]!;
    termos[i]! /= matriz[i]![i]!;
  }
  return termos;
}
