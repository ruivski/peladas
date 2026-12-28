import { useState } from 'react';
import { conhecidos, mudarInicial, niveisDe, usarRespostas, type Estado } from '../src/estado.ts';
import { lerRespostas } from '../src/respostas.ts';
import type { Mudar } from './App.tsx';
import { Folha } from './Folha.tsx';

const escrever = (nivel: number) => nivel.toLocaleString('pt-PT', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/**
 * Os níveis, só para quem organiza. Abre-se antes da pelada e não durante, porque aí o telemóvel anda de mão em mão.
 * Vão por ordem alfabética, para não parecerem um ranking.
 */
export function Niveis({ estado, mudar, aoFechar }: { estado: Estado; mudar: Mudar; aoFechar: () => void }) {
  const [aviso, setAviso] = useState('');
  const { inicial, atual } = niveisDe(estado);

  const ler = async (ficheiro: File) => {
    // A mensagem aparece no topo, e o botão pode estar no fundo.
    document.querySelector('dialog[open]')?.scrollTo(0, 0);
    const respostas = lerRespostas(await ficheiro.text());
    if (respostas === null) return setAviso('Não encontrei notas de 1 a 5 nesse ficheiro. Tem de ser o .csv das respostas, já fora do .zip.');
    mudar((e) => usarRespostas(e, respostas.jogadores));
    setAviso(`Li ${respostas.pessoas} ${respostas.pessoas === 1 ? 'resposta' : 'respostas'} sobre ${respostas.jogadores.length} jogadores.`);
  };

  // Lê-se uma vez. Depois fica só uma ligação no fundo, para o caso de chegarem mais respostas.
  const jaTem = Object.keys(estado.iniciais).length > 0;
  const botao = (
    <label className={jaTem ? 'botao discreto' : 'botao contorno'}>Ler respostas do formulário
      <input type="file" onChange={(e) => {
        const ficheiro = e.target.files?.[0];
        e.target.value = '';
        if (ficheiro) void ler(ficheiro);
      }} />
    </label>
  );

  return (
    <Folha titulo="Níveis, só para ti" fechar="Pronto" aoFechar={aoFechar}>
      <p className="ajuda">É com isto que a app equilibra as equipas. Escolhes o nível em que cada um começa, de 1 a 10, e os resultados fazem o resto. Não aparece no que se copia nem na cópia de segurança.</p>
      {!jaTem && botao}
      <p className="aviso" aria-live="polite">{aviso}</p>
      <ul className="nomes niveis">
        {conhecidos(estado).map((nome) => {
          const comecou = inicial(nome);
          const agora = escrever(atual(nome));
          return (
            <li key={nome}>
              <span>{nome}{agora !== escrever(comecou) && <small>agora {agora}</small>}</span>
              <div className="contador" role="group" aria-label={`Nível inicial de ${nome}`}>
                <button aria-label={`Baixar ${nome}`} disabled={comecou <= 1} onClick={() => mudar((e) => mudarInicial(e, nome, comecou - 0.5))}>−</button>
                <span aria-live="polite">{escrever(comecou)}</span>
                <button aria-label={`Subir ${nome}`} disabled={comecou >= 10} onClick={() => mudar((e) => mudarInicial(e, nome, comecou + 0.5))}>+</button>
              </div>
            </li>
          );
        })}
      </ul>
      {jaTem && botao}
    </Folha>
  );
}
