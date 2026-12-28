import { useEffect, useRef, type ReactNode } from 'react';
import { useEspera } from './toques.ts';

/** Folha que sobe do fundo do ecrã, ao alcance do polegar. Fecha no botão, com Esc ou com o "voltar" do sistema. */
export function Folha({ titulo, aoFechar, fechar = 'Voltar', children }: {
  titulo: string; aoFechar: () => void; fechar?: string; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const esperar = useEspera(titulo);
  useEffect(() => {
    const folha = ref.current!;
    folha.showModal();
    return () => folha.close();
  }, []);
  return (
    <dialog ref={ref} className="folha" aria-label={titulo} onClickCapture={esperar}
      onCancel={(e) => { e.preventDefault(); aoFechar(); }}>
      <h2>{titulo}</h2>
      {children}
      <button className="contorno" onClick={aoFechar}>{fechar}</button>
    </dialog>
  );
}
