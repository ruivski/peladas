import { useState } from 'react';
import { comNomesCertos } from '../src/alcunhas.ts';
import { historicoCerto, type Estado } from '../src/estado.ts';
import { jogosComOAtual, jogosFeitos } from '../src/pelada.ts';
import { tabelaDeJogadores, type Coluna, type Ordem } from '../src/tabela.ts';
import { textoDaTabela } from '../src/textos.ts';
import type { Mudar } from './App.tsx';
import { Classificacao } from './Classificacao.tsx';
import { Copiar } from './Copiar.tsx';
import { JuntarNomes } from './JuntarNomes.tsx';
import { Perfil } from './Perfil.tsx';

const COLUNAS: readonly { coluna: Coluna; titulo: string }[] = [
  { coluna: 'vitorias', titulo: 'Vitórias' }, { coluna: 'peladas', titulo: 'Peladas' }, { coluna: 'golos', titulo: 'Golos' },
];

export function Tabela({ estado, mudar, perfil, abrirPerfil, fecharPerfil, verPelada }: {
  estado: Estado; mudar: Mudar;
  /** O jogador de quem se está a ver o perfil. */
  perfil: string | null; abrirPerfil: (nome: string) => void; fecharPerfil: () => void; verPelada: (quando: number) => void;
}) {
  const [ordem, setOrdem] = useState<Ordem>({ coluna: 'vitorias', crescente: false });
  const [aJuntar, setAJuntar] = useState(false);
  const { pelada } = estado;
  const historico = historicoCerto(estado);
  const aDecorrer = pelada && { equipas: pelada.equipas.length, jogos: jogosComOAtual(pelada), terminada: false };
  const acabados = pelada === null ? [] : jogosFeitos(pelada);
  const peladas = aDecorrer ? [...historico, comNomesCertos(aDecorrer, estado.alcunhas)] : historico;
  const linhas = tabelaDeJogadores(peladas, ordem);
  // Tocar na coluna que já ordena inverte-a; noutra, começa pelos que têm mais.
  const ordenarPor = (coluna: Coluna) => setOrdem({ coluna, crescente: ordem.coluna === coluna && !ordem.crescente });
  if (perfil !== null) return <Perfil nome={perfil} peladas={peladas} aoVoltar={fecharPerfil} aoVerPelada={verPelada} />;
  return (
    <main className="pagina">
      {aDecorrer !== null && acabados.length > 0 && (
        <section><h1>Hoje</h1><Classificacao jogos={acabados} equipas={aDecorrer.equipas} terminada={false} /></section>
      )}
      <section>
        <h1>Jogadores</h1>
        {linhas.length === 0 ? <p>Joga a primeira pelada para a tabela aparecer aqui.</p> : <>
          <table className="ordenavel">
            <thead>
              <tr>
                <th>Jogador</th>
                {COLUNAS.map(({ coluna, titulo }) => {
                  const ativa = ordem.coluna === coluna;
                  return (
                    <th key={coluna} aria-sort={!ativa ? undefined : ordem.crescente ? 'ascending' : 'descending'}>
                      <button onClick={() => ordenarPor(coluna)}>{titulo}<span aria-hidden="true">{!ativa ? '' : ordem.crescente ? '▲' : '▼'}</span></button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={l.nome}><td><button onClick={() => abrirPerfil(l.nome)}>{l.nome}</button></td><td>{l.vitorias}</td><td>{l.peladas}</td><td>{l.golos}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="ajuda">Uma vitória é uma pelada ganha. Toca no título de uma coluna para ordenar, ou num nome para ver o perfil.</p>
          <Copiar texto={() => textoDaTabela(linhas)}>Copiar tabela para o grupo</Copiar>
          <button className="contorno" onClick={() => setAJuntar(true)}>Juntar nomes da mesma pessoa</button>
          {aJuntar && <JuntarNomes estado={estado} nomes={linhas.map((l) => l.nome)} mudar={mudar} aoFechar={() => setAJuntar(false)} />}
        </>}
      </section>
    </main>
  );
}
