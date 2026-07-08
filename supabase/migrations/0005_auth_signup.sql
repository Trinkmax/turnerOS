-- ─────────────────────────────────────────────────────────────────────────────
-- On signup, provision the barber's tenant from the metadata the signup form
-- carried (slug, barber_name, studio_name, whatsapp). Runs in the same tx as the
-- auth.users insert, so a taken/reserved slug cleanly fails the whole signup.
-- ─────────────────────────────────────────────────────────────────────────────

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug   citext := lower(trim(coalesce(new.raw_user_meta_data->>'slug', '')));
  v_barber text  := trim(coalesce(new.raw_user_meta_data->>'barber_name', ''));
  v_studio text  := trim(coalesce(new.raw_user_meta_data->>'studio_name', ''));
  v_wa     text  := regexp_replace(coalesce(new.raw_user_meta_data->>'whatsapp', ''), '\D', '', 'g');
begin
  -- Only barber signups carry a slug; anything else (e.g. the admin) is left alone.
  if v_slug = '' then
    return new;
  end if;

  insert into public.tenants (owner_id, slug, barber_name, studio_name, whatsapp)
  values (new.id, v_slug, v_barber, v_studio, v_wa);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
