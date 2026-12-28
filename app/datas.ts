const doAno = (data: Date) => (data.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' } as const);

/** "segunda-feira, 28 de dezembro". O ano só aparece se não for o atual. */
export function dia(quando: number): string {
  const data = new Date(quando);
  return data.toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', ...doAno(data) });
}

/** "28 de dezembro", também só com o ano se não for o atual. */
export function diaDoMes(quando: number): string {
  const data = new Date(quando);
  return data.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', ...doAno(data) });
}

/** "28 dez", ou "28 dez 2025" se não for deste ano. */
export function diaAbreviado(quando: number): string {
  const data = new Date(quando);
  const mes = data.toLocaleDateString('pt-PT', { month: 'long' }).slice(0, 3);
  return [data.getDate(), mes, ...(doAno(data).year ? [data.getFullYear()] : [])].join(' ');
}

/** "28/12". */
export const diaCurto = (quando: number) => new Date(quando).toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' });
