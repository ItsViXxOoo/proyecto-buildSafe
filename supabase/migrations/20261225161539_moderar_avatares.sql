-- Solo la función de moderación puede escribir archivos en el bucket público.
drop policy if exists "avatars_insert_own" on storage.objects;
drop policy if exists "avatars_update_own" on storage.objects;
drop policy if exists "avatars_delete_own" on storage.objects;

create or replace function public.proteger_avatar_perfil()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    -- También limpia avatar_url procedente del metadata editable del registro.
    if current_user <> 'service_role' then
      new.avatar_url := null;
    end if;
  elsif new.avatar_url is distinct from old.avatar_url
    and current_user not in ('service_role', 'postgres') then
    raise exception 'avatar_requiere_revision' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function public.proteger_avatar_perfil() from public, anon, authenticated;
create trigger proteger_avatar_perfil
  before insert or update of avatar_url on public.profiles
  for each row execute function public.proteger_avatar_perfil();

create table public.revisiones_avatar (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  solicitado_en timestamptz not null
);

alter table public.revisiones_avatar enable row level security;
revoke all on public.revisiones_avatar from public, anon, authenticated;
grant select, insert, update on public.revisiones_avatar to service_role;

create function public.reservar_revision_avatar(usuario uuid)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  insert into public.revisiones_avatar as anterior (usuario_id, solicitado_en)
  values (usuario, statement_timestamp())
  on conflict (usuario_id) do update set solicitado_en = excluded.solicitado_en
    where anterior.solicitado_en <= excluded.solicitado_en - interval '15 seconds';
  return found;
end;
$$;

revoke execute on function public.reservar_revision_avatar(uuid) from public, anon, authenticated;
grant execute on function public.reservar_revision_avatar(uuid) to service_role;
