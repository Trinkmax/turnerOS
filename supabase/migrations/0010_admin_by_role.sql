-- Operator (admin) is identified by a server-set role claim, not a hardcoded
-- email. `app_metadata` is only writable with the service role (or SQL), is
-- signed into the JWT, and can't be self-assigned by users.
--
-- Grant admin:   update auth.users set raw_app_meta_data =
--                  coalesce(raw_app_meta_data,'{}'::jsonb) || '{"role":"admin"}'::jsonb
--                where email = '<email>';   (user must re-login to refresh the token)
-- Revoke admin:  update auth.users set raw_app_meta_data = raw_app_meta_data - 'role'
--                where email = '<email>';
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin';
$$;
