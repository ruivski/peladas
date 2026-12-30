/** Devolve `false` se o browser não deixar copiar. */
export async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}

/**
 * No telemóvel abre a partilha (WhatsApp, Ficheiros, Drive...). Onde não houver, descarrega, e só aí devolve `true`.
 * Vai como .txt porque o Android não deixa partilhar ficheiros .json.
 */
export function enviarFicheiro(texto: string, nome: string): Promise<boolean> {
  return partilhar(new File([texto], nome, { type: 'text/plain' }));
}

/** Como `enviarFicheiro`, para um ficheiro já feito. */
export async function partilhar(ficheiro: File): Promise<boolean> {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [ficheiro] })) {
    try {
      await navigator.share({ files: [ficheiro] });
      return false;
    } catch (erro) {
      if (erro instanceof DOMException && erro.name === 'AbortError') return false;
    }
  }
  const endereco = URL.createObjectURL(ficheiro);
  Object.assign(document.createElement('a'), { href: endereco, download: ficheiro.name }).click();
  setTimeout(() => URL.revokeObjectURL(endereco), 60_000);
  return true;
}

/** "2026-12-28", para o nome do ficheiro. */
export const diaDoFicheiro = (quando: number) => new Date(quando).toLocaleDateString('sv');
