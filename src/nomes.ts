/** Identifica um jogador pelo nome, sem ligar a acentos, maiúsculas ou espaços: "Zé" e "ze" são o mesmo. */
export function chave(nome: string): string {
  const simples = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  // Nomes sem nenhuma letra latina ficam identificados pelos códigos dos caracteres.
  return simples || 'x' + [...nome].map((c) => c.codePointAt(0)!.toString(36)).join('');
}
