import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scrollRoom } from '../src/lib/scroll.js';

test('커서 여백: 위는 헤더+도구줄(+표 도구), 아래는 하단 저장 줄 위로', () => {
  const r = scrollRoom({ hdr: 77, toolbar: 52, tableTools: 0, wbar: 69 });
  assert.deepEqual(r.scrollMargin, { top: 77 + 52 + 24, bottom: 69 + 24, left: 5, right: 5 });
  assert.deepEqual(r.scrollThreshold, r.scrollMargin);
});
test('표 도구가 보이면 위 여백이 그만큼 늘어난다', () => {
  const a = scrollRoom({ hdr: 77, toolbar: 52, tableTools: 0, wbar: 69 });
  const b = scrollRoom({ hdr: 77, toolbar: 52, tableTools: 90, wbar: 69 });
  assert.equal(b.scrollMargin.top - a.scrollMargin.top, 90 + 8);
});
test('사진 도구가 보일 때도 위 여백을 늘린다 (도구줄 높이 합)', () => {
  const r = scrollRoom({ hdr: 77, toolbar: 52, tableTools: 0, imageTools: 46, wbar: 69 });
  assert.equal(r.scrollMargin.top, 77 + 52 + 46 + 8 + 24);
});
