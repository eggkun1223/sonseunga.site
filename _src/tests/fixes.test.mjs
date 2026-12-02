import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hasUnsaved, draftLabel } from '../src/lib/draft.js';
import { saveErrorMessage } from '../src/lib/errors.js';
import { parseFilter } from '../src/lib/group.js';

const init = { title: '원래 제목', date: '2026-12-02', category: 'AWS', html: '<p>본문</p>' };

test('hasUnsaved: 제목만 바뀌어도 복구 대상', () => {
  assert.equal(hasUnsaved({ ...init, title: '고친 제목' }, init), true);
});
test('hasUnsaved: 새 글에 제목·분류만 적은 것도 복구 대상', () => {
  assert.equal(hasUnsaved({ title: 't', date: '2026-12-02', category: 'c', html: '<p></p>' }, { title: '', date: '2026-12-02', category: '', html: '<p></p>' }), true);
});
test('hasUnsaved: 전부 같으면 아님, 저장된 게 없으면 아님', () => {
  assert.equal(hasUnsaved({ ...init }, init), false);
  assert.equal(hasUnsaved(null, init), false);
});

test('draftLabel: 발행된 글은 비공개로 바뀐다는 걸 알려 줌', () => {
  assert.equal(draftLabel('published'), '발행 취소하고 임시저장');
  assert.equal(draftLabel('draft'), '임시저장');
  assert.equal(draftLabel(undefined), '임시저장');
});

test('saveErrorMessage: 원인별 안내', () => {
  assert.match(saveErrorMessage({ status: 401 }), /로그인/);
  assert.match(saveErrorMessage({ code: '42501' }), /로그인/);
  assert.match(saveErrorMessage({ code: 'PGRST301' }), /로그인/);
  assert.match(saveErrorMessage({ code: '23514' }), /너무 길/);
  assert.match(saveErrorMessage(new TypeError('Failed to fetch')), /연결/);
  assert.match(saveErrorMessage({}), /저장하지 못했어요/);
});

test('parseFilter: 잘못된 날짜·월은 무시', () => {
  const p = (q) => parseFilter(new URLSearchParams(q));
  assert.deepEqual(p('d=abc&m=2026-13x&c=AWS'), { category: 'AWS', date: '', month: '' });
  assert.deepEqual(p('d=2026-12-02'), { category: '', date: '2026-12-02', month: '' });
  assert.deepEqual(p('m=2026-11'), { category: '', date: '', month: '2026-11' });
});

test('edu.css: 목록·이전/다음·칩의 긴 글자는 칸 안에서 줄바꿈', () => {
  const css = readFileSync(new URL('../../edu/edu.css', import.meta.url), 'utf8');
  for (const sel of ['.gpost h3', '.pn a b', '.cat']) assert.ok(css.includes(sel) && /overflow-wrap:\s*anywhere/.test(css.slice(css.lastIndexOf(sel))), sel);
});

test('edu.css: 글 본문 링크는 남색 밑줄로 링크처럼 보임', () => {
  const css = readFileSync(new URL('../../edu/edu.css', import.meta.url), 'utf8');
  const rule = (css.match(/\.prose a\s*\{([^}]*)\}/) || [])[1] || '';
  assert.match(rule, /color:\s*var\(--navy\)/);
  assert.match(rule, /text-decoration:\s*underline/);
});
