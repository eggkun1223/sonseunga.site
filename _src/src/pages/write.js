// 글쓰기·수정: TipTap(블로그식 + 마크다운 단축 입력). 저장 전 거르기는 api.savePost가 한다.
import { Editor } from '@tiptap/core';
import { extensions } from '../editor/extensions.js';
import { tableSize, TABLE_ACTIONS } from '../editor/table.js';
import { IMAGE_SIZES } from '../editor/format.js';
import { applyColWidths } from '../lib/colwidth.js';
import { getSession, isOwner, getPost, listPosts, savePost, uploadImage, clean } from '../api.js';
import { categoryCounts } from '../lib/group.js';
import { prepareImage } from '../lib/image.js';
import { todayKST } from '../lib/text.js';
import { h, $ } from '../ui/dom.js';
import { hasUnsaved, draftLabel } from '../lib/draft.js';
import { saveErrorMessage } from '../lib/errors.js';
import { scrollRoom } from '../lib/scroll.js';

// 엔터로 내려갈 때 커서가 아래 저장 줄·위 도구줄에 가리지 않게 화면을 따라 내린다
function fitScroll() {
  if (!editor) return;
  const tools = $('#table-tools');
  const imgTools = $('#image-tools');
  editor.view.setProps(scrollRoom({
    hdr: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 77,
    toolbar: $('#toolbar').offsetHeight,
    tableTools: tools.hidden ? 0 : tools.offsetHeight,
    imageTools: imgTools.hidden ? 0 : imgTools.offsetHeight,
    wbar: $('#wbar').offsetHeight,
  }));
}

let id = new URLSearchParams(location.search).get('id') || '';
let editor;
let saving = false;
const draftKey = () => `edu-draft:${id || 'new'}`;
const here = () => `write.html${id ? `?id=${id}` : ''}`;
const loginLink = () => `login.html?next=${encodeURIComponent(here())}`;

const store = {
  get() { try { return JSON.parse(localStorage.getItem(draftKey()) || 'null'); } catch { return null; } },
  set(v) { try { localStorage.setItem(draftKey(), JSON.stringify(v)); } catch { /* 저장 공간 없음: 무시 */ } },
  clear() { try { localStorage.removeItem(draftKey()); } catch { /* 무시 */ } },
};

const status = (...parts) => $('#status').replaceChildren(...parts);
const now = () => new Date().toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
const snapshot = () => ({ title: $('#title').value, date: $('#date').value, category: $('#category').value, html: editor.getHTML() });

function fill({ title = '', date = todayKST(), category = '', html = '' }) {
  $('#title').value = title;
  $('#date').value = date;
  $('#category').value = category;
  editor.commands.setContent(html, false);
}

async function insertImages(files) {
  for (const file of files) {
    status('이미지 올리는 중…');
    try {
      const url = await uploadImage(await prepareImage(file));
      editor.chain().focus().setImage({ src: url, alt: '' }).run();
      status(`이미지를 넣었어요 · ${now()}`);
    } catch (err) {
      status(err.message?.startsWith('이미지') ? err.message : '이미지를 올리지 못했어요. 다시 로그인했는지 확인해 주세요.');
    }
  }
}

const COMMANDS = {
  h1: (c) => c.toggleHeading({ level: 1 }), h2: (c) => c.toggleHeading({ level: 2 }),
  h3: (c) => c.toggleHeading({ level: 3 }), h4: (c) => c.toggleHeading({ level: 4 }),
  bold: (c) => c.toggleBold(), italic: (c) => c.toggleItalic(), code: (c) => c.toggleCode(),
  bullet: (c) => c.toggleBulletList(), ordered: (c) => c.toggleOrderedList(), quote: (c) => c.toggleBlockquote(),
  codeblock: (c) => c.toggleCodeBlock(),
  alignLeft: (c) => c.setTextAlign('left'), alignCenter: (c) => c.setTextAlign('center'), alignRight: (c) => c.setTextAlign('right'),
};
const alignOf = () => (editor.isActive({ textAlign: 'center' }) ? 'center' : editor.isActive({ textAlign: 'right' }) ? 'right' : 'left');
const ACTIVE = {
  h1: () => editor.isActive('heading', { level: 1 }), h2: () => editor.isActive('heading', { level: 2 }),
  h3: () => editor.isActive('heading', { level: 3 }), h4: () => editor.isActive('heading', { level: 4 }),
  bold: () => editor.isActive('bold'), italic: () => editor.isActive('italic'), code: () => editor.isActive('code'),
  bullet: () => editor.isActive('bulletList'), ordered: () => editor.isActive('orderedList'),
  quote: () => editor.isActive('blockquote'), codeblock: () => editor.isActive('codeBlock'), link: () => editor.isActive('link'),
  alignLeft: () => alignOf() === 'left', alignCenter: () => alignOf() === 'center', alignRight: () => alignOf() === 'right',
};

