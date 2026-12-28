import * as jogos from './jogo.ts';
import type { Golo, Jogo, Lado, Limites } from './jogo.ts';
import { chave } from './nomes.ts';
import { quemSai } from './quemSai.ts';

export type Equipas = readonly (readonly string[])[];

/** Um jogo que já conta para a tabela. */
export type JogoFeito = {
  a: number;
  b: number;
  golos: readonly Golo[];
  /** O golo de ouro, se houve. Não entra no resultado. */
  ouro: Golo | null;
  /** Quem jogou, tal como estava quando o jogo acabou. */
  jogadores: Record<Lado, readonly string[]>;
  corrido: boolean;
};

/** A parte da pelada que o "Anular" repõe. */
type Momento = {
  jogo: Jogo;
  ouro: Golo | null;
  /** Fica fechado quando o jogo acaba, para as trocas seguintes não mudarem quem o jogou. */
  jogadores: JogoFeito['jogadores'] | null;
  /** Equipas à espera, por ordem de entrada. */
  fila: readonly number[];
  /** Por equipa: quantos jogos já tinham acabado quando entrou em campo. */
  entrouApos: Readonly<Record<number, number>>;
  feitos: readonly JogoFeito[];
};

export type Pelada = Momento & {
  equipas: Equipas;
  /** Quem se foi embora a meio do jogo atual. Esse jogo ainda conta para eles. */
  sairam: readonly { equipa: number; nome: string }[];
  limites: Limites;
  anteriores: readonly Momento[];
};

const MAXIMO_ANULAR = 12;

export function novaPelada(equipas: Equipas, limites: Limites): Pelada {
  return {
    equipas, sairam: [], limites, anteriores: [], feitos: [], jogadores: null, ouro: null,
    jogo: jogos.novoJogo(0, 1),
    fila: equipas.map((_, i) => i).slice(2),
    entrouApos: { 0: 0, 1: 0 },
  };
}

/** Antes do primeiro apito: roda as equipas, para começarem outras duas. */
export function mudarQuemComeca(p: Pelada): Pelada {
  const [b, ...espera] = p.fila;
  if (b === undefined || p.feitos.length > 0 || p.jogo.fase !== 'pronto') return p;
  const a = p.jogo.b;
  const fila = [...espera, p.jogo.a];
  return { ...p, jogo: jogos.novoJogo(a, b), fila, entrouApos: { [a]: 0, [b]: 0 } };
}

/** Apito inicial, ou retomar depois de uma pausa. */
export function apitar(p: Pelada, agora: number): Pelada {
  return comJogo(p, jogos.retomar(jogos.comecar(p.jogo, agora), agora));
}

export function pausar(p: Pelada, agora: number): Pelada {
  return comJogo(p, jogos.pausar(jogos.verTempo(p.jogo, agora, p.limites), agora));
}

/** O ecrã chama-a de vez em quando, para o jogo acabar quando o tempo se esgota. */
export function verTempo(p: Pelada, agora: number): Pelada {
  return comJogo(p, jogos.verTempo(p.jogo, agora, p.limites));
}

/** Golo durante o jogo, ou golo de ouro se for isso que se espera. */
export function golo(p: Pelada, lado: Lado, agora: number): Pelada {
  if (quemSaiDoJogo(p) === 'golo-de-ouro') return { ...p, ouro: jogos.golo(lado), anteriores: guardar(p) };
  return comJogo(p, jogos.marcar(p.jogo, lado, agora, p.limites), guardar(p));
}

/** Diz quem marcou o último golo. `null` se ninguém sabe. Anular o golo anula isto também. */
export function quemMarcou(p: Pelada, marcador: string | null): Pelada {
  return comUltimoGolo(p, { marcador, autogolo: false });
}

/** O último golo foi autogolo: conta para a equipa, mas para ninguém na lista de marcadores. */
export function foiAutogolo(p: Pelada): Pelada {
  return comUltimoGolo(p, { marcador: null, autogolo: true });
}

export function acabarJogo(p: Pelada, agora: number): Pelada {
  const atual = verTempo(p, agora);
  return comJogo(atual, jogos.terminar(atual.jogo, agora), guardar(atual));
}

export function alterarResultado(p: Pelada, golos: readonly Golo[]): Pelada {
  return comJogo(p, jogos.alterarResultado(p.jogo, golos, p.limites), guardar(p));
}

