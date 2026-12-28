import type { PeladaGuardada } from './estado.ts';
import { classificacao, tabelaDeJogadores, vencedor, type LinhaJogador } from './tabela.ts';

/** Textos para colar no grupo do WhatsApp. Aqui nunca entram níveis. */

type NomeDaEquipa = (equipa: number) => string;

export function textoDasEquipas(equipas: readonly (readonly string[])[], nomeDa: NomeDaEquipa): string {
  return equipas.map((nomes, equipa) => `*${nomeDa(equipa)}*\n${nomes.join(', ')}`).join('\n\n');
}

/** `dia` já vem escrito, por exemplo "28/12". */
export function textoDaPelada(pelada: PeladaGuardada, dia: string, nomeDa: NomeDaEquipa): string {
  const linhas = classificacao(pelada.jogos, pelada.equipas);
  const primeira = vencedor(linhas);
  const marcadores = tabelaDeJogadores([pelada], { coluna: 'golos', crescente: false }).filter((l) => l.golos > 0);
  return [
    `*Pelada de ${dia}*\n${primeira === null ? 'Empate, ninguém ganhou' : `Ganhou: *${nomeDa(primeira.equipa)}* (${primeira.plantel.join(', ')})`}`,
    linhas.map((l) => `${nomeDa(l.equipa)}: ${quantos(l.pontos, 'ponto', 'pontos')}, ${l.vitorias}V ${l.empates}E ${l.derrotas}D`).join('\n'),
    `*Marcadores*\n${marcadores.map((l) => `${l.nome}: ${l.golos}`).join('\n') || 'Sem golos registados'}`,
  ].join('\n\n');
}

export function textoDaTabela(linhas: readonly LinhaJogador[]): string {
  return ['*Desde sempre*', ...linhas.map((l) =>
    `${l.nome}: ${quantos(l.vitorias, 'pelada ganha', 'peladas ganhas')} em ${l.peladas}, ${quantos(l.golos, 'golo', 'golos')}`)].join('\n');
}

function quantos(n: number, um: string, varios: string): string {
  return `${n} ${n === 1 ? um : varios}`;
}
