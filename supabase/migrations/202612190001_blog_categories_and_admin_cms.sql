-- Migration: Kategori blog, waktu baca otomatis, index publik, serta policy admin CMS lengkap.
-- Idempotent: aman dijalankan ulang di project Supabase baru maupun existing.

create table if not exists public.categories (
  slug text primary key check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) between 2 and 60),
  name text not null check (char_length(trim(name)) between 2 and 60),
  description text not null default '' check (char_length(description) <= 240),
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists categories_touch_updated_at on public.categories;
create trigger categories_touch_updated_at
  before update on public.categories
  for each row execute function public.touch_updated_at();

insert into public.categories (slug, name, description, sort_order)
values
  (
    'berita-ai',
    'Berita AI & Tech',
    'Berita terbaru seputar kecerdasan buatan, teknologi global, regulasi, dan perkembangan ekosistem digital Indonesia.',
    1
  ),
  (
    'vibe-coding',
    'Vibe Coding',
    'Panduan praktis membangun aplikasi dengan AI coding agent, tech stack modern, dan alur prompt-to-production.',
    2
  ),
  (
    'arsitektur-software',
    'Arsitektur Software',
    'Pembahasan mendalam seputar Monolith, Microservice, Monorepo, infrastruktur cloud, dan perancangan sistem berskala.',
    3
  ),
  (
    'video-ai',
    'Video & Kreatif AI',
    'Tutorial membuat dan mengedit video dengan AI untuk UMKM, edukasi, produktivitas tim, dan automasi konten.',
    4
  )
on conflict (slug) do nothing;

alter table public.posts
  add column if not exists category_slug text not null default 'berita-ai',
  add column if not exists reading_time_minutes integer not null default 1;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'posts_category_slug_fkey'
      and conrelid = 'public.posts'::regclass
  ) then
    alter table public.posts
      add constraint posts_category_slug_fkey
      foreign key (category_slug) references public.categories(slug)
      on update cascade on delete restrict;
  end if;
end
$$;

alter table public.posts
  drop constraint if exists posts_reading_time_minutes_check,
  add constraint posts_reading_time_minutes_check check (reading_time_minutes >= 1);

create or replace function public.compute_post_reading_time()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  cleaned text;
  word_count integer;
begin
  cleaned := pg_catalog.btrim(coalesce(new.content_md, ''));
  if cleaned = '' then
    new.reading_time_minutes := 1;
  else
    word_count := coalesce(
      pg_catalog.array_length(pg_catalog.regexp_split_to_array(cleaned, '\s+'), 1),
      0
    );
    new.reading_time_minutes := greatest(1, pg_catalog.ceil(word_count / 200.0)::integer);
  end if;
  return new;
end;
$$;

drop trigger if exists posts_compute_reading_time on public.posts;
create trigger posts_compute_reading_time
  before insert or update of content_md on public.posts
  for each row execute function public.compute_post_reading_time();

-- Backfill reading time pada seluruh artikel yang sudah ada.
update public.posts
set reading_time_minutes = case
  when pg_catalog.btrim(coalesce(content_md, '')) = '' then 1
  else greatest(
    1,
    pg_catalog.ceil(
      coalesce(
        pg_catalog.array_length(
          pg_catalog.regexp_split_to_array(pg_catalog.btrim(coalesce(content_md, '')), '\s+'),
          1
        ),
        0
      ) / 200.0
    )::integer
  )
end;

-- Backfill kategori artikel evergreen yang sudah ada; sisanya tetap di berita-ai.
update public.posts
set category_slug = 'vibe-coding'
where category_slug = 'berita-ai'
  and slug in ('top-5-tech-stack-vibe-coding-2026', 'tools-vibe-coding-terbaru-2026');

update public.posts
set category_slug = 'arsitektur-software'
where category_slug = 'berita-ai'
  and slug in ('ai-lokal-vs-ai-cloud-kapan-menjalankan-model-sendiri', 'penyedia-data-center-indonesia');

create index if not exists posts_published_category_idx
  on public.posts (category_slug, published_at desc)
  where status = 'published';

create index if not exists posts_tags_gin_idx
  on public.posts using gin (tags);

alter table public.categories enable row level security;

drop policy if exists "public reads categories" on public.categories;
create policy "public reads categories"
on public.categories for select to anon, authenticated
using (true);

drop policy if exists "admins insert categories" on public.categories;
create policy "admins insert categories"
on public.categories for insert to authenticated
with check (public.current_user_role() = 'admin');

drop policy if exists "admins update categories" on public.categories;
create policy "admins update categories"
on public.categories for update to authenticated
using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

drop policy if exists "admins delete categories" on public.categories;
create policy "admins delete categories"
on public.categories for delete to authenticated
using (public.current_user_role() = 'admin');

drop policy if exists "admins delete unpublished posts" on public.posts;
create policy "admins delete unpublished posts"
on public.posts for delete to authenticated
using (public.current_user_role() = 'admin' and status in ('draft', 'archived'));

drop policy if exists "editors delete blog media" on storage.objects;
create policy "editors delete blog media"
on storage.objects for delete to authenticated
using (bucket_id = 'blog-media' and public.current_user_role() in ('admin', 'editor'));

drop policy if exists "users update own display name" on public.profiles;
create policy "users update own display name"
on public.profiles for update to authenticated
using (id = auth.uid())
with check (id = auth.uid() and role = public.current_user_role());

comment on table public.categories is 'Kategori editorial blog Bahasa Indonesia utaraSU.';
comment on column public.posts.category_slug is 'Foreign key kategori artikel ke public.categories(slug).';
comment on column public.posts.reading_time_minutes is 'Estimasi waktu baca artikel dalam menit (asumsi 200 kata/menit).';
