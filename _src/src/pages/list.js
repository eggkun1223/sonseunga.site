// 학습 목록: 위 = 주제 칩, 가운데 = 날짜별 묶음, 옆 = 달력·월별. 필터는 ?c=&d=&m= 로 주소에 남긴다.
import { getSession, isOwner, listPosts, publishPosts } from '../api.js';
import { showOwnerControls } from '../ui/header.js';
import { groupByDate, filterPosts, categoryCounts, monthCounts, parseFilter, draftIds } from '../lib/group.js';
import { monthGrid } from '../lib/calendar.js';
import { formatDate, todayKST } from '../lib/text.js';
import { h, $ } from '../ui/dom.js';

const params = new URLSearchParams(location.search);
const filter = parseFilter(params);
const today = todayKST();
let shown = (filter.date || filter.month || today).slice(0, 7); // 달력에 보이는 달 'YYYY-MM'
let posts = [];

function setFilter(next) {
  Object.assign(filter, next);
  const q = new URLSearchParams();
  if (filter.category) q.set('c', filter.category);
  if (filter.date) q.set('d', filter.date);
  if (filter.month) q.set('m', filter.month);
  history.replaceState(null, '', q.size ? `?${q}` : location.pathname);
  render();
}

function renderCats() {
  const chip = (label, count, value) =>
    h('button', {
      type: 'button',
      class: `cat${filter.category === value ? ' on' : ''}`,
      onclick: () => setFilter({ category: filter.category === value || !value ? '' : value }),
    }, label, h('i', {}, String(count)));
  $('#cats').replaceChildren(
    chip('전체', posts.length, ''),
    ...categoryCounts(posts).map((c) => chip(c.name, c.count, c.name)),
  );
}

function renderList() {
  const box = $('#list');
  if (!posts.length) return box.replaceChildren(h('p', { class: 'state' }, '아직 글이 없어요'));
  const groups = groupByDate(filterPosts(posts, filter));
  if (!groups.length) {
    return box.replaceChildren(h('p', { class: 'state' }, '조건에 맞는 글이 없어요 · ',
      h('a', { href: './', onclick: (e) => { e.preventDefault(); setFilter({ category: '', date: '', month: '' }); } }, '전체 보기')));
  }
  box.replaceChildren(...groups.map((g) => {
    const { md, y } = formatDate(g.date);
    return h('div', { class: 'dgroup' },
      h('p', { class: 'date' }, h('b', {}, md), y, g.posts.length > 1 ? h('em', {}, `${g.posts.length}개`) : null),
      h('div', { class: 'items' }, ...g.posts.map((p) =>
        h('a', { class: 'gpost', href: `post.html?id=${encodeURIComponent(p.id)}` },
          h('div', {},
            h('div', { class: 'tags' }, h('span', {}, p.category), p.status === 'draft' ? h('span', { class: 'draft' }, '임시저장') : null),
            h('h3', {}, p.title),
            p.excerpt ? h('p', {}, p.excerpt) : null),
          h('span', { class: 'go', 'aria-hidden': 'true' }, '→')))));
  }));
}

function renderCalendar() {
  const [y, m] = shown.split('-').map(Number);
  const counts = {};
  for (const p of posts) counts[p.study_date] = (counts[p.study_date] || 0) + 1;
  $('#cal-title').textContent = `${y}년 ${m}월`;
  const dows = ['일', '월', '화', '수', '목', '금', '토'].map((d) => h('span', { class: 'dw' }, d));
  const cells = monthGrid(y, m, counts, today).map((c) => {
    if (!c) return h('span', {});
    const cls = `dd${c.count ? ' has' : ''}${filter.date === c.date ? ' sel' : ''}${c.isToday ? ' today' : ''}`;
    const label = [String(c.day), c.count > 1 ? h('i', {}, String(c.count)) : null];
    return c.count
      ? h('button', { type: 'button', class: cls, 'aria-label': `${m}월 ${c.day}일 글 ${c.count}개`,
          onclick: () => setFilter({ date: filter.date === c.date ? '' : c.date, month: '' }) }, ...label)
      : h('span', { class: cls }, ...label);
  });
  $('#cal-grid').replaceChildren(...dows, ...cells);
  const inMonth = posts.filter((p) => p.study_date.startsWith(shown));
  const days = new Set(inMonth.map((p) => p.study_date)).size;
  $('#cal-sum').replaceChildren('이번 달 ', h('b', {}, `${days}일 · ${inMonth.length}개`));
}

function renderMonths() {
  $('#months').replaceChildren(...monthCounts(posts).map(({ month, count }) => {
    const [y, m] = month.split('-');
    return h('li', { class: filter.month === month ? 'on' : '' },
      h('button', { type: 'button', onclick: () => { shown = month; setFilter({ month: filter.month === month ? '' : month, date: '' }); } },
        `${y}년 ${Number(m)}월`, h('b', {}, String(count))));
  }));
}

let owner = false;

function renderPublishAll() {
  const n = draftIds(posts).length;
  const btn = $('#publish-all');
  btn.hidden = !owner || n === 0;
  btn.textContent = `임시저장 ${n}개 모두 발행`;
}

function askPublishAll(n) {
  const box = $('#confirm-all');
  $('#confirm-all-t').textContent = `임시저장 글 ${n}개를 모두 발행할까요?`;
  box.hidden = false;
  $('#confirm-all-no').focus();
  return new Promise((resolve) => {
    const done = (v) => { box.hidden = true; resolve(v); };
    $('#confirm-all-no').onclick = () => done(false);
    $('#confirm-all-yes').onclick = () => done(true);
    box.onkeydown = (e) => { if (e.key === 'Escape') done(false); };
  });
}

async function publishAll() {
  const ids = draftIds(posts);
  if (!ids.length || !(await askPublishAll(ids.length))) return;
  const btn = $('#publish-all');
  btn.disabled = true;
  btn.textContent = '발행하는 중…';
  try {
    await publishPosts(ids);
    posts = await listPosts();
    render();
  } catch {
    btn.textContent = '발행하지 못했어요. 다시 로그인한 뒤 시도해 주세요';
  } finally {
    btn.disabled = false;
  }
}

function render() {
  renderPublishAll();
  renderCats();
  renderList();
  renderCalendar();
  renderMonths();
}

function shiftMonth(delta) {
  const [y, m] = shown.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  shown = d.toISOString().slice(0, 7);
  renderCalendar();
}

async function main() {
  $('#prev').onclick = () => shiftMonth(-1);
  $('#next').onclick = () => shiftMonth(1);
  try {
    owner = isOwner(await getSession());
    showOwnerControls(owner);
    $('#publish-all').onclick = publishAll;
    posts = await listPosts();
    $('#side').hidden = false;
    render();
  } catch {
    $('#list').replaceChildren(h('p', { class: 'state' }, '글을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'));
  }
}

main();