/** Que equipa sai do jogo que acabou. `null` se ainda não acabou ou se só há duas equipas. */
export function quemSaiDoJogo(p: Pelada): number | 'golo-de-ouro' | null {
  if (p.equipas.length < 3 || p.jogo.fase !== 'acabado') return null;
  const { a, b } = p.jogo;
  const golos = jogos.resultado(p.jogo);
  return quemSai(
    { equipa: a, golos: golos.a, entrouApos: p.entrouApos[a]! },
    { equipa: b, golos: golos.b, entrouApos: p.entrouApos[b]! },
    p.ouro === null ? null : p.jogo[p.ouro.lado],
  );
}

/** Quem sai vai para o fim da fila e entra a primeira. O corrido é um só jogo, por isso não tem seguinte. */
export function proximoJogo(p: Pelada): Pelada {
  const sai = quemSaiDoJogo(p);
  if (p.jogo.fase !== 'acabado' || sai === 'golo-de-ouro' || p.limites === null) return p;
  const seguinte = { ...p, sairam: [], feitos: jogosFeitos(p), jogadores: null, ouro: null, anteriores: guardar(p) };
  const { a, b } = p.jogo;
  if (sai === null) return { ...seguinte, jogo: jogos.novoJogo(a, b) };
  const [entra, ...resto] = p.fila as [number, ...number[]];
  return {
    ...seguinte,
    jogo: sai === a ? jogos.novoJogo(entra, b) : jogos.novoJogo(a, entra),
    fila: [...resto, sai],
    entrouApos: { ...p.entrouApos, [entra]: seguinte.feitos.length },
  };
}

/** Os jogos que contam: os anteriores e o atual, se já acabou e não está à espera do golo de ouro. */
export function jogosFeitos(p: Pelada): readonly JogoFeito[] {
  if (p.jogo.fase !== 'acabado' || quemSaiDoJogo(p) === 'golo-de-ouro') return p.feitos;
  return [...p.feitos, jogoAtual(p)];
}

/** Todos os jogos, com o que está a meio. Serve para os golos aparecerem na tabela mal são marcados. */
export function jogosComOAtual(p: Pelada): readonly JogoFeito[] {
  return p.jogo.fase === 'pronto' ? p.feitos : [...p.feitos, jogoAtual(p)];
}

function jogoAtual(p: Pelada): JogoFeito {
  const { a, b, golos } = p.jogo;
  const jogadores = p.jogadores ?? emCampo(p, p.jogo);
  return { a, b, golos, ouro: p.ouro, jogadores, corrido: p.limites === null };
}

/** Os jogos que ficam no histórico ao terminar a pelada. No corrido, o jogo acaba aí e conta; nos outros, a meio não conta. */
export function terminarPelada(p: Pelada, agora: number): readonly JogoFeito[] {
  return jogosFeitos(p.limites === null ? acabarJogo(p, agora) : verTempo(p, agora));
}

/**
 * Desfaz a última coisa que alguém fez: golo, fim do jogo, alteração do resultado ou passagem ao seguinte.
 * O relógio não anda para trás, e as trocas de jogadores mantêm-se.
 */
export function anular(p: Pelada, agora: number): Pelada {
  const antes = p.anteriores.at(-1);
  if (antes === undefined) return p;
  const atual = verTempo(p, agora);
  let { relogio } = antes.jogo;
  if (antes.feitos.length === p.feitos.length) {
    // É o mesmo jogo: fica o tempo de agora, parado se o jogo volta a estar acabado.
    relogio = antes.jogo.fase === 'acabado' ? jogos.pausar(atual.jogo, agora).relogio : atual.jogo.relogio;
  }
  // Se entretanto o tempo se esgotou, o jogo continua acabado, só que sem o que se anulou.
  const jogo = jogos.verTempo({ ...antes.jogo, relogio }, agora, p.limites);
  const jogadores = jogo.fase === 'acabado' ? antes.jogadores ?? atual.jogadores : null;
  return { ...p, ...antes, jogo, jogadores, anteriores: p.anteriores.slice(0, -1) };
}

export type Lugar = { equipa: number; posicao: number };

