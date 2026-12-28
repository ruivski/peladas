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

/** Pontos, depois diferença de golos, depois golos marcados. */
function compararEquipas(x: LinhaEquipa, y: LinhaEquipa): number {
  return y.pontos - x.pontos
    || (y.marcados - y.sofridos) - (x.marcados - x.sofridos)
    || y.marcados - x.marcados;
}

function linhaDaEquipa(jogos: readonly JogoFeito[], equipa: number): LinhaEquipa {
  const linha = { equipa, jogos: 0, vitorias: 0, empates: 0, derrotas: 0, marcados: 0, sofridos: 0 };
  const jogosDe = new Map<string, number>();
  for (const jogo of jogos) {
    if (jogo.a !== equipa && jogo.b !== equipa) continue;
    const lado = jogo.a === equipa ? 'a' : 'b';
    const { marcados, sofridos } = golosDoLado(jogo, lado);
    linha.jogos++;
    linha.marcados += marcados;
    linha.sofridos += sofridos;
    linha[desfecho(marcados, sofridos)]++;
    for (const nome of jogo.jogadores[lado]) jogosDe.set(nome, (jogosDe.get(nome) ?? 0) + 1);
  }
  const plantel = [...jogosDe].filter(([, n]) => n * 2 >= linha.jogos).map(([nome]) => nome);
  return { ...linha, pontos: linha.vitorias * 3 + linha.empates, plantel };
}

/** Uma pelada do histórico, ou a que está a decorrer. */
export type PeladaJogada = { equipas: number; jogos: readonly JogoFeito[]; terminada: boolean };

export type LinhaJogador = {
  nome: string;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  /** Inclui golos de ouro. Não inclui autogolos. */
  golos: number;
  peladas: number;
  peladasGanhas: number;
};

export type Ordem = 'peladasGanhas' | 'vitorias' | 'golos';

/** Tabela de jogadores de uma ou mais peladas. A que está a decorrer conta para tudo, menos para as peladas. */
export function tabelaDeJogadores(peladas: readonly PeladaJogada[], ordem: Ordem): LinhaJogador[] {
  const linhas = new Map<string, LinhaJogador>();
  const linhaDe = (nome: string): LinhaJogador => {
    const existente = linhas.get(chave(nome));
    if (existente !== undefined) return existente;
    const nova = { nome, jogos: 0, vitorias: 0, empates: 0, derrotas: 0, golos: 0, peladas: 0, peladasGanhas: 0 };
    linhas.set(chave(nome), nova);
    return nova;
  };

  for (const { equipas, jogos, terminada } of peladas) {
    const presentes = new Set<LinhaJogador>();
    for (const jogo of jogos) {
      for (const lado of ['a', 'b'] as const) {
        const { marcados, sofridos } = golosDoLado(jogo, lado);
        for (const nome of jogo.jogadores[lado]) {
          const linha = linhaDe(nome);
          presentes.add(linha);
          linha.jogos++;
          linha[desfecho(marcados, sofridos)]++;
        }
      }
      for (const golo of jogo.ouro === null ? jogo.golos : [...jogo.golos, jogo.ouro]) {
        if (golo.marcador !== null) linhaDe(golo.marcador).golos++;
      }
    }
    if (!terminada) continue;
    for (const linha of presentes) linha.peladas++;
    for (const nome of vencedor(classificacao(jogos, equipas))?.plantel ?? []) linhaDe(nome).peladasGanhas++;
  }
  return [...linhas.values()].sort((x, y) => compararJogadores(x, y, ordem));
}

/** Pela coluna escolhida. Em caso de empate: menos peladas para as mesmas ganhas, mais vitórias por jogo, mais golos, nome. */
function compararJogadores(x: LinhaJogador, y: LinhaJogador, ordem: Ordem): number {
  return y[ordem] - x[ordem]
    || (ordem === 'peladasGanhas' ? x.peladas - y.peladas : 0)
    || y.vitorias / (y.jogos || 1) - x.vitorias / (x.jogos || 1)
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
