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
test('제목은 h2·h3만 (# 은 제목 아님)', () => { const e = make(); typeInto(e, '# 큰제목'); assert.doesNotMatch(e.getHTML(), /<h1>/); e.destroy(); });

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
