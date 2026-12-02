import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { sanitizeHtml } from '../src/lib/sanitize.js';

const { window } = new JSDOM('');
const ORIGIN = 'https://abc.supabase.co';
const OK_IMG = `${ORIGIN}/storage/v1/object/public/edu-images/2026/12/u.webp`;
const s = (html) => sanitizeHtml(html, { imageOrigin: ORIGIN, window });

test('onerror 달린 외부 이미지는 통째로 사라진다', () => {
  const out = s('<img src=x onerror=alert(1)>');
  assert.doesNotMatch(out, /onerror|<img/i);
});
test('script 제거, 문단은 남김', () => {
  assert.equal(s('<script>alert(1)</script><p>ok</p>'), '<p>ok</p>');
});
test('javascript: 링크의 href 제거', () => {
  assert.doesNotMatch(s('<a href="javascript:alert(1)">x</a>'), /javascript:|href=/i);
});
test('iframe, style 태그, svg onload, style 속성 제거', () => {
  const out = s('<iframe src="https://evil"></iframe><style>p{}</style><svg onload=alert(1)></svg><p style="color:red">t</p>');
  assert.doesNotMatch(out, /iframe|<style|<svg|onload|style=/i);
  assert.match(out, /<p>t<\/p>/);
});
test('data: 이미지와 다른 버킷 이미지는 제거', () => {
  assert.doesNotMatch(s('<img src="data:image/png;base64,AAA">'), /<img/);
  assert.doesNotMatch(s(`<img src="${ORIGIN}/storage/v1/object/public/other/a.png">`), /<img/);
});
test('허용된 저장소 이미지는 남는다', () => {
  assert.match(s(`<img src="${OK_IMG}" alt="구성도">`), new RegExp(`<img src="${OK_IMG}" alt="구성도">`));
});
test('외부 링크는 새 탭과 noopener noreferrer', () => {
  const out = s('<a href="https://example.com">e</a>');
  assert.match(out, /target="_blank"/);
  assert.match(out, /rel="noopener noreferrer"/);
});
test('표의 colspan 유지, 코드 블록 유지', () => {
  assert.match(s('<table><tbody><tr><td colspan="2">a</td></tr></tbody></table>'), /colspan="2"/);
  assert.match(s('<pre><code>dig a +short</code></pre>'), /<pre><code>dig a \+short<\/code><\/pre>/);
});
test('훅이 설정을 오염시키지 않는다: 두 번 불러도 같은 결과', () => {
  const html = '<p>x</p><img src=x>';
  assert.equal(s(html), s(html));
});

test('열 너비: 숫자 colwidth만 남고, 숫자가 아니면 지움, style은 계속 막음', () => {
  assert.match(s('<table><tbody><tr><td colwidth="150">a</td></tr></tbody></table>'), /<td colwidth="150">/);
  assert.match(s('<table><tbody><tr><td colspan="2" colwidth="150,200">a</td></tr></tbody></table>'), /colwidth="150,200"/);
  assert.doesNotMatch(s('<table><tbody><tr><td colwidth="javascript:x">a</td></tr></tbody></table>'), /colwidth/);
  assert.doesNotMatch(s('<table><tbody><tr><td colwidth="150" style="width:150px">a</td></tr></tbody></table>'), /style=/);
});
