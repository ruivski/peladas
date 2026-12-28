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

/** Em segundos. */
const DURACAO_DA_BUZINA = 2;

/** Buzina e vibração, no fim do jogo. */
export function buzina() {
  // Suspenso, o som ficava à espera e tocava mais tarde, fora de tempo.
  if (audio?.state === 'running') tocarBuzina(audio);
  navigator.vibrate?.(DURACAO_DA_BUZINA * 1000);
}

/**
 * A buzina do marcador de um pavilhão: duas notas graves quase iguais, que batem uma na outra, e uma terceira por cima.
 * São ondas em dente de serra, cheias de harmónicos, porque o altifalante de um telemóvel quase não toca os graves.
 */
export function tocarBuzina(contexto: BaseAudioContext) {
  const inicio = contexto.currentTime;
  const fim = inicio + DURACAO_DA_BUZINA;
  const volume = contexto.createGain();
  volume.gain.setValueAtTime(0, inicio);
  volume.gain.linearRampToValueAtTime(1, inicio + 0.03);
  volume.gain.setValueAtTime(1, fim - 0.12);
  volume.gain.linearRampToValueAtTime(0, fim);

  // Reforça a zona que o altifalante toca melhor.
  const medios = contexto.createBiquadFilter();
  medios.type = 'peaking';
  medios.frequency.value = 1200;
  medios.Q.value = 0.7;
  medios.gain.value = 9;
  medios.connect(volume).connect(contexto.destination);

  for (const frequencia of [240, 243, 361]) {
    const nota = contexto.createOscillator();
    const parte = contexto.createGain();
    nota.type = 'sawtooth';
    nota.frequency.value = frequencia;
    parte.gain.value = 0.13;
    nota.connect(parte).connect(medios);
    nota.start(inicio);
    nota.stop(fim);
  }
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
