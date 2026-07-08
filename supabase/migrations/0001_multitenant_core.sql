-- ─────────────────────────────────────────────────────────────────────────────
-- turnerOS · Multitenant core schema
-- One barber = one tenant (owner). Every barber loads their own brand, media,
-- location, services and hours. Public pages resolve by slug (turneros.net/<slug>).
-- ─────────────────────────────────────────────────────────────────────────────

create extension if not exists citext;

-- ── helpers ──────────────────────────────────────────────────────────────────

-- bump updated_at on any row update
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Is the current session the platform operator (studios.system)?
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce(auth.jwt() ->> 'email', '') = 'barberos.system@gmail.com';
$$;

revoke all on function public.is_platform_admin() from public;
revoke all on function public.is_platform_admin() from anon;
grant execute on function public.is_platform_admin() to authenticated;

-- ── reserved slugs (cannot be claimed by a barber) ───────────────────────────
create table if not exists public.reserved_slugs (
  slug citext primary key
);

insert into public.reserved_slugs (slug) values
  ('login'),('signup'),('sign-up'),('register'),('logout'),('signout'),('signin'),
  ('panel'),('admin'),('pago'),('pagos'),('billing'),('checkout'),
  ('api'),('app'),('www'),('mail'),('ftp'),('cdn'),('static'),('assets'),('public'),
  ('soporte'),('support'),('ayuda'),('help'),('contacto'),('contact'),
  ('about'),('acerca'),('terms'),('terminos'),('privacy'),('privacidad'),('legal'),
  ('dashboard'),('account'),('cuenta'),('settings'),('config'),('ajustes'),
  ('new'),('nuevo'),('crear'),('create'),('auth'),('callback'),('oauth'),
  ('turneros'),('turnos'),('turno'),('studios'),('studiossystem'),
  ('index'),('home'),('inicio'),('favicon'),('robots'),('sitemap'),('manifest'),
  ('_next'),('next'),('vercel'),('supabase'),('null'),('undefined'),('root')
on conflict (slug) do nothing;

-- ── tenants (the barbershop) ─────────────────────────────────────────────────
create table if not exists public.tenants (
  id                 uuid primary key default gen_random_uuid(),
  owner_id           uuid not null unique references auth.users(id) on delete cascade,
  slug               citext not null unique,
  status             text not null default 'pending'
                       check (status in ('pending','active','suspended')),
  paid_until         date,

  -- branding
  barber_name        text not null default '',
  studio_name        text not null default '',
  tagline            text not null default 'Cortes con identidad',
  bio                text not null default '',
  accent_hex         text not null default '#c9c8cf',

  -- contact / location
  whatsapp           text not null default '',
  instagram          text not null default '',
  address_line       text not null default '',
  city               text not null default '',
  maps_query         text not null default '',
  timezone           text not null default 'America/Argentina/Cordoba',

  -- media (public Storage URLs)
  logo_url           text,
  hero_video_url     text,
  hero_poster_url    text,

  -- booking config
  booking_window_days integer not null default 21
                        check (booking_window_days between 1 and 120),
  -- per-weekday hours. key "0"=Sunday … "6"=Saturday.
  -- { open:bool, interval:int(min), ranges:[{from:"HH:MM", to:"HH:MM"}] }
  hours              jsonb not null default '{
    "0": {"open": false, "interval": 30, "ranges": []},
    "1": {"open": true,  "interval": 30, "ranges": [{"from":"09:00","to":"13:00"},{"from":"16:00","to":"20:00"}]},
    "2": {"open": true,  "interval": 30, "ranges": [{"from":"09:00","to":"13:00"},{"from":"16:00","to":"20:00"}]},
    "3": {"open": true,  "interval": 30, "ranges": [{"from":"09:00","to":"13:00"},{"from":"16:00","to":"20:00"}]},
    "4": {"open": true,  "interval": 30, "ranges": [{"from":"09:00","to":"13:00"},{"from":"16:00","to":"20:00"}]},
    "5": {"open": true,  "interval": 30, "ranges": [{"from":"09:00","to":"13:00"},{"from":"16:00","to":"20:00"}]},
    "6": {"open": true,  "interval": 30, "ranges": [{"from":"09:00","to":"13:00"}]}
  }'::jsonb,

  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),

  constraint tenants_slug_format
    check ((slug)::text ~ '^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$')
);

