import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** Escreve o sw.js com a lista dos ficheiros desta versão. Muda sempre que algum deles mudar. */
function semRede(): Plugin {
  return {
    name: 'sem-rede',
    apply: 'build',
    generateBundle(_, pacote) {
      const modelo = readFileSync('app/sw.js', 'utf8');
      const publicos = readdirSync('public');
      const gerados = Object.values(pacote);
      const versao = createHash('sha256').update(modelo);
      for (const f of gerados) versao.update(f.fileName).update(f.type === 'chunk' ? f.code : f.source);
      for (const nome of publicos) versao.update(nome).update(readFileSync(`public/${nome}`));
      const ficheiros = ['./', ...gerados.map((f) => f.fileName).filter((nome) => nome !== 'index.html'), ...publicos];
      this.emitFile({
        type: 'asset', fileName: 'sw.js',
        source: modelo.replace('__VERSAO__', versao.digest('hex').slice(0, 12)).replace('__FICHEIROS__', JSON.stringify(ficheiros)),
      });
    },
  };
}

// Caminhos relativos: a app funciona em ruivski.github.io/peladas ou em qualquer outro endereço.
export default defineConfig({ base: './', plugins: [semRede()] });
