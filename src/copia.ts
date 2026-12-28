import type { Alcunhas } from './alcunhas.ts';
import type { Estado, PeladaGuardada } from './estado.ts';
import { chave } from './nomes.ts';

/** Muda quando o ficheiro deixar de ser compatível. */
const VERSAO = 1;

/** O texto do ficheiro da cópia: o histórico e os nomes juntos. A pelada a decorrer não vai. */
export function fazerCopia({ historico, alcunhas }: Pick<Estado, 'historico' | 'alcunhas'>): string {
  return JSON.stringify({ app: 'pelada', versao: VERSAO, historico, alcunhas });
}

/** Só uma pelada, para juntar ao histórico de outro telemóvel. Já deve vir com os nomes certos. */
export function copiaDeUma(pelada: PeladaGuardada): string {
  return fazerCopia({ historico: [pelada], alcunhas: {} });
}

/**
 * Junta ao histórico as peladas da cópia que lá faltam. Nunca apaga nem altera as que já lá estão.
 * Devolve `null` se o ficheiro não for uma cópia da app.
 */
export function reporCopia(estado: Estado, texto: string): Estado | null {
  let copia: unknown;
  try {
    copia = JSON.parse(texto);
  } catch {
    return null;
  }
  if (!eObjeto(copia) || copia.app !== 'pelada' || copia.versao !== VERSAO) return null;
  const { historico, alcunhas } = copia;
  if (!Array.isArray(historico) || !historico.every(ePelada)) return null;
  if (!eObjeto(alcunhas) || !Object.values(alcunhas).every((nome) => typeof nome === 'string')) return null;
  const jaTem = new Set(estado.historico.map((pelada) => pelada.quando));
  const novas = historico.filter((pelada) => !jaTem.has(pelada.quando));
  return {
    ...estado,
    historico: [...estado.historico, ...novas].sort((x, y) => x.quando - y.quando),
    alcunhas: juntarAlcunhas(estado.alcunhas, alcunhas as Alcunhas),
  };
}

/**
 * Mandam as que já cá estão. Uma da cópia só entra se não mexer com elas: se num telemóvel o Tiago é o "Tiago S."
 * e no outro é ao contrário, juntar as duas trocava os nomes um pelo outro.
 */
function juntarAlcunhas(minhas: Alcunhas, daCopia: Alcunhas): Alcunhas {
  const certos = new Set(Object.values(minhas).map(chave));
  const novas = Object.entries(daCopia).filter(([de, para]) => !certos.has(de) && !Object.hasOwn(minhas, chave(para)));
  return { ...Object.fromEntries(novas), ...minhas };
}

function ePelada(p: unknown): p is PeladaGuardada {
  return eObjeto(p) && Number.isFinite(p.quando) && (p.equipas === 2 || p.equipas === 3) && p.terminada === true
    && Array.isArray(p.jogos) && p.jogos.every((jogo) => eJogo(jogo, p.equipas as number));
}

function eJogo(j: unknown, equipas: number): boolean {
  const eEquipa = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < equipas;
  return eObjeto(j) && eEquipa(j.a) && eEquipa(j.b) && j.a !== j.b && typeof j.corrido === 'boolean'
    && Array.isArray(j.golos) && j.golos.every(eGolo) && (j.ouro === null || eGolo(j.ouro))
    && eObjeto(j.jogadores) && eNomes(j.jogadores.a) && eNomes(j.jogadores.b);
}

function eGolo(g: unknown): boolean {
  return eObjeto(g) && (g.lado === 'a' || g.lado === 'b') && typeof g.autogolo === 'boolean'
    && (g.marcador === null || typeof g.marcador === 'string');
}

function eNomes(nomes: unknown): boolean {
  return Array.isArray(nomes) && nomes.length > 0 && nomes.every((nome) => typeof nome === 'string');
}

function eObjeto(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}
