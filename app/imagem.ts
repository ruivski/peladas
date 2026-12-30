import type { Resumo } from '../src/resumo.ts';
import { EQUIPAS, nomeDa } from './cores.ts';

const LARGURA = 1080;
/** Quadrada, no mínimo. Cresce com os nomes e os marcadores. */
const ALTURA_MINIMA = 1080;
const MARGEM = 72;
const UTIL = LARGURA - 2 * MARGEM;

type Opcoes = { peso?: number; cor?: string; alinhar?: CanvasTextAlign; largura?: number };

/** Desenha o resumo de uma pelada numa imagem PNG, para partilhar no grupo. */
export async function desenharResumo(resumo: Resumo, titulo: string, exemplo: boolean): Promise<Blob> {
  // Só se sabe a altura depois de partir os nomes em linhas: a primeira volta mede e a segunda desenha.
  const tela = document.createElement('canvas');
  tela.width = LARGURA;
  const altura = Math.max(ALTURA_MINIMA, desenhar(tela, resumo, titulo, exemplo));
  tela.height = altura;
  desenhar(tela, resumo, titulo, exemplo);
  return new Promise((sim, nao) => tela.toBlob((imagem) => (imagem === null ? nao(new Error('Sem imagem')) : sim(imagem)), 'image/png'));
}

/** Devolve a altura de que precisa. */
function desenhar(tela: HTMLCanvasElement, { ganhou, placar, linhas, marcadores }: Resumo, titulo: string, exemplo: boolean): number {
  const c = tela.getContext('2d');
  if (c === null) throw new Error('Sem canvas');
  const estilo = getComputedStyle(document.documentElement);
  const corDe = (variavel: string) => estilo.getPropertyValue(variavel).trim();
  const corDaEquipa = (equipa: number) => corDe(EQUIPAS[equipa]!.cor.slice('var('.length, -1));
  const branco = corDe('--linha');
  const escuro = corDe('--texto');

  const letra = (tamanho: number, peso = 400) => { c.font = `${peso} ${tamanho}px system-ui, sans-serif`; };
  /** Um nome comprido demais para a `largura` fica mais apertado, nunca sai da imagem. */
  const escrever = (texto: string, x: number, y: number, tamanho: number, { peso, cor = branco, alinhar = 'left', largura }: Opcoes = {}) => {
    letra(tamanho, peso);
    c.fillStyle = cor;
    c.textAlign = alinhar;
    c.fillText(texto, x, y, largura);
  };
  const caixa = (x: number, y: number, largura: number, altura: number, raio: number, cor: string) => {
    c.fillStyle = cor;
    c.beginPath();
    c.roundRect(x, y, largura, altura, raio);
    c.fill();
  };

  c.fillStyle = corDe('--campo');
  c.fillRect(0, 0, LARGURA, tela.height);
  let y = 122;
  escrever(titulo, MARGEM, y, 50, { peso: 600, largura: UTIL });
  y += 48;

  // Quem ganhou, na cor do colete.
  const dentro = UTIL - 96;
  letra(42);
  const nomes = ganhou === null ? ['Ninguém leva a vitória'] : emLinhas(ganhou.plantel, (texto) => c.measureText(texto).width <= dentro);
  const altura = 176 + nomes.length * 56;
  const tinta = ganhou === null ? branco : escuro;
  caixa(MARGEM, y, UTIL, altura, 28, ganhou === null ? corDe('--campo-fundo') : corDaEquipa(ganhou.equipa));
  escrever(ganhou === null ? 'Acabou empatada' : `Ganhou o ${nomeDa(ganhou.equipa)}`, MARGEM + 48, y + 112, 84, { peso: 700, cor: tinta, largura: dentro });
  nomes.forEach((linha, i) => escrever(linha, MARGEM + 48, y + 184 + i * 56, 42, { cor: tinta, largura: dentro }));
  y += altura + 56;

  if (placar !== null) {
    const lado = 290;
    const equipa = (x: number, qual: number) => {
      caixa(x, y + 22, lado, 88, 16, corDaEquipa(qual));
      escrever(nomeDa(qual), x + lado / 2, y + 83, 48, { peso: 600, cor: escuro, alinhar: 'center' });
    };
    equipa(MARGEM, placar.a);
    equipa(LARGURA - MARGEM - lado, placar.b);
    escrever(`${placar.golosA}-${placar.golosB}`, LARGURA / 2, y + 112, 130, { peso: 700, alinhar: 'center', largura: UTIL - 2 * lado - 32 });
    y += 132;
  } else {
    const colunas = [640, 810, LARGURA - MARGEM] as const;
    ['Pontos', 'Jogos', 'Golos'].forEach((nome, i) => escrever(nome, colunas[i]!, y + 24, 34, { alinhar: 'right' }));
    y += 44;
    for (const l of linhas) {
      caixa(MARGEM, y + 10, 290, 66, 14, corDaEquipa(l.equipa));
      escrever(nomeDa(l.equipa), MARGEM + 24, y + 57, 42, { peso: 600, cor: escuro });
      escrever(String(l.pontos), colunas[0], y + 58, 46, { peso: 700, alinhar: 'right' });
      escrever(String(l.jogos), colunas[1], y + 58, 46, { alinhar: 'right' });
      escrever(`${l.marcados}-${l.sofridos}`, colunas[2], y + 58, 46, { alinhar: 'right' });
      y += 86;
    }
  }
  y += 88;

  escrever('Marcadores', MARGEM, y, 46, { peso: 600 });
  y += 22;
  if (marcadores.length === 0) {
    escrever('Sem golos registados', MARGEM, y + 50, 42);
    y += 68;
  }
  const porColuna = Math.ceil(marcadores.length / 2);
  const largura = (UTIL - 72) / 2;
  marcadores.forEach(({ nome, golos }, i) => {
    const x = MARGEM + (i < porColuna ? 0 : largura + 72);
    const linha = y + 50 + (i % porColuna) * 64;
    escrever(nome, x, linha, 42, { largura: largura - 80 });
    escrever(String(golos), x + largura, linha, 42, { peso: 700, alinhar: 'right' });
  });
  y += porColuna * 64;
  if (exemplo) escrever('Exemplo com jogadores inventados', MARGEM, Math.max(tela.height - 40, y + 50), 30);
  return y + (exemplo ? 100 : MARGEM);
}

/** Junta os nomes com vírgulas, em tantas linhas quantas forem precisas. Nunca parte um nome. */
function emLinhas(nomes: readonly string[], cabe: (texto: string) => boolean): string[] {
  const linhas: string[] = [];
  nomes.forEach((nome, i) => {
    const parte = i < nomes.length - 1 ? `${nome},` : nome;
    const ultima = linhas.at(-1);
    if (ultima !== undefined && cabe(`${ultima} ${parte}`)) linhas[linhas.length - 1] = `${ultima} ${parte}`;
    else linhas.push(parte);
  });
  return linhas;
}
