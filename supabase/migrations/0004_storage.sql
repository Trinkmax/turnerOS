-- ─────────────────────────────────────────────────────────────────────────────
-- Storage: one public bucket for all tenant media. Objects live under a folder
-- named after the tenant id: `<tenant_id>/logo.png`, `<tenant_id>/hero.mp4`,
-- `<tenant_id>/gallery/<uuid>.jpg`. Only the tenant's owner may write there.
-- ─────────────────────────────────────────────────────────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'tenant-media',
  'tenant-media',
  true,
  52428800, -- 50 MB (covers short reels)
  array['image/png','image/jpeg','image/jpg','image/webp','image/avif','video/mp4','video/webm','video/quicktime']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Public read (bucket is public; explicit policy for clarity/robustness).
drop policy if exists tenant_media_read on storage.objects;
create policy tenant_media_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'tenant-media');

-- Writes: only into your own tenant's folder.
drop policy if exists tenant_media_insert on storage.objects;
create policy tenant_media_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'tenant-media'
    and (storage.foldername(name))[1] = (select public.current_tenant_id())::text
  );

drop policy if exists tenant_media_update on storage.objects;
create policy tenant_media_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'tenant-media'
    and (storage.foldername(name))[1] = (select public.current_tenant_id())::text
  )
  with check (
    bucket_id = 'tenant-media'
    and (storage.foldername(name))[1] = (select public.current_tenant_id())::text
  );

drop policy if exists tenant_media_delete on storage.objects;
create policy tenant_media_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'tenant-media'
    and (storage.foldername(name))[1] = (select public.current_tenant_id())::text
  );
