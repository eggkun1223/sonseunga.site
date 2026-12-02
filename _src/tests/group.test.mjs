import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupByDate, filterPosts, categoryCounts, monthCounts } from '../src/lib/group.js';

const P = (id, study_date, created_at, category = '네트워크') => ({ id, title: id, study_date, category, excerpt: '', status: 'published', created_at });
const posts = [
  P('a', '2026-12-03', '2026-12-03T01:00:00Z', 'AWS'),
  P('b', '2026-12-02', '2026-12-02T01:00:00Z'),
  P('c', '2026-12-04', '2026-12-04T01:00:00Z'),
  P('d', '2026-12-03', '2026-12-03T05:00:00Z'),
  P('e', '2026-11-30', '2026-11-30T01:00:00Z', 'Linux'),
];

test('groupByDate: 날짜 내림차순, 같은 날은 나중 글이 위', () => {
  const g = groupByDate(posts);
  assert.deepEqual(g.map((x) => x.date), ['2026-12-04', '2026-12-03', '2026-12-02', '2026-11-30']);
  assert.deepEqual(g[1].posts.map((p) => p.id), ['d', 'a']);
});

test('filterPosts: 주제와 날짜를 함께 고르면 둘 다 맞는 글만', () => {
  assert.deepEqual(filterPosts(posts, { category: 'AWS', date: '2026-12-03' }).map((p) => p.id), ['a']);
});
test('filterPosts: 달로 거르기', () => {
  assert.deepEqual(filterPosts(posts, { month: '2026-11' }).map((p) => p.id), ['e']);
});
test('filterPosts: 조건 없으면 전부', () => {
  assert.equal(filterPosts(posts, {}).length, 5);
});

test('categoryCounts: 글 수 내림차순, 같으면 이름순', () => {
  assert.deepEqual(categoryCounts(posts), [
    { name: '네트워크', count: 3 }, { name: 'AWS', count: 1 }, { name: 'Linux', count: 1 },
  ]);
});

test('monthCounts: 최신 달 먼저', () => {
  assert.deepEqual(monthCounts(posts), [{ month: '2026-12', count: 4 }, { month: '2026-11', count: 1 }]);
});
