// src/pages/*.js 를 묶어 ../edu/assets/ 로 내보낸다
import { build } from 'esbuild';
import { existsSync, readdirSync } from 'node:fs';

const pages = ['list', 'post', 'write', 'login'].filter((p) => existsSync(`src/pages/${p}.js`));
if (!pages.length) { console.log('no pages yet'); process.exit(0); }
await build({
  entryPoints: Object.fromEntries(pages.map((p) => [p, `src/pages/${p}.js`])),
  outdir: '../edu/assets',
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2019',
  legalComments: 'none',
  logLevel: 'info',
});
console.log('built', readdirSync('../edu/assets').join(', '));
