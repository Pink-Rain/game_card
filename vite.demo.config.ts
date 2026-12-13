// Construction « démo », pour GitHub Pages (copie de travail Pink-Rain/game_card) : la même page que le jeu, plus le
// serveur du jeu qui tourne dans le navigateur (src/demo), pour tout essayer sans serveur ni compte à créer.
//   npx vite build --config vite.demo.config.ts      (dist/, publié par .github/workflows/pages.yml)
//   npx vite --config vite.demo.config.ts            (en local, sans lancer le serveur Node)
import { fileURLToPath } from 'node:url';
import { defineConfig, mergeConfig } from 'vite';

import base from './vite.config.ts';

const demo = (f: string) => fileURLToPath(new URL(`./src/demo/${f}`, import.meta.url));
const vide = demo('shims/node-vide.ts');

export default mergeConfig(base, defineConfig({
  resolve: {
    alias: {
      'node:crypto': demo('shims/crypto.ts'),
      'node:fs': vide, 'node:path': vide, 'node:url': vide, 'node:http': vide, pg: vide,
    },
  },
  optimizeDeps: { exclude: ['@electric-sql/pglite'] },
  worker: { format: 'es' },
  server: { proxy: {} },
  plugins: [{
    name: 'eraser-demo',
    // Le relais de la démo passe avant main.ts : il doit remplacer fetch et EventSource avant le premier appel.
    transformIndexHtml: { order: 'pre', handler: (html: string) => html.replace('<script type="module" src="./main.ts"></script>', '<script type="module" src="../demo/client.ts"></script>\n  <script type="module" src="./main.ts"></script>') },
  }],
}));
