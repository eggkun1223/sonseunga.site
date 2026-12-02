import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = fileURLToPath(new URL('../../', import.meta.url));

function htmlFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name.startsWith('_') || name.startsWith('.') || name === 'node_modules') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...htmlFiles(p));
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}
const files = htmlFiles(SITE).map((p) => relative(SITE, p).split(sep).join('/'));
const menuOf = (html) => (html.match(/<div class="menu">([\s\S]*?)<\/div>/) || [])[1] || '';
const links = (menu) => [...menu.matchAll(/<a ([^>]*)>([^<]*)<\/a>/g)].map((m) => ({ attrs: m[1], text: m[2] }));

const mainPages = files.filter((f) => !f.startsWith('edu/'));
const eduPages = files.filter((f) => f.startsWith('edu/') && f !== 'edu/day01.html');

for (const f of mainPages) {
  test(`${f}: 메뉴 마지막이 새 탭으로 여는 학습 링크`, () => {
    const ls = links(menuOf(readFileSync(join(SITE, f), 'utf8')));
    const last = ls.at(-1);
    assert.ok(last, 'menu has links');
    assert.equal(last.text, '학습');
    assert.match(last.attrs, /target="_blank"/);
    assert.match(last.attrs, /rel="[^"]*noopener[^"]*"/);
    assert.match(last.attrs, /href="(\.\.\/)?edu\/"/);
  });
}

for (const f of eduPages) {
  test(`${f}: 메인과 같은 헤더, 학습은 현재 위치`, () => {
    const html = readFileSync(join(SITE, f), 'utf8');
    assert.match(html, /<div class="mid">SON SEUNGA<\/div>/);
    const last = links(menuOf(html)).at(-1);
    assert.equal(last?.text, '학습');
    assert.match(last.attrs, /class="on"/);
    assert.doesNotMatch(last.attrs, /target=/);
  });
}

test('edu.css: hidden 속성은 항상 숨김 (팝업이 display 규칙에 덮이지 않게)', () => {
  const css = readFileSync(join(SITE, 'edu/edu.css'), 'utf8');
  assert.match(css, /(^|\n|\})\[hidden\]\s*\{\s*display:\s*none\s*!important/);
});

for (const f of ['edu/index.html', 'edu/post.html']) {
  test(`${f}: 로그아웃 상태용 관리자 로그인 링크, 로그인 상태용 로그아웃 버튼`, () => {
    const html = readFileSync(join(SITE, f), 'utf8');
    assert.match(html, /<a [^>]*data-guest[^>]*href="login\.html[^"]*"[^>]*>관리자 로그인<\/a>|<a [^>]*href="login\.html[^"]*"[^>]*data-guest[^>]*>관리자 로그인<\/a>/);
    assert.match(html, /<button [^>]*data-owner[^>]*>로그아웃<\/button>|<button [^>]*>로그아웃<\/button>/);
  });
}

test('style.css: 헤더는 위에 고정되고, 바로가기 위치가 헤더에 가리지 않음', () => {
  const css = readFileSync(join(SITE, 'assets/style.css'), 'utf8');
  const rule = (css.match(/body\s*>\s*header\s*\{([^}]*)\}/) || [])[1] || '';
  assert.match(rule, /position:\s*sticky/);
  assert.match(rule, /top:\s*0/);
  assert.match(rule, /background/);
  assert.match(css, /scroll-margin-top:\s*calc\(var\(--hdr\)/);
});

test('edu.css: 글쓰기 도구줄은 고정 헤더 아래에 붙음', () => {
  const css = readFileSync(join(SITE, 'edu/edu.css'), 'utf8');
  assert.match(css, /\.toolbar\s*\{[^}]*top:\s*var\(--hdr\)/);
  assert.match(css, /\.table-tools\s*\{[^}]*top:\s*calc\(var\(--hdr\)/);
});
