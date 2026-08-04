update storage.buckets
set
  file_size_limit = 5000000,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml']
where id = 'blog-media';

comment on table public.posts is 'Blog Bahasa Indonesia; cover accepts sanitized SVG and validated 16:9 raster images.';
