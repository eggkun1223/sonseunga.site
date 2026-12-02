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

// /edu 페이지의 ?v= 를 파일 내용 지문으로 바꿔 캐시된 옛 파일을 쓰지 않게 한다
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const fp = (path) => createHash('md5').update(readFileSync(path)).digest('hex').slice(0, 8);
for (const page of readdirSync('../edu').filter((f) => f.endsWith('.html'))) {
  const file = `../edu/${page}`;
  const html = readFileSync(file, 'utf8')
    .replace(/(edu\.css)\?v=[0-9a-z]+/g, (_, f) => `${f}?v=${fp('../edu/edu.css')}`)
    .replace(/(assets\/(\w+)\.js)\?v=[0-9a-z]+/g, (m, f, name) =>
      existsSync(`../edu/assets/${name}.js`) ? `${f}?v=${fp(`../edu/assets/${name}.js`)}` : m);
  writeFileSync(file, html);
}
console.log('stamped versions');
