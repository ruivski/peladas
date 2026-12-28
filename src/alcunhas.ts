import { chave } from './nomes.ts';
import type { PeladaJogada } from './tabela.ts';

/**
 * Nomes diferentes da mesma pessoa: da chave do nome a substituir para o nome certo.
 * Fica à parte dos jogos, que guardam sempre o que se escreveu. Assim dá para voltar a separar.
 */
export type Alcunhas = Readonly<Record<string, string>>;

/**
 * Traduz os nomes de uma lista. Se dois deles dessem a mesma pessoa, ficam como estão: quem joga ao lado de outro
 * não é o mesmo, e nesse dia "Tiago" é mesmo outro Tiago.
 */
export function nomesCertos(nomes: Iterable<string>, alcunhas: Alcunhas): (nome: string) => string {
  const certo = (nome: string) => (Object.hasOwn(alcunhas, chave(nome)) ? alcunhas[chave(nome)]! : nome);
  const vezes = new Map<string, number>();
  for (const id of new Set([...nomes].map(chave))) {
    const destino = chave(certo(id));
    vezes.set(destino, (vezes.get(destino) ?? 0) + 1);
  }
  return (nome) => ((vezes.get(chave(certo(nome))) ?? 0) > 1 ? nome : certo(nome));
}

export function presentes({ jogos }: Pick<PeladaJogada, 'jogos'>): string[] {
  return [...new Set(jogos.flatMap(({ jogadores, golos, ouro }) => [
    ...jogadores.a, ...jogadores.b, ...[...golos, ouro].flatMap((golo) => golo?.marcador ?? []),
  ]))];
}

export function comNomesCertos<P extends PeladaJogada>(pelada: P, alcunhas: Alcunhas): P {
  const certo = nomesCertos(presentes(pelada), alcunhas);
  const doGolo = <G extends { marcador: string | null }>(golo: G): G =>
    (golo.marcador === null ? golo : { ...golo, marcador: certo(golo.marcador) });
  return {
    ...pelada,
    jogos: pelada.jogos.map((jogo) => ({
      ...jogo,
      jogadores: { a: jogo.jogadores.a.map(certo), b: jogo.jogadores.b.map(certo) },
      golos: jogo.golos.map(doGolo),
      ouro: jogo.ouro && doGolo(jogo.ouro),
    })),
  };
}

/** `nome` passa a contar como `certo`, e o que já apontava para `nome` também. */
export function juntarPessoa(alcunhas: Alcunhas, nome: string, certo: string): Alcunhas {
  if (chave(nome) === chave(certo)) return alcunhas;
  const novas = Object.entries(alcunhas).map(([de, para]) => [de, chave(para) === chave(nome) ? certo : para] as const);
  return Object.fromEntries([...novas, [chave(nome), certo] as const].filter(([de]) => de !== chave(certo)));
}

export function separarPessoa(alcunhas: Alcunhas, nome: string): Alcunhas {
  return Object.fromEntries(Object.entries(alcunhas).filter(([de]) => de !== chave(nome)));
}
