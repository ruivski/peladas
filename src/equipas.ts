/** Quantas equipas se fazem normalmente. Pode sempre escolher-se outro número. */
export function numeroDeEquipas(jogadores: number): number {
  return jogadores > 12 ? 3 : 2;
}

const TENTATIVAS = 4000;
/** Com folga: os melhores começam perto de 8 com as notas do formulário, e um jogo perdido baixa-os um pouco. */
const NIVEL_ALTO = 7.5;

/** Até onde uma divisão pode ser pior do que a melhor e ainda entrar no sorteio. Em `desequilibrio`, 2 são 0,2 na média. */
const MARGEM = 2;

/**
 * Divide os jogadores em equipas equilibradas: experimenta muitas divisões ao acaso e sorteia uma das quase tão boas
 * como a melhor. Ficar sempre com a melhor dava as mesmas equipas em cada toque: com 10 jogadores só há 126 divisões.
 * `sorteio` devolve um número de 0 até 1 (sem chegar a 1), como `Math.random`. Entra como parâmetro para os
 * testes darem sempre o mesmo.
 */
export function fazerEquipas(
  jogadores: readonly string[],
  quantas: number,
  nivelDe: (jogador: string) => number,
  sorteio: () => number,
): string[][] {
  // Por divisão, para cada uma contar uma só vez no sorteio.
  const boas = new Map<string, { equipas: string[][]; valor: number; altos: number }>();
  let melhor = { valor: Infinity, altos: 0 };
  for (let i = 0; i < TENTATIVAS; i++) {
    const equipas = distribuir(baralhar(jogadores, sorteio), quantas);
    const niveis = equipas.map((equipa) => equipa.map(nivelDe));
    const valor = desequilibrio(niveis);
    if (!cabe(valor, melhor.valor)) continue;
    const divisao = { equipas, valor, altos: diferencaDeAltos(niveis) };
    if (valor < melhor.valor) melhor = divisao;
    boas.set(identificar(equipas), divisao);
  }
  // Os de nível alto pesam menos do que a margem: sem esta condição, podiam calhar juntos.
  const sorteaveis = [...boas.values()].filter((d) => cabe(d.valor, melhor.valor) && d.altos === melhor.altos);
  return sorteaveis[Math.floor(sorteio() * sorteaveis.length)]!.equipas;
}

/** A folga evita deixar de fora uma divisão só por causa de arredondamentos. */
const cabe = (valor: number, melhor: number) => valor <= melhor + MARGEM + 1e-9;

/** Igual para a mesma divisão, seja qual for a ordem das equipas e dos jogadores. */
function identificar(equipas: readonly (readonly string[])[]): string {
  return JSON.stringify(equipas.map((equipa) => JSON.stringify([...equipa].sort())).sort());
}

/**
 * Quanto menor, melhor. Conta a diferença entre a melhor e a pior média, não a soma: quem está a mais roda.
 * Um jogador de nível alto a mais numa equipa pesa tanto como 0,1 de diferença na média.
 */
export function desequilibrio(niveis: readonly (readonly number[])[]): number {
  return amplitude(niveis.map(media)) * 10 + diferencaDeAltos(niveis);
}

/** Quantos jogadores de nível alto tem a equipa com mais, em relação à que tem menos. */
function diferencaDeAltos(niveis: readonly (readonly number[])[]): number {
  return amplitude(niveis.map((equipa) => equipa.filter((nivel) => nivel >= NIVEL_ALTO).length));
}

export function media(niveis: readonly number[]): number {
  return niveis.reduce((soma, nivel) => soma + nivel, 0) / (niveis.length || 1);
}

function amplitude(valores: readonly number[]): number {
  return Math.max(...valores) - Math.min(...valores);
}

/** Um a cada equipa, à vez: os tamanhos nunca diferem mais do que um. */
function distribuir(jogadores: readonly string[], quantas: number): string[][] {
  return Array.from({ length: quantas }, (_, equipa) => jogadores.filter((_, i) => i % quantas === equipa));
}

function baralhar(jogadores: readonly string[], sorteio: () => number): string[] {
  const lista = [...jogadores];
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1));
    [lista[i], lista[j]] = [lista[j]!, lista[i]!];
  }
  return lista;
}
