/** Uma equipa em campo quando o jogo acaba. */
export type EquipaEmCampo = {
  equipa: number;
  golos: number;
  /** Quantos jogos já tinham acabado quando a equipa entrou. Quanto menor, há mais tempo está em campo. */
  entrouApos: number;
};

/**
 * A rodar (3 equipas): decide que equipa sai quando o jogo acaba.
 * Devolve o número da equipa, ou 'golo-de-ouro' se ainda for preciso desempatar.
 * `marcouOuro` é a equipa que marcou o golo de ouro, se já houve.
 */
export function quemSai(
  a: EquipaEmCampo,
  b: EquipaEmCampo,
  marcouOuro: number | null = null,
): number | 'golo-de-ouro' {
  if (a.golos !== b.golos) return a.golos > b.golos ? b.equipa : a.equipa;
  if (a.entrouApos !== b.entrouApos) return a.entrouApos < b.entrouApos ? a.equipa : b.equipa;
  // Entraram ao mesmo tempo: só acontece no primeiro jogo do dia.
  if (marcouOuro === null) return 'golo-de-ouro';
  return marcouOuro === a.equipa ? b.equipa : a.equipa;
}
