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
