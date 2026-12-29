import type { Lado } from './jogo.ts';
import { resultado } from './jogo.ts';
import { chave } from './nomes.ts';
import type { JogoFeito } from './pelada.ts';
import { classificacao, compararEquipas, type PeladaJogada } from './tabela.ts';

/** `nao-conta`: a equipa ficou em primeiro, mas ele jogou menos de metade dos jogos dela. */
export type Desfecho = 'vitoria' | 'empate' | 'derrota' | 'nao-conta';

export type JogoDoJogador = {
  desfecho: Exclude<Desfecho, 'nao-conta'>;
  marcados: number;
  sofridos: number;
  /** A equipa adversária. */
  contra: number;
  /** Os dele, com o golo de ouro. */
  golos: number;
  /** Se foi ele a marcar o golo de ouro. */
  ouro: boolean;
};

export type PeladaDoJogador = {
  /** `null` na que está a decorrer. */
  quando: number | null;
  /** O da pelada, e não o de cada jogo. `null` na que está a decorrer. */
  desfecho: Desfecho | null;
  equipa: number;
  /** 1 é o primeiro. Equipas iguais em tudo ficam no mesmo lugar. */
  lugar: number;
  /** Todos os que marcou na pelada. Podem ser mais do que a soma dos jogos, se foi trocado a meio de um em que marcou. */
  golos: number;
  corrido: boolean;
  jogos: readonly JogoDoJogador[];
};

export type Perfil = {
  /** Da mais recente para a mais antiga. */
  peladas: readonly PeladaDoJogador[];
  acabadas: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  /** Todos, como na tabela: também os da pelada a decorrer. */
  golos: number;
  /** Só das peladas acabadas. */
  golosPorPelada: number;
  /** A pelada acabada em que marcou mais. Entre iguais, a mais recente. `null` se nunca marcou. */
  melhor: PeladaDoJogador | null;
};

/** `peladas` vem da mais antiga para a mais recente. A que está a decorrer não tem `quando`. */
export function perfilDe(peladas: readonly (PeladaJogada & { quando?: number })[], nome: string): Perfil {
  const minhas = peladas.map((pelada) => peladaDe(pelada, chave(nome))).filter((p) => p !== null).reverse();
  const acabadas = minhas.filter((p) => p.desfecho !== null);
  const quantas = (desfecho: Desfecho) => acabadas.filter((p) => p.desfecho === desfecho).length;
  const melhor = acabadas.reduce<PeladaDoJogador | null>((m, p) => (p.golos > (m?.golos ?? 0) ? p : m), null);
  return {
    peladas: minhas, acabadas: acabadas.length,
    vitorias: quantas('vitoria'), empates: quantas('empate'), derrotas: quantas('derrota'),
    golos: peladas.reduce((total, pelada) => total + golosNa(pelada, chave(nome)), 0),
    golosPorPelada: acabadas.length === 0 ? 0 : soma(acabadas) / acabadas.length, melhor,
  };
}

function peladaDe(pelada: PeladaJogada & { quando?: number }, id: string): PeladaDoJogador | null {
  const eEle = (nome: string | null) => nome !== null && chave(nome) === id;
  const jogos: JogoDoJogador[] = [];
  const jogosPor = new Map<number, number>();
  for (const jogo of pelada.jogos) {
    const lado = (['a', 'b'] as const).find((l) => jogo.jogadores[l].some(eEle));
    if (lado === undefined) continue;
    jogos.push(jogoDe(jogo, lado, eEle));
    jogosPor.set(jogo[lado], (jogosPor.get(jogo[lado]) ?? 0) + 1);
  }
  if (jogos.length === 0) return null;

  const tabela = classificacao(pelada.jogos, pelada.equipas);
  const lugarDe = (equipa: number) => {
    const linha = tabela.find((l) => l.equipa === equipa)!;
    return 1 + tabela.filter((l) => compararEquipas(l, linha) < 0).length;
  };
  // Se mudou de equipa a meio, vale a que ficou em primeiro, se contar para ela. Senão, aquela em que jogou mais.
  const primeiras = tabela.filter((l) => lugarDe(l.equipa) === 1);
  const contaNa = primeiras.find((l) => l.plantel.some(eEle))?.equipa;
  const equipa = contaNa ?? [...jogosPor].reduce((mais, outra) => (outra[1] > mais[1] ? outra : mais))[0];
  const lugar = lugarDe(equipa);
  const desfecho = !pelada.terminada ? null
    : contaNa !== undefined ? (primeiras.length === 1 ? 'vitoria' : 'empate')
    : lugar === 1 ? 'nao-conta' : 'derrota';
  return {
    quando: pelada.quando ?? null, desfecho, equipa, lugar, golos: golosNa(pelada, id),
    corrido: pelada.jogos.length === 1 && pelada.jogos[0]!.corrido, jogos,
  };
}

/** Conta quem marcou, como a tabela, mesmo que o jogo não conte para ele. */
function golosNa({ jogos }: PeladaJogada, id: string): number {
  return jogos.flatMap(({ golos, ouro }) => [...golos, ouro])
    .filter((golo) => golo !== null && golo.marcador !== null && chave(golo.marcador) === id).length;
}

function jogoDe(jogo: JogoFeito, lado: Lado, eEle: (nome: string | null) => boolean): JogoDoJogador {
  const { a, b } = resultado(jogo);
  const [marcados, sofridos] = lado === 'a' ? [a, b] : [b, a];
  const ouro = jogo.ouro !== null && eEle(jogo.ouro.marcador);
  return {
    desfecho: marcados === sofridos ? 'empate' : marcados > sofridos ? 'vitoria' : 'derrota',
    marcados, sofridos, contra: lado === 'a' ? jogo.b : jogo.a,
    golos: jogo.golos.filter((g) => eEle(g.marcador)).length + (ouro ? 1 : 0), ouro,
  };
}

const soma = (lista: readonly { golos: number }[]) => lista.reduce((total, { golos }) => total + golos, 0);
