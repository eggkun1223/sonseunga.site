// 로그인 없이(공개 키만으로) 할 수 있는 일이 읽기뿐인지 실제로 확인한다.
// 사용: node scripts/rls-check.mjs   → 항목마다 OK/FAIL, 하나라도 FAIL이면 종료 코드 1
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY, BUCKET } from '../src/config.js';

const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok, detail });

const { data: before } = await sb.from('posts').select('id,title,status');
check('발행 글 읽기 가능', Array.isArray(before) && before.length > 0, `${before?.length ?? 0}개`);
check('초안은 안 보임', (before || []).every((p) => p.status === 'published'));

{
  const { data, error } = await sb.from('posts').insert({ title: 'rls-check', category: 'x', status: 'published' }).select();
  check('글 쓰기 거부', !!error && !data, error?.message);
}
const target = before?.[0];
if (target) {
  const { data, error } = await sb.from('posts').update({ title: 'hacked' }).eq('id', target.id).select();
  check('글 수정 거부', !!error || (Array.isArray(data) && data.length === 0), error?.message || `${data?.length}행`);
  const { data: d2, error: e2 } = await sb.from('posts').delete().eq('id', target.id).select();
  check('글 삭제 거부', !!e2 || (Array.isArray(d2) && d2.length === 0), e2?.message || `${d2?.length}행`);
  const { data: after } = await sb.from('posts').select('id,title').eq('id', target.id).single();
  check('글이 그대로 남음', after?.title === target.title, after?.title);
}
{
  const blob = new Blob([new Uint8Array([82, 73, 70, 70])], { type: 'image/webp' });
  const { error } = await sb.storage.from(BUCKET).upload(`rls-check/${Date.now()}.webp`, blob, { contentType: 'image/webp' });
  check('이미지 업로드 거부', !!error, error?.message);
}
{
  const { data } = await sb.storage.from(BUCKET).list('');
  console.log(`참고: 비로그인 저장소 목록 ${data?.length ?? 0}개 (공개 버킷이라 파일 주소를 알면 이미지 읽기는 가능 — 의도)`);
}
{
  const { error } = await sb.auth.signUp({ email: `rls-check-${Date.now()}@example.com`, password: 'Xx-' + crypto.randomUUID() });
  check('새 가입 거부', !!error, error?.message);
}
{
  const { data, error } = await sb.rpc('is_owner');
  check('비로그인은 주인 아님 (null도 RLS에서 거부로 처리)', !error && data !== true, error?.message || String(data));
}

for (const r of results) console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${r.name}${r.detail ? ' — ' + r.detail : ''}`);
process.exit(results.every((r) => r.ok) ? 0 : 1);
