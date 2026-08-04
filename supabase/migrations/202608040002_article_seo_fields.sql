alter table public.posts
  add column if not exists social_image_path text,
  add column if not exists social_image_alt text,
  add column if not exists author_name text not null default 'Tim utaraSU';

alter table public.posts
  drop constraint if exists posts_author_name_length,
  add constraint posts_author_name_length check (char_length(trim(author_name)) between 2 and 80),
  drop constraint if exists posts_social_image_alt,
  add constraint posts_social_image_alt check (status <> 'published' or social_image_path is null or nullif(trim(social_image_alt), '') is not null);

comment on column public.posts.social_image_path is 'Optional 1200x630 raster image for Open Graph and social previews.';
comment on column public.posts.author_name is 'Public author name used in the article byline and BlogPosting structured data.';
