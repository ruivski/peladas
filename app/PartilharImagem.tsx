import { useEffect, useState } from 'react';
import type { PeladaGuardada } from '../src/estado.ts';
import { resumoDaPelada } from '../src/resumo.ts';
import { diaDoMes } from './datas.ts';
import { EXEMPLO } from './guardar.ts';
import { desenharResumo } from './imagem.ts';
import { diaDoFicheiro, partilhar } from './partilhar.ts';

/** A imagem faz-se antes do toque: o iPhone pode recusar a partilha se tiver de esperar por ela. */
export function PartilharImagem({ pelada }: { pelada: PeladaGuardada }) {
  const [ficheiro, setFicheiro] = useState<File | null>(null);
  const [aviso, setAviso] = useState('');
  useEffect(() => {
    let atual = true;
    setFicheiro(null);
    desenharResumo(resumoDaPelada(pelada), `Pelada de ${diaDoMes(pelada.quando)}`, EXEMPLO).then(
      (imagem) => { if (atual) setFicheiro(new File([imagem], `pelada-${diaDoFicheiro(pelada.quando)}.png`, { type: 'image/png' })); },
      () => { if (atual) setAviso('O telemóvel não conseguiu fazer a imagem.'); },
    );
    return () => { atual = false; };
  }, [pelada]);
  return (
    <>
      <button className="contorno" disabled={ficheiro === null} onClick={async () => {
        if (ficheiro !== null && await partilhar(ficheiro)) setAviso(`Imagem guardada: ${ficheiro.name}`);
      }}>Partilhar imagem</button>
      <p className="aviso" aria-live="polite">{aviso}</p>
    </>
  );
}
