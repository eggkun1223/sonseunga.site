// 옛 edu/day01.html 본문을 게시판 첫 글 SQL로 만든다 (승아 님이 SQL Editor에서 실행)
import { writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { JSDOM } from 'jsdom';
import { sanitizeHtml } from '../src/lib/sanitize.js';
import { excerptFromHtml } from '../src/lib/text.js';
import { SUPABASE_URL } from '../src/config.js';

// 원본은 main 브랜치의 파일 (이 브랜치에서는 안내 페이지로 바뀜)
const src = execSync('git show main:edu/day01.html', { cwd: '..' }).toString('utf8');
const { window } = new JSDOM(src);
const main = window.document.querySelector('main');
// 제목·소제목·이전/다음 이동은 게시판이 따로 보여 주므로 본문에서 뺀다
for (const sel of ['.eyebrow', 'h1', '.lead', 'nav']) {
  for (const el of main.querySelectorAll(sel)) el.parentNode.removeChild(el);
}
const body = sanitizeHtml(main.innerHTML, { imageOrigin: SUPABASE_URL, window });
const excerpt = ('브라우저 주소창에 입력한 순간부터 화면이 뜨기까지. ' + excerptFromHtml(body, 120)).slice(0, 400);
if (body.includes('$body$') || excerpt.includes('$ex$')) throw new Error('quote tag collision');
const sql = `-- DAY 01 글 옮기기 (한 번만 실행)
insert into public.posts (title, study_date, category, body_html, excerpt, status)
values ('요청 한 번의 여정', '2026-12-02', '네트워크 실무 30일', $body$${body}$body$, $ex$${excerpt}$ex$, 'published');
`;
writeFileSync('supabase/seed-day01.run.sql', sql);
console.log('body', body.length, 'chars; tables', (body.match(/<table/g) || []).length,
  'pre', (body.match(/<pre/g) || []).length, 'links', (body.match(/<a /g) || []).length);
