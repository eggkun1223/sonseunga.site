import { test } from 'node:test';
import assert from 'node:assert/strict';
import { excerptFromHtml, formatDate } from '../src/lib/text.js';

test('excerptFromHtml: 태그 빼고 공백 정리', () => {
  assert.equal(excerptFromHtml('<h2>A</h2><p>b&nbsp;c</p>', 5), 'A b c');
});
test('excerptFromHtml: 길면 잘라 … 붙이기', () => {
  const r = excerptFromHtml('<p>' + '가'.repeat(200) + '</p>');
  assert.equal(r.length, 161);
  assert.ok(r.endsWith('…'));
});
test('excerptFromHtml: 엔티티 &lt; &amp; 복원', () => {
  assert.equal(excerptFromHtml('<p>a &lt;b&gt; &amp; c</p>'), 'a <b> & c');
});
test('formatDate', () => {
  assert.deepEqual(formatDate('2026-12-04'), { md: '12.04', y: '2026' });
});

import { todayKST } from '../src/lib/text.js';
test('todayKST: UTC 16시는 한국 다음 날', () => {
  assert.equal(todayKST(new Date('2026-12-02T16:00:00Z')), '2026-12-03');
  assert.equal(todayKST(new Date('2026-12-02T14:59:00Z')), '2026-12-02');
});
