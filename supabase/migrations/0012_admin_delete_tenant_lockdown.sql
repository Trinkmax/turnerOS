-- 0012_admin_delete_tenant_lockdown
-- Supabase concede EXECUTE por default a anon/authenticated en funciones nuevas
-- del schema public (grant explícito, no vía PUBLIC), así que el `revoke from
-- public` de 0011 no alcanzó a `anon`. La función igual se auto-protege con
-- is_platform_admin(), pero un endpoint de borrado no debe quedar expuesto a
-- anon: se lo revocamos. `authenticated` queda (el operador la llama; adentro
-- se re-verifica que sea admin).

revoke all on function public.admin_delete_tenant(uuid) from anon;
