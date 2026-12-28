/** Os dois lados do campo: o lado diz sempre qual das duas equipas do jogo é. */
export type Lado = 'a' | 'b';

/** Quando é que o jogo acaba sozinho. `null` é o jogo corrido: só acaba quando alguém o termina. */
export type Limites = { golos: number; minutos: number } | null;

export const LIMITES_NORMAIS: Limites = { golos: 2, minutos: 5 };

/**
 * O relógio não anda sozinho: guarda o tempo já jogado e o instante em que começou a contar.
 * Todos os tempos são em milissegundos.
 */
export type Relogio = { jogado: number; desde: number | null };

export type Jogo = {
  /** Número das equipas de cada lado. */
  a: number;
  b: number;
  /** Lado que marcou cada golo, por ordem. O resultado conta-se daqui. */
  golos: readonly Lado[];
  relogio: Relogio;
  fase: 'pronto' | 'a-jogar' | 'acabado';
};

export function novoJogo(a: number, b: number): Jogo {
  return { a, b, golos: [], relogio: { jogado: 0, desde: null }, fase: 'pronto' };
}

export function resultado(jogo: Jogo): Record<Lado, number> {
  const a = jogo.golos.filter((lado) => lado === 'a').length;
  return { a, b: jogo.golos.length - a };
}

export function tempoJogado(jogo: Jogo, agora: number): number {
  const { jogado, desde } = jogo.relogio;
  return desde === null ? jogado : jogado + (agora - desde);
}

/** Apito inicial. */
export function comecar(jogo: Jogo, agora: number): Jogo {
  if (jogo.fase !== 'pronto') return jogo;
  return { ...jogo, fase: 'a-jogar', relogio: { jogado: 0, desde: agora } };
}

/** Acaba o jogo já, com o resultado que estiver. */
export function terminar(jogo: Jogo, agora: number): Jogo {
  if (jogo.fase !== 'a-jogar') return jogo;
  return { ...jogo, fase: 'acabado', relogio: { jogado: tempoJogado(jogo, agora), desde: null } };
}

/** Acaba o jogo se o tempo já se esgotou. O ecrã chama-a de vez em quando. */
export function verTempo(jogo: Jogo, agora: number, limites: Limites): Jogo {
  if (jogo.fase !== 'a-jogar' || limites === null) return jogo;
  const limite = limites.minutos * 60_000;
  if (tempoJogado(jogo, agora) < limite) return jogo;
  // Fica no limite exato, mesmo que o ecrã só tenha dado por isso mais tarde.
  return { ...jogo, fase: 'acabado', relogio: { jogado: limite, desde: null } };
}

/** Golo para um dos lados. Fora do jogo (antes do apito ou depois do fim) não conta. */
export function marcar(jogo: Jogo, lado: Lado, agora: number, limites: Limites): Jogo {
  const atual = verTempo(jogo, agora, limites);
  if (atual.fase !== 'a-jogar') return atual;
  const comGolo: Jogo = { ...atual, golos: [...atual.golos, lado] };
  const { a, b } = resultado(comGolo);
  // Vê os dois lados, porque o limite pode ter baixado a meio do jogo.
  if (limites !== null && Math.max(a, b) >= limites.golos) return terminar(comGolo, agora);
  return comGolo;
}
