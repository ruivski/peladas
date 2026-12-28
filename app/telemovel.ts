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

/** Dois apitos curtos e um longo, como o árbitro no fim do jogo: [quando começa, quanto dura], em segundos. */
const FIM_DO_JOGO = [[0, 0.35], [0.5, 0.35], [1, 1.5]] as const;

/** Apito e vibração, no fim do jogo. */
export function apito() {
  // Suspenso, os apitos ficavam à espera e tocavam mais tarde, fora de tempo.
  if (audio?.state === 'running') tocarFimDoJogo(audio);
  navigator.vibrate?.(FIM_DO_JOGO.flatMap(([inicio, duracao], i) => {
    const seguinte = FIM_DO_JOGO[i + 1]?.[0];
    return seguinte === undefined ? [duracao * 1000] : [duracao * 1000, (seguinte - inicio - duracao) * 1000];
  }).map(Math.round));
}

export function tocarFimDoJogo(contexto: BaseAudioContext) {
  for (const [inicio, duracao] of FIM_DO_JOGO) soprar(contexto, contexto.currentTime + inicio, duracao);
}

/** Um apito de árbitro: três notas agudas muito próximas, que chocam entre si, a tremer depressa e com um pouco de sopro. */
function soprar(contexto: BaseAudioContext, inicio: number, duracao: number) {
  const fim = inicio + duracao;
  const volume = contexto.createGain();
  volume.gain.setValueAtTime(0, inicio);
  volume.gain.linearRampToValueAtTime(1, inicio + 0.02);
  volume.gain.setValueAtTime(1, fim - 0.06);
  volume.gain.linearRampToValueAtTime(0, fim);
  volume.connect(contexto.destination);

  // A bolinha a rodar lá dentro.
  const tremor = contexto.createOscillator();
  const quanto = contexto.createGain();
  tremor.frequency.value = 38;
  quanto.gain.value = 90;
  tremor.connect(quanto);

  const notas = [2850, 3050, 3270].map((frequencia) => {
    const nota = contexto.createOscillator();
    const parte = contexto.createGain();
    nota.type = 'triangle';
    nota.frequency.value = frequencia;
    parte.gain.value = 0.28;
    quanto.connect(nota.frequency);
    nota.connect(parte).connect(volume);
    return nota;
  });

  const sopro = contexto.createBufferSource();
  const ruido = contexto.createBuffer(1, Math.ceil(duracao * contexto.sampleRate), contexto.sampleRate);
  const amostras = ruido.getChannelData(0);
  for (let i = 0; i < amostras.length; i++) amostras[i] = Math.random() * 2 - 1;
  sopro.buffer = ruido;
  const filtro = contexto.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.frequency.value = 3100;
  const poucoSopro = contexto.createGain();
  poucoSopro.gain.value = 0.15;
  sopro.connect(filtro).connect(poucoSopro).connect(volume);

  for (const fonte of [tremor, sopro, ...notas]) {
    fonte.start(inicio);
    fonte.stop(fim);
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
