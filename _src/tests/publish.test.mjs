import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { draftIds } from '../src/lib/group.js';

test('draftIds: 임시저장 글의 id만', () => {
  const posts = [{ id: 'a', status: 'draft' }, { id: 'b', status: 'published' }, { id: 'c', status: 'draft' }];
  assert.deepEqual(draftIds(posts), ['a', 'c']);
  assert.deepEqual(draftIds([]), []);
});

test('edu/index.html: 주인용 일괄 발행 버튼과 확인 창', () => {
  const html = readFileSync(new URL('../../edu/index.html', import.meta.url), 'utf8');
  assert.match(html, /<button [^>]*id="publish-all"[^>]*data-owner[^>]*hidden/);
  assert.match(html, /id="confirm-all"[^>]*hidden/);
  assert.match(html, /id="confirm-all-yes"/);
  assert.match(html, /id="confirm-all-no"/);
});
