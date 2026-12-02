import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monthGrid } from '../src/lib/calendar.js';

test('monthGrid: 2026년 12월은 화요일 시작, 개수와 오늘 표시', () => {
  const g = monthGrid(2026, 12, { '2026-12-03': 2 }, '2026-12-04');
  assert.equal(g[0], null);
  assert.equal(g[1], null);
  assert.deepEqual(g[2], { day: 1, date: '2026-12-01', count: 0, isToday: false });
  assert.deepEqual(g[4], { day: 3, date: '2026-12-03', count: 2, isToday: false });
  assert.equal(g[5].isToday, true);
  assert.equal(g.length % 7, 0);
  assert.equal(g.filter(Boolean).length, 31);
});

test('monthGrid: 2월 윤년 아님', () => {
  assert.equal(monthGrid(2027, 2, {}, '2027-02-01').filter(Boolean).length, 28);
});
