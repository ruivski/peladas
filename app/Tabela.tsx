import { useState } from 'react';
import type { Estado } from '../src/estado.ts';
import { jogosComOAtual, jogosFeitos } from '../src/pelada.ts';
import { tabelaDeJogadores, type Coluna, type Ordem } from '../src/tabela.ts';
import { Classificacao } from './Classificacao.tsx';

const COLUNAS: readonly { coluna: Coluna; titulo: string }[] = [
  { coluna: 'vitorias', titulo: 'Vitórias' }, { coluna: 'peladas', titulo: 'Peladas' }, { coluna: 'golos', titulo: 'Golos' },
];

export function Tabela({ estado }: { estado: Estado }) {
  const [ordem, setOrdem] = useState<Ordem>({ coluna: 'vitorias', crescente: false });
  const { pelada, historico } = estado;
  const aDecorrer = pelada && { equipas: pelada.equipas.length, jogos: jogosComOAtual(pelada), terminada: false };
  const acabados = pelada === null ? [] : jogosFeitos(pelada);
  const linhas = tabelaDeJogadores(aDecorrer ? [...historico, aDecorrer] : historico, ordem);
  // Tocar na coluna que já ordena inverte-a; noutra, começa pelos que têm mais.
  const ordenarPor = (coluna: Coluna) => setOrdem({ coluna, crescente: ordem.coluna === coluna && !ordem.crescente });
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
                <tr key={l.nome}><td>{l.nome}</td><td>{l.vitorias}</td><td>{l.peladas}</td><td>{l.golos}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="ajuda">Uma vitória é uma pelada ganha. Toca no título de uma coluna para ordenar.</p>
        </>}
      </section>
    </main>
  );
}
