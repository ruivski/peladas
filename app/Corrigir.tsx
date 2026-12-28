import { useState, type FormEvent } from 'react';
import type { Correcao } from '../src/estado.ts';
import { golo as novoGolo, resultado, type Golo, type Lado } from '../src/jogo.ts';
import { chave } from '../src/nomes.ts';
import { corDa, nomeDa } from './cores.ts';
import { Folha } from './Folha.tsx';

const LADOS = ['a', 'b'] as const;
const outroLado = (lado: Lado): Lado => (lado === 'a' ? 'b' : 'a');

type Passo = { tipo: 'marcador'; lado: Lado; indice: number | null } | { tipo: 'jogador'; lado: Lado } | null;

/**
 * Corrige os golos de um jogo que já acabou. Só muda quando se guarda.
 * Com `conhecidos` (no histórico), corrige também quem jogou.
 */
export function Corrigir({ jogo, conhecidos, aviso, aoGuardar, aoFechar }: {
  jogo: Correcao & { a: number; b: number };
  conhecidos?: readonly string[];
  aviso?: (correcao: Correcao) => string | null;
  aoGuardar: (correcao: Correcao) => void;
  aoFechar: () => void;
}) {
  const [golos, setGolos] = useState(jogo.golos);
  const [jogadores, setJogadores] = useState(jogo.jogadores);
  const [passo, setPasso] = useState<Passo>(null);
  const { a, b } = resultado({ golos });
  const equipa = (lado: Lado) => nomeDa(jogo[lado]);

  if (passo?.tipo === 'marcador') {
    const { lado, indice } = passo;
    const por = (quem: Partial<Golo>) => {
      const golo = { ...novoGolo(lado), ...quem };
      setGolos(indice === null ? [...golos, golo] : golos.with(indice, golo));
      setPasso(null);
    };
    return (
      <Folha key="marcador" titulo={`Quem marcou pelo ${equipa(lado)}?`} aoFechar={() => setPasso(null)}>
        <div className="grelha" style={corDa(jogo[lado])}>
          {jogadores[lado].map((nome) => <button key={nome} className="colete" onClick={() => por({ marcador: nome })}>{nome}</button>)}
        </div>
        <button className="contorno" onClick={() => por({})}>Não se sabe</button>
        <button className="contorno" onClick={() => por({ autogolo: true })}>Autogolo do {equipa(outroLado(lado))}</button>
      </Folha>
    );
  }
  if (passo?.tipo === 'jogador') {
    const aJogar = new Set([...jogadores.a, ...jogadores.b].map(chave));
    return (
      <QuemFalta key="jogador" titulo={`Quem jogou pelo ${equipa(passo.lado)}?`} lado={jogo[passo.lado]} aoFechar={() => setPasso(null)}
        nomes={(conhecidos ?? []).filter((nome) => !aJogar.has(chave(nome)))} jaJoga={(nome) => aJogar.has(chave(nome))}
        aoEscolher={(nome) => { setJogadores({ ...jogadores, [passo.lado]: [...jogadores[passo.lado], nome] }); setPasso(null); }} />
    );
  }

  const correcao = { golos, jogadores };
  const texto = aviso?.(correcao);
  const mudou = golos !== jogo.golos || jogadores.a !== jogo.jogadores.a || jogadores.b !== jogo.jogadores.b;
  return (
    <Folha key="golos" titulo={`${equipa('a')} ${a}-${b} ${equipa('b')}`} fechar="Não alterar" presa={mudou} aoFechar={aoFechar}>
      {golos.length === 0 && <p>Sem golos.</p>}
      <ul className="nomes">
        {golos.map((golo, i) => {
          const quem = golo.marcador ?? (golo.autogolo ? 'Autogolo' : 'Não se sabe');
          return (
            <li key={i}>
              <button className="quem" aria-label={`Golo do ${equipa(golo.lado)}: ${quem}. Mudar quem marcou`} onClick={() => setPasso({ tipo: 'marcador', lado: golo.lado, indice: i })}>
                <i className="cor" style={corDa(jogo[golo.lado])} />{quem}</button>
              <button aria-label={`Tirar golo ${i + 1}, do ${equipa(golo.lado)}`} onClick={() => setGolos(golos.filter((_, j) => j !== i))}>Tirar</button>
            </li>
          );
        })}
      </ul>
      <div className="lado-a-lado">
        {LADOS.map((lado) => (
          <button key={lado} className="colete" style={corDa(jogo[lado])} onClick={() => setPasso({ tipo: 'marcador', lado, indice: null })}>
            Mais um do {equipa(lado)}</button>
        ))}
      </div>
      {conhecidos && LADOS.map((lado) => (
        <details key={lado}>
          <summary>Quem jogou pelo {equipa(lado)} ({jogadores[lado].length})</summary>
          <ul className="nomes">
            {jogadores[lado].map((nome) => {
              const marcou = golos.some((golo) => golo.marcador === nome);
              return (
                <li key={nome}>{nome}
                  {marcou ? <span className="ajuda">Marcou neste jogo</span> : jogadores[lado].length > 1 && (
                    <button aria-label={`Tirar ${nome}`} onClick={() => setJogadores({ ...jogadores, [lado]: jogadores[lado].filter((n) => n !== nome) })}>Tirar</button>
                  )}</li>
              );
            })}
          </ul>
          <button className="contorno largo" onClick={() => setPasso({ tipo: 'jogador', lado })}>Falta alguém</button>
        </details>
      ))}
      {texto && <p className="ganhou" role="status">{texto}</p>}
      <button className="cheio" onClick={() => aoGuardar(correcao)}>Guardar alterações</button>
    </Folha>
  );
}

function QuemFalta({ titulo, lado, nomes, jaJoga, aoEscolher, aoFechar }: {
  titulo: string; lado: number; nomes: readonly string[]; jaJoga: (nome: string) => boolean;
  aoEscolher: (nome: string) => void; aoFechar: () => void;
}) {
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const juntar = (e: FormEvent) => {
    e.preventDefault();
    const nome = texto.replace(/\s+/g, ' ').trim();
    if (nome === '') return setErro('Escreve um nome.');
    if (jaJoga(nome)) return setErro(`${nome} já está neste jogo.`);
    aoEscolher(nome);
  };
  return (
    <Folha titulo={titulo} aoFechar={aoFechar}>
      <div className="grelha" style={corDa(lado)}>
        {nomes.map((nome) => <button key={nome} className="colete" onClick={() => aoEscolher(nome)}>{nome}</button>)}
      </div>
      <form className="linha" onSubmit={juntar}>
        <input aria-label="Outro nome" placeholder="Outro nome" maxLength={28} value={texto} onChange={(e) => { setTexto(e.target.value); setErro(''); }} />
        <button className="contorno">Juntar</button>
      </form>
      <p className="aviso" aria-live="polite">{erro}</p>
    </Folha>
  );
}
