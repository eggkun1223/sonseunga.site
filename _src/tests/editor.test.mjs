import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

let Editor, extensions;
before(async () => {
  const dom = new JSDOM('<!doctype html><div id="e"></div>');
  for (const k of ['window', 'document', 'navigator', 'Node', 'HTMLElement', 'getComputedStyle', 'MutationObserver', 'DOMParser', 'Element', 'Text']) {
    const v = k === 'window' ? dom.window : dom.window[k];
    Object.defineProperty(globalThis, k, { value: typeof v === 'function' && k === 'getComputedStyle' ? v.bind(dom.window) : v, configurable: true, writable: true });
  }
  globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 0);
  globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
  ({ Editor } = await import('@tiptap/core'));
  ({ extensions } = await import('../src/editor/extensions.js'));
});

function typeInto(editor, text) {
  for (const ch of text) {
    const { from, to } = editor.state.selection;
    const handled = editor.view.someProp('handleTextInput', (f) => f(editor.view, from, to, ch));
    if (!handled) editor.view.dispatch(editor.state.tr.insertText(ch, from, to));
  }
}
const make = () => new Editor({ element: document.getElementById('e'), extensions: extensions() });

test('## + 띄어쓰기 → 제목 2', () => { const e = make(); typeInto(e, '## 제목'); assert.match(e.getHTML(), /^<h2>제목<\/h2>/); e.destroy(); });
test('- + 띄어쓰기 → 목록', () => { const e = make(); typeInto(e, '- 하나'); assert.match(e.getHTML(), /<ul><li><p>하나<\/p><\/li><\/ul>/); e.destroy(); });
test('``` → 코드 블록', () => { const e = make(); typeInto(e, '``` '); typeInto(e, 'dig'); assert.match(e.getHTML(), /<pre><code>dig<\/code><\/pre>/); e.destroy(); });
test('**굵게** → strong', () => { const e = make(); typeInto(e, '이건 **굵게** 끝'); assert.match(e.getHTML(), /<strong>굵게<\/strong>/); e.destroy(); });
test('-> → 화살표(→), 코드 블록 안에서는 그대로', () => {
  const a = make(); typeInto(a, 'A -> B'); assert.match(a.getHTML(), /<p>A → B<\/p>/); a.destroy();
  const b = make(); typeInto(b, '``` '); typeInto(b, 'a->b'); assert.match(b.getHTML(), /<code>a-&gt;b<\/code>/); b.destroy();
});
test('##### 는 제목이 아님 (h1~h4만)', () => { const e = make(); typeInto(e, '##### 너무작음'); assert.doesNotMatch(e.getHTML(), /<h5>/); e.destroy(); });

import { tableSize, TABLE_ACTIONS } from '../src/editor/table.js';

const rowsOf = (e) => e.getHTML().match(/<tr>/g)?.length || 0;
const colsOf = (e) => (e.getHTML().match(/<tr>([\s\S]*?)<\/tr>/) || ['', ''])[1].match(/<t[hd]/g)?.length || 0;

test('tableSize: 행 1~20, 열 1~10 으로 맞추고 숫자가 아니면 기본값', () => {
  assert.deepEqual(tableSize('4', '2'), { rows: 4, cols: 2 });
  assert.deepEqual(tableSize(0, 99), { rows: 1, cols: 10 });
  assert.deepEqual(tableSize('abc', ''), { rows: 3, cols: 3 });
});

test('정한 크기로 표 넣기', () => {
  const e = make();
  e.chain().focus().insertTable({ rows: 4, cols: 2, withHeaderRow: true }).run();
  assert.equal(rowsOf(e), 4);
  assert.equal(colsOf(e), 2);
  e.destroy();
});

test('표 편집: 행·열 추가와 삭제, 머리글 켜기, 표 삭제', () => {
  const e = make();
  e.chain().focus().insertTable({ rows: 2, cols: 2, withHeaderRow: true }).run();
  const run = (name) => assert.ok(TABLE_ACTIONS[name].run(e.chain().focus()).run(), name);
  run('rowAfter'); assert.equal(rowsOf(e), 3);
  run('colAfter'); assert.equal(colsOf(e), 3);
  run('deleteRow'); assert.equal(rowsOf(e), 2);
  run('deleteCol'); assert.equal(colsOf(e), 2);
  // 커서가 있던 머리글 행이 지워졌으니, 머리글 행을 다시 켠다
  assert.doesNotMatch(e.getHTML(), /<th/);
  run('header'); assert.match(e.getHTML(), /<th/);
  run('deleteTable'); assert.doesNotMatch(e.getHTML(), /<table/);
  e.destroy();
});

