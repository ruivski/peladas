import { useEffect, useState } from 'react';
import type { Estado } from '../src/estado.ts';
import { guardar, ler, mudouNoutraJanela } from './guardar.ts';
import { Historico } from './Historico.tsx';
import { Jogar } from './Jogar.tsx';
import { Preparar } from './Preparar.tsx';
import { Tabela } from './Tabela.tsx';

export type Mudar = (acao: (estado: Estado) => Estado) => void;

export function App() {
  const [estado, mudar] = useState(ler);
  const [aba, setAba] = useState<'pelada' | 'tabela' | 'historico'>('pelada');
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
      {aba === 'tabela' && <Tabela estado={estado} mudar={mudar} />}
      {aba === 'historico' && <Historico estado={estado} mudar={mudar} />}
      {/* O jogo fica sempre montado, para o relógio e o apito continuarem enquanto se vê outro separador. */}
      {estado.pelada !== null
        ? <Jogar estado={estado} pelada={estado.pelada} mudar={mudar} visivel={aba === 'pelada'} aoTerminar={(ficouGuardada) => setAba(ficouGuardada ? 'historico' : 'pelada')} />
        : aba === 'pelada' && <Preparar estado={estado} mudar={mudar} />}
      <nav>
        <button aria-current={aba === 'pelada' ? 'page' : undefined} onClick={() => setAba('pelada')}>
          {estado.pelada === null ? 'Preparar' : 'Jogo'}</button>
        <button aria-current={aba === 'tabela' ? 'page' : undefined} onClick={() => setAba('tabela')}>Tabela</button>
        <button aria-current={aba === 'historico' ? 'page' : undefined} onClick={() => setAba('historico')}>Peladas</button>
      </nav>
    </>
  );
}
