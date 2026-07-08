-- ─────────────────────────────────────────────────────────────────────────────
-- Public RPCs (SECURITY DEFINER). The ONLY surface anon touches. No client PII
-- is ever exposed. Slot generation here MUST mirror lib/slots.ts on the client.
-- ─────────────────────────────────────────────────────────────────────────────

-- Generate a day's start-times from a tenant's `hours` config for weekday p_dow
-- (0=Sunday … 6=Saturday). For each range: start at `from`, step `interval`
-- minutes while strictly before `to`.
create or replace function public._day_slots(p_hours jsonb, p_dow int)
returns time[]
language plpgsql
immutable
set search_path = public
as $$
declare
  v_day      jsonb := p_hours -> p_dow::text;
  v_interval int;
  v_range    jsonb;
  v_from     time;
  v_to       time;
  v_t        time;
  v_out      time[] := '{}';
begin
  if v_day is null or coalesce((v_day->>'open')::boolean, false) = false then
    return '{}';
  end if;
  v_interval := greatest(coalesce((v_day->>'interval')::int, 30), 5);

  for v_range in
    select value from jsonb_array_elements(coalesce(v_day->'ranges', '[]'::jsonb)) as value
  loop
    begin
      v_from := (v_range->>'from')::time;
      v_to   := (v_range->>'to')::time;
    exception when others then
      continue;
    end;
    if v_from is null or v_to is null or v_from >= v_to then
      continue;
    end if;
    v_t := v_from;
    while v_t < v_to loop
      v_out := array_append(v_out, v_t);
      v_t := v_t + make_interval(mins => v_interval);
    end loop;
  end loop;

  select coalesce(array_agg(distinct s order by s), '{}') into v_out from unnest(v_out) s;
  return v_out;
end;
$$;
revoke all on function public._day_slots(jsonb, int) from public;

-- Is this slug free to claim? (format ok · not reserved · not taken)
create or replace function public.slug_available(p_slug citext)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    (p_slug)::text ~ '^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$'
    and not exists (select 1 from public.reserved_slugs r where r.slug = p_slug)
    and not exists (select 1 from public.tenants t where t.slug = p_slug);
$$;

-- Full public payload for a barber page, or a minimal marker while pending, or
-- null when the slug does not exist.
create or replace function public.get_public_tenant(p_slug citext)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_tenant public.tenants%rowtype;
begin
  select * into v_tenant from public.tenants where slug = p_slug;
  if v_tenant.id is null then
    return null;
  end if;

  if v_tenant.status <> 'active' then
    return jsonb_build_object('status', v_tenant.status, 'slug', v_tenant.slug::text);
  end if;

  return jsonb_build_object(
    'status', 'active',
    'tenant', jsonb_build_object(
      'id', v_tenant.id,
      'slug', v_tenant.slug::text,
      'barber_name', v_tenant.barber_name,
      'studio_name', v_tenant.studio_name,
      'tagline', v_tenant.tagline,
      'bio', v_tenant.bio,
      'accent_hex', v_tenant.accent_hex,
      'whatsapp', v_tenant.whatsapp,
      'instagram', v_tenant.instagram,
      'address_line', v_tenant.address_line,
      'city', v_tenant.city,
      'maps_query', v_tenant.maps_query,
      'timezone', v_tenant.timezone,
      'logo_url', v_tenant.logo_url,
      'hero_video_url', v_tenant.hero_video_url,
      'hero_poster_url', v_tenant.hero_poster_url,
      'booking_window_days', v_tenant.booking_window_days,
      'hours', v_tenant.hours
    ),
    'services', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'description', s.description,
        'price_ars', s.price_ars, 'duration_min', s.duration_min,
        'sort_order', s.sort_order, 'active', s.active
      ) order by s.sort_order)
      from public.services s where s.tenant_id = v_tenant.id and s.active = true
    ), '[]'::jsonb),
    'gallery', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', g.id, 'type', g.type, 'url', g.url,
        'poster_url', g.poster_url, 'portrait', g.portrait, 'sort_order', g.sort_order
      ) order by g.sort_order)
      from public.gallery g where g.tenant_id = v_tenant.id
    ), '[]'::jsonb)
  );
end;
$$;

