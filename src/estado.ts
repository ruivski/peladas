import { comNomesCertos, juntarPessoa, nomesCertos, presentes, type Alcunhas } from './alcunhas.ts';
import { fazerEquipas, numeroDeEquipas } from './equipas.ts';
import { LIMITES_NORMAIS, limitesPara, resultado, type Limites } from './jogo.ts';
import { juntarNomes, lerLista } from './lista.ts';
import { calcularNiveis } from './niveis.ts';
import { chave } from './nomes.ts';
import { chegou, novaPelada, terminarPelada, trocar, type JogoFeito, type Lugar, type Pelada } from './pelada.ts';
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
  alcunhas: Alcunhas;
};

/** Dois por equipa, para haver com quem trocar. */
const MINIMO_POR_EQUIPA = 2;

export const ESTADO_INICIAL: Estado = {
  nomes: [], repetidos: [], equipas: null, limites: null, pelada: null, historico: [], alcunhas: {},
};

export function chegamPara(estado: Estado, quantas: number): boolean {
  return estado.nomes.length >= quantas * MINIMO_POR_EQUIPA;
}

/** Junta os nomes da mensagem aos que já lá estão e faz logo as equipas. */
export function colarLista(estado: Estado, mensagem: string, sorteio: () => number): Estado {
  const novos = lerLista(mensagem);
  const { nomes, repetidos } = juntarNomes(estado.nomes, novos.map(nomesCertos([...estado.nomes, ...novos], estado.alcunhas)));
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
  const jogos = historicoCerto(estado).flatMap((pelada) => pelada.jogos);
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

/** O histórico com os nomes da mesma pessoa já juntos. É este que se mostra e que conta. */
export function historicoCerto({ historico, alcunhas }: Estado): readonly PeladaGuardada[] {
  return historico.map((pelada) => comNomesCertos(pelada, alcunhas));
}

/** Alguém que chega a meio. Usa o nome certo, se aquele for um dos que se juntaram. */
export function chegouAlguem(estado: Estado, nome: string, equipa?: number): Estado {
  const limpo = nome.replace(/\s+/g, ' ').trim().slice(0, 28);
  if (estado.pelada === null || limpo === '') return estado;
  const certo = nomesCertos([...estado.pelada.equipas.flat(), limpo], estado.alcunhas)(limpo);
  return { ...estado, pelada: chegou(estado.pelada, certo, equipa) };
}

export type Correcao = Pick<JogoFeito, 'golos' | 'jogadores'>;

/**
 * Altera os golos e quem jogou num jogo do histórico. As equipas e a ordem dos jogos não mudam: foram esses que se jogaram.
 * O golo de ouro só fica se o jogo continuar empatado.
 */
export function corrigirPelada<P extends PeladaJogada>(pelada: P, indice: number, correcao: Correcao): P {
  const { a, b } = resultado(correcao);
  return {
    ...pelada,
    jogos: pelada.jogos.map((jogo, i) => (i === indice ? { ...jogo, ...correcao, ouro: a === b ? jogo.ouro : null } : jogo)),
  };
}

export function corrigirJogo(estado: Estado, quando: number, indice: number, correcao: Correcao): Estado {
  return {
    ...estado,
    // Fica com os nomes certos na pelada toda, para não misturar as duas formas do mesmo nome.
    historico: estado.historico.map((pelada) => (pelada.quando === quando
      ? corrigirPelada(comNomesCertos(pelada, estado.alcunhas), indice, correcao) : pelada)),
  };
}

/** Não podem ser a mesma pessoa se estiveram os dois na mesma pelada. */
export function estiveramJuntos(estado: Estado, um: string, outro: string): boolean {
  const listas = [...historicoCerto(estado).map(presentes), estado.pelada?.equipas.flat() ?? [], estado.nomes];
  return listas.some((nomes) => [um, outro].every((quem) => nomes.some((nome) => chave(nome) === chave(quem))));
}

export function mesmaPessoa(estado: Estado, nome: string, certo: string): Estado {
  if (estiveramJuntos(estado, nome, certo)) return estado;
  return { ...estado, alcunhas: juntarPessoa(estado.alcunhas, nome, certo) };
}

function comNomes(estado: Estado, nomes: readonly string[], sorteio: () => number): Estado {
  const novo = { ...estado, nomes };
  const quantas = numeroDeEquipas(nomes.length);
  if (!chegamPara(novo, quantas)) return { ...novo, equipas: null, limites: null };
  // Mantém o limite escolhido à mão se o número de equipas não mudou.
  const limites = quantas === estado.equipas?.length ? estado.limites : limitesPara(quantas);
  return baralhar({ ...novo, limites }, quantas, sorteio);
}
