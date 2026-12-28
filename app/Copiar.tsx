import { useEffect, useState } from 'react';
import { copiar } from './partilhar.ts';

/** Botão que copia um texto para colar no grupo, e diz que copiou. */
export function Copiar({ texto, children }: { texto: () => string; children: string }) {
  const [copiou, setCopiou] = useState<boolean | null>(null);
  useEffect(() => {
    if (copiou === null) return;
    const espera = setTimeout(() => setCopiou(null), 2500);
    return () => clearTimeout(espera);
  }, [copiou]);
  return (
    <button className="contorno" aria-live="polite" onClick={async () => setCopiou(await copiar(texto()))}>
      {copiou === null ? children : copiou ? 'Copiado. Cola no WhatsApp.' : 'O telemóvel não deixou copiar.'}
    </button>
  );
}
