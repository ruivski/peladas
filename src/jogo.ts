/** Os dois lados do campo: o lado diz sempre qual das duas equipas do jogo é. */
export type Lado = 'a' | 'b';

export type Golo = {
  /** Lado para quem o golo conta. Num autogolo, é o adversário de quem o fez. */
  lado: Lado;
  /** `null` se ninguém sabe quem marcou, ou se foi autogolo. */
  marcador: string | null;
  autogolo: boolean;
};

/** Quando é que o jogo acaba sozinho. `null` é o jogo corrido: só acaba quando alguém o termina. */
export type Limites = { golos: number; minutos: number } | null;

export const LIMITES_NORMAIS: Limites = { golos: 2, minutos: 5 };

/** Com 2 equipas joga-se corrido; com 3, a rodar com limites. Com 2 também se pode escolher pôr limite. */
export function limitesPara(equipas: number): Limites {
  return equipas > 2 ? LIMITES_NORMAIS : null;
}

/**
 * O relógio não anda sozinho: guarda o tempo já jogado e o instante em que começou a contar.
 * Todos os tempos são em milissegundos.
 */
export type Relogio = { jogado: number; desde: number | null };

export type Jogo = {
  /** Número das equipas de cada lado. */
  a: number;
  b: number;
  /** Por ordem. O resultado conta-se daqui. */
  golos: readonly Golo[];
  relogio: Relogio;
  fase: 'pronto' | 'a-jogar' | 'acabado';
  /** Porque acabou, ou `null` se ainda não acabou. Decide se o jogo pode continuar ao alterar o resultado. */
  acabouPor: 'golos' | 'tempo' | 'pedido' | null;
};

export function novoJogo(a: number, b: number): Jogo {
  return { a, b, golos: [], relogio: { jogado: 0, desde: null }, fase: 'pronto', acabouPor: null };
}

/** Um golo de que ainda não se sabe o marcador. */
export function golo(lado: Lado): Golo {
  return { lado, marcador: null, autogolo: false };
}

export function resultado(jogo: { golos: readonly Golo[] }): Record<Lado, number> {
  const a = jogo.golos.filter((golo) => golo.lado === 'a').length;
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

/** Para o relógio a meio do jogo. */
export function pausar(jogo: Jogo, agora: number): Jogo {
  if (jogo.fase !== 'a-jogar' || jogo.relogio.desde === null) return jogo;
  return { ...jogo, relogio: { jogado: tempoJogado(jogo, agora), desde: null } };
}

/** Volta a pôr o relógio a contar, se estiver parado a meio do jogo. */
export function retomar(jogo: Jogo, agora: number): Jogo {
  if (jogo.fase !== 'a-jogar' || jogo.relogio.desde !== null) return jogo;
  return { ...jogo, relogio: { ...jogo.relogio, desde: agora } };
}

/** Acaba o jogo já, com o resultado que estiver. */
export function terminar(jogo: Jogo, agora: number): Jogo {
  if (jogo.fase !== 'a-jogar') return jogo;
  return acabar(jogo, 'pedido', tempoJogado(jogo, agora));
}

/** Acaba o jogo se o tempo já se esgotou. O ecrã chama-a de vez em quando. */
export function verTempo(jogo: Jogo, agora: number, limites: Limites): Jogo {
  if (jogo.fase !== 'a-jogar' || tempoJogado(jogo, agora) < tempoLimite(limites)) return jogo;
  // Fica no limite exato, mesmo que o ecrã só tenha dado por isso mais tarde.
  return acabar(jogo, 'tempo', tempoLimite(limites));
}

/**
 * Golo para um dos lados. Antes do apito ou depois do fim não conta.
 * Se o tempo já se esgotou mas o ecrã ainda mostrava o jogo, conta: quem toca viu o golo, só tocou tarde.
 */
export function marcar(jogo: Jogo, lado: Lado, agora: number, limites: Limites): Jogo {
  if (jogo.fase !== 'a-jogar') return jogo;
  const comGolo: Jogo = { ...jogo, golos: [...jogo.golos, golo(lado)] };
  if (chegouAosGolos(comGolo, limites)) {
    return acabar(comGolo, 'golos', Math.min(tempoJogado(jogo, agora), tempoLimite(limites)));
  }
  return verTempo(comGolo, agora, limites);
}

/**
 * Corrige os golos de um jogo acabado, antes de se passar ao seguinte.
 * Se tinha acabado pelos golos e afinal não chegou lá, continua de onde ia, com o relógio parado.
 */
export function alterarResultado(jogo: Jogo, golos: readonly Golo[], limites: Limites): Jogo {
  if (jogo.fase !== 'acabado') return jogo;
  const corrigido: Jogo = { ...jogo, golos: [...golos] };
  if (jogo.acabouPor !== 'golos' || chegouAosGolos(corrigido, limites)) return corrigido;
  if (jogo.relogio.jogado >= tempoLimite(limites)) return { ...corrigido, acabouPor: 'tempo' };
  return { ...corrigido, fase: 'a-jogar', acabouPor: null };
}

function acabar(jogo: Jogo, acabouPor: Jogo['acabouPor'], jogado: number): Jogo {
  return { ...jogo, fase: 'acabado', acabouPor, relogio: { jogado, desde: null } };
}

function tempoLimite(limites: Limites): number {
  return limites === null ? Infinity : limites.minutos * 60_000;
}

/** Vê os dois lados, porque o limite pode ter baixado a meio do jogo. */
function chegouAosGolos(jogo: Jogo, limites: Limites): boolean {
  const { a, b } = resultado(jogo);
  return limites !== null && Math.max(a, b) >= limites.golos;
}
