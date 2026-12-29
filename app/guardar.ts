import { ESTADO_INICIAL, type Estado } from '../src/estado.ts';
import { estadoDeExemplo } from '../src/exemplo.ts';

/** Aberta em `?demo`: mostra jogadores inventados, só em memória. Nunca lê nem escreve o que está guardado no telemóvel. */
export const EXEMPLO = new URLSearchParams(location.search).has('demo');

const CHAVE = 'pelada';
/** Muda quando o formato do que se guarda deixar de ser compatível. */
const VERSAO = 1;

/** O que esta janela leu ou escreveu por último. Se lá estiver outra coisa, foi outra janela que mexeu. */
let ultimo: string | null = null;
/** Fica `false` se houver dados que não se percebem e nem uma cópia deles se conseguiu fazer. */
let podeEscrever = true;

export function ler(): Estado {
  if (EXEMPLO) return estadoDeExemplo(Date.now());
  let texto: string | null;
  try {
    texto = localStorage.getItem(CHAVE);
  } catch {
    return ESTADO_INICIAL; // Armazenamento bloqueado: `guardar` vai avisar.
  }
  ultimo = texto;
  if (texto === null) return ESTADO_INICIAL;
  try {
    const { versao, estado } = JSON.parse(texto);
    if (versao === VERSAO) {
      // O que não existia quando isto foi guardado fica com o valor inicial.
      return { ...ESTADO_INICIAL, ...estado, pelada: estado.pelada && { sairam: [], ...estado.pelada } };
    }
  } catch {
    // Trata-se abaixo, como uma versão desconhecida.
  }
  // Não se percebe o que lá está: faz-se uma cópia, para não perder o histórico ao guardar por cima.
  try {
    localStorage.setItem(`${CHAVE}-ilegivel`, texto);
  } catch {
    podeEscrever = false;
  }
  return ESTADO_INICIAL;
}

/** Devolve `false` se não se conseguiu guardar. */
export function guardar(estado: Estado): boolean {
  if (EXEMPLO) return true;
  if (!podeEscrever) return false;
  const texto = JSON.stringify({ versao: VERSAO, estado });
  try {
    localStorage.setItem(CHAVE, texto);
    ultimo = texto;
    return true;
  } catch {
    return false;
  }
}

/** Há uma pelada a decorrer, nesta janela ou noutra. Na dúvida, diz que sim. No exemplo também, para não recomeçar a meio. */
export function haPelada(): boolean {
  if (EXEMPLO) return true;
  try {
    const texto = localStorage.getItem(CHAVE);
    return texto !== null && JSON.parse(texto).estado.pelada !== null;
  } catch {
    return true;
  }
}

/** O estado que outra janela da app guardou, ou `null` se nenhuma mexeu. */
export function mudouNoutraJanela(): Estado | null {
  if (EXEMPLO) return null;
  try {
    const texto = localStorage.getItem(CHAVE);
    return texto === null || texto === ultimo ? null : ler();
  } catch {
    return null;
  }
}
