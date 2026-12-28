import { useState } from 'react';
import type { Estado } from '../src/estado.ts';
import { jogosComOAtual, jogosFeitos } from '../src/pelada.ts';
import { tabelaDeJogadores, type Ordem } from '../src/tabela.ts';
import { Classificacao } from './Classificacao.tsx';

export function Tabela({ estado }: { estado: Estado }) {
  const [ordem, setOrdem] = useState<Ordem>('vitorias');
  const { pelada, historico } = estado;
  const aDecorrer = pelada && { equipas: pelada.equipas.length, jogos: jogosComOAtual(pelada), terminada: false };
  const acabados = pelada === null ? [] : jogosFeitos(pelada);
  const linhas = tabelaDeJogadores(aDecorrer ? [...historico, aDecorrer] : historico, ordem);
  const ultima = historico.at(-1);
  return (
    <main className="pagina">
      {aDecorrer !== null && acabados.length > 0 && (
        <section><h1>Hoje</h1><Classificacao jogos={acabados} equipas={aDecorrer.equipas} terminada={false} /></section>
      )}
      {aDecorrer === null && ultima && (
        <section>
          <h1>Última pelada, {new Date(ultima.quando).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' })}</h1>
          <Classificacao jogos={ultima.jogos} equipas={ultima.equipas} terminada />
        </section>
      )}
      <section>
        <h1>Jogadores</h1>
        {linhas.length === 0 ? <p>Joga a primeira pelada para a tabela aparecer aqui.</p> : <>
          <div className="escolha" role="group" aria-label="Ordenar por">
            <button aria-pressed={ordem === 'vitorias'} onClick={() => setOrdem('vitorias')}>Vitórias</button>
            <button aria-pressed={ordem === 'golos'} onClick={() => setOrdem('golos')}>Golos</button>
          </div>
          <table>
            <thead><tr><th>Jogador</th><th>Vitórias</th><th>Peladas</th><th>Golos</th></tr></thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={l.nome}><td>{l.nome}</td><td>{l.vitorias}</td><td>{l.peladas}</td><td>{l.golos}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="ajuda">Uma vitória é uma pelada ganha.</p>
        </>}
      </section>
    </main>
  );
}
