import { useLayoutEffect, useRef, type MouseEvent } from 'react';

/** Quanto tempo se ignoram os toques depois de os botões mudarem. */
export const ESPERA = 600;

/**
 * Ignora os toques logo a seguir a `ecra` mudar. Quando os botões trocam de sítio, o segundo toque de um toque duplo,
 * ou um que já ia a caminho, acertava num botão diferente. Põe-se no `onClickCapture` de quem tem os botões lá dentro.
 */
export function useEspera(ecra: string): (e: MouseEvent) => void {
  const mudou = useRef(-Infinity);
  useLayoutEffect(() => { mudou.current = performance.now(); }, [ecra]);
  return (e) => {
    if (performance.now() - mudou.current < ESPERA) { e.stopPropagation(); e.preventDefault(); }
  };
}
