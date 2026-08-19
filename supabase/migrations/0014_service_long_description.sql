-- ─────────────────────────────────────────────────────────────────────────────
-- 0014 · Descripción larga (opcional) por servicio
--
-- `description`      → gancho de UNA línea. Se ve siempre, en la lista.
-- `description_long` → explicación completa, OPCIONAL. Solo se muestra bajo
--                      demanda (hoja de detalle) para servicios complejos que
--                      necesitan contarse bien sin romper el ritmo de la lista.
--
-- Tope de 1500 caracteres: suficiente para explicar un servicio a fondo, corto
-- como para que la hoja de detalle siga siendo legible en un teléfono.
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.services
  add column if not exists description_long text;

alter table public.services
  drop constraint if exists services_description_long_len;

alter table public.services
  add constraint services_description_long_len
  check (description_long is null or char_length(description_long) <= 1500);

-- ── get_public_tenant: exponer el campo nuevo en el payload público ──────────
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
      'hero_position', v_tenant.hero_position,
      'booking_window_days', v_tenant.booking_window_days,
      'hours', v_tenant.hours
    ),
    'services', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'description', s.description,
        'description_long', s.description_long,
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
