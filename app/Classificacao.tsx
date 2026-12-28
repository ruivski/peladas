import type { JogoFeito } from '../src/pelada.ts';
import { classificacao, vencedor } from '../src/tabela.ts';
import { corDa, nomeDa } from './cores.ts';

/** As equipas de uma pelada, por pontos. Com `terminada`, diz também quem ganhou. */
export function Classificacao({ jogos, equipas, terminada }: {
  jogos: readonly JogoFeito[]; equipas: number; terminada: boolean;
}) {
  const linhas = classificacao(jogos, equipas);
  const primeira = vencedor(linhas);
  return (
    <>
      {terminada && (primeira === null
        ? <p className="ganhou">Acabou empatada. Ninguém leva a vitória.</p>
        : <p className="ganhou" style={corDa(primeira.equipa)}><strong>Ganhou o {nomeDa(primeira.equipa)}</strong>{primeira.plantel.join(', ')}</p>)}
      <table>
        <thead><tr><th>Equipa</th><th>Pontos</th><th>Jogos</th><th>Golos</th></tr></thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.equipa}>
              <td><i className="cor" style={corDa(l.equipa)} />{nomeDa(l.equipa)}</td>
              <td><strong>{l.pontos}</strong></td><td>{l.jogos}</td><td>{l.marcados}-{l.sofridos}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
