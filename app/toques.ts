import { useLayoutEffect, useRef, type MouseEvent } from 'react';

/** Quanto tempo se ignoram os toques depois de os botões mudarem. */
export const ESPERA = 600;
/** Nas folhas chega apanhar o toque duplo: quem as abre é o próprio, e a seguir quer logo escolher. */
export const ESPERA_NA_FOLHA = 350;

/**
 * Ignora os toques logo a seguir a `ecra` mudar. Quando os botões trocam de sítio, o segundo toque de um toque duplo,
 * ou um que já ia a caminho, acertava num botão diferente. Põe-se no `onClickCapture` de quem tem os botões lá dentro.
 */
export function useEspera(ecra: string, espera = ESPERA): (e: MouseEvent) => void {
  const mudou = useRef(-Infinity);
  useLayoutEffect(() => { mudou.current = performance.now(); }, [ecra]);
  return (e) => {
    if (performance.now() - mudou.current < espera) { e.stopPropagation(); e.preventDefault(); }
  };
}

/** Quando uma folha fecha ou o ecrã muda, o segundo toque de um toque duplo acertava no que aparece nesse sítio, por exemplo no menu. */
export function ignorarToqueDuplo() {
  const ignorar = (e: Event) => { e.stopPropagation(); e.preventDefault(); };
  document.addEventListener('click', ignorar, true);
  setTimeout(() => document.removeEventListener('click', ignorar, true), ESPERA_NA_FOLHA);
}