function toggleTablePop(show = $('#table-pop').hidden) {
  $('#table-pop').hidden = !show;
  if (show) $('#t-rows').focus();
}

function setupTable() {
  $('#t-cancel').onclick = () => toggleTablePop(false);
  $('#t-insert').onclick = () => {
    const { rows, cols } = tableSize($('#t-rows').value, $('#t-cols').value);
    editor.chain().focus().insertTable({ rows, cols, withHeaderRow: $('#t-head').checked }).run();
    toggleTablePop(false);
  };
  $('#table-pop').onkeydown = (e) => {
    if (e.key === 'Escape') toggleTablePop(false);
    if (e.key === 'Enter') { e.preventDefault(); $('#t-insert').click(); }
  };
  const tools = $('#table-tools');
  const entries = Object.entries(TABLE_ACTIONS);
  const btn = ([name, a]) => (a.swatch
    ? h('button', { type: 'button', 'data-tcmd': name, class: `sw ${a.swatch}`, title: a.label, 'aria-label': a.label })
    : h('button', { type: 'button', 'data-tcmd': name, class: name === 'deleteTable' ? 'danger' : '' }, a.label));
  tools.replaceChildren(
    ...entries.filter(([, a]) => !a.swatch).map(btn),
    h('span', { class: 'sw-group' }, h('span', { class: 'sw-label' }, '칸 색'), ...entries.filter(([, a]) => a.swatch).map(btn)),
  );
  tools.onclick = (e) => {
    const name = e.target.closest('button')?.dataset.tcmd;
    if (name) TABLE_ACTIONS[name].run(editor.chain().focus()).run();
  };
  const sync = () => {
    const inTable = editor.isActive('table');
    if (tools.hidden === inTable) { tools.hidden = !inTable; fitScroll(); }
    if (!inTable) return;
    for (const b of tools.querySelectorAll('button')) {
      b.disabled = !TABLE_ACTIONS[b.dataset.tcmd].run(editor.can().chain().focus()).run();
    }
  };
  editor.on('selectionUpdate', sync);
  editor.on('transaction', sync);
}

// 사진을 클릭(선택)하면 크기 단계 버튼이 나온다
function setupImageTools() {
  const tools = $('#image-tools');
  tools.replaceChildren(h('span', { class: 'sw-label' }, '사진 크기'),
    ...Object.entries(IMAGE_SIZES).map(([size, label]) => h('button', { type: 'button', 'data-size': size }, `${label}${size === '100' ? '' : ` ${size}%`}`)));
  tools.onclick = (e) => {
    const size = e.target.closest('button')?.dataset.size;
    if (size) editor.chain().focus().setImageSize(size).run();
  };
  const sync = () => {
    const on = editor.isActive('image');
    if (tools.hidden === on) { tools.hidden = !on; fitScroll(); }
    if (!on) return;
    const cur = editor.getAttributes('image').size || '100';
    for (const b of tools.querySelectorAll('button')) b.classList.toggle('on', b.dataset.size === cur);
  };
  editor.on('selectionUpdate', sync);
  editor.on('transaction', sync);
}

function setupToolbar() {
  $('#toolbar').onclick = (e) => {
    const cmd = e.target.closest('button')?.dataset.cmd;
    if (!cmd) return;
    if (cmd === 'image') return $('#file').click();
    if (cmd === 'table') return toggleTablePop();
    if (cmd === 'link') {
      const prev = editor.getAttributes('link').href || 'https://';
      const href = prompt('링크 주소', prev);
      if (href === null) return;
      if (!href.trim()) return editor.chain().focus().unsetLink().run();
      if (!/^(https?:|mailto:)/i.test(href.trim())) return status('링크는 https:// 또는 mailto: 로 시작해야 해요');
      return editor.chain().focus().extendMarkRange('link').setLink({ href: href.trim() }).run();
    }
    COMMANDS[cmd](editor.chain().focus()).run();
  };
  const sync = () => {
    for (const b of document.querySelectorAll('#toolbar [data-cmd]')) {
      const a = ACTIVE[b.dataset.cmd];
      b.classList.toggle('on', !!a && a());
    }
  };
  editor.on('selectionUpdate', sync);
  editor.on('transaction', sync);
  $('#file').onchange = (e) => { insertImages(e.target.files); e.target.value = ''; };
}

