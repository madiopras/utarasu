<!-- Hallmark · pre-emit critique: P5 H5 E5 S5 R5 V4 -->

# Data Scheme — Website & CMS utaraSU

Status: Draft baseline v1  
Database: PostgreSQL melalui Supabase

## 1. Prinsip

- Schema publik hanya mendukung kebutuhan MVP.
- Draft bersifat private by default.
- Soft archive lebih aman daripada hard delete.
- Database menegakkan integritas; validasi UI bukan satu-satunya perlindungan.
- Timestamp disimpan dalam `timestamptz` dan ditampilkan sesuai locale.
- Primary key menggunakan UUID.
- Konten artikel disimpan sebagai Markdown plaintext; HTML mentah ditolak saat render.
- Blog tetap Bahasa Indonesia sehingga schema post tidak memiliki `locale`, translation group, atau kolom konten Inggris.

## 2. Entity relationship

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : has
    PROFILES ||--o{ POSTS : authors
    PROFILES ||--o{ POSTS : updates
    PROFILES ||--o{ POST_REVISIONS : creates
    POSTS ||--o{ POST_REVISIONS : records
    PROFILES ||--o{ CONTACT_SUBMISSIONS : handles

    PROFILES {
      uuid id PK
      text display_name
      text role
      timestamptz created_at
      timestamptz updated_at
    }
    POSTS {
      uuid id PK
      text slug UK
      text title
      text excerpt
      text content_md
      text status
      uuid author_id FK
      uuid updated_by FK
      timestamptz published_at
      timestamptz created_at
      timestamptz updated_at
    }
    POST_REVISIONS {
      uuid id PK
      uuid post_id FK
      integer revision_no
      jsonb snapshot
      uuid created_by FK
      timestamptz created_at
    }
    CONTACT_SUBMISSIONS {
      uuid id PK
      text name
      text organization
      text contact_email
      text interest
      text message
      text status
      timestamptz created_at
    }
```

`post_revisions` dan penyimpanan lead dapat diaktifkan pada MVP bila effort tersedia. Jika tidak, revision masuk fase lanjutan dan form kontak hanya meneruskan payload ke tujuan lead tanpa menyimpan isi di database.

## 3. Enum/constraint konseptual

```sql
post_status  = 'draft' | 'published' | 'archived'
profile_role = 'admin' | 'editor'
lead_status  = 'new' | 'contacted' | 'closed' | 'spam'
```

Implementasi boleh memakai PostgreSQL enum atau `text` + `check constraint`. Migration harus eksplisit dan dapat diulang.

## 4. Tabel `profiles`

Memperluas `auth.users`; tidak menyimpan password.

| Column | Type | Null | Aturan |
| --- | --- | --- | --- |
| `id` | `uuid` | no | PK dan FK ke `auth.users.id`, cascade delete ditinjau ketat |
| `display_name` | `text` | no | 2–80 karakter |
| `role` | `text` | no | default `editor`, check enum |
| `created_at` | `timestamptz` | no | default `now()` |
| `updated_at` | `timestamptz` | no | diubah trigger |

Policy:

- User dapat membaca profil sendiri.
- Admin dapat membaca semua profil dan mengubah role.
- Editor tidak dapat meningkatkan role sendiri.
- Insert profil berasal dari proses undangan/trigger tepercaya.

## 5. Tabel `posts`

Seluruh record pada tabel ini adalah artikel Bahasa Indonesia. Bilingual marketing copy hidup di source-controlled typed dictionaries dan tidak masuk database CMS.

| Column | Type | Null | Aturan |
| --- | --- | --- | --- |
| `id` | `uuid` | no | PK, default UUID generator |
| `slug` | `text` | no | unique, lowercase kebab-case, 3–160 karakter |
| `title` | `text` | no | 3–140 karakter |
| `excerpt` | `text` | no | 20–320 karakter saat publish |
| `content_md` | `text` | no | tidak kosong saat publish |
| `status` | `text` | no | default `draft`, check enum |
| `cover_image_path` | `text` | yes | path Storage, bukan arbitrary URL untuk upload admin |
| `cover_image_alt` | `text` | yes | wajib saat cover tersedia dan post publish |
| `social_image_path` | `text` | yes | raster 1200 × 630 untuk Open Graph/social preview |
| `social_image_alt` | `text` | yes | wajib saat social image tersedia |
| `tags` | `text[]` | no | default empty array, normalized lowercase |
| `seo_title` | `text` | yes | maksimum sekitar 60 karakter; fallback title |
| `seo_description` | `text` | yes | 50–160 karakter saat publish; fallback excerpt |
| `author_name` | `text` | no | 2–80 karakter; tampil pada byline dan JSON-LD |
| `author_id` | `uuid` | no | FK `profiles.id`, restrict delete |
| `updated_by` | `uuid` | no | FK `profiles.id`, restrict delete |
| `published_at` | `timestamptz` | yes | wajib jika published |
| `created_at` | `timestamptz` | no | default `now()` |
| `updated_at` | `timestamptz` | no | trigger |

Constraints penting:

```sql
check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
check (status <> 'published' or published_at is not null)
check (cover_image_path is null or nullif(trim(cover_image_alt), '') is not null)
check (social_image_path is null or nullif(trim(social_image_alt), '') is not null)
unique (slug)
```

Index:

- Unique B-tree pada `slug`.
- Partial index pada `(published_at desc)` ketika `status = 'published'`.
- GIN pada `tags` hanya jika filtering tag masuk implementasi.
- B-tree pada `updated_at desc` untuk dashboard admin.

Public query contract:

```text
status = published
published_at is not null
published_at <= now()
order by published_at desc
```

## 6. Tabel `post_revisions` — opsional tetapi direkomendasikan

| Column | Type | Null | Aturan |
| --- | --- | --- | --- |
| `id` | `uuid` | no | PK |
| `post_id` | `uuid` | no | FK posts, cascade delete hanya jika hard delete backend disetujui |
| `revision_no` | `integer` | no | naik per post |
| `snapshot` | `jsonb` | no | title, excerpt, content, SEO, tags, cover, status sebelumnya |
| `created_by` | `uuid` | no | FK profiles |
| `created_at` | `timestamptz` | no | default `now()` |

Unique `(post_id, revision_no)`. Snapshot dibuat sebelum update publish atau perubahan signifikan, bukan setiap ketikan.

## 7. Tabel `contact_submissions` — keputusan retensi diperlukan

| Column | Type | Null | Aturan |
| --- | --- | --- | --- |
| `id` | `uuid` | no | PK |
| `name` | `text` | no | 2–100 karakter |
| `organization` | `text` | yes | maksimum 150 karakter |
| `contact_email` | `text` | yes | email valid; email atau WhatsApp wajib |
| `contact_phone` | `text` | yes | normalized, email atau WhatsApp wajib |
| `interest` | `text` | no | allowlist sektor/solusi/other |
| `message` | `text` | no | 10–3000 karakter |
| `consent_at` | `timestamptz` | no | bukti consent |
| `status` | `text` | no | default `new` |
| `source_path` | `text` | no | route asal, bukan referrer penuh sensitif |
| `created_at` | `timestamptz` | no | default `now()` |

Anonymous tidak mendapat akses langsung ke tabel. Insert dilakukan oleh server function setelah validation dan anti-spam. Hanya admin dapat membaca; editor tidak perlu akses default. Retention period dan penghapusan harus disetujui sebelum production.

## 8. Storage

Bucket: `blog-media`.

Path convention:

```text
blog-media/{post_id}/{uuid}.{ext}
```

Policy:

- Public dapat membaca media yang direferensikan post published.
- Editor/admin dapat upload pada folder post yang dikelola.
- Upload wajib allowlist MIME dan size limit.
- SVG cover diterima maksimal 1 MB setelah sanitasi script, event handler, media eksternal, `foreignObject`, inline style, dan URL eksternal; viewBox wajib 16:9.
- Gambar sosial wajib raster JPEG/PNG/WebP tepat 1200 × 630 px dan maksimal 2 MB.
- File archive tidak otomatis dihapus agar rollback aman; cleanup menjadi maintenance task.

## 9. Row Level Security matrix

| Resource/action | Anonymous | Editor | Admin |
| --- | --- | --- | --- |
| Read published posts | allow | allow | allow |
| Read draft/archived posts | deny | allow | allow |
| Create posts | deny | allow | allow |
| Update own/assigned posts | deny | allow | allow |
| Publish/archive posts | deny | allow | allow |
| Hard delete posts | deny | deny | service/admin backend only |
| Read profiles | deny | own | all |
| Change roles | deny | deny | allow |
| Submit contact | via function | via function | via function |
| Read contacts | deny | deny default | allow |

Policy final harus diuji menggunakan anonymous key dan sesi editor/admin nyata. “Route guard” di React tidak dianggap sebagai keamanan data.

## 10. Draft SQL outline

```sql
create table public.posts (...);
alter table public.posts enable row level security;

create policy "public reads published posts"
on public.posts for select
to anon
using (
  status = 'published'
  and published_at is not null
  and published_at <= now()
);
```

Outline ini bukan migration siap jalan. Nama function role check, trigger timestamp, dan policy write harus dibuat serta diuji pada fase backend.

## 11. Type contracts frontend

```ts
type PostStatus = 'draft' | 'published' | 'archived';

interface PostSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  tags: string[];
  authorName: string;
  publishedAt: string;
}

interface PostDraft extends Omit<PostSummary, 'publishedAt' | 'authorName'> {
  contentMd: string;
  status: PostStatus;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
  updatedAt: string;
}
```

Types dihasilkan dari schema Supabase bila tooling tersedia; adapter tetap memetakan snake_case database ke model UI yang konsisten.
