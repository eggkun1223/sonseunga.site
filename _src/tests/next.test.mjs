import { test } from 'node:test';
import assert from 'node:assert/strict';
// login.js는 DOM을 건드리므로 safeNext만 같은 규칙으로 따로 확인
const { safeNext } = await import('../src/lib/next.js');

test('safeNext: 같은 /edu 안 페이지만 허용', () => {
  assert.equal(safeNext('write.html'), 'write.html');
  assert.equal(safeNext('write.html?id=1b2c-3d'), 'write.html?id=1b2c-3d');
  assert.equal(safeNext('https://evil.example'), './');
  assert.equal(safeNext('//evil.example/x.html'), './');
  assert.equal(safeNext('javascript:alert(1)'), './');
  assert.equal(safeNext('../index.html'), './');
  assert.equal(safeNext(null), './');
});
