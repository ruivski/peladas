import { golo, type Golo, type Lado } from '../src/jogo.ts';

/** Golos sem marcador, só com o lado: `golos('a', 'b')` é 1-1. */
export const golos = (...lados: Lado[]): Golo[] => lados.map(golo);

/** Só os lados que marcaram, por ordem. */
export const lados = (jogo: { golos: readonly Golo[] }): Lado[] => jogo.golos.map((g) => g.lado);
