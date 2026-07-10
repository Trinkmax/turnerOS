-- Change the platform operator (admin) to ignacio.baldovino@hotmail.com.
-- Keep in sync with PLATFORM.adminEmail in lib/platform.ts.
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce(auth.jwt() ->> 'email', '') = 'ignacio.baldovino@hotmail.com';
$$;