/** Troca dois jogadores de equipas diferentes. Conta para o jogo a decorrer, mas não para um que já acabou. */
export function trocarJogadores(p: Pelada, um: Lugar, outro: Lugar): Pelada {
  const equipas = trocar(p.equipas, um, outro);
  return equipas === p.equipas ? p : { ...p, equipas };
}

export function trocar(equipas: Equipas, um: Lugar, outro: Lugar): Equipas {
  const jogadorUm = equipas[um.equipa]?.[um.posicao];
  const jogadorOutro = equipas[outro.equipa]?.[outro.posicao];
  if (um.equipa === outro.equipa || jogadorUm === undefined || jogadorOutro === undefined) return equipas;
  return equipas.map((equipa, i) => {
    if (i === um.equipa) return equipa.with(um.posicao, jogadorOutro);
    if (i === outro.equipa) return equipa.with(outro.posicao, jogadorUm);
    return equipa;
  });
}

/** Onde entra quem chega: na equipa com menos jogadores. Se houver empate, numa que esteja de fora. */
export function equipaParaEntrar(p: Pelada): number {
  const tamanho = (equipa: number) => p.equipas[equipa]!.length;
  return [...p.fila, p.jogo.a, p.jogo.b].reduce((menor, equipa) => (tamanho(equipa) < tamanho(menor) ? equipa : menor));
}

/** Alguém que chega a meio da pelada, para a equipa que se escolher. Se já lá está alguém com esse nome, não muda nada. */
export function chegou(p: Pelada, nome: string, entra = equipaParaEntrar(p)): Pelada {
  if (nome.trim() === '' || p.equipas[entra] === undefined || p.equipas.flat().some((outro) => chave(outro) === chave(nome))) return p;
  return {
    ...p,
    equipas: p.equipas.map((equipa, i) => (i === entra ? [...equipa, nome] : equipa)),
    sairam: p.sairam.filter((quem) => chave(quem.nome) !== chave(nome)),
  };
}

/** Alguém que se vai embora. O jogo a decorrer ainda conta para ele. Uma equipa nunca fica vazia. */
export function foiEmbora(p: Pelada, { equipa, posicao }: Lugar): Pelada {
  const nome = p.equipas[equipa]?.[posicao];
  if (nome === undefined || p.equipas[equipa]!.length === 1) return p;
  const estavaAJogar = p.jogo.fase === 'a-jogar' && (equipa === p.jogo.a || equipa === p.jogo.b);
  return {
    ...p,
    equipas: p.equipas.map((nomes, i) => (i === equipa ? nomes.toSpliced(posicao, 1) : nomes)),
    sairam: estavaAJogar ? [...p.sairam, { equipa, nome }] : p.sairam,
  };
}

function comUltimoGolo(p: Pelada, quem: Pick<Golo, 'marcador' | 'autogolo'>): Pelada {
  if (p.ouro !== null) return { ...p, ouro: { ...p.ouro, ...quem } };
  const ultimo = p.jogo.golos.at(-1);
  if (ultimo === undefined) return p;
  return { ...p, jogo: { ...p.jogo, golos: p.jogo.golos.with(-1, { ...ultimo, ...quem }) } };
}

/** Põe o jogo novo na pelada e acerta o que depende de ele ter acabado. */
function comJogo(p: Pelada, jogo: Jogo, anteriores = p.anteriores): Pelada {
  if (jogo === p.jogo) return p;
  const acabou = jogo.fase === 'acabado';
  const { a, b } = jogos.resultado(jogo);
  return {
    ...p, jogo, anteriores,
    ouro: acabou && a === b ? p.ouro : null,
    jogadores: acabou ? p.jogadores ?? emCampo(p, jogo) : null,
  };
}

function emCampo({ equipas, sairam }: Pelada, jogo: Jogo): JogoFeito['jogadores'] {
  const de = (equipa: number) => [
    ...equipas[equipa] ?? [], ...sairam.filter((quem) => quem.equipa === equipa).map((quem) => quem.nome),
  ];
  return { a: de(jogo.a), b: de(jogo.b) };
}

function guardar(p: Pelada): readonly Momento[] {
  const { jogo, ouro, jogadores, fila, entrouApos, feitos } = p;
  return [...p.anteriores, { jogo, ouro, jogadores, fila, entrouApos, feitos }].slice(-MAXIMO_ANULAR);
}
