import { fazerEquipas, numeroDeEquipas } from './equipas.ts';
import { LIMITES_NORMAIS, limitesPara, type Limites } from './jogo.ts';
import { juntarNomes, lerLista } from './lista.ts';
import { calcularNiveis } from './niveis.ts';
import { novaPelada, terminarPelada, trocar, type Lugar, type Pelada } from './pelada.ts';
import type { PeladaJogada } from './tabela.ts';

/** `quando` é o instante em que terminou, em milissegundos. */
export type PeladaGuardada = PeladaJogada & { quando: number };

/** Tudo o que a app sabe. É isto que fica guardado no telemóvel. */
export type Estado = {
  nomes: readonly string[];
  /** Os que vinham repetidos na última lista colada, para avisar. */
  repetidos: readonly string[];
  /** Equipas por confirmar. `null` se ainda não há gente que chegue. */
  equipas: readonly (readonly string[])[] | null;
  limites: Limites;
  pelada: Pelada | null;
  /** Da mais antiga para a mais recente. */
  historico: readonly PeladaGuardada[];
};

/** Dois por equipa, para haver com quem trocar. */
const MINIMO_POR_EQUIPA = 2;

export const ESTADO_INICIAL: Estado = {
  nomes: [], repetidos: [], equipas: null, limites: null, pelada: null, historico: [],
};

export function chegamPara(estado: Estado, quantas: number): boolean {
  return estado.nomes.length >= quantas * MINIMO_POR_EQUIPA;
}

/** Junta os nomes da mensagem aos que já lá estão e faz logo as equipas. */
export function colarLista(estado: Estado, mensagem: string, sorteio: () => number): Estado {
  const { nomes, repetidos } = juntarNomes(estado.nomes, lerLista(mensagem));
  if (nomes.length === estado.nomes.length) return { ...estado, repetidos };
  return comNomes({ ...estado, repetidos }, nomes, sorteio);
}

export function tirarNome(estado: Estado, nome: string, sorteio: () => number): Estado {
  return comNomes({ ...estado, repetidos: [] }, estado.nomes.filter((n) => n !== nome), sorteio);
}

export function escolherEquipas(estado: Estado, quantas: number, sorteio: () => number): Estado {
  if (!chegamPara(estado, quantas)) return estado;
  return baralhar({ ...estado, limites: limitesPara(quantas) }, quantas, sorteio);
}

/** Outras equipas, tão equilibradas quanto possível. */
export function baralhar(estado: Estado, quantas: number, sorteio: () => number): Estado {
  const jogos = estado.historico.flatMap((pelada) => pelada.jogos);
  return { ...estado, equipas: fazerEquipas(estado.nomes, quantas, calcularNiveis(jogos, {}), sorteio) };
}

/** Com três equipas há sempre limites. Com duas, `null` é o jogo corrido. */
export function mudarLimites(estado: Estado, limites: Limites): Estado {
  if (limites === null && estado.equipas?.length === 3) return { ...estado, limites: LIMITES_NORMAIS };
  return { ...estado, limites };
}

export function trocarAntes(estado: Estado, um: Lugar, outro: Lugar): Estado {
  return estado.equipas === null ? estado : { ...estado, equipas: trocar(estado.equipas, um, outro) };
}

export function comecarPelada(estado: Estado): Estado {
  if (estado.equipas === null || estado.pelada !== null) return estado;
  return { ...estado, pelada: novaPelada(estado.equipas, estado.limites) };
}

/** Passa a pelada para o histórico. Se nenhum jogo contou, não fica lá nada. */
export function guardarPelada(estado: Estado, agora: number): Estado {
  if (estado.pelada === null) return estado;
  const jogos = terminarPelada(estado.pelada, agora);
  const limpo: Estado = { ...estado, nomes: [], repetidos: [], equipas: null, limites: null, pelada: null };
  if (jogos.length === 0) return limpo;
  const pelada = { equipas: estado.pelada.equipas.length, jogos, terminada: true, quando: agora };
  return { ...limpo, historico: [...estado.historico, pelada] };
}

/** Tira uma pelada do histórico. A tabela e os níveis acertam-se sozinhos, porque se calculam a partir dos jogos. */
export function apagarPelada(estado: Estado, quando: number): Estado {
  return { ...estado, historico: estado.historico.filter((pelada) => pelada.quando !== quando) };
}

function comNomes(estado: Estado, nomes: readonly string[], sorteio: () => number): Estado {
  const novo = { ...estado, nomes };
  const quantas = numeroDeEquipas(nomes.length);
  if (!chegamPara(novo, quantas)) return { ...novo, equipas: null, limites: null };
  // Mantém o limite escolhido à mão se o número de equipas não mudou.
  const limites = quantas === estado.equipas?.length ? estado.limites : limitesPara(quantas);
  return baralhar({ ...novo, limites }, quantas, sorteio);
}