test('열 너비: 불러온 표의 colwidth를 에디터가 유지', () => {
  const e = new Editor({ element: document.getElementById('e'), extensions: extensions(),
    content: '<table><tbody><tr><td colwidth="150"><p>a</p></td><td><p>b</p></td></tr></tbody></table>' });
  assert.match(e.getHTML(), /colwidth="150"/);
  e.destroy();
});

// ── 서식 추가: H1·H4, 정렬, 표 칸 색 ──
test('# + 띄어쓰기 → 제목 1, #### → 제목 4', () => {
  const a = make(); typeInto(a, '# 큰제목'); assert.match(a.getHTML(), /^<h1>큰제목<\/h1>/); a.destroy();
  const b = make(); typeInto(b, '#### 작은제목'); assert.match(b.getHTML(), /^<h4>작은제목<\/h4>/); b.destroy();
});

test('정렬: 가운데·오른쪽은 class로 남고, 왼쪽은 class를 지운다', () => {
  const e = make(); typeInto(e, '문단');
  assert.ok(e.chain().focus().setTextAlign('center').run());
  assert.match(e.getHTML(), /^<p class="ta-center">문단<\/p>/);
  e.chain().focus().setTextAlign('right').run();
  assert.match(e.getHTML(), /^<p class="ta-right">/);
  e.chain().focus().setTextAlign('left').run();
  assert.match(e.getHTML(), /^<p>문단<\/p>/);
  e.destroy();
});

test('정렬: 제목에도, 표 칸 안 글에도 적용', () => {
  const e = make(); typeInto(e, '## 제목');
  e.chain().focus().setTextAlign('center').run();
  assert.match(e.getHTML(), /<h2 class="ta-center">제목<\/h2>/);
  const t = make();
  t.chain().focus().insertTable({ rows: 2, cols: 2, withHeaderRow: false }).run();
  t.chain().focus().setTextAlign('right').run();
  assert.match(t.getHTML(), /<td[^>]*><p class="ta-right">/);
  e.destroy(); t.destroy();
});

test('표 칸 색: 고른 색이 class로 남고, 없음은 지운다', () => {
  const e = make();
  e.chain().focus().insertTable({ rows: 2, cols: 2, withHeaderRow: true }).run();
  assert.ok(TABLE_ACTIONS.bgYellow.run(e.chain().focus()).run());
  assert.match(e.getHTML(), /<th[^>]*class="bg-yellow"/);
  TABLE_ACTIONS.bgNone.run(e.chain().focus()).run();
  assert.doesNotMatch(e.getHTML(), /bg-/);
  e.destroy();
});

test('저장된 정렬·칸 색을 불러와도 그대로 유지', () => {
  const html = '<h4 class="ta-right">x</h4><table><tbody><tr><td class="bg-blue" colspan="1" rowspan="1"><p class="ta-center">a</p></td></tr></tbody></table>';
  const e = new Editor({ element: document.getElementById('e'), extensions: extensions(), content: html });
  const out = e.getHTML();
  assert.match(out, /<h4 class="ta-right">x<\/h4>/);
  assert.match(out, /<td[^>]*class="bg-blue"/);
  assert.match(out, /<p class="ta-center">a<\/p>/);
  e.destroy();
});

// ── 사진 크기 ──
import { IMAGE_SIZES } from '../src/editor/format.js';
const IMG = 'https://abc.supabase.co/storage/v1/object/public/edu-images/2026/12/u.webp';
const withImage = () => {
  const e = new Editor({ element: document.getElementById('e'), extensions: extensions(), content: `<p>앞</p><img src="${IMG}" alt="">` });
  let pos = -1;
  e.state.doc.descendants((n, p) => { if (n.type.name === 'image') pos = p; });
  e.commands.setNodeSelection(pos);
  return e;
};

test('사진 크기 단계: 작게·중간·크게·원래', () => {
  assert.deepEqual(Object.keys(IMAGE_SIZES), ['25', '50', '75', '100']);
});
test('사진 크기: 고른 사진에 w-* class, 원래 크기는 class 없음', () => {
  const e = withImage();
  assert.ok(e.chain().focus().setImageSize('50').run());
  assert.match(e.getHTML(), /<img[^>]*class="w-50"/);
  e.chain().focus().setImageSize('100').run();
  assert.doesNotMatch(e.getHTML(), /class="w-/);
  e.destroy();
});
test('사진 크기: 저장된 크기를 불러와도 유지', () => {
  const e = new Editor({ element: document.getElementById('e'), extensions: extensions(), content: `<img src="${IMG}" class="w-25">` });
  assert.match(e.getHTML(), /class="w-25"/);
  e.destroy();
});
