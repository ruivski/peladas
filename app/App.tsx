import { useEffect, useState } from 'react';
import type { Estado } from '../src/estado.ts';
import { guardar, ler, mudouNoutraJanela } from './guardar.ts';
import { Jogar } from './Jogar.tsx';
import { Preparar } from './Preparar.tsx';
import { Tabela } from './Tabela.tsx';

export type Mudar = (acao: (estado: Estado) => Estado) => void;

export function App() {
  const [estado, mudar] = useState(ler);
  const [aba, setAba] = useState<'pelada' | 'tabela'>('pelada');
  const [guardado, setGuardado] = useState(true);
  useEffect(() => setGuardado(guardar(estado)), [estado]);
  // Com a app aberta em duas janelas, a mais antiga não pode apagar o que a outra guardou.
  useEffect(() => {
    const ver = () => {
      const novo = mudouNoutraJanela();
      if (novo !== null) mudar(novo);
    };
    addEventListener('storage', ver);
    document.addEventListener('visibilitychange', ver);
    return () => { removeEventListener('storage', ver); document.removeEventListener('visibilitychange', ver); };
  }, []);

  return (
    <>
      {!guardado && <p className="erro" role="alert">O telemóvel não está a deixar guardar. Se fechares a app, perdes o que fizeste agora.</p>}
      {aba === 'tabela' && <Tabela estado={estado} />}
      {/* O jogo fica sempre montado, para o relógio e o apito continuarem enquanto se vê a tabela. */}
      {estado.pelada !== null
        ? <Jogar pelada={estado.pelada} mudar={mudar} visivel={aba === 'pelada'} aoTerminar={() => setAba('tabela')} />
        : aba === 'pelada' && <Preparar estado={estado} mudar={mudar} />}
      <nav>
        <button aria-current={aba === 'pelada' ? 'page' : undefined} onClick={() => setAba('pelada')}>
          {estado.pelada === null ? 'Preparar' : 'Jogo'}</button>
        <button aria-current={aba === 'tabela' ? 'page' : undefined} onClick={() => setAba('tabela')}>Tabela</button>
      </nav>
    </>
  );
}
