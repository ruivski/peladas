import { useState, type FormEvent } from 'react';
import { chegouAlguem, type Estado } from '../src/estado.ts';
import { equipaParaEntrar, foiEmbora, trocarJogadores, type Lugar, type Pelada } from '../src/pelada.ts';
import type { Mudar } from './App.tsx';
import { Coletes } from './Coletes.tsx';
import { corDa, nomeDa } from './cores.ts';
import { Folha } from './Folha.tsx';

/** A meio da pelada: trocar dois jogadores, alguém que se vai embora ou alguém que chega. */
export function MudarJogadores({ estado, pelada: p, mudar, aoFechar }: {
  estado: Estado; pelada: Pelada; mudar: Mudar; aoFechar: () => void;
}) {
  const [nome, setNome] = useState('');
  // Enquanto não se escolhe, vai a equipa com menos jogadores.
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const [aviso, setAviso] = useState('');
  const equipa = escolhida ?? equipaParaEntrar(p);
  const naPelada = (acao: (p: Pelada) => Pelada) => mudar((e) => (e.pelada === null ? e : { ...e, pelada: acao(e.pelada) }));

  const entrar = (e: FormEvent) => {
    e.preventDefault();
    if (nome.trim() === '') return setAviso('Escreve o nome de quem chegou.');
    const jaLaEstava = chegouAlguem(estado, nome, equipa).pelada === p;
    setAviso(jaLaEstava ? `${nome.trim()} já está numa equipa.` : `${nome.trim()} entrou no ${nomeDa(equipa)}.`);
    mudar((atual) => chegouAlguem(atual, nome, equipa));
    setNome('');
    setEscolhida(null);
  };
  const sair = (lugar: Lugar) => naPelada((atual) => foiEmbora(atual, lugar));

  return (
    <Folha titulo="Mudar jogadores" fechar="Pronto" aoFechar={aoFechar}>
      <Coletes equipas={p.equipas} aoTrocar={(um, outro) => naPelada((atual) => trocarJogadores(atual, um, outro))} aoSair={sair} />
      <form className="chegou" onSubmit={entrar}>
        <h3>Chegou mais alguém?</h3>
        <input aria-label="Nome de quem chegou" placeholder="Nome" maxLength={28} value={nome} onChange={(e) => { setNome(e.target.value); setAviso(''); }} />
        <div className="escolha" role="group" aria-label="Equipa em que entra">
          {p.equipas.map((nomes, i) => (
            <button key={i} type="button" style={corDa(i)} aria-pressed={equipa === i} onClick={() => setEscolhida(i)}>{nomeDa(i)} ({nomes.length})</button>
          ))}
        </div>
        <button className="cheio">Entra no {nomeDa(equipa)}</button>
        <p className="aviso" aria-live="polite">{aviso}</p>
      </form>
    </Folha>
  );
}
