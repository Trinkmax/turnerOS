-- ─────────────────────────────────────────────────────────────────────────────
-- Row Level Security. Anon NEVER reads these tables directly — all public reads
-- go through SECURITY DEFINER RPCs (0003). The authenticated barber only ever
-- sees their own tenant's rows; the platform admin manages tenant status.
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.tenants        enable row level security;
alter table public.services       enable row level security;
alter table public.appointments   enable row level security;
alter table public.blocked_slots  enable row level security;
alter table public.gallery        enable row level security;
alter table public.reserved_slugs enable row level security;

-- Grants (RLS still applies on top). Anon gets NOTHING on base tables.
grant select, insert, update, delete on public.tenants       to authenticated;
grant select, insert, update, delete on public.services      to authenticated;
grant select, insert, update, delete on public.appointments  to authenticated;
grant select, insert, update, delete on public.blocked_slots to authenticated;
grant select, insert, update, delete on public.gallery       to authenticated;

-- ── tenants ──────────────────────────────────────────────────────────────────
-- Read: owner sees their own (any status); admin sees all.
drop policy if exists tenants_select on public.tenants;
create policy tenants_select on public.tenants
  for select to authenticated
  using (owner_id = (select auth.uid()) or public.is_platform_admin());

-- Update: owner edits their brand; admin edits anything. The BEFORE UPDATE
-- trigger (tenants_guard) prevents owners from touching status / paid_until.
drop policy if exists tenants_update on public.tenants;
create policy tenants_update on public.tenants
  for update to authenticated
  using (owner_id = (select auth.uid()) or public.is_platform_admin())
  with check (owner_id = (select auth.uid()) or public.is_platform_admin());

-- Delete: admin only. (Tenant rows are otherwise created by the signup trigger.)
drop policy if exists tenants_delete on public.tenants;
create policy tenants_delete on public.tenants
  for delete to authenticated
  using (public.is_platform_admin());

-- ── child tables: scoped to the owner's tenant ───────────────────────────────
drop policy if exists services_owner_all on public.services;
create policy services_owner_all on public.services
  for all to authenticated
  using (tenant_id = (select public.current_tenant_id()))
  with check (tenant_id = (select public.current_tenant_id()));

drop policy if exists appointments_owner_all on public.appointments;
create policy appointments_owner_all on public.appointments
  for all to authenticated
  using (tenant_id = (select public.current_tenant_id()))
  with check (tenant_id = (select public.current_tenant_id()));

drop policy if exists blocked_slots_owner_all on public.blocked_slots;
create policy blocked_slots_owner_all on public.blocked_slots
  for all to authenticated
  using (tenant_id = (select public.current_tenant_id()))
  with check (tenant_id = (select public.current_tenant_id()));

drop policy if exists gallery_owner_all on public.gallery;
create policy gallery_owner_all on public.gallery
  for all to authenticated
  using (tenant_id = (select public.current_tenant_id()))
  with check (tenant_id = (select public.current_tenant_id()));

-- reserved_slugs: readable by the signup flow (slug availability RPC is definer,
-- but keep a read policy for authenticated tooling). No writes from clients.
drop policy if exists reserved_read on public.reserved_slugs;
create policy reserved_read on public.reserved_slugs
  for select to authenticated
  using (true);
