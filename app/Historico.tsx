import { useEffect, useRef, useState } from 'react';
import { presentes } from '../src/alcunhas.ts';
import { apagarPelada, corrigirJogo, corrigirPelada, historicoCerto, type Correcao, type Estado, type PeladaGuardada } from '../src/estado.ts';
import { copiaDeUma } from '../src/copia.ts';
import type { Golo } from '../src/jogo.ts';
import { resultado } from '../src/jogo.ts';
import type { JogoFeito } from '../src/pelada.ts';
import { classificacao, vencedor } from '../src/tabela.ts';
import { textoDaPelada } from '../src/textos.ts';
import type { Mudar } from './App.tsx';
import { Classificacao } from './Classificacao.tsx';
import { Copia } from './Copia.tsx';
import { Copiar } from './Copiar.tsx';
import { corDa, nomeDa } from './cores.ts';
import { dia, diaCurto } from './datas.ts';
import { Corrigir } from './Corrigir.tsx';
import { Folha } from './Folha.tsx';
import { EXEMPLO } from './guardar.ts';
import { PartilharImagem } from './PartilharImagem.tsx';
import { diaDoFicheiro, enviarFicheiro } from './partilhar.ts';

/** As peladas que já acabaram, da mais recente para a mais antiga. Vem aberta a que se quer `ver` ou, se não houver, a última. */
export function Historico({ estado, mudar, ver }: { estado: Estado; mudar: Mudar; ver: number | null }) {
  const historico = historicoCerto(estado);
  const [aCorrigir, setACorrigir] = useState<{ pelada: PeladaGuardada; indice: number } | null>(null);
  const [aApagar, setAApagar] = useState<PeladaGuardada | null>(null);
  return (
    <main className="pagina">
      <h1>Peladas anteriores</h1>
      {historico.length === 0 && <p>Quando terminares uma pelada, ela fica aqui.</p>}
      {historico.map((pelada, i) => (
        <Pelada key={pelada.quando} pelada={pelada} aberta={ver === null ? i === historico.length - 1 : pelada.quando === ver} mostrar={pelada.quando === ver}
          aoApagar={() => setAApagar(pelada)} aoCorrigir={(indice) => setACorrigir({ pelada, indice })} />
      )).reverse()}
      {/* Do exemplo nada sai, para as peladas inventadas não se misturarem com as verdadeiras. */}
      {!EXEMPLO && <Copia estado={estado} mudar={mudar} />}
      {aCorrigir !== null && (
        <Corrigir jogo={aCorrigir.pelada.jogos[aCorrigir.indice]!} conhecidos={presentes(aCorrigir.pelada)}
          aviso={(correcao) => mudaVencedor(aCorrigir.pelada, aCorrigir.indice, correcao)} aoFechar={() => setACorrigir(null)}
          aoGuardar={(correcao) => { mudar((e) => corrigirJogo(e, aCorrigir.pelada.quando, aCorrigir.indice, correcao)); setACorrigir(null); }} />
      )}
      {aApagar !== null && (
        <Folha titulo="Apagar esta pelada?" fechar="Não apagar" aoFechar={() => setAApagar(null)}>
          <p>A de {dia(aApagar.quando)} sai do histórico e da tabela. Não dá para voltar atrás.</p>
          <button className="cheio" onClick={() => { mudar((e) => apagarPelada(e, aApagar.quando)); setAApagar(null); }}>Apagar pelada</button>
        </Folha>
      )}
    </main>
  );
}

function Pelada({ pelada, aberta, mostrar, aoApagar, aoCorrigir }: {
  pelada: PeladaGuardada; aberta: boolean; mostrar: boolean; aoApagar: () => void; aoCorrigir: (indice: number) => void;
}) {
  const { quando, equipas, jogos } = pelada;
  const linhas = classificacao(jogos, equipas);
  const primeira = vencedor(linhas);
  const [estaAberta, setEstaAberta] = useState(aberta);
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (mostrar) ref.current!.scrollIntoView(); }, [mostrar]);
  return (
    <details ref={ref} className="pelada" open={aberta} onToggle={(e) => setEstaAberta(e.currentTarget.open)}>
      <summary>
        <span>{dia(quando)}</span>
        {primeira === null ? <span>Empate</span> : <span className="faixa" style={corDa(primeira.equipa)}>{nomeDa(primeira.equipa)}</span>}
      </summary>
      <Classificacao jogos={jogos} equipas={equipas} terminada />
      <Copiar texto={() => textoDaPelada(pelada, diaCurto(quando), nomeDa)}>Copiar para o grupo</Copiar>
      {estaAberta && <PartilharImagem pelada={pelada} />}
      <h2>Equipas</h2>
      {linhas.map((l) => (
        <p key={l.equipa}><i className="cor" style={corDa(l.equipa)} />{l.plantel.join(', ') || 'Não chegou a jogar'}</p>
      ))}
      <h2>{jogos.length === 1 ? 'Jogo' : 'Jogos'}</h2>
      <ol className="jogos">{jogos.map((jogo, i) => <Jogo key={i} jogo={jogo} aoCorrigir={() => aoCorrigir(i)} />)}</ol>
      {!EXEMPLO && <button className="alterar" onClick={() => void enviarFicheiro(copiaDeUma(pelada), `pelada-${diaDoFicheiro(quando)}.txt`)}>
        Enviar para outro telemóvel</button>}
      <button className="contorno apagar" onClick={aoApagar}>Apagar esta pelada</button>
    </details>
  );
}

function mudaVencedor(pelada: PeladaGuardada, indice: number, correcao: Correcao): string | null {
  const ganha = ({ jogos, equipas }: PeladaGuardada) => vencedor(classificacao(jogos, equipas))?.equipa ?? null;
  const depois = ganha(corrigirPelada(pelada, indice, correcao));
  if (depois === ganha(pelada)) return null;
  return depois === null ? 'Com isto, a pelada fica empatada e ninguém leva a vitória.' : `Com isto, quem ganha a pelada passa a ser o ${nomeDa(depois)}.`;
}

function Jogo({ jogo, aoCorrigir }: { jogo: JogoFeito; aoCorrigir: () => void }) {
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
      <button className="alterar" onClick={aoCorrigir}>Alterar</button>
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
