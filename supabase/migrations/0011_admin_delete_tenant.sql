-- 0011_admin_delete_tenant
-- Permite al operador (admin) eliminar por completo una barbería desde la consola.
-- Borra el tenant —FK ON DELETE CASCADE limpia services / appointments / gallery /
-- blocked_slots— y, best-effort, el usuario de auth para liberar el email.
-- Guardado por is_platform_admin(); un barbero común no puede ejecutarlo.

create or replace function public.admin_delete_tenant(p_tenant_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner  uuid;
  v_exists boolean;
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

  -- Libera el email borrando el usuario de auth. Best-effort: si no se puede
  -- (permisos / referencias), el tenant ya quedó borrado y no abortamos.
  if v_owner is not null then
    begin
      delete from auth.users where id = v_owner;
    exception
      when others then
        null;
    end;
  end if;
end;
$$;

revoke all on function public.admin_delete_tenant(uuid) from public;
grant execute on function public.admin_delete_tenant(uuid) to authenticated;
