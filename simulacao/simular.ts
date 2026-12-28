/**
 * Compara sistemas de níveis em grupos de amigos inventados: `npm run simular`.
 *
 * Cada jogador tem um nível verdadeiro, que os sistemas não veem. Os golos são sorteados a partir dele, com dias
 * bons e maus. Em cada pelada, cada sistema faz as equipas com os níveis que tem nesse momento.
 *
 * Limite: os golos são gerados com regras escolhidas por nós, parecidas com as que o sistema novo assume. Isto
 * compara sistemas, não prova que acertam nas peladas reais.
 */
import { media } from '../src/equipas.ts';
import { golo, type Golo } from '../src/jogo.ts';
import { calcularNiveis } from '../src/niveis.ts';
import type { JogoFeito } from '../src/pelada.ts';
import { quemSai } from '../src/quemSai.ts';
import { calcularNiveis as niveisAnteriores } from './niveisAnteriores.ts';

type Cenario = {
  nome: string;
  /** Parte das peladas que são de 10, em corrido. As outras são de 15, a rodar. */
  deDez: number;
  /** Quanto falham os níveis dados à mão, em média. `null`: ninguém os deu, começam todos em 5. */
  erroAMao: number | null;
  /** Quanto o nível conta para os golos. Com 9, uma equipa 1 nível acima marca 29% mais; com 18, só 14% mais. */
  escala: number;
};

const CENARIOS: Cenario[] = [
  { nome: 'Mistura de peladas de 10 e de 15', deDez: 0.5, erroAMao: 1.5, escala: 9 },
  { nome: 'Só peladas de 10', deDez: 1, erroAMao: 1.5, escala: 9 },
  { nome: 'Só peladas de 15', deDez: 0, erroAMao: 1.5, escala: 9 },
  { nome: 'Sem níveis dados à mão', deDez: 0.5, erroAMao: null, escala: 9 },
  { nome: 'O nível conta metade para os golos', deDez: 0.5, erroAMao: 1.5, escala: 18 },
];

type Sistema = (jogos: readonly JogoFeito[], iniciais: Record<string, number>) => (jogador: string) => number;
const SISTEMAS: Record<string, Sistema> = {
  'Só níveis à mão': (_, iniciais) => (jogador) => iniciais[jogador]!,
  'Anterior (Elo)': niveisAnteriores,
  'Novo (golos)': calcularNiveis,
};

const GRUPOS = Number(process.argv[2] ?? 100);
const JOGADORES = 18;
const PELADAS = 40;
const MOMENTOS = [5, 10, 20, 40];
const GOLOS_POR_HORA = 12;

/** Sorteios repetíveis: a mesma semente dá sempre os mesmos resultados. */
function criarSorteio(semente: number) {
  let s = semente >>> 0;
  const uniforme = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return (s + 0.5) / 2 ** 32;
  };
  for (let i = 0; i < 5; i++) uniforme();
  return {
    uniforme,
    normal: () => Math.sqrt(-2 * Math.log(uniforme())) * Math.cos(2 * Math.PI * uniforme()),
    /** Minutos até ao próximo golo, para um certo número de golos por minuto. */
    espera: (porMinuto: number) => -Math.log(uniforme()) / porMinuto,
    baralhar: <T>(lista: readonly T[]): T[] => {
      const copia = [...lista];
      for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(uniforme() * (i + 1));
        [copia[i], copia[j]] = [copia[j]!, copia[i]!];
      }
      return copia;
    },
  };
}
type Sorteio = ReturnType<typeof criarSorteio>;

const entre1e10 = (x: number) => Math.min(10, Math.max(1, x));
const amplitude = (valores: number[]) => Math.max(...valores) - Math.min(...valores);

/** Como `fazerEquipas`, mas com menos tentativas, para a simulação não demorar. */
function equilibrar(presentes: string[], quantas: number, nivelDe: (j: string) => number, sorteio: Sorteio): string[][] {
  const niveis = new Map(presentes.map((j) => [j, nivelDe(j)]));
  let melhor: string[][] = [];
  let menor = Infinity;
  for (let i = 0; i < 150; i++) {
    const baralhados = sorteio.baralhar(presentes);
    const equipas = Array.from({ length: quantas }, (_, e) => baralhados.filter((_, k) => k % quantas === e));
    const diferenca = amplitude(equipas.map((equipa) => media(equipa.map((j) => niveis.get(j)!))));
    if (diferenca < menor) [menor, melhor] = [diferenca, equipas];
  }
  return melhor;
}

/** Sorteia os golos de um jogo. Devolve também quantos minutos durou. */
function jogar(forcaA: number, forcaB: number, minutos: number, limiteDeGolos: number, escala: number, sorteio: Sorteio) {
  const porMinutoA = GOLOS_POR_HORA / 120 * 10 ** ((forcaA - forcaB) / escala);
  const porMinutoB = GOLOS_POR_HORA / 120 * 10 ** ((forcaB - forcaA) / escala);
  const golos: Golo[] = [];
  const conta = { a: 0, b: 0 };
  let tempo = 0;
  while (Math.max(conta.a, conta.b) < limiteDeGolos) {
    tempo += sorteio.espera(porMinutoA + porMinutoB);
    if (tempo >= minutos) return { golos, conta, duracao: minutos };
    const lado = sorteio.uniforme() < porMinutoA / (porMinutoA + porMinutoB) ? 'a' : 'b';
    golos.push(golo(lado));
    conta[lado]++;
  }
  return { golos, conta, duracao: tempo };
}

