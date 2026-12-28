import { useEffect, useRef, useState } from 'react';
import { guardarPelada } from '../src/estado.ts';
import { golo as novoGolo, resultado, tempoJogado, type Golo, type Lado } from '../src/jogo.ts';
import * as regras from '../src/pelada.ts';
import type { Pelada } from '../src/pelada.ts';
import type { Mudar } from './App.tsx';
import { Coletes } from './Coletes.tsx';
import { corDa, nomeDa } from './cores.ts';
import { Folha } from './Folha.tsx';
import { apito, prepararSom, useEcraAceso } from './telemovel.ts';
import { ESPERA, useEspera } from './toques.ts';

type Aberta = { tipo: 'mais' | 'trocar' | 'corrigir' | 'terminar' | 'voltar-atras' } | { tipo: 'outro-golo'; lado: Lado } | null;

const LADOS = ['a', 'b'] as const;
const outroLado = (lado: Lado): Lado => (lado === 'a' ? 'b' : 'a');
/** Dois toques seguidos são quase sempre um só golo. */
const ENTRE_GOLOS = 800;

export function Jogar({ pelada: p, mudar, visivel, aoTerminar }: {
  pelada: Pelada; mudar: Mudar; visivel: boolean; aoTerminar: (ficouGuardada: boolean) => void;
}) {
  const [aberta, setAberta] = useState<Aberta>(null);
  const agora = useAgora(p.jogo.relogio.desde !== null);
  const ultimoGolo = useRef(-Infinity);
  const ultimoAnular = useRef(-Infinity);
  const { jogo } = p;
  const golos = resultado(jogo);
  const sai = regras.quemSaiDoJogo(p);
  const ouro = sai === 'golo-de-ouro';
  const acabado = jogo.fase === 'acabado' && !ouro;
  const aContar = jogo.fase === 'a-jogar' && jogo.relogio.desde !== null;
  const pausado = jogo.fase === 'a-jogar' && !aContar;

  const naPelada = (acao: (p: Pelada) => Pelada) =>
    mudar((e) => (e.pelada === null ? e : { ...e, pelada: acao(e.pelada) }));

  // O jogo acaba sozinho quando o tempo se esgota. Se alguém está a dizer de quem foi um golo, espera, para o golo contar.
  const aDizerGolo = aberta?.tipo === 'outro-golo';
  useEffect(() => {
    if (aContar && !aDizerGolo) naPelada((atual) => regras.verTempo(atual, Date.now()));
  }, [agora, aContar, aDizerGolo]);

  const faseAnterior = useRef(jogo.fase);
  useEffect(() => {
    const acabouAgora = faseAnterior.current === 'a-jogar' && jogo.fase === 'acabado';
    if (faseAnterior.current !== jogo.fase) {
      // Os botões destas folhas eram para a fase que passou.
      setAberta((a) => (a?.tipo === 'mais' || a?.tipo === 'voltar-atras' ? null : a));
    }
    faseAnterior.current = jogo.fase;
    if (acabouAgora && Date.now() - ultimoAnular.current > ESPERA) apito();
  }, [jogo.fase]);

  const esperar = useEspera([jogo.fase, ouro, pausado, p.feitos.length, aberta?.tipo].join());
  useEcraAceso(true);

  const marcar = (lado: Lado, quem: (p: Pelada) => Pelada) => {
    const instante = Date.now();
    if (instante - ultimoGolo.current < ENTRE_GOLOS) return;
    ultimoGolo.current = instante;
    naPelada((atual) => {
      const comGolo = regras.golo(atual, lado, instante);
      return comGolo === atual ? atual : quem(comGolo);
    });
  };
  const jaAnular = () => {
    ultimoAnular.current = Date.now();
    naPelada((atual) => regras.anular(atual, Date.now()));
  };
  const anular = () => {
    if (Date.now() - ultimoAnular.current < ESPERA) return;
    const antes = p.anteriores.at(-1);
    // Voltar ao jogo anterior apaga este, se já começou.
    if (antes && antes.feitos.length < p.feitos.length && jogo.fase !== 'pronto') return setAberta({ tipo: 'voltar-atras' });
    jaAnular();
  };
  const apitar = () => naPelada((atual) => regras.apitar(atual, Date.now()));
  const fechar = () => setAberta(null);

  if (!visivel) return null;
  const podeMarcar = jogo.fase === 'a-jogar' || ouro;
  const marcaram = [...jogo.golos, ...(p.ouro ? [p.ouro] : [])];
  return (
    <main className="jogar" onClickCapture={(e) => { prepararSom(); esperar(e); }}>
      <header>
        <div className="relogio">{relogio(p, agora)}</div>
        <div className="resultado" aria-live="polite" aria-label={`${nomeDa(jogo.a)} ${golos.a}, ${nomeDa(jogo.b)} ${golos.b}`}>
          {LADOS.map((lado) => (
            <div key={lado} style={corDa(jogo[lado])}><span className="faixa">{nomeDa(jogo[lado])}</span><b>{golos[lado]}</b></div>
          ))}
        </div>
        <p className="estado" aria-live="polite">
          {ouro ? 'Golo de ouro: quem marcar fica em campo'
            : pausado ? 'Em pausa'
            : p.fila.length > 0 ? `Jogo ${p.feitos.length + 1}, de fora está o ${p.fila.map(nomeDa).join(' e o ')}`
            : p.limites === null ? 'Jogo corrido' : `Jogo ${p.feitos.length + 1}`}
        </p>
      </header>

      <div className="campo" data-parado={!podeMarcar || undefined}>
        {LADOS.map((lado) => (
          <div key={lado} style={corDa(jogo[lado])}>
            {(p.jogadores?.[lado] ?? p.equipas[jogo[lado]]!).map((nome) => {
              const quantos = marcaram.filter((g) => g.marcador === nome).length;
              return (
                <button key={nome} className="colete" disabled={!podeMarcar}
                  aria-label={`Golo de ${nome}${quantos > 0 ? `, já marcou ${quantos}` : ''}`}
                  onClick={() => marcar(lado, (atual) => regras.quemMarcou(atual, nome))}>
                  {nome}{quantos > 0 && <span className="bolas">{quantos > 3 ? `⚽${quantos}` : '⚽'.repeat(quantos)}</span>}
                </button>
              );
            })}
            <button className="outro" disabled={!podeMarcar} onClick={() => setAberta({ tipo: 'outro-golo', lado })}>Outro golo</button>
          </div>
        ))}
        {acabado && <Fim pelada={p} />}
      </div>

      <div className="comandos">
        {jogo.fase === 'pronto' && <>
          {p.feitos.length === 0 && p.fila.length > 0
            && <button className="contorno" onClick={() => naPelada(regras.mudarQuemComeca)}>Mudar quem começa</button>}
          {p.feitos.length > 0 && <button className="contorno" onClick={anular}>Anular</button>}
          <button className="cheio" onClick={apitar}>Apitar</button>
        </>}
        {jogo.fase === 'a-jogar' && <>
          <button className="contorno" disabled={p.anteriores.length === 0} onClick={anular}>Anular</button>
          {aContar
            ? <button className="contorno" onClick={() => naPelada((atual) => regras.pausar(atual, Date.now()))}>Pausa</button>
            : <button className="cheio" onClick={apitar}>Retomar</button>}
        </>}
        {ouro && <button className="contorno" onClick={() => setAberta({ tipo: 'corrigir' })}>Alterar resultado</button>}
        {acabado && <>
          <button className="contorno" onClick={() => setAberta({ tipo: 'corrigir' })}>Alterar resultado</button>
          {p.limites !== null && <button className="cheio" onClick={() => naPelada(regras.proximoJogo)}>Próximo jogo</button>}
        </>}
        <button className="contorno" onClick={() => setAberta({ tipo: 'mais' })}>Mais</button>
      </div>

      {aberta?.tipo === 'outro-golo' && (
        <Folha titulo={`Golo para o ${nomeDa(jogo[aberta.lado])}`} fechar="Não foi golo" aoFechar={fechar}>
          <button className="cheio" onClick={() => { marcar(aberta.lado, (atual) => atual); fechar(); }}>Não se sabe quem marcou</button>
          <button className="cheio" onClick={() => { marcar(aberta.lado, regras.foiAutogolo); fechar(); }}>
            Autogolo do {nomeDa(jogo[outroLado(aberta.lado)])}</button>
        </Folha>
      )}
      {aberta?.tipo === 'mais' && (
        <Folha titulo="Mais" aoFechar={fechar}>
          {(ouro || acabado) && p.anteriores.length > 0 && <button className="contorno" onClick={() => { fechar(); anular(); }}>Anular a última coisa</button>}
          {jogo.fase === 'a-jogar' && p.limites !== null
            && <button className="contorno" onClick={() => { naPelada((atual) => regras.acabarJogo(atual, Date.now())); fechar(); }}>Acabar jogo agora</button>}
          <button className="contorno" onClick={() => setAberta({ tipo: 'trocar' })}>Trocar jogadores</button>
          <button className="cheio" onClick={() => setAberta({ tipo: 'terminar' })}>Terminar pelada</button>
        </Folha>
      )}
      {aberta?.tipo === 'trocar' && (
        <Folha titulo="Trocar jogadores" fechar="Pronto" aoFechar={fechar}>
          <Coletes equipas={p.equipas} aoTrocar={(um, outro) => naPelada((atual) => regras.trocarJogadores(atual, um, outro))} />
        </Folha>
      )}
      {aberta?.tipo === 'corrigir' && (
        <Corrigir pelada={p} aoFechar={fechar} aoGuardar={(novos) => { naPelada((atual) => regras.alterarResultado(atual, novos)); fechar(); }} />
      )}
      {aberta?.tipo === 'voltar-atras' && (
        <Folha titulo="Voltar ao jogo anterior?" aoFechar={fechar} fechar="Ficar neste jogo">
          <p>O jogo {p.feitos.length + 1} já começou e vai perder-se.</p>
          <button className="cheio" onClick={() => { jaAnular(); fechar(); }}>Voltar e perder este jogo</button>
        </Folha>
      )}
      {aberta?.tipo === 'terminar' && (
        <Folha titulo="Terminar a pelada?" aoFechar={fechar} fechar="Continuar a jogar">
          <p>{avisoAoTerminar(p)}</p>
          <button className="cheio" onClick={() => {
            const instante = Date.now();
            mudar((e) => guardarPelada(e, instante));
            aoTerminar(regras.terminarPelada(p, instante).length > 0);
          }}>Terminar pelada</button>
        </Folha>
      )}
    </main>
  );
}

