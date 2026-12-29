import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Estado } from '../src/estado.ts';
import { EXEMPLO, guardar, ler, mudouNoutraJanela } from './guardar.ts';
import { Historico } from './Historico.tsx';
import { Jogar } from './Jogar.tsx';
import { Preparar } from './Preparar.tsx';
import { Tabela } from './Tabela.tsx';
import { ignorarToqueDuplo } from './toques.ts';

export type Mudar = (acao: (estado: Estado) => Estado) => void;

type Aba = 'pelada' | 'tabela' | 'historico';

export function App() {
  const [estado, mudar] = useState(ler);
  const [aba, setAba] = useState<Aba>('pelada');
  const [perfil, setPerfil] = useState<string | null>(null);
  const [aVer, setAVer] = useState<number | null>(null);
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

  // O perfil entra no histórico do browser, para o "voltar" do telemóvel o fechar em vez de sair da app.
  const meio = useRef<HTMLDivElement>(null);
  const deslize = useRef(0);
  const abrirPerfil = (nome: string) => {
    ignorarToqueDuplo();
    deslize.current = meio.current!.scrollTop;
    history.pushState(null, '');
    setPerfil(nome);
  };
  const fecharPerfil = () => { ignorarToqueDuplo(); history.back(); setPerfil(null); };
  useEffect(() => {
    const voltou = () => setPerfil(null);
    addEventListener('popstate', voltou);
    return () => removeEventListener('popstate', voltou);
  }, []);
  // Cada ecrã começa no topo, também ao passar das equipas para o jogo, que é no mesmo separador. Ao fechar o perfil, a tabela volta ao sítio onde estava.
  const aJogar = estado.pelada !== null;
  useLayoutEffect(() => { meio.current!.scrollTop = perfil === null ? deslize.current : 0; }, [perfil, aba, aJogar]);

  const irPara = (outra: Aba, pelada: number | null = null) => {
    if (outra !== 'tabela') deslize.current = 0;
    if (perfil !== null) fecharPerfil();
    setAVer(pelada);
    setAba(outra);
  };

  return (
    <>
      {EXEMPLO && <p className="exemplo"><span>Exemplo com jogadores inventados. Nada fica guardado.</span><a href="./">Sair</a></p>}
      {!guardado && <p className="erro" role="alert">O telemóvel não está a deixar guardar. Se fechares a app, perdes o que fizeste agora.</p>}
      <div className="meio" ref={meio}>
        {aba === 'tabela' && <Tabela estado={estado} mudar={mudar}
          perfil={perfil} abrirPerfil={abrirPerfil} fecharPerfil={fecharPerfil} verPelada={(quando) => irPara('historico', quando)} />}
        {aba === 'historico' && <Historico estado={estado} mudar={mudar} ver={aVer} />}
        {/* O jogo fica sempre montado, para o relógio e o apito continuarem enquanto se vê outro separador. */}
        {estado.pelada !== null
          ? <Jogar estado={estado} pelada={estado.pelada} mudar={mudar} visivel={aba === 'pelada'} aoTerminar={(ficouGuardada) => irPara(ficouGuardada ? 'historico' : 'pelada')} />
          : aba === 'pelada' && <Preparar estado={estado} mudar={mudar} />}
      </div>
      <nav>
        <button aria-current={aba === 'pelada' ? 'page' : undefined} onClick={() => irPara('pelada')}>
          {estado.pelada === null ? 'Preparar' : 'Jogo'}</button>
        <button aria-current={aba === 'tabela' ? 'page' : undefined} onClick={() => irPara('tabela')}>Tabela</button>
        <button aria-current={aba === 'historico' ? 'page' : undefined} onClick={() => irPara('historico')}>Peladas</button>
      </nav>
    </>
  );
}
