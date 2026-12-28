import { useState } from 'react';
import { fazerCopia, reporCopia } from '../src/copia.ts';
import type { Estado } from '../src/estado.ts';
import type { Mudar } from './App.tsx';

/** Guardar tudo num ficheiro, e juntar o que falta a partir de um. */
export function Copia({ estado, mudar }: { estado: Estado; mudar: Mudar }) {
  const [aviso, setAviso] = useState('');

  const guardar = async () => {
    const nome = `pelada-${new Date().toLocaleDateString('sv')}.json`;
    const ficheiro = new File([fazerCopia(estado)], nome, { type: 'application/json' });
    // No telemóvel abre a partilha (Ficheiros, Drive...). Onde não houver, descarrega.
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [ficheiro] })) {
      try {
        await navigator.share({ files: [ficheiro] });
        return;
      } catch (erro) {
        if (erro instanceof DOMException && erro.name === 'AbortError') return;
      }
    }
    const endereco = URL.createObjectURL(ficheiro);
    const link = Object.assign(document.createElement('a'), { href: endereco, download: nome });
    link.click();
    setTimeout(() => URL.revokeObjectURL(endereco), 60_000);
    setAviso(`Cópia guardada: ${nome}`);
  };

  const repor = async (ficheiro: File) => {
    const texto = await ficheiro.text();
    const depois = reporCopia(estado, texto);
    if (depois === null) return setAviso('Esse ficheiro não é uma cópia da Pelada, ou está estragado. Não mudou nada.');
    const novas = depois.historico.length - estado.historico.length;
    mudar((atual) => reporCopia(atual, texto) ?? atual);
    setAviso(novas === 0 ? 'Já cá estavam todas as peladas dessa cópia.' : novas === 1 ? 'Entrou 1 pelada.' : `Entraram ${novas} peladas.`);
  };

  return (
    <section className="copia">
      <h2>Cópia de segurança</h2>
      <p className="ajuda">As peladas só existem neste telemóvel. Guarda uma cópia de vez em quando. Repor junta as que faltam e não apaga nenhuma.</p>
      <div className="lado-a-lado">
        {estado.historico.length > 0 && <button className="contorno" onClick={() => void guardar()}>Guardar cópia</button>}
        <label className="contorno botao">Repor cópia
          <input type="file" accept=".json,application/json" onChange={(e) => {
            const ficheiro = e.target.files?.[0];
            e.target.value = '';
            if (ficheiro) void repor(ficheiro);
          }} />
        </label>
      </div>
      <p className="aviso" aria-live="polite">{aviso}</p>
    </section>
  );
}