/** Quem ganhou, quem sai e quem entra, por cima do campo. */
function Fim({ pelada: p }: { pelada: Pelada }) {
  const { a, b } = resultado(p.jogo);
  const ganhou = a === b ? null : a > b ? p.jogo.a : p.jogo.b;
  const sai = regras.quemSaiDoJogo(p);
  const entra = p.fila[0];
  return (
    <div className="fim" role="status">
      <strong style={ganhou === null ? undefined : corDa(ganhou)} data-equipa={ganhou !== null || undefined}>
        {ganhou === null ? 'Empate' : `Ganhou o ${nomeDa(ganhou)}`}</strong>
      {typeof sai === 'number' && entra !== undefined && <>
        <p style={corDa(sai)}><span className="faixa">Sai o {nomeDa(sai)}</span></p>
        <p style={corDa(entra)}><span className="faixa">Entra o {nomeDa(entra)}</span></p>
      </>}
    </div>
  );
}

/** Juntar ou tirar golos de um jogo que já acabou. Só muda quando se guarda. */
function Corrigir({ pelada: p, aoGuardar, aoFechar }: {
  pelada: Pelada; aoGuardar: (golos: readonly Golo[]) => void; aoFechar: () => void;
}) {
  const [golos, setGolos] = useState(p.jogo.golos);
  const [aJuntar, setAJuntar] = useState<Lado | null>(null);
  const { a, b } = resultado({ golos });
  const equipa = (lado: Lado) => nomeDa(p.jogo[lado]);
  const jogadores = (lado: Lado) => p.jogadores?.[lado] ?? p.equipas[p.jogo[lado]]!;
  const juntar = (golo: Golo) => { setGolos([...golos, golo]); setAJuntar(null); };

  if (aJuntar !== null) {
    return (
      <Folha key="marcador" titulo={`Quem marcou pelo ${equipa(aJuntar)}?`} aoFechar={() => setAJuntar(null)}>
        <div className="grelha" style={corDa(p.jogo[aJuntar])}>
          {jogadores(aJuntar).map((nome) => (
            <button key={nome} className="colete" onClick={() => juntar({ ...novoGolo(aJuntar), marcador: nome })}>{nome}</button>
          ))}
        </div>
        <button className="contorno" onClick={() => juntar(novoGolo(aJuntar))}>Não se sabe</button>
        <button className="contorno" onClick={() => juntar({ ...novoGolo(aJuntar), autogolo: true })}>Autogolo do {equipa(outroLado(aJuntar))}</button>
      </Folha>
    );
  }
  return (
    <Folha key="golos" titulo={`${equipa('a')} ${a}-${b} ${equipa('b')}`} fechar="Não alterar" aoFechar={aoFechar}>
      {golos.length === 0 && <p>Sem golos.</p>}
      <ul className="nomes">
        {golos.map((golo, i) => (
          <li key={i}><span><i className="cor" style={corDa(p.jogo[golo.lado])} />{golo.marcador ?? (golo.autogolo ? 'Autogolo' : 'Não se sabe')}</span>
            <button aria-label={`Tirar golo ${i + 1}, do ${equipa(golo.lado)}`} onClick={() => setGolos(golos.filter((_, j) => j !== i))}>Tirar</button></li>
        ))}
      </ul>
      <div className="lado-a-lado">
        {LADOS.map((lado) => (
          <button key={lado} className="colete" style={corDa(p.jogo[lado])} onClick={() => setAJuntar(lado)}>Mais um do {equipa(lado)}</button>
        ))}
      </div>
      <button className="cheio" onClick={() => aoGuardar(golos)}>Guardar resultado</button>
    </Folha>
  );
}

