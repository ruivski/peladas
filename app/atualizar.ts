import { haPelada } from './guardar.ts';

/**
 * Deixa a app a funcionar sem rede e atualiza-a sozinha. A versão nova só entra quando a app vai para segundo plano
 * ou acaba de abrir. A página nunca se recarrega com uma pelada a decorrer ou alguma coisa por guardar.
 */
export async function instalarSemRede() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const pode = () => !haPelada() && !temAlgoPorGuardar();
  let aTrocar = false;
  let porRecarregar = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!aTrocar) return;
    // O browser pode demorar a trocar, e entretanto já ter começado uma pelada. Nesse caso, fica para depois.
    if (pode()) location.reload();
    else porRecarregar = true;
  });
  try {
    const registo = await navigator.serviceWorker.register('./sw.js');
    const trocar = () => {
      if (!pode()) return;
      if (porRecarregar) return location.reload();
      if (registo.waiting === null) return;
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
