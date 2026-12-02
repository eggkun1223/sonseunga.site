// 글 보기: 본문은 거른(sanitize) HTML만 넣는다. 주인에게만 수정·삭제.
import { getSession, isOwner, getPost, listPosts, deletePost, clean } from '../api.js';
import { formatDate } from '../lib/text.js';
import { h, $ } from '../ui/dom.js';
import { showOwnerControls } from '../ui/header.js';
import { applyColWidths } from '../lib/colwidth.js';

const id = new URLSearchParams(location.search).get('id') || '';
const state = (msg, withLink = true) =>
  $('#article').replaceChildren(h('p', { class: 'state' }, msg, withLink ? [' · ', h('a', { href: './' }, '목록으로')] : null));

function askDelete() {
  const box = $('#confirm');
  box.hidden = false;
  $('#confirm-no').focus();
  return new Promise((resolve) => {
    const done = (v) => { box.hidden = true; resolve(v); };
    $('#confirm-no').onclick = () => done(false);
    $('#confirm-yes').onclick = () => done(true);
    box.onkeydown = (e) => { if (e.key === 'Escape') done(false); };
  });
}

function renderPN(list) {
  const i = list.findIndex((p) => p.id === id);
  if (i < 0) return;
  const link = (p, cls, label) => p
    ? h('a', { href: `post.html?id=${encodeURIComponent(p.id)}`, class: cls }, h('span', {}, label), h('b', {}, p.title))
    : h('span', {});
  // 목록은 최신순: 앞 = 더 최근(다음 글), 뒤 = 더 예전(이전 글)
  $('#pn').replaceChildren(link(list[i + 1], '', '← 이전 글'), link(list[i - 1], 'nx', '다음 글 →'));
  $('#pn').hidden = false;
}

async function main() {
  $('#admin-login').href = `login.html?next=${encodeURIComponent(`post.html?id=${id}`)}`;
  getSession().then((s) => showOwnerControls(isOwner(s)), () => showOwnerControls(false));
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return state('글을 찾을 수 없어요');
  try {
    const [session, post, list] = await Promise.all([getSession(), getPost(id), listPosts()]);
    if (!post) return state('글을 찾을 수 없어요');
    const owner = isOwner(session);
    document.title = `${post.title} | 손승아`;
    const { md, y } = formatDate(post.study_date);
    const body = h('div', { class: 'prose' });
    body.innerHTML = clean(post.body_html);
    applyColWidths(body);
    const ed = owner
      ? h('span', { class: 'ed' },
          h('a', { href: `write.html?id=${encodeURIComponent(post.id)}` }, '수정'),
          h('button', { type: 'button', onclick: async () => {
            if (!(await askDelete())) return;
            try { await deletePost(post.id); location.href = './'; }
            catch { alert('삭제하지 못했어요. 다시 로그인한 뒤 시도해 주세요.'); }
          } }, '삭제'))
      : null;
    $('#article').replaceChildren(
      h('div', { class: 'tags' }, h('span', {}, post.category), post.status === 'draft' ? h('span', { class: 'draft' }, '임시저장') : null),
      h('h1', {}, post.title),
      h('div', { class: 'meta' }, h('span', {}, `${y}.${md}`), ed),
      body,
    );
    renderPN(list);
  } catch {
    state('글을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
}

main();
