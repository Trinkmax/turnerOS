-- ─────────────────────────────────────────────────────────────────────────────
-- Post-audit hardening (Supabase advisors).
-- 1) Trigger-only functions must not be callable via PostgREST RPC.
-- 2) A public bucket needs no broad SELECT policy for URL access; scope listing
--    to each owner's own folder so nobody can enumerate the whole bucket.
-- ─────────────────────────────────────────────────────────────────────────────

revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_user() from anon;
revoke all on function public.handle_new_user() from authenticated;

revoke all on function public.tenants_guard() from public;
revoke all on function public.tenants_guard() from anon;
revoke all on function public.tenants_guard() from authenticated;

drop policy if exists tenant_media_read on storage.objects;
create policy tenant_media_read_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'tenant-media'
    and (storage.foldername(name))[1] = (select public.current_tenant_id())::text
  );
