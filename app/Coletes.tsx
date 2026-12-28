import { useState } from 'react';
import type { Lugar } from '../src/pelada.ts';
import { corDa, nomeDa } from './cores.ts';

/** As equipas, com os jogadores tocáveis: dois toques em equipas diferentes trocam-nos. */
export function Coletes({ equipas, aoTrocar, aoSair }: {
  equipas: readonly (readonly string[])[]; aoTrocar: (um: Lugar, outro: Lugar) => void; aoSair?: (lugar: Lugar) => void;
}) {
  const [escolhido, setEscolhido] = useState<Lugar | null>(null);
  const tocar = (lugar: Lugar) => {
    if (escolhido === null) return setEscolhido(lugar);
    if (escolhido.equipa === lugar.equipa) {
      return setEscolhido(escolhido.posicao === lugar.posicao ? null : lugar);
    }
    aoTrocar(escolhido, lugar);
    setEscolhido(null);
  };
  const nome = escolhido && equipas[escolhido.equipa]?.[escolhido.posicao];
  return (
    <>
      <div className="coletes">
        {equipas.map((equipa, e) => (
          <section key={e} style={corDa(e)}>
            <h3>{nomeDa(e)}</h3>
            {equipa.map((jogador, posicao) => (
              <button key={jogador} className="colete" onClick={() => tocar({ equipa: e, posicao })}
                aria-pressed={escolhido?.equipa === e && escolhido.posicao === posicao}>{jogador}</button>
            ))}
          </section>
        ))}
      </div>
      <p className="ajuda" aria-live="polite">
        {nome ? `Com quem trocas ${nome}? Toca em alguém de outra equipa.` : 'Para trocar dois jogadores, toca num e depois no outro.'}
      </p>
      {aoSair && escolhido && nome && equipas[escolhido.equipa]!.length > 1 && (
        <button className="contorno" onClick={() => { aoSair(escolhido); setEscolhido(null); }}>{nome} foi-se embora</button>
      )}
    </>
  );
}
