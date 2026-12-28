import { useEffect } from 'react';

let audio: AudioContext | null = null;

/** Os browsers só deixam tocar som depois de um toque no ecrã. Chama-se a cada toque, porque uma chamada
 * ou o ecrã bloqueado podem tê-lo suspendido. */
export function prepararSom() {
  try {
    audio ??= new AudioContext();
    if (audio.state !== 'running') void audio.resume();
  } catch {
    // Sem som, o jogo continua na mesma.
  }
}

/** Três apitos e vibração, no fim do jogo. */
export function apito() {
  // Suspenso, os apitos ficavam à espera e tocavam mais tarde, fora de tempo.
  if (audio?.state === 'running') {
    for (let i = 0; i < 3; i++) {
      const som = audio.createOscillator();
      const volume = audio.createGain();
      const inicio = audio.currentTime + i * 0.35;
      som.type = 'square';
      som.frequency.value = 880;
      volume.gain.value = 0.25;
      som.connect(volume).connect(audio.destination);
      som.start(inicio);
      som.stop(inicio + 0.25);
    }
  }
  navigator.vibrate?.([300, 120, 300, 120, 300]);
}

/** Mantém o ecrã aceso enquanto `ligado`. O browser larga-o quando se sai da app, por isso volta a pedir. */
export function useEcraAceso(ligado: boolean) {
  useEffect(() => {
    if (!ligado || !('wakeLock' in navigator)) return;
    let cancelado = false;
    let pedido: WakeLockSentinel | null = null;
    const pedir = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const novo = await navigator.wakeLock.request('screen');
        if (cancelado) void novo.release();
        else pedido = novo;
      } catch {
        // Por exemplo, com pouca bateria. O jogo continua na mesma.
      }
    };
    void pedir();
    document.addEventListener('visibilitychange', pedir);
    return () => {
      cancelado = true;
      document.removeEventListener('visibilitychange', pedir);
      void pedido?.release();
    };
  }, [ligado]);
}
