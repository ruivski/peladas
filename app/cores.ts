/** Os coletes, por número da equipa. */
export const EQUIPAS = [
  { nome: 'Laranja', cor: 'var(--laranja)' },
  { nome: 'Azul', cor: 'var(--azul)' },
  { nome: 'Amarelo', cor: 'var(--amarelo)' },
] as const;

export const nomeDa = (equipa: number) => EQUIPAS[equipa]!.nome;
export const corDa = (equipa: number) => ({ '--colete': EQUIPAS[equipa]!.cor }) as React.CSSProperties;
