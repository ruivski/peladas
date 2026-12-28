import { media } from '../src/equipas.ts';
import { resultado } from '../src/jogo.ts';
import { chave } from '../src/nomes.ts';
import type { JogoFeito } from '../src/pelada.ts';

export const NIVEL_NORMAL = 5;
const MINIMO = 1;
const MAXIMO = 10;

/**
 * O sistema usado até dezembro de 2026, tipo Elo, igual ao da versão de referência. Só serve para comparar.
 *
 * Níveis atuais, recalculados a partir de todos os jogos, do mais antigo para o mais recente. Nunca se guardam.
 * `iniciais` são os dados à mão, por nome. Quem não tem começa em 5.
 * Devolve uma função que dá o nível de cada jogador, pronta a usar em `fazerEquipas`.
 */
export function calcularNiveis(
  jogos: readonly JogoFeito[],
  iniciais: Readonly<Record<string, number>>,
): (jogador: string) => number {
  const niveis = new Map(Object.entries(iniciais).map(([nome, nivel]) => [chave(nome), nivel]));
  const experiencia = new Map<string, number>();
  const nivelDe = (jogador: string) => niveis.get(chave(jogador)) ?? NIVEL_NORMAL;

  for (const jogo of jogos) {
    const { a, b } = resultado(jogo);
    const { a: equipaA, b: equipaB } = jogo.jogadores;
    const peso = pesoDoJogo(jogo);
    // O que a equipa A fez a mais, ou a menos, do que se esperava. Para a B é o simétrico.
    const surpresa = (a > b ? 1 : a < b ? 0 : 0.5) - esperado(media(equipaA.map(nivelDe)), media(equipaB.map(nivelDe)));
    for (const [equipa, diferenca] of [[equipaA, surpresa], [equipaB, -surpresa]] as const) {
      for (const jogador of equipa) {
        const antes = experiencia.get(chave(jogador)) ?? 0;
        const nivel = nivelDe(jogador) + peso * passo(antes) * diferenca;
        niveis.set(chave(jogador), Math.min(MAXIMO, Math.max(MINIMO, nivel)));
        experiencia.set(chave(jogador), antes + peso);
      }
    }
  }
  return nivelDe;
}

/** Resultado que se espera de uma equipa, de 0 (derrota certa) a 1 (vitória certa), como no Elo do xadrez. */
export function esperado(mediaPropria: number, mediaAdversaria: number): number {
  return 1 / (1 + 10 ** ((mediaAdversaria - mediaPropria) / 4.5));
}

/** Um corrido dura cerca de uma hora: vale 3 a 5 jogos curtos, conforme a diferença de golos. */
export function pesoDoJogo(jogo: JogoFeito): number {
  if (!jogo.corrido) return 1;
  const { a, b } = resultado(jogo);
  return 3 + Math.min(5, Math.max(0, Math.abs(a - b) - 1)) * 0.4;
}

/** Quanto mexe um jogo. Começa em 0,55 e vai descendo até 0,135, à medida que se conhece o jogador. */
export function passo(experiencia: number): number {
  return Math.max(0.135, 0.55 / (1 + experiencia / 15));
}
