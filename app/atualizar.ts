import { haPelada } from './guardar.ts';

/**
 * Deixa a app a funcionar sem rede e atualiza-a sozinha. A versão nova só entra quando a app vai para segundo plano
 * ou acaba de abrir, e nunca com uma pelada a decorrer ou alguma coisa por guardar.
 */
export async function instalarSemRede() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  let aTrocar = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (aTrocar) location.reload(); });
  try {
    const registo = await navigator.serviceWorker.register('./sw.js');
    const trocar = () => {
      if (registo.waiting === null || haPelada() || temAlgoPorGuardar()) return;
      aTrocar = true;
      registo.waiting.postMessage('entrar');
    };
    trocar();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') trocar();
      else registo.update().catch(() => {}); // Sem rede, fica para a próxima.
    });
  } catch {
    // Sem isto a app funciona na mesma, mas só com rede.
  }
}

function temAlgoPorGuardar(): boolean {
  return document.querySelector('dialog[open]') !== null
    || [...document.querySelectorAll('textarea')].some((campo) => campo.value.trim() !== '');
}
