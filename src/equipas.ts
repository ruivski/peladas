/** Quantas equipas se fazem normalmente. Pode sempre escolher-se outro número. */
export function numeroDeEquipas(jogadores: number): number {
  return jogadores > 12 ? 3 : 2;
}

const TENTATIVAS = 4000;
/** Com folga: os melhores começam perto de 8 com as notas do formulário, e um jogo perdido baixa-os um pouco. */
const NIVEL_ALTO = 7.5;

/**
 * Divide os jogadores em equipas equilibradas: experimenta muitas divisões ao acaso e fica com a melhor.
 * `sorteio` devolve um número de 0 até 1 (sem chegar a 1), como `Math.random`. Entra como parâmetro para os
 * testes darem sempre o mesmo.
 */
export function fazerEquipas(
  jogadores: readonly string[],
  quantas: number,
  nivelDe: (jogador: string) => number,
  sorteio: () => number,
): string[][] {
  let melhor: string[][] = [];
  let menor = Infinity;
  for (let i = 0; i < TENTATIVAS; i++) {
    const equipas = distribuir(baralhar(jogadores, sorteio), quantas);
    const valor = desequilibrio(equipas.map((equipa) => equipa.map(nivelDe)));
    // A margem evita trocar por uma divisão igual, só por causa de arredondamentos.
    if (valor < menor - 1e-9) {
      menor = valor;
      melhor = equipas;
    }
  }
  return melhor;
}

/**
 * Quanto menor, melhor. Conta a diferença entre a melhor e a pior média, não a soma: quem está a mais roda.
 * Um jogador de nível alto a mais numa equipa pesa tanto como 0,1 de diferença na média.
 */
export function desequilibrio(niveis: readonly (readonly number[])[]): number {
  const altos = niveis.map((equipa) => equipa.filter((nivel) => nivel >= NIVEL_ALTO).length);
  return amplitude(niveis.map(media)) * 10 + amplitude(altos);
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
