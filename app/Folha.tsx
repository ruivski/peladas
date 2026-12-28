import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { ESPERA_NA_FOLHA, ignorarToquesAoFechar, useEspera } from './toques.ts';

/**
 * Folha que sobe do fundo do ecrã, ao alcance do polegar. Fecha no botão, ao tocar fora, com Esc ou com o "voltar" do sistema.
 * `presa` impede que feche ao tocar fora, para não se perder por engano o que ainda não se guardou.
 */
export function Folha({ titulo, aoFechar, fechar = 'Voltar', presa = false, children }: {
  titulo: string; aoFechar: () => void; fechar?: string; presa?: boolean; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const esperar = useEspera(titulo, ESPERA_NA_FOLHA);
  useEffect(() => {
    const folha = ref.current!;
    folha.showModal();
    // Senão, o browser escolhe o primeiro botão ou campo: ficava com um contorno, ou abria logo a lista.
    folha.focus();
    return () => { folha.close(); ignorarToquesAoFechar(); };
  }, []);
  const tocar = (e: MouseEvent) => {
    if (presa || e.target !== ref.current) return;
    // As margens da folha também são a folha: só conta fora dela.
    const { left, right, top, bottom } = ref.current.getBoundingClientRect();
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) aoFechar();
  };
  return (
    <dialog ref={ref} className="folha" tabIndex={-1} aria-label={titulo} onClickCapture={esperar} onClick={tocar}
      onCancel={(e) => {
        // Desistir de escolher um ficheiro também lança um "cancel", mas a folha é para ficar aberta.
        if (e.target !== ref.current) return;
        e.preventDefault();
        aoFechar();
      }}>
      <h2>{titulo}</h2>
      {children}
      <button className="contorno" onClick={aoFechar}>{fechar}</button>
    </dialog>
  );
}
