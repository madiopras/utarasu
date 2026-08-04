create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 80),
  role text not null default 'editor' check (role in ('admin', 'editor')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) between 3 and 160),
  title text not null check (char_length(title) between 3 and 140),
  excerpt text not null default '',
  content_md text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  cover_image_path text,
  cover_image_alt text,
  social_image_path text,
  social_image_alt text,
  tags text[] not null default '{}',
  seo_title text,
  seo_description text,
  author_name text not null default 'Tim utaraSU' check (char_length(trim(author_name)) between 2 and 80),
  author_id uuid not null references public.profiles(id) on delete restrict,
  updated_by uuid not null references public.profiles(id) on delete restrict,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint published_content_complete check (
    status <> 'published' or (
      published_at is not null
      and char_length(trim(excerpt)) between 20 and 320
      and char_length(trim(content_md)) > 0
      and (cover_image_path is null or nullif(trim(cover_image_alt), '') is not null)
      and (social_image_path is null or nullif(trim(social_image_alt), '') is not null)
    )
  )
);

create index if not exists posts_published_at_idx on public.posts (published_at desc) where status = 'published';
create index if not exists posts_updated_at_idx on public.posts (updated_at desc);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at before update on public.profiles for each row execute function public.touch_updated_at();
drop trigger if exists posts_touch_updated_at on public.posts;
create trigger posts_touch_updated_at before update on public.posts for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)), 'editor');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid();
$$;

alter table public.profiles enable row level security;
alter table public.posts enable row level security;

create policy "profiles read own"
on public.profiles for select to authenticated
using (id = auth.uid() or public.current_user_role() = 'admin');

create policy "admins update profiles"
on public.profiles for update to authenticated
using (public.current_user_role() = 'admin')
with check (public.current_user_role() = 'admin');

create policy "public reads published posts"
on public.posts for select to anon, authenticated
using ((status = 'published' and published_at is not null and published_at <= now()) or public.current_user_role() in ('admin', 'editor'));

create policy "editors create posts"
on public.posts for insert to authenticated
with check (public.current_user_role() in ('admin', 'editor') and author_id = auth.uid() and updated_by = auth.uid());

create policy "editors update posts"
on public.posts for update to authenticated
using (public.current_user_role() in ('admin', 'editor'))
with check (public.current_user_role() in ('admin', 'editor') and updated_by = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('blog-media', 'blog-media', true, 5000000, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "public reads blog media"
on storage.objects for select to public
using (bucket_id = 'blog-media');

create policy "editors upload blog media"
on storage.objects for insert to authenticated
with check (bucket_id = 'blog-media' and public.current_user_role() in ('admin', 'editor'));

create policy "editors update blog media"
on storage.objects for update to authenticated
using (bucket_id = 'blog-media' and public.current_user_role() in ('admin', 'editor'))
with check (bucket_id = 'blog-media' and public.current_user_role() in ('admin', 'editor'));

comment on table public.posts is 'Bahasa Indonesia blog posts only; marketing translations remain source-controlled.';
