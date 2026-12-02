import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const SITE = fileURLToPath(new URL('../../', import.meta.url));
const SUPA = 'https://oxvfucplgawkfluklpkh.supabase.co';
function htmlFiles(dir) {
  return readdirSync(dir).flatMap((n) => {
    if (n.startsWith('_') || n.startsWith('.')) return [];
    const p = join(dir, n);
    return statSync(p).isDirectory() ? htmlFiles(p) : n.endsWith('.html') ? [p] : [];
  });
}
const files = htmlFiles(SITE).map((p) => relative(SITE, p).split(sep).join('/'));
const cspOf = (html) => (html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/) || [])[1];
const directive = (csp, name) => (csp.split(';').map((s) => s.trim()).find((s) => s.startsWith(name + ' ')) || '').split(/\s+/).slice(1);

for (const f of files) {
  test(`${f}: CSP 있음, 인라인 스크립트는 해시로만 허용`, () => {
    const html = readFileSync(join(SITE, f), 'utf8');
    const csp = cspOf(html);
    assert.ok(csp, 'CSP meta');
    assert.ok(html.indexOf('Content-Security-Policy') < html.indexOf('<link'), 'CSP가 다른 리소스보다 먼저');
    const script = directive(csp, 'script-src');
    assert.ok(script.includes("'self'"));
    assert.ok(!script.includes("'unsafe-inline'") && !script.includes("'unsafe-eval'"));
    assert.deepEqual(directive(csp, 'object-src'), ["'none'"]);
    assert.deepEqual(directive(csp, 'base-uri'), ["'self'"]);
    for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
      const h = createHash('sha256').update(m[1]).digest('base64');
      assert.ok(script.includes(`'sha256-${h}'`), `inline script hash ${h}`);
    }
    if (f.startsWith('edu/')) assert.ok(directive(csp, 'connect-src').includes(SUPA), 'Supabase 연결 허용');
    else assert.ok(!csp.includes('supabase'), '메인 페이지는 Supabase 연결 불필요');
  });
}
