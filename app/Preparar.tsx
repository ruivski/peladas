import { useState } from 'react';
import {
  baralhar, chegamPara, colarLista, comecarPelada, escolherEquipas, mudarLimites, tirarNome, trocarAntes, type Estado,
} from '../src/estado.ts';
import { LIMITES_NORMAIS } from '../src/jogo.ts';
import { textoDasEquipas } from '../src/textos.ts';
import { Coletes } from './Coletes.tsx';
import { Copiar } from './Copiar.tsx';
import { nomeDa } from './cores.ts';
import type { Mudar } from './App.tsx';
import { Niveis } from './Niveis.tsx';
import { prepararSom } from './telemovel.ts';

/** Colar a lista e acertar as equipas, tudo no mesmo sítio. */
export function Preparar({ estado, mudar }: { estado: Estado; mudar: Mudar }) {
  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState('');
  const [verNiveis, setVerNiveis] = useState(false);
  const { nomes, repetidos, equipas, limites } = estado;
  const porEstrear = nomes.length === 0 && estado.historico.length === 0 && Object.keys(estado.iniciais).length === 0;

  const juntar = (mensagem: string) => {
    const novo = colarLista(estado, mensagem, Math.random);
    const nada = novo.nomes.length === nomes.length && novo.repetidos.length === 0;
    setAviso(nada ? 'Não encontrei nomes aí. Copia a lista toda, com um nome por linha.' : '');
    if (!nada) setTexto('');
    mudar(() => novo);
  };

  return (
    <main className="pagina">
      <h1>{nomes.length === 0 ? 'Quem vem hoje?' : `${nomes.length} ${nomes.length === 1 ? 'jogador' : 'jogadores'}`}</h1>
      <form className="juntar" onSubmit={(e) => { e.preventDefault(); juntar(texto); }}>
        <textarea aria-label="Lista de jogadores" rows={nomes.length === 0 ? 5 : 2} value={texto}
          placeholder={nomes.length === 0 ? 'Cola aqui a lista do WhatsApp' : 'Falta alguém? Escreve o nome'}
          onChange={(e) => { setTexto(e.target.value); setAviso(''); }} />
        {(texto.trim() !== '' || nomes.length === 0) && <button className="cheio">Juntar</button>}
      </form>
      <p className="aviso" aria-live="polite">
        {aviso || (repetidos.length > 0 && `Já na lista: ${repetidos.join(', ')}. Se forem pessoas diferentes, escreve por exemplo "Tiago S.".`)}
      </p>

      {porEstrear && (
        <section>
          <p>Cola a lista de quem vem e a app faz equipas equilibradas, conta o tempo e os golos, e diz quem ganhou.</p>
          <a className="contorno botao" href="?demo">Ver um exemplo</a>
        </section>
      )}

      {nomes.length > 0 && equipas === null && <p>Ainda faltam jogadores para fazer duas equipas.</p>}
      {equipas !== null && <>
        <div className="escolha" role="group" aria-label="Número de equipas">
          {[2, 3].map((n) => (
            <button key={n} aria-pressed={equipas.length === n} disabled={!chegamPara(estado, n)}
              onClick={() => mudar((e) => escolherEquipas(e, n, Math.random))}>{n} equipas</button>
          ))}
        </div>
        {equipas.length === 2 && (
          <div className="escolha" role="group" aria-label="Tipo de jogo">
            <button aria-pressed={limites === null} onClick={() => mudar((e) => mudarLimites(e, null))}>Corrido</button>
            <button aria-pressed={limites !== null} onClick={() => mudar((e) => mudarLimites(e, e.limites ?? LIMITES_NORMAIS))}>
              Com limite</button>
          </div>
        )}
        {limites !== null && (
          <div className="limites">
            <Contador nome="Golos" valor={limites.golos} aoMudar={(golos) => mudar((e) => mudarLimites(e, { ...limites, golos }))} />
            <Contador nome="Minutos" valor={limites.minutos} aoMudar={(minutos) => mudar((e) => mudarLimites(e, { ...limites, minutos }))} />
          </div>
        )}
        <Coletes equipas={equipas} aoTrocar={(um, outro) => mudar((e) => trocarAntes(e, um, outro))} />
        <Copiar texto={() => textoDasEquipas(equipas, nomeDa)}>Copiar equipas para o grupo</Copiar>
      </>}

      {nomes.length > 0 && (
        <details>
          <summary>Tirar alguém da lista</summary>
          <ul className="nomes">
            {nomes.map((nome) => (
              <li key={nome}>{nome}<button aria-label={`Tirar ${nome}`} onClick={() => mudar((e) => tirarNome(e, nome, Math.random))}>Tirar</button></li>
            ))}
          </ul>
        </details>
      )}

      <button className="alterar" onClick={() => setVerNiveis(true)}>Níveis</button>
      {verNiveis && <Niveis estado={estado} mudar={mudar} aoFechar={() => setVerNiveis(false)} />}

      {equipas !== null && (
        <div className="fundo">
          <button className="contorno" onClick={() => mudar((e) => baralhar(e, equipas.length, Math.random))}>Baralhar</button>
          <button className="cheio" onClick={() => { prepararSom(); mudar(comecarPelada); }}>Ir para o campo</button>
        </div>
      )}
    </main>
  );
}

function Contador({ nome, valor, aoMudar }: { nome: string; valor: number; aoMudar: (valor: number) => void }) {
  return (
    <div className="contador" role="group" aria-label={nome}>
      <button aria-label={`Menos ${nome.toLowerCase()}`} onClick={() => aoMudar(Math.max(1, valor - 1))}>−</button>
      <span aria-live="polite">{valor} {nome === 'Minutos' ? 'min' : valor === 1 ? 'golo' : 'golos'}</span>
      <button aria-label={`Mais ${nome.toLowerCase()}`} onClick={() => aoMudar(Math.min(99, valor + 1))}>+</button>
    </div>
  );
}
