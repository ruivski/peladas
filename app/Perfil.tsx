import { perfilDe, type Desfecho, type JogoDoJogador, type PeladaDoJogador } from '../src/perfil.ts';
import { corDa, nomeDa } from './cores.ts';
import { diaAbreviado, diaDoMes } from './datas.ts';

const LETRAS: Record<Desfecho, { letra: string; nome: string }> = {
  vitoria: { letra: 'V', nome: 'Vitória' }, empate: { letra: 'E', nome: 'Empate' },
  derrota: { letra: 'D', nome: 'Derrota' }, 'nao-conta': { letra: '–', nome: 'Não conta' },
};
const ULTIMAS = 5;

/** As peladas de um jogador. Não mostra o nível: este ecrã é para se poder mostrar a toda a gente. */
export function Perfil({ nome, peladas, aoVoltar, aoVerPelada }: {
  nome: string; peladas: Parameters<typeof perfilDe>[0]; aoVoltar: () => void; aoVerPelada: (quando: number) => void;
}) {
  const perfil = perfilDe(peladas, nome);
  const { acabadas, melhor } = perfil;
  const ultimas = perfil.peladas.filter((p) => p.desfecho !== null).slice(0, ULTIMAS);
  return (
    <main className="pagina perfil">
      <button className="voltar" onClick={aoVoltar}><span aria-hidden="true">‹ </span>Tabela</button>
      <h1>{nome}</h1>
      {ultimas.length > 0 && (
        <p className="forma"><span>{ultimas.length === 1 ? 'Última' : `Últimas ${ultimas.length}`}</span>
          {ultimas.map((p) => <Letra key={p.quando} desfecho={p.desfecho!} />)}</p>
      )}
      <dl className="numeros">
        {([['Vitórias', perfil.vitorias], ['Empates', perfil.empates], ['Derrotas', perfil.derrotas], ['Golos', perfil.golos]] as const)
          .map(([titulo, valor]) => <div key={titulo}><dt>{titulo}</dt><dd>{valor}</dd></div>)}
      </dl>
      <p className="ajuda">
        {acabadas === 0 ? 'Ainda não acabou nenhuma pelada.' : acabadas === 1 ? '1 pelada.'
          : `${acabadas} peladas, ${emGolos(perfil.golosPorPelada)} por pelada.`}
        {acabadas > 1 && melhor !== null && melhor.golos > 1 && ` Marcou mais na de ${diaDoMes(melhor.quando!)}: ${emGolos(melhor.golos)}.`}
      </p>
      <div>
        {perfil.peladas.map((p) => <Pelada key={p.quando ?? 'hoje'} pelada={p} aoVer={aoVerPelada} />)}
      </div>
      {perfil.peladas.some((p) => p.desfecho === 'nao-conta')
        && <p className="ajuda">– A equipa ficou em primeiro, mas jogou menos de metade dos jogos dela.</p>}
    </main>
  );
}

function Pelada({ pelada: p, aoVer }: { pelada: PeladaDoJogador; aoVer: (quando: number) => void }) {
  const [primeiro] = p.jogos;
  const ganhos = p.jogos.filter((j) => j.desfecho === 'vitoria').length;
  return (
    <details>
      <summary>
        {p.desfecho !== null && <Letra desfecho={p.desfecho} />}
        <span className="qual">
          <span><strong>{p.quando === null ? 'Hoje' : diaAbreviado(p.quando)}</strong> <span className="faixa" style={corDa(p.equipa)}>{nomeDa(p.equipa)}</span></span>
          <small>{p.desfecho === null ? 'A decorrer'
            : p.corrido ? `Jogo corrido, ${primeiro!.marcados}-${primeiro!.sofridos}`
            : `${p.lugar}.º lugar, ganhou ${ganhos} de ${p.jogos.length} ${p.jogos.length === 1 ? 'jogo' : 'jogos'}`}</small>
        </span>
        <span aria-label={emGolos(p.golos)}>{p.golos === 0 ? '0' : `${p.golos} ⚽`}</span>
      </summary>
      <ol>{p.jogos.map((jogo, i) => <Jogo key={i} jogo={jogo} />)}</ol>
      {p.quando !== null && <button className="alterar" onClick={() => aoVer(p.quando!)}>Ver a pelada toda</button>}
    </details>
  );
}

function Jogo({ jogo: j }: { jogo: JogoDoJogador }) {
  return (
    <li>
      <Letra desfecho={j.desfecho} />
      <strong>{j.marcados}-{j.sofridos}</strong>
      <span>contra <span className="faixa" style={corDa(j.contra)}>{nomeDa(j.contra)}</span></span>
      {j.golos > 0 && (
        <span className="dele" aria-label={emGolos(j.golos)}>
          {j.golos > 3 ? `${j.golos} ⚽` : '⚽'.repeat(j.golos)}{j.ouro && <small>golo de ouro</small>}</span>
      )}
    </li>
  );
}

const Letra = ({ desfecho }: { desfecho: Desfecho }) => (
  <b className="letra" data-desfecho={desfecho} role="img" aria-label={LETRAS[desfecho].nome}>{LETRAS[desfecho].letra}</b>
);

/** "1 golo", "1,6 golos". */
function emGolos(quantos: number): string {
  const numero = quantos.toLocaleString('pt-PT', { maximumFractionDigits: 1 });
  return `${numero} ${numero === '1' ? 'golo' : 'golos'}`;
}