function avisoAoTerminar(p: Pelada): string {
  const { a, b } = resultado(p.jogo);
  if (p.limites === null) {
    return p.jogo.fase === 'pronto' ? 'O jogo ainda não começou, por isso não fica nada guardado.'
      : `Fica ${nomeDa(p.jogo.a)} ${a}, ${nomeDa(p.jogo.b)} ${b}.`;
  }
  const contam = regras.jogosFeitos(p).length;
  const aMeio = p.jogo.fase === 'a-jogar' || regras.quemSaiDoJogo(p) === 'golo-de-ouro' ? ' O jogo a meio não conta.' : '';
  if (contam === 0) return `Ainda não acabou nenhum jogo, por isso não fica nada guardado.${aMeio}`;
  return `${contam === 1 ? 'Conta 1 jogo' : `Contam ${contam} jogos`}.${aMeio}`;
}

/** Com limite conta para trás; no corrido, para a frente. */
function relogio(p: Pelada, agora: number): string {
  const jogado = tempoJogado(p.jogo, agora);
  const segundos = p.limites === null ? Math.floor(jogado / 1000) : Math.max(0, Math.ceil((p.limites.minutos * 60_000 - jogado) / 1000));
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;
}

/** As horas, a andar enquanto `ligado`. */
function useAgora(ligado: boolean): number {
  const [agora, setAgora] = useState(Date.now);
  useEffect(() => {
    if (!ligado) return;
    const ver = () => setAgora(Date.now());
    ver();
    const intervalo = setInterval(ver, 250);
    document.addEventListener('visibilitychange', ver);
    return () => { clearInterval(intervalo); document.removeEventListener('visibilitychange', ver); };
  }, [ligado]);
  return Math.max(agora, 0);
}
