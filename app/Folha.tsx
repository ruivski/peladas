import { useEffect, useLayoutEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { ESPERA_NA_FOLHA, ignorarToqueDuplo, useEspera } from './toques.ts';

/**
 * Folha que sobe do fundo do ecrã, ao alcance do polegar. Fecha no botão, ao tocar fora, com Esc ou com o "voltar" do sistema.
 * Quando o `passo` muda, a folha é a mesma com outro conteúdo: não volta a subir nem encolhe.
 * `presa` impede que feche ao tocar fora, para não se perder por engano o que ainda não se guardou.
 */
export function Folha({ titulo, aoFechar, fechar = 'Voltar', presa = false, passo, children }: {
  titulo: string; passo?: string; aoFechar: () => void; fechar?: string; presa?: boolean; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const esperar = useEspera(titulo, ESPERA_NA_FOLHA);
  useEffect(() => {
    const folha = ref.current!;
    folha.showModal();
    // Senão, o browser escolhe o primeiro botão ou campo: ficava com um contorno, ou abria logo a lista.
    folha.focus();
    return () => { folha.close(); ignorarToqueDuplo(); };
  }, []);
  const altura = useRef(0);
  useLayoutEffect(() => {
    const folha = ref.current!;
    folha.style.minHeight = `${altura.current}px`;
    folha.scrollTo(0, 0);
    // O botão em que se tocou já não existe.
    if (folha.open) folha.focus({ preventScroll: true });
  }, [passo]);
  const tocar = (e: MouseEvent) => {
    if (presa || e.target !== ref.current) return;
    // As margens da folha também são a folha: só conta fora dela.
    const { left, right, top, bottom } = ref.current.getBoundingClientRect();
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) aoFechar();
  };
  return (
    <dialog ref={ref} className="folha" tabIndex={-1} aria-label={titulo} onClickCapture={(e) => { altura.current = ref.current!.offsetHeight; esperar(e); }} onClick={tocar}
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
