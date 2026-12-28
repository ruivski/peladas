import type { PeladaGuardada } from '../src/estado.ts';
import type { Golo } from '../src/jogo.ts';
import { resultado } from '../src/jogo.ts';
import type { JogoFeito } from '../src/pelada.ts';
import { classificacao, vencedor } from '../src/tabela.ts';
import { Classificacao } from './Classificacao.tsx';
import { corDa, nomeDa } from './cores.ts';

/** As peladas que já acabaram, da mais recente para a mais antiga. A última vem aberta. */
export function Historico({ historico }: { historico: readonly PeladaGuardada[] }) {
  return (
    <main className="pagina">
      <h1>Peladas anteriores</h1>
      {historico.length === 0 && <p>Quando terminares uma pelada, ela fica aqui.</p>}
      {historico.map((pelada, i) => <Pelada key={pelada.quando} pelada={pelada} aberta={i === historico.length - 1} />).reverse()}
    </main>
  );
}

function Pelada({ pelada: { quando, equipas, jogos }, aberta }: { pelada: PeladaGuardada; aberta: boolean }) {
  const linhas = classificacao(jogos, equipas);
  const primeira = vencedor(linhas);
  return (
    <details className="pelada" open={aberta}>
      <summary>
        <span>{dia(quando)}</span>
        {primeira === null ? <span>Empate</span> : <span className="faixa" style={corDa(primeira.equipa)}>{nomeDa(primeira.equipa)}</span>}
      </summary>
      <Classificacao jogos={jogos} equipas={equipas} terminada />
      <h2>Equipas</h2>
      {linhas.map((l) => (
        <p key={l.equipa}><i className="cor" style={corDa(l.equipa)} />{l.plantel.join(', ') || 'Não chegou a jogar'}</p>
      ))}
      <h2>{jogos.length === 1 ? 'Jogo' : 'Jogos'}</h2>
      <ol className="jogos">{jogos.map((jogo, i) => <Jogo key={i} jogo={jogo} />)}</ol>
    </details>
  );
}

function Jogo({ jogo }: { jogo: JogoFeito }) {
  const { a, b } = resultado(jogo);
  return (
    <li>
      <div className="placar">
        <span><span className="faixa" style={corDa(jogo.a)}>{nomeDa(jogo.a)}</span></span>
        <strong>{a}-{b}</strong>
        <span><span className="faixa" style={corDa(jogo.b)}>{nomeDa(jogo.b)}</span></span>
      </div>
      {jogo.golos.length > 0 && (
        <div className="placar marcadores">
          <span>{marcadores(jogo.golos.filter((g) => g.lado === 'a'))}</span><span />
          <span>{marcadores(jogo.golos.filter((g) => g.lado === 'b'))}</span>
        </div>
      )}
      {jogo.ouro && <p className="marcadores">Golo de ouro do {nomeDa(jogo[jogo.ouro.lado])}: {marcadores([jogo.ouro])}</p>}
    </li>
  );
}

/** "Ana 2, Rui, autogolo". */
function marcadores(golos: readonly Golo[]): string {
  const contagem = new Map<string, number>();
  for (const golo of golos) {
    const quem = golo.marcador ?? (golo.autogolo ? 'autogolo' : 'não se sabe');
    contagem.set(quem, (contagem.get(quem) ?? 0) + 1);
  }
  return [...contagem].map(([quem, n]) => (n === 1 ? quem : `${quem} ${n}`)).join(', ');
}

/** O ano só aparece se não for o atual. */
function dia(quando: number): string {
  const data = new Date(quando);
  const esteAno = data.getFullYear() === new Date().getFullYear();
  return data.toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', ...(esteAno ? {} : { year: 'numeric' }) });
}
