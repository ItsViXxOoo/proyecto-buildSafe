-- BuildSafe - Fase social: comentarios, likes en comentarios y valoraciones de builds.

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  build_id uuid references public.builds (id) on delete cascade,
  publication_id uuid references public.publications (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint comments_content_length check (char_length(btrim(content)) between 1 and 2000),
  constraint comments_single_target check ((build_id is not null)::int + (publication_id is not null)::int = 1)
);

create index comments_build_idx on public.comments (build_id, created_at);
create index comments_publication_idx on public.comments (publication_id, created_at);
create index comments_parent_idx on public.comments (parent_id);
create index comments_author_idx on public.comments (author_id);

create table public.comment_likes (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create index comment_likes_user_id_idx on public.comment_likes (user_id);

create table public.build_ratings (
  build_id uuid not null references public.builds (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  score smallint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (build_id, user_id),
  constraint build_ratings_score_range check (score between 1 and 5)
);

create index build_ratings_user_id_idx on public.build_ratings (user_id);

-- Reglas de comentarios:
--  * una respuesta debe apuntar a un comentario raíz del mismo objetivo;
--  * no se puede cambiar el objetivo, el autor ni el padre después de crear.
create or replace function public.comments_validate()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_parent public.comments%rowtype;
begin
  if tg_op = 'UPDATE' then
    if new.author_id is distinct from old.author_id
       or new.build_id is distinct from old.build_id
       or new.publication_id is distinct from old.publication_id
       or new.parent_id is distinct from old.parent_id then
      raise exception 'comment_target_immutable';
    end if;
    new.created_at := old.created_at;
    return new;
  end if;

  if new.parent_id is not null then
    select * into v_parent
    from public.comments
    where id = new.parent_id;

    if not found then
      raise exception 'comment_parent_not_found';
    end if;
    if v_parent.parent_id is not null then
      raise exception 'comment_reply_depth_exceeded';
    end if;
    if v_parent.build_id is distinct from new.build_id
       or v_parent.publication_id is distinct from new.publication_id then
      raise exception 'comment_parent_target_mismatch';
    end if;
  end if;

  return new;
end;
$$;

create trigger comments_validate
  before insert or update on public.comments
  for each row execute function public.comments_validate();

create trigger set_comments_updated_at
  before update on public.comments
  for each row execute function public.set_updated_at();

-- Las valoraciones no cambian de build ni de usuario; solo cambia el puntaje.
create or replace function public.build_ratings_guard_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.build_id is distinct from old.build_id
     or new.user_id is distinct from old.user_id then
    raise exception 'rating_target_immutable';
  end if;
  new.created_at := old.created_at;
  return new;
end;
$$;

create trigger build_ratings_guard_update
  before update on public.build_ratings
  for each row execute function public.build_ratings_guard_update();

create trigger set_build_ratings_updated_at
  before update on public.build_ratings
  for each row execute function public.set_updated_at();

alter table public.comments enable row level security;
alter table public.comment_likes enable row level security;
alter table public.build_ratings enable row level security;

-- Comentarios: visibles si el objetivo es visible (build pública/propia o guía publicada/propia).
create policy "comments_select_visible_target"
  on public.comments for select
  to anon, authenticated
  using (
    (
      comments.build_id is not null
      and exists (select 1 from public.builds b where b.id = comments.build_id)
    )
    or (
      comments.publication_id is not null
      and exists (select 1 from public.publications p where p.id = comments.publication_id)
    )
  );

create policy "comments_insert_authenticated"
  on public.comments for insert
  to authenticated
  with check (
    author_id = (select auth.uid())
    and (
      (
        build_id is not null
        and exists (
          select 1 from public.builds b
          where b.id = build_id and b.is_public
        )
      )
      or (
        publication_id is not null
        and exists (
          select 1 from public.publications p
          where p.id = publication_id and p.is_published
        )
        or public.is_content_moderator()
      )
    )
  );

create policy "comments_update_author"
  on public.comments for update
  to authenticated
  using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()));

-- Puede borrar: el autor, el dueño de la build, el autor de la guía o un moderador.
create policy "comments_delete_author_or_owner"
  on public.comments for delete
  to authenticated
  using (
    author_id = (select auth.uid())
    or public.is_content_moderator()
    or exists (
      select 1 from public.builds b
      where b.id = comments.build_id and b.user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.publications p
      where p.id = comments.publication_id and p.author_id = (select auth.uid())
    )
  );

create policy "comment_likes_select_visible_comment"
  on public.comment_likes for select
  to anon, authenticated
  using (
    exists (select 1 from public.comments c where c.id = comment_id)
  );

create policy "comment_likes_insert_own"
  on public.comment_likes for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.comments c where c.id = comment_id)
  );

create policy "comment_likes_delete_own"
  on public.comment_likes for delete
  to authenticated
  using (user_id = (select auth.uid()));

create policy "build_ratings_select_public_build"
  on public.build_ratings for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.builds b
      where b.id = build_id and b.is_public
    )
  );

create policy "build_ratings_insert_own_not_owner"
  on public.build_ratings for insert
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

create policy "build_ratings_update_own_not_owner"
  on public.build_ratings for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.builds b
      where b.id = build_id
        and b.is_public
        and b.user_id <> (select auth.uid())
    )
  );

create policy "build_ratings_delete_own"
  on public.build_ratings for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- Métricas agregadas con security_invoker: respetan RLS y solo reflejan filas visibles.
create view public.build_social_stats
with (security_invoker = true)
as
select
  b.id as build_id,
  (select count(*) from public.build_likes l where l.build_id = b.id)::int as like_count,
  (select count(*) from public.comments c where c.build_id = b.id)::int as comment_count,
  coalesce((select round(avg(r.score)::numeric, 2) from public.build_ratings r where r.build_id = b.id), 0)::numeric(3,2) as rating_avg,
  (select count(*) from public.build_ratings r where r.build_id = b.id)::int as rating_count
from public.builds b;

create view public.publication_social_stats
with (security_invoker = true)
as
select
  p.id as publication_id,
  (select count(*) from public.comments c where c.publication_id = p.id)::int as comment_count
from public.publications p;

create view public.profile_social_stats
with (security_invoker = true)
as
select
  p.id as profile_id,
  (select count(*) from public.user_follows f where f.following_id = p.id)::int as follower_count,
  (select count(*) from public.user_follows f where f.follower_id = p.id)::int as following_count,
  (select count(*) from public.builds b where b.user_id = p.id and b.is_public)::int as public_build_count,
  (select count(*) from public.publications pub where pub.author_id = p.id and pub.is_published)::int as publication_count
from public.profiles p;

revoke all on table public.comments from anon, authenticated;
revoke all on table public.comment_likes from anon, authenticated;
revoke all on table public.build_ratings from anon, authenticated;
revoke all on table public.build_social_stats from anon, authenticated;
revoke all on table public.publication_social_stats from anon, authenticated;
revoke all on table public.profile_social_stats from anon, authenticated;

grant select on table public.comments to anon, authenticated;
grant insert, update, delete on table public.comments to authenticated;

grant select on table public.comment_likes to anon, authenticated;
grant insert, delete on table public.comment_likes to authenticated;

grant select on table public.build_ratings to anon, authenticated;
grant insert, update, delete on table public.build_ratings to authenticated;

grant select on table public.build_social_stats to anon, authenticated;
grant select on table public.publication_social_stats to anon, authenticated;
grant select on table public.profile_social_stats to anon, authenticated;
