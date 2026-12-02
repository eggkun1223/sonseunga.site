-- 학습 게시판 (sonseunga.site/edu) 스키마
-- 실행 전: __OWNER_ID__ 를 Authentication → Users 의 본인 User UID 로 바꾼다 (한 곳).
-- Supabase SQL Editor 에 통째로 붙여 넣고 Run. 여러 번 실행해도 안전하게 썼다.

-- 1) 주인 확인 함수: 로그인한 사람이 승아 님일 때만 true
create or replace function public.is_owner()
returns boolean
language sql
stable
set search_path = ''
as $$
  select auth.uid() = '__OWNER_ID__'::uuid
$$;

-- 2) 글 테이블
create table if not exists public.posts (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 1 and 200),
  study_date  date not null default ((now() at time zone 'Asia/Seoul')::date),
  category    text not null check (char_length(category) between 1 and 40),
  body_html   text not null default '' check (char_length(body_html) <= 500000),
  excerpt     text not null default '' check (char_length(excerpt) <= 400),
  status      text not null default 'draft' check (status in ('draft', 'published')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists posts_order_idx on public.posts (study_date desc, created_at desc);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end
$$;

drop trigger if exists posts_touch on public.posts;
create trigger posts_touch before update on public.posts
  for each row execute function public.touch_updated_at();

-- 3) 권한 (RLS): 읽기는 발행 글만 누구나, 초안·쓰기·수정·삭제는 주인만
alter table public.posts enable row level security;

drop policy if exists "posts read" on public.posts;
create policy "posts read" on public.posts
  for select using (status = 'published' or public.is_owner());

drop policy if exists "posts insert" on public.posts;
create policy "posts insert" on public.posts
  for insert to authenticated with check (public.is_owner());

drop policy if exists "posts update" on public.posts;
create policy "posts update" on public.posts
  for update to authenticated using (public.is_owner()) with check (public.is_owner());

drop policy if exists "posts delete" on public.posts;
create policy "posts delete" on public.posts
  for delete to authenticated using (public.is_owner());

-- 4) 이미지 저장소: 공개 읽기, 2MB, 이미지 형식만, 올리기·바꾸기·지우기는 주인만
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('edu-images', 'edu-images', true, 2097152, array['image/webp', 'image/png', 'image/jpeg', 'image/gif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "edu images insert" on storage.objects;
create policy "edu images insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'edu-images' and public.is_owner());

drop policy if exists "edu images update" on storage.objects;
create policy "edu images update" on storage.objects
  for update to authenticated using (bucket_id = 'edu-images' and public.is_owner())
  with check (bucket_id = 'edu-images' and public.is_owner());

drop policy if exists "edu images delete" on storage.objects;
create policy "edu images delete" on storage.objects
  for delete to authenticated using (bucket_id = 'edu-images' and public.is_owner());

-- 5) 테이블 접근 권한 (최근 프로젝트는 자동으로 주지 않음). 실제 허용 범위는 위 RLS가 정한다.
grant usage on schema public to anon, authenticated;
grant select on public.posts to anon, authenticated;
grant insert, update, delete on public.posts to authenticated;
grant execute on function public.is_owner() to anon, authenticated;
