import { colarLista, ESTADO_INICIAL, comecarPelada, guardarPelada, mudarInicial, type Estado } from './estado.ts';
import type { Lado } from './jogo.ts';
import { apitar, golo, proximoJogo, quemMarcou, quemSaiDoJogo, verTempo, type Pelada } from './pelada.ts';

/** Jogadores inventados e o nível de cada um. */
const JOGADORES: Readonly<Record<string, number>> = {
  Tiago: 8, Marta: 7.5, Nuno: 7, Vasco: 6.5, Simão: 6.5, Dinis: 6, Leonor: 6, Fábio: 5.5, Gil: 5,
  Martim: 5, Ivo: 4.5, Rafa: 4.5, Bernardo: 4, Kiko: 3.5, Óscar: 3, Inês: 5.5, Lourenço: 4,
};
const TODOS = Object.keys(JOGADORES);
/** Os que vêm hoje. */
const HOJE = TODOS.slice(0, 15);

const MINUTO = 60_000;
const DIA = 24 * 60 * MINUTO;

/** Peladas antigas: há quantos dias foram, quem faltou e quantos jogos teve. Com 10 é um só jogo. */
const ANTIGAS = [
  { dias: 38, faltaram: ['Gil', 'Kiko'], jogos: 9 },
  { dias: 31, faltaram: ['Inês', 'Tiago'], jogos: 10 },
  { dias: 24, faltaram: ['Marta', 'Vasco', 'Ivo', 'Óscar', 'Lourenço', 'Gil', 'Leonor'], jogos: 1 },
  { dias: 17, faltaram: ['Lourenço', 'Rafa'], jogos: 9 },
  { dias: 10, faltaram: ['Nuno', 'Dinis', 'Fábio', 'Martim', 'Bernardo', 'Kiko', 'Inês'], jogos: 1 },
  { dias: 3, faltaram: ['Inês', 'Bernardo'], jogos: 11 },
];

/**
 * Um estado para mostrar a app a quem a abre pela primeira vez: peladas antigas e as equipas de hoje já feitas.
 * As peladas jogam-se com as funções da app, por isso respeitam sempre as regras. Sai igual todas as vezes, a contar de `agora`.
 */
export function estadoDeExemplo(agora: number): Estado {
  const sorteio = sorteioRepetivel(1);
  const inicial = TODOS.reduce((e, nome) => mudarInicial(e, nome, JOGADORES[nome]!), ESTADO_INICIAL);
  const comHistorico = ANTIGAS.reduce((estado, { dias, faltaram, jogos }) => {
    const vieram = TODOS.filter((nome) => !faltaram.includes(nome));
    const pronto = comecarPelada(colarLista(estado, vieram.join('\n'), sorteio));
    const { pelada, fim } = jogar(pronto.pelada!, jogos, agora - dias * DIA, sorteio);
    return guardarPelada({ ...pronto, pelada }, fim);
  }, inicial);
  return colarLista(comHistorico, HOJE.join('\n'), sorteio);
}

function jogar(inicio: Pelada, jogos: number, comeco: number, sorteio: () => number): { pelada: Pelada; fim: number } {
  let pelada = inicio;
  let agora = comeco;
  if (pelada.limites === null) {
    const fim = comeco + 60 * MINUTO;
    pelada = apitar(pelada, agora);
    while ((agora += (4 + sorteio() * 6) * MINUTO) < fim) pelada = marcar(pelada, agora, sorteio);
    return { pelada, fim };
  }
  for (let i = 0; i < jogos; i++) {
    if (i > 0) pelada = proximoJogo(pelada);
    pelada = apitar(pelada, agora);
    while (pelada.jogo.fase !== 'acabado') {
      agora += (0.8 + sorteio() * 2.5) * MINUTO;
      pelada = verTempo(pelada, agora);
      if (pelada.jogo.fase !== 'acabado') pelada = marcar(pelada, agora, sorteio);
    }
    if (quemSaiDoJogo(pelada) === 'golo-de-ouro') pelada = marcar(pelada, agora, sorteio);
    agora += MINUTO;
  }
  return { pelada, fim: agora };
}

/** Um golo de alguém em campo. Quem tem mais nível marca mais vezes. */
function marcar(pelada: Pelada, agora: number, sorteio: () => number): Pelada {
  const emCampo = (['a', 'b'] as const).flatMap((lado) => pelada.equipas[pelada.jogo[lado]]!.map((nome) => ({ lado, nome })));
  const peso = ({ nome }: { lado: Lado; nome: string }) => JOGADORES[nome]! ** 2;
  let resto = sorteio() * emCampo.reduce((soma, quem) => soma + peso(quem), 0);
  const quem = emCampo.find((um) => (resto -= peso(um)) < 0) ?? emCampo[0]!;
  return quemMarcou(golo(pelada, quem.lado, agora), quem.nome);
}

/** A mesma semente dá sempre a mesma sequência. */
function sorteioRepetivel(semente: number): () => number {
  let s = semente;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
