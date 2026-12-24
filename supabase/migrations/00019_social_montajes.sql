-- BuildSafe - Fase social: Montajes.
-- Amplía `builds` para el feed social y agrega likes, guardados (marcadores) y seguimiento.

alter table public.builds
  add column purpose text,
  add column published_at timestamptz,
  add column cover_url text,
  add constraint builds_purpose_valid
    check (purpose is null or purpose in ('gaming', 'oficina', 'edicion', 'streaming')),
  add constraint builds_cover_url_length
    check (cover_url is null or char_length(cover_url) <= 500);

-- Backfill: una build ya pública conserva su fecha de creación como publicación.
update public.builds
set published_at = created_at
where is_public and published_at is null;

create index builds_public_feed_idx
  on public.builds (published_at desc nulls last, created_at desc)
  where is_public;

-- La primera publicación fija `published_at`; despublicar no lo borra.
create or replace function public.builds_sync_published_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.published_at := case when new.is_public then now() else null end;
  elsif new.is_public then
    new.published_at := coalesce(old.published_at, now());
  else
    new.published_at := old.published_at;
  end if;
  return new;
end;
$$;

create trigger builds_sync_published_at
  before insert or update of is_public, published_at on public.builds
  for each row execute function public.builds_sync_published_at();

-- Likes a builds públicas (un like por usuario y build).
create table public.build_likes (
  build_id uuid not null references public.builds (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (build_id, user_id)
);

create index build_likes_user_id_idx on public.build_likes (user_id);

-- Guardados = marcador privado. No clona la build ni expone el guardado.
create table public.build_saves (
  build_id uuid not null references public.builds (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (build_id, user_id)
);

create index build_saves_user_id_idx on public.build_saves (user_id, created_at desc);

-- Seguimiento entre autores.
create table public.user_follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint user_follows_no_self check (follower_id <> following_id)
);

create index user_follows_following_id_idx on public.user_follows (following_id, created_at desc);

alter table public.build_likes enable row level security;
alter table public.build_saves enable row level security;
alter table public.user_follows enable row level security;

create policy "build_likes_select_public_build"
  on public.build_likes for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.builds b
      where b.id = build_id and b.is_public
    )
  );

create policy "build_likes_insert_own"
  on public.build_likes for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.builds b
      where b.id = build_id
        and b.is_public
        and b.user_id <> (select auth.uid())
    )
  );

create policy "build_likes_delete_own"
  on public.build_likes for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "build_saves_select_own"
  on public.build_saves for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "build_saves_insert_own"
  on public.build_saves for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.builds b
      where b.id = build_id
        and b.is_public
        and b.user_id <> (select auth.uid())
    )
  );

create policy "build_saves_delete_own"
  on public.build_saves for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "user_follows_select_public"
  on public.user_follows for select
  to anon, authenticated
  using (true);

create policy "user_follows_insert_own"
  on public.user_follows for insert
  to authenticated
  with check (
    follower_id = (select auth.uid())
    and following_id <> (select auth.uid())
  );

create policy "user_follows_delete_own"
  on public.user_follows for delete
  to authenticated
  using (follower_id = (select auth.uid()));

revoke all on table public.build_likes from anon, authenticated;
revoke all on table public.build_saves from anon, authenticated;
revoke all on table public.user_follows from anon, authenticated;

grant select on table public.build_likes to anon, authenticated;
grant insert, delete on table public.build_likes to authenticated;

grant select, insert, delete on table public.build_saves to authenticated;

grant select on table public.user_follows to anon, authenticated;
grant insert, delete on table public.user_follows to authenticated;
