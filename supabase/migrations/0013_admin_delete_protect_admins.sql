-- 0013_admin_delete_protect_admins
-- Footgun arreglado: admin_delete_tenant borraba SIEMPRE el usuario de auth del
-- dueño del tenant. Si un admin tenía un tenant (p. ej. probando como barbero),
-- borrar ese tenant se llevaba puesta la cuenta operador. Ahora la eliminación
-- del usuario de auth se saltea cuando el dueño es admin de la plataforma: el
-- tenant se borra igual, pero la cuenta admin se preserva.

create or replace function public.admin_delete_tenant(p_tenant_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner          uuid;
  v_exists         boolean;
  v_owner_is_admin boolean;
begin
  if not public.is_platform_admin() then
    raise exception 'No autorizado';
  end if;

  select owner_id, true
    into v_owner, v_exists
    from public.tenants
   where id = p_tenant_id;

  if not coalesce(v_exists, false) then
    raise exception 'La barbería no existe';
  end if;

  -- Borra el tenant (cascade a services, appointments, gallery, blocked_slots).
  delete from public.tenants where id = p_tenant_id;

  -- Libera el email borrando el usuario de auth, PERO nunca si el dueño es un
  -- admin de la plataforma (no queremos que borrar un tenant de prueba mate la
  -- cuenta operador). Best-effort para el resto.
  if v_owner is not null then
    select coalesce((raw_app_meta_data ->> 'role') = 'admin', false)
      into v_owner_is_admin
      from auth.users
     where id = v_owner;

    if not coalesce(v_owner_is_admin, false) then
      begin
        delete from auth.users where id = v_owner;
      exception
        when others then
          null;
      end;
    end if;
  end if;
end;
$$;

revoke all on function public.admin_delete_tenant(uuid) from public, anon;
grant execute on function public.admin_delete_tenant(uuid) to authenticated;