function jogarPelada(equipas: string[][], forcas: number[], escala: number, sorteio: Sorteio): JogoFeito[] {
  const feito = (a: number, b: number, golos: Golo[], corrido: boolean): JogoFeito =>
    ({ a, b, golos, ouro: null, corrido, jogadores: { a: equipas[a]!, b: equipas[b]! } });
  if (equipas.length === 2) {
    return [feito(0, 1, jogar(forcas[0]!, forcas[1]!, 60, Infinity, escala, sorteio).golos, true)];
  }
  const jogos: JogoFeito[] = [];
  let [a, b, fora] = [0, 1, 2];
  const entrouApos = [0, 0, 0];
  // Hora e meia, com um minuto entre jogos.
  for (let tempo = 0; tempo < 85;) {
    const { golos, conta, duracao } = jogar(forcas[a]!, forcas[b]!, 5, 2, escala, sorteio);
    tempo += duracao + 1;
    jogos.push(feito(a, b, golos, false));
    const lado = (equipa: number, marcados: number) => ({ equipa, golos: marcados, entrouApos: entrouApos[equipa]! });
    let sai = quemSai(lado(a, conta.a), lado(b, conta.b));
    if (sai === 'golo-de-ouro') sai = sorteio.uniforme() < 0.5 ? a : b;
    entrouApos[fora] = jogos.length;
    if (sai === a) [a, fora] = [fora, a];
    else [b, fora] = [fora, b];
  }
  return jogos;
}

/** De -1 a 1: até que ponto duas listas ordenam da mesma maneira. */
function correlacao(x: number[], y: number[]): number {
  const [mx, my] = [media(x), media(y)];
  const soma = (f: (i: number) => number) => x.reduce((total, _, i) => total + f(i), 0);
  const divisor = Math.sqrt(soma((i) => (x[i]! - mx) ** 2) * soma((i) => (y[i]! - my) ** 2));
  return divisor === 0 ? 0 : soma((i) => (x[i]! - mx) * (y[i]! - my)) / divisor;
}

function simular(sistema: Sistema, cenario: Cenario) {
  const acertos = MOMENTOS.map((): number[] => []);
  const diferencas = MOMENTOS.map((): number[] => []);
  const jogadores = Array.from({ length: JOGADORES }, (_, i) => `J${i + 1}`);
  for (let grupo = 0; grupo < GRUPOS; grupo++) {
    // A mesma semente para todos os sistemas: começam com os mesmos amigos.
    const sorteio = criarSorteio(grupo * 7919 + 13);
    const verdadeiros = new Map(jogadores.map((j) => [j, entre1e10(5.5 + 1.8 * sorteio.normal())]));
    const iniciais = Object.fromEntries(jogadores.map((j) => [j, cenario.erroAMao === null ? 5
      : Math.round(entre1e10(verdadeiros.get(j)! + cenario.erroAMao * sorteio.normal()) * 2) / 2]));
    const historico: JogoFeito[] = [];
    let nivelDe = sistema(historico, iniciais);
    for (let pelada = 1; pelada <= PELADAS; pelada++) {
      const deDez = sorteio.uniforme() < cenario.deDez;
      const presentes = sorteio.baralhar(jogadores).slice(0, deDez ? 10 : 15);
      const equipas = equilibrar(presentes, deDez ? 2 : 3, nivelDe, sorteio);
      const hoje = new Map(jogadores.map((j) => [j, verdadeiros.get(j)! + sorteio.normal()]));
      historico.push(...jogarPelada(equipas, equipas.map((e) => media(e.map((j) => hoje.get(j)!))), cenario.escala, sorteio));
      nivelDe = sistema(historico, iniciais);

      const periodo = MOMENTOS.findIndex((m) => pelada <= m);
      diferencas[periodo]!.push(amplitude(equipas.map((e) => media(e.map((j) => verdadeiros.get(j)!)))));
      if (pelada === MOMENTOS[periodo]) {
        acertos[periodo]!.push(correlacao(jogadores.map((j) => verdadeiros.get(j)!), jogadores.map(nivelDe)));
      }
    }
  }
  return { acertos: acertos.map(media), diferencas: diferencas.map(media) };
}

const linha = (nome: string, valores: (string | number)[]) =>
  console.log(nome.padEnd(18) + valores.map((v) => (typeof v === 'number' ? v.toFixed(2) : v).padStart(8)).join(''));

console.log(`${GRUPOS} grupos de ${JOGADORES} amigos inventados, ${PELADAS} peladas cada.`);
for (const cenario of CENARIOS) {
  const resultados = Object.entries(SISTEMAS).map(([nome, sistema]) => ({ nome, ...simular(sistema, cenario) }));
  console.log(`\n## ${cenario.nome}`);
  linha('\nAcerto (1 = tudo)', MOMENTOS.map((m) => `${m} pel.`));
  for (const { nome, acertos } of resultados) linha(nome, acertos);
  linha('\nEntre equipas', MOMENTOS.map((m, i) => `${(MOMENTOS[i - 1] ?? 0) + 1}-${m}`));
  for (const { nome, diferencas } of resultados) linha(nome, diferencas);
}
console.log('\nAcerto: correlação entre os níveis calculados e os verdadeiros.');
console.log('Entre equipas: diferença real de nível entre a melhor e a pior equipa. Quanto menor, melhor.');
