import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { applyColWidths } from '../src/lib/colwidth.js';

test('applyColWidths: colwidth 합만큼 칸 너비를 정하고, 너비가 있으면 표를 고정 배치', () => {
  const { window } = new JSDOM('<div id="r"><table><tbody><tr><td colwidth="150">a</td><td colspan="2" colwidth="80,120">b</td><td>c</td></tr></tbody></table></div>');
  const root = window.document.getElementById('r');
  applyColWidths(root);
  const [a, b, c] = root.querySelectorAll('td');
  assert.equal(a.style.width, '150px');
  assert.equal(b.style.width, '200px');
  assert.equal(c.style.width, '');
});

test('applyColWidths: 너비 정보가 없는 표는 건드리지 않음', () => {
  const { window } = new JSDOM('<div id="r"><table><tbody><tr><td>a</td></tr></tbody></table></div>');
  const root = window.document.getElementById('r');
  applyColWidths(root);
  assert.equal(root.querySelector('td').getAttribute('style'), null);
});
