import { resultado, type Lado } from './jogo.ts';
import { chave } from './nomes.ts';
import type { JogoFeito } from './pelada.ts';

export type LinhaEquipa = {
  equipa: number;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  marcados: number;
  sofridos: number;
  pontos: number;
  /** Quem fez pelo menos metade dos jogos da equipa. São estes que ganham a pelada. */
  plantel: string[];
};

/** Equipas de uma pelada, da primeira para a última. */
export function classificacao(jogos: readonly JogoFeito[], numeroDeEquipas: number): LinhaEquipa[] {
  return Array.from({ length: numeroDeEquipas }, (_, equipa) => linhaDaEquipa(jogos, equipa)).sort(compararEquipas);
}

/** Quem ganhou a pelada, ou `null` se as da frente acabaram empatadas em tudo. */
export function vencedor(tabela: readonly LinhaEquipa[]): LinhaEquipa | null {
  const [primeira, segunda] = tabela;
  if (primeira === undefined || (segunda !== undefined && compararEquipas(primeira, segunda) === 0)) return null;
  return primeira;
}

/** Pontos, depois diferença de golos, depois golos marcados. Negativo se `x` fica à frente. */
export function compararEquipas(x: LinhaEquipa, y: LinhaEquipa): number {
  return y.pontos - x.pontos
    || (y.marcados - y.sofridos) - (x.marcados - x.sofridos)
    || y.marcados - x.marcados;
}

function linhaDaEquipa(jogos: readonly JogoFeito[], equipa: number): LinhaEquipa {
  const linha = { equipa, jogos: 0, vitorias: 0, empates: 0, derrotas: 0, marcados: 0, sofridos: 0 };
  // Por pessoa, e não por nome escrito: "Zé" e "ze" na mesma pelada são um só.
  const jogosDe = new Map<string, { nome: string; jogos: number }>();
  for (const jogo of jogos) {
    if (jogo.a !== equipa && jogo.b !== equipa) continue;
    const lado = jogo.a === equipa ? 'a' : 'b';
    const { marcados, sofridos } = golosDoLado(jogo, lado);
    linha.jogos++;
    linha.marcados += marcados;
    linha.sofridos += sofridos;
    linha[desfecho(marcados, sofridos)]++;
    for (const [id, nome] of new Map(jogo.jogadores[lado].map((nome) => [chave(nome), nome]))) {
      const dele = jogosDe.get(id);
      jogosDe.set(id, { nome: dele?.nome ?? nome, jogos: (dele?.jogos ?? 0) + 1 });
    }
  }
  const plantel = [...jogosDe.values()].filter((dele) => dele.jogos * 2 >= linha.jogos).map(({ nome }) => nome);
  return { ...linha, pontos: linha.vitorias * 3 + linha.empates, plantel };
}

/** Uma pelada do histórico, ou a que está a decorrer. */
export type PeladaJogada = { equipas: number; jogos: readonly JogoFeito[]; terminada: boolean };

export type LinhaJogador = {
  nome: string;
  /** Peladas ganhas, e não jogos: numa pelada de 15 jogam-se muitos jogos, numa de 10 só um. */
  vitorias: number;
  peladas: number;
  /** Inclui golos de ouro. Não inclui autogolos. */
  golos: number;
};

export type Coluna = 'vitorias' | 'peladas' | 'golos';
/** `crescente` põe primeiro quem tem menos. */
export type Ordem = { coluna: Coluna; crescente: boolean };

/** Tabela de jogadores de uma ou mais peladas. Da que está a decorrer só contam os golos. */
export function tabelaDeJogadores(peladas: readonly PeladaJogada[], ordem: Ordem): LinhaJogador[] {
  const linhas = new Map<string, LinhaJogador>();
  const linhaDe = (nome: string): LinhaJogador => {
    const existente = linhas.get(chave(nome));
    if (existente !== undefined) return existente;
    const nova = { nome, vitorias: 0, peladas: 0, golos: 0 };
    linhas.set(chave(nome), nova);
    return nova;
  };

  for (const { equipas, jogos, terminada } of peladas) {
    const presentes = new Set<LinhaJogador>();
    for (const jogo of jogos) {
      for (const nome of [...jogo.jogadores.a, ...jogo.jogadores.b]) presentes.add(linhaDe(nome));
      for (const golo of jogo.ouro === null ? jogo.golos : [...jogo.golos, jogo.ouro]) {
        if (golo.marcador !== null) linhaDe(golo.marcador).golos++;
      }
    }
    if (!terminada) continue;
    for (const linha of presentes) linha.peladas++;
    for (const nome of vencedor(classificacao(jogos, equipas))?.plantel ?? []) linhaDe(nome).vitorias++;
  }
  return [...linhas.values()].sort((x, y) => compararJogadores(x, y, ordem));
}

/** Pela coluna escolhida. O desempate é sempre o mesmo, para cima ou para baixo: mais vitórias, menos peladas jogadas, mais golos, nome. */
function compararJogadores(x: LinhaJogador, y: LinhaJogador, ordem: Ordem): number {
  const { coluna, crescente } = ordem;
  return (crescente ? x[coluna] - y[coluna] : y[coluna] - x[coluna])
    || y.vitorias - x.vitorias
    || x.peladas - y.peladas
    || y.golos - x.golos
    || x.nome.localeCompare(y.nome, 'pt');
}

function golosDoLado(jogo: JogoFeito, lado: Lado): { marcados: number; sofridos: number } {
  const { a, b } = resultado(jogo);
  return lado === 'a' ? { marcados: a, sofridos: b } : { marcados: b, sofridos: a };
}

function desfecho(marcados: number, sofridos: number): 'vitorias' | 'empates' | 'derrotas' {
  if (marcados === sofridos) return 'empates';
  return marcados > sofridos ? 'vitorias' : 'derrotas';
}