create index if not exists tenants_status_idx on public.tenants (status);

drop trigger if exists tenants_set_updated_at on public.tenants;
create trigger tenants_set_updated_at
  before update on public.tenants
  for each row execute function public.set_updated_at();

-- Owners may edit their brand, but NOT self-activate (status / paid_until) or
-- claim a reserved slug. Only the platform admin can grant paid status.
create or replace function public.tenants_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (select 1 from public.reserved_slugs r where r.slug = new.slug) then
    raise exception 'slug_reserved';
  end if;

  if tg_op = 'UPDATE' and not public.is_platform_admin() then
    new.status     := old.status;
    new.paid_until := old.paid_until;
  end if;

  return new;
end;
$$;

drop trigger if exists tenants_guard_ins on public.tenants;
create trigger tenants_guard_ins
  before insert on public.tenants
  for each row execute function public.tenants_guard();

drop trigger if exists tenants_guard_upd on public.tenants;
create trigger tenants_guard_upd
  before update on public.tenants
  for each row execute function public.tenants_guard();

-- Resolve the tenant owned by the current session (used by child-table RLS).
create or replace function public.current_tenant_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.tenants where owner_id = auth.uid();
$$;

revoke all on function public.current_tenant_id() from public;
revoke all on function public.current_tenant_id() from anon;
grant execute on function public.current_tenant_id() to authenticated;

-- ── services ─────────────────────────────────────────────────────────────────
create table if not exists public.services (
  id           uuid primary key default gen_random_uuid(),
  tenant_id    uuid not null references public.tenants(id) on delete cascade,
  name         text not null,
  description  text,
  price_ars    integer,
  duration_min integer not null default 40 check (duration_min between 5 and 480),
  sort_order   integer not null default 0,
  active       boolean not null default true,
  created_at   timestamptz not null default now()
);
create index if not exists services_tenant_idx on public.services (tenant_id, sort_order);

-- ── appointments ─────────────────────────────────────────────────────────────
create table if not exists public.appointments (
  id               uuid primary key default gen_random_uuid(),
  tenant_id        uuid not null references public.tenants(id) on delete cascade,
  client_name      text not null,
  client_phone     text not null,
  service_id       uuid references public.services(id) on delete set null,
  service_name     text,
  appointment_date date not null,
  appointment_time time not null,
  status           text not null default 'confirmed'
                     check (status in ('confirmed','cancelled','done','no_show')),
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- One active booking per tenant per slot (cancelled frees it).
create unique index if not exists appointments_active_slot_uidx
  on public.appointments (tenant_id, appointment_date, appointment_time)
  where status <> 'cancelled';

create index if not exists appointments_tenant_date_idx
  on public.appointments (tenant_id, appointment_date);

drop trigger if exists appointments_set_updated_at on public.appointments;
create trigger appointments_set_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

-- ── blocked_slots (a slot when block_time set, or a whole day when null) ──────
create table if not exists public.blocked_slots (
  id         uuid primary key default gen_random_uuid(),
  tenant_id  uuid not null references public.tenants(id) on delete cascade,
  block_date date not null,
  block_time time,
  reason     text,
  created_at timestamptz not null default now()
);
create index if not exists blocked_slots_tenant_date_idx
  on public.blocked_slots (tenant_id, block_date);

-- ── gallery (the barber's work: photos + reels) ──────────────────────────────
create table if not exists public.gallery (
  id         uuid primary key default gen_random_uuid(),
  tenant_id  uuid not null references public.tenants(id) on delete cascade,
  type       text not null default 'image' check (type in ('image','video')),
  url        text not null,
  poster_url text,
  portrait   boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists gallery_tenant_idx on public.gallery (tenant_id, sort_order);