-- Availability for a barber on a date: the day's slots + which are taken + closed.
create or replace function public.get_availability(p_slug citext, p_date date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_tenant    public.tenants%rowtype;
  v_dow       int := extract(dow from p_date)::int;
  v_all       time[];
  v_closed    boolean;
  v_taken     time[];
  v_slots_txt text[];
  v_taken_txt text[];
begin
  select * into v_tenant from public.tenants where slug = p_slug and status = 'active';
  if v_tenant.id is null then
    return jsonb_build_object('closed', true, 'slots', '[]'::jsonb, 'taken', '[]'::jsonb);
  end if;

  v_all := public._day_slots(v_tenant.hours, v_dow);

  select exists(
    select 1 from public.blocked_slots b
    where b.tenant_id = v_tenant.id and b.block_date = p_date and b.block_time is null
  ) into v_closed;

  if v_closed or array_length(v_all, 1) is null then
    return jsonb_build_object('closed', coalesce(v_closed, false), 'slots', '[]'::jsonb, 'taken', '[]'::jsonb);
  end if;

  select coalesce(array_agg(distinct t order by t), '{}') into v_taken
  from (
    select appointment_time as t from public.appointments
      where tenant_id = v_tenant.id and appointment_date = p_date and status <> 'cancelled'
    union
    select block_time from public.blocked_slots
      where tenant_id = v_tenant.id and block_date = p_date and block_time is not null
  ) x;

  select coalesce(array_agg(to_char(s, 'HH24:MI') order by s), '{}') into v_slots_txt from unnest(v_all) s;
  select coalesce(array_agg(to_char(t, 'HH24:MI') order by t), '{}') into v_taken_txt from unnest(v_taken) t;

  return jsonb_build_object('closed', false, 'slots', to_jsonb(v_slots_txt), 'taken', to_jsonb(v_taken_txt));
end;
$$;

-- Create a booking for a barber. Every rule is enforced here, server-side.
create or replace function public.create_appointment(
  p_slug       citext,
  p_name       text,
  p_phone      text,
  p_service_id uuid,
  p_date       date,
  p_time       time
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tenant   public.tenants%rowtype;
  v_service  public.services%rowtype;
  v_id       uuid;
  v_today    date;
  v_now_time time;
  v_dow      int := extract(dow from p_date)::int;
  v_allowed  time[];
begin
  select * into v_tenant from public.tenants where slug = p_slug and status = 'active';
  if v_tenant.id is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if length(trim(coalesce(p_name, ''))) < 2 then
    return jsonb_build_object('ok', false, 'error', 'invalid_name');
  end if;
  if length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 8 then
    return jsonb_build_object('ok', false, 'error', 'invalid_phone');
  end if;

  v_today    := (now() at time zone v_tenant.timezone)::date;
  v_now_time := (now() at time zone v_tenant.timezone)::time;

  if p_date < v_today then
    return jsonb_build_object('ok', false, 'error', 'past_date');
  end if;
  if p_date > v_today + v_tenant.booking_window_days then
    return jsonb_build_object('ok', false, 'error', 'too_far');
  end if;

  v_allowed := public._day_slots(v_tenant.hours, v_dow);
  if array_length(v_allowed, 1) is null then
    return jsonb_build_object('ok', false, 'error', 'closed');
  end if;
  if not (p_time = any(v_allowed)) then
    return jsonb_build_object('ok', false, 'error', 'invalid_time');
  end if;

  if p_date = v_today and p_time <= v_now_time then
    return jsonb_build_object('ok', false, 'error', 'past_time');
  end if;

  if exists(select 1 from public.blocked_slots b
            where b.tenant_id = v_tenant.id and b.block_date = p_date and b.block_time is null) then
    return jsonb_build_object('ok', false, 'error', 'closed');
  end if;
  if exists(select 1 from public.blocked_slots b
            where b.tenant_id = v_tenant.id and b.block_date = p_date and b.block_time = p_time) then
    return jsonb_build_object('ok', false, 'error', 'taken');
  end if;

  if p_service_id is not null then
    select * into v_service from public.services
      where id = p_service_id and tenant_id = v_tenant.id and active = true;
    if v_service.id is null then
      return jsonb_build_object('ok', false, 'error', 'invalid_service');
    end if;
  end if;

  begin
    insert into public.appointments (
      tenant_id, client_name, client_phone, service_id, service_name, appointment_date, appointment_time
    ) values (
      v_tenant.id, trim(p_name), trim(p_phone), v_service.id, v_service.name, p_date, p_time
    )
    returning id into v_id;
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'taken');
  end;

  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

-- Lock down execution surfaces.
revoke all on function public.slug_available(citext) from public;
revoke all on function public.get_public_tenant(citext) from public;
revoke all on function public.get_availability(citext, date) from public;
revoke all on function public.create_appointment(citext, text, text, uuid, date, time) from public;

grant execute on function public.slug_available(citext) to anon, authenticated;
grant execute on function public.get_public_tenant(citext) to anon, authenticated;
grant execute on function public.get_availability(citext, date) to anon, authenticated;
grant execute on function public.create_appointment(citext, text, text, uuid, date, time) to anon, authenticated;
