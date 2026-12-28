import { useState, type FormEvent } from 'react';
import { presentes, separarPessoa } from '../src/alcunhas.ts';
import { estiveramJuntos, mesmaPessoa, type Estado } from '../src/estado.ts';
import { chave } from '../src/nomes.ts';
import type { Mudar } from './App.tsx';
import { Folha } from './Folha.tsx';

/** "Tiago" é o "Tiago S.": passam a contar como um só. Dá sempre para separar outra vez. */
export function JuntarNomes({ estado, nomes, mudar, aoFechar }: {
  estado: Estado; nomes: readonly string[]; mudar: Mudar; aoFechar: () => void;
}) {
  const [nome, setNome] = useState('');
  const [certo, setCerto] = useState('');
  const [aviso, setAviso] = useState('');
  const porOrdem = [...nomes].sort((x, y) => x.localeCompare(y, 'pt'));
  const escritos = estado.historico.flatMap(presentes);
  // Guarda-se só a chave do nome; aqui mostra-se como foi escrito.
  const juntos = Object.entries(estado.alcunhas).map(([de, para]) => [de, para, escritos.find((n) => chave(n) === de) ?? de] as const);

  const juntar = (e: FormEvent) => {
    e.preventDefault();
    if (nome === '' || certo === '') return setAviso('Escolhe os dois nomes.');
    if (nome === certo) return setAviso('Escolhe dois nomes diferentes.');
    if (estiveramJuntos(estado, nome, certo)) return setAviso(`${nome} e ${certo} já estiveram na mesma pelada, por isso são pessoas diferentes.`);
    mudar((atual) => mesmaPessoa(atual, nome, certo));
    setAviso(`"${nome}" e "${certo}" já contam como um só.`);
    setNome('');
    setCerto('');
  };
  const escolha = (titulo: string, valor: string, mudarValor: (v: string) => void) => (
    <label>{titulo}
      <select value={valor} onChange={(e) => { mudarValor(e.target.value); setAviso(''); }}>
        <option value="">Escolher</option>
        {porOrdem.map((n) => <option key={n}>{n}</option>)}
      </select>
    </label>
  );
  return (
    <Folha titulo="Nomes da mesma pessoa" fechar="Pronto" aoFechar={aoFechar}>
      <form className="juntar" onSubmit={juntar}>
        {escolha('Este nome', nome, setNome)}
        {escolha('é a mesma pessoa que', certo, setCerto)}
        <button className="cheio">Juntar</button>
        <p className="aviso" aria-live="polite">{aviso}</p>
      </form>
      {juntos.length > 0 && (
        <ul className="nomes">
          {juntos.map(([de, para, escrito]) => (
            <li key={de}><span>"{escrito}" conta como {para}</span>
              <button aria-label={`Separar ${escrito} de ${para}`} onClick={() => mudar((atual) => ({ ...atual, alcunhas: separarPessoa(atual.alcunhas, de) }))}>Separar</button></li>
          ))}
        </ul>
      )}
    </Folha>
  );
}
