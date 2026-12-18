-- BuildSafe · Corrige la identidad creada desde el registro.
--
-- 1) Conserva el username tal como lo escribió el usuario (antes se pasaba a
--    minúsculas y el "@" del perfil no coincidía con el nombre elegido).
-- 2) Guarda birth_date directamente desde el metadata del registro. Con la
--    confirmación por email no hay sesión, así que el UPDATE posterior del
--    cliente nunca se ejecutaba.
-- 3) Reaplica la capitalización original a los perfiles existentes cuando la
--    única diferencia con el metadata es la caja.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_base text;
  v_username text;
  v_birth date;
  v_attempt int := 0;
begin
  v_base := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    'user_' || substr(md5(new.id::text), 1, 8)
  );
  v_base := regexp_replace(v_base, '[^A-Za-z0-9_]', '', 'g');
  if char_length(v_base) < 3 then
    v_base := 'user_' || substr(md5(new.id::text), 1, 8);
  end if;
  v_username := left(v_base, 30);

  -- La unicidad sigue siendo case-insensitive (profiles_username_lower_key),
  -- pero el valor guardado conserva mayúsculas y minúsculas.
  while exists (
    select 1
    from public.profiles p
    where lower(p.username) = lower(v_username)
  ) loop
    v_attempt := v_attempt + 1;
    v_username := left(v_base, 24) || '_' || v_attempt::text;
  end loop;

  v_birth := nullif(trim(new.raw_user_meta_data ->> 'birth_date'), '')::date;

  insert into public.profiles (id, username, full_name, avatar_url, birth_date)
  values (
    new.id,
    v_username,
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
    v_birth
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Backfill: solo cambia la caja cuando el username del metadata es el mismo
-- (ignorando mayúsculas). Los perfiles con sufijo _1 se dejan intactos.
update public.profiles p
set username = trim(u.raw_user_meta_data ->> 'username')
from auth.users u
where u.id = p.id
  and nullif(trim(u.raw_user_meta_data ->> 'username'), '') is not null
  and lower(trim(u.raw_user_meta_data ->> 'username')) = lower(p.username)
  and p.username <> trim(u.raw_user_meta_data ->> 'username')
  and not exists (
    select 1
    from public.profiles q
    where q.id <> p.id
      and lower(q.username) = lower(trim(u.raw_user_meta_data ->> 'username'))
  );
