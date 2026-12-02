// Supabase 호출을 한곳에. 권한은 DB(RLS)가 막고, 여기서는 화면에 필요한 모양으로만 바꾼다.
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY, OWNER_ID, BUCKET } from './config.js';
import { sanitizeHtml } from './lib/sanitize.js';
import { excerptFromHtml } from './lib/text.js';
import { imageKey } from './lib/image.js';

export const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true },
});

const LIST_COLS = 'id,title,study_date,category,excerpt,status,created_at';
const fail = (error) => { if (error) throw error; };

export async function getSession() {
  const { data } = await client.auth.getSession();
  return data.session || null;
}
export const isOwner = (session) => !!session && session.user?.id === OWNER_ID;

export async function signIn(email, password) {
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error('이메일 또는 비밀번호가 맞지 않아요');
}
export async function signOut() { await client.auth.signOut(); }

export async function listPosts() {
  const { data, error } = await client.from('posts').select(LIST_COLS)
    .order('study_date', { ascending: false }).order('created_at', { ascending: false });
  fail(error);
  return data;
}

export async function getPost(id) {
  const { data, error } = await client.from('posts').select(`${LIST_COLS},body_html`).eq('id', id).maybeSingle();
  fail(error);
  return data;
}

export const clean = (html) => sanitizeHtml(html, { imageOrigin: SUPABASE_URL });

export async function savePost({ id, title, study_date, category, body_html, status }) {
  const body = clean(body_html);
  const row = { title: title.trim(), study_date, category: category.trim(), body_html: body, excerpt: excerptFromHtml(body), status };
  const q = id ? client.from('posts').update(row).eq('id', id) : client.from('posts').insert(row);
  const { data, error } = await q.select('id').single();
  fail(error);
  return data.id;
}

export async function deletePost(id) {
  const { error } = await client.from('posts').delete().eq('id', id);
  fail(error);
}

export async function uploadImage(blob) {
  const key = imageKey(new Date(), crypto.randomUUID());
  const { error } = await client.storage.from(BUCKET).upload(key, blob, { contentType: 'image/webp', upsert: false });
  fail(error);
  return client.storage.from(BUCKET).getPublicUrl(key).data.publicUrl;
}

// 임시저장 글 여러 개를 한 번에 발행 (RLS가 주인만 허용). 실제로 바뀐 개수를 돌려준다.
export async function publishPosts(ids) {
  if (!ids.length) return 0;
  const { data, error } = await client.from('posts').update({ status: 'published' })
    .in('id', ids).eq('status', 'draft').select('id');
  fail(error);
  return data.length;
}