function validate() {
  const t = $('#title').value.trim();
  const c = $('#category').value.trim();
  $('#title-err').textContent = t ? '' : '제목을 적어 주세요';
  $('#cat-err').textContent = c ? '' : '분류를 적어 주세요';
  if (!t) $('#title').focus(); else if (!c) $('#category').focus();
  return !!(t && c && $('#date').value);
}

async function save(statusValue) {
  if (saving || !validate()) return;
  saving = true;
  for (const b of document.querySelectorAll('.wbar button')) b.disabled = true;
  status('저장하는 중…');
  try {
    const s = snapshot();
    const newId = await savePost({ id, title: s.title, study_date: s.date, category: s.category, body_html: s.html, status: statusValue });
    store.clear();
    if (statusValue === 'published') { location.href = `post.html?id=${encodeURIComponent(newId)}`; return; }
    if (!id) { id = newId; history.replaceState(null, '', here()); $('#wtag').textContent = '학습 · 글 수정'; }
    $('#draft').textContent = draftLabel('draft');
    status(`임시저장됨 · ${now()}`);
  } catch (err) {
    store.set(snapshot());
    const msg = saveErrorMessage(err);
    status(msg, msg.includes('로그인') ? [' ', h('a', { href: loginLink(), target: '_blank', rel: 'noopener' }, '로그인 열기')] : null, ' (쓴 내용은 이 브라우저에 남아 있어요)');
  } finally {
    saving = false;
    for (const b of document.querySelectorAll('.wbar button')) b.disabled = false;
  }
}

function setupPreview() {
  $('#preview').onclick = () => {
    const body = $('#pv-body');
    body.innerHTML = clean(editor.getHTML());
    applyColWidths(body);
    body.prepend(h('h1', {}, $('#title').value || '(제목 없음)'));
    $('#pv').hidden = false;
    $('#pv-close').focus();
  };
  const close = () => { $('#pv').hidden = true; };
  $('#pv-close').onclick = close;
  $('#pv').onkeydown = (e) => { if (e.key === 'Escape') close(); };
  $('#pv').onclick = (e) => { if (e.target.id === 'pv') close(); };
}

async function main() {
  const session = await getSession();
  if (!isOwner(session)) { location.replace(loginLink()); return; }
  let post = null;
  let posts = [];
  try {
    [post, posts] = await Promise.all([id ? getPost(id) : null, listPosts()]);
  } catch {
    $('#wstate').textContent = '글을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';
    return;
  }
  if (id && !post) { $('#wstate').textContent = '글을 찾을 수 없어요'; return; }

  $('#cats').replaceChildren(...categoryCounts(posts).map((c) => h('option', { value: c.name })));
  editor = new Editor({
    element: $('#editor'),
    extensions: extensions(),
    editorProps: {
      handlePaste: (_v, e) => {
        const files = [...(e.clipboardData?.files || [])];
        if (!files.length) return false;
        insertImages(files); return true;
      },
      handleDrop: (_v, e) => {
        const files = [...(e.dataTransfer?.files || [])];
        if (!files.length) return false;
        e.preventDefault(); insertImages(files); return true;
      },
    },
  });
  fill(post ? { title: post.title, date: post.study_date, category: post.category, html: clean(post.body_html) } : {});
  if (post) $('#wtag').textContent = '학습 · 글 수정';
  $('#draft').textContent = draftLabel(post?.status);
  const initial = snapshot();

  const saved = store.get();
  if (hasUnsaved(saved, initial)) {
    $('#restore').hidden = false;
    $('#restore-yes').onclick = () => { fill({ ...saved, html: clean(saved.html) }); $('#restore').hidden = true; };
    $('#restore-no').onclick = () => { store.clear(); $('#restore').hidden = true; };
  }

  setupToolbar();
  setupTable();
  setupImageTools();
  setupPreview();
  $('#draft').onclick = () => save('draft');
  $('#publish').onclick = () => save('published');
  let last = JSON.stringify(snapshot());
  setInterval(() => {
    const cur = JSON.stringify(snapshot());
    if (cur !== last) { store.set(snapshot()); last = cur; status(`자동 저장됨 · ${now()}`); }
  }, 5000);

  $('#wstate').hidden = true;
  $('#wform').hidden = false;
  $('#wbar').hidden = false;
  fitScroll();
  window.addEventListener('resize', fitScroll);
}

main();
