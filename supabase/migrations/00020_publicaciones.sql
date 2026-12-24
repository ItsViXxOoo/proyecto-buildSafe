-- BuildSafe - Fase social: guías/publicaciones creadas por la comunidad.
-- El contenido se guarda como bloques JSON estructurados (nunca HTML crudo).

create table public.publication_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  constraint publication_categories_slug_format check (slug ~ '^[a-z][a-z0-9_-]*$'),
  constraint publication_categories_name_not_blank check (char_length(btrim(name)) between 2 and 60)
);

insert into public.publication_categories (slug, name, description, sort_order)
values
  ('montaje', 'Montaje', 'Guías paso a paso para armar y actualizar un PC.', 1),
  ('optimizacion', 'Optimización', 'Rendimiento, temperaturas, ruido y ajustes prácticos.', 2),
  ('analisis', 'Análisis', 'Comparativas y criterios para elegir componentes.', 3),
  ('noticias', 'Noticias', 'Novedades del ecosistema PC y del catálogo de BuildSafe.', 4)
on conflict (slug) do nothing;

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  created_at timestamptz not null default now(),
  constraint tags_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint tags_name_not_blank check (char_length(btrim(name)) between 2 and 40)
);

create table public.publications (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles (id) on delete set null,
  category_id uuid not null references public.publication_categories (id) on delete restrict,
  slug text not null unique,
  kind text not null default 'guia',
  title text not null,
  summary text not null default '',
  cover_url text,
  content jsonb not null default '[]'::jsonb,
  content_version smallint not null default 1,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint publications_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint publications_kind_valid check (kind in ('guia', 'analisis', 'noticia', 'blog')),
  constraint publications_title_length check (char_length(btrim(title)) between 5 and 140),
  constraint publications_summary_length check (char_length(summary) <= 360),
  constraint publications_cover_url_length check (cover_url is null or char_length(cover_url) <= 500),
  constraint publications_content_array check (jsonb_typeof(content) = 'array'),
  constraint publications_content_size check (
    jsonb_array_length(content) <= 60
    and octet_length(content::text) <= 200000
  ),
  constraint publications_content_version check (content_version >= 1)
);

create index publications_feed_idx
  on public.publications (published_at desc nulls last, created_at desc)
  where is_published;
create index publications_author_idx
  on public.publications (author_id, updated_at desc);
create index publications_category_idx
  on public.publications (category_id, is_published);

create table public.publication_tags (
  publication_id uuid not null references public.publications (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (publication_id, tag_id)
);

create index publication_tags_tag_id_idx on public.publication_tags (tag_id);

-- Normaliza un título a slug URL-safe (sin depender de extensiones externas).
create or replace function public.slugify_text(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select trim(both '-' from
    regexp_replace(
      lower(translate(
        coalesce(p_text, ''),
        'áàäâéèëêíìïîóòöôúùüûñçÁÀÄÂÉÈËÊÍÌÏÎÓÒÖÔÚÙÜÛÑÇ',
        'aaaaeeeeiiiioooouuuuncAAAAEEEEIIIIOOOOUUUNC'
      )),
      '[^a-z0-9]+', '-', 'g'
    )
  );
$$;

-- Genera slug único en INSERT si el cliente no lo envía; después es estable.
create or replace function public.publications_set_slug()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_base text;
  v_slug text;
  v_attempt int := 0;
begin
  if new.slug is not null and btrim(new.slug) <> '' then
    new.slug := trim(both '-' from lower(new.slug));
    return new;
  end if;

  v_base := left(public.slugify_text(new.title), 64);
  if v_base = '' then
    v_base := 'guia';
  end if;
  v_slug := v_base;

  while exists (select 1 from public.publications p where p.slug = v_slug) loop
    v_attempt := v_attempt + 1;
    v_slug := left(v_base, 64) || '-' || v_attempt::text;
  end loop;

  new.slug := v_slug;
  return new;
end;
$$;

create trigger publications_set_slug
  before insert on public.publications
  for each row execute function public.publications_set_slug();

-- Fecha de primera publicación: la fija el servidor y no se pierde al despublicar.
create or replace function public.publications_sync_published_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.published_at := case when new.is_published then now() else null end;
  elsif new.is_published then
    new.published_at := coalesce(old.published_at, now());
  else
    new.published_at := old.published_at;
  end if;
  return new;
end;
$$;

create trigger publications_sync_published_at
  before insert or update of is_published, published_at on public.publications
  for each row execute function public.publications_sync_published_at();

create trigger set_publications_updated_at
  before update on public.publications
  for each row execute function public.set_updated_at();

-- Valida la estructura de bloques para que ningún cliente pueda guardar HTML
-- arbitrario ni bloques con formas inesperadas.
create or replace function public.publications_validate_content()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_block jsonb;
  v_type text;
  v_index int := 0;
  v_item jsonb;
begin
  if jsonb_typeof(new.content) <> 'array' then
    raise exception 'publication_content_must_be_array';
  end if;

  for v_block in select value from jsonb_array_elements(new.content) loop
    v_index := v_index + 1;
    if jsonb_typeof(v_block) <> 'object' then
      raise exception 'publication_block_%_must_be_object', v_index;
    end if;

    v_type := v_block ->> 'type';
    if v_type is null or v_type not in ('paragraph', 'heading', 'list', 'quote', 'callout', 'image', 'code', 'component') then
      raise exception 'publication_block_%_invalid_type', v_index;
    end if;

    if v_type in ('paragraph', 'heading', 'quote', 'callout', 'code') then
      if jsonb_typeof(v_block -> 'text') is distinct from 'string'
         or char_length(v_block ->> 'text') > (case when v_type = 'code' then 8000 else 4000 end) then
        raise exception 'publication_block_%_invalid_text', v_index;
      end if;
    elsif v_type = 'list' then
      if jsonb_typeof(v_block -> 'items') is distinct from 'array'
         or jsonb_array_length(v_block -> 'items') > 40 then
        raise exception 'publication_block_%_invalid_list', v_index;
      end if;
      for v_item in select value from jsonb_array_elements(v_block -> 'items') loop
        if jsonb_typeof(v_item) is distinct from 'string' or char_length(v_item #>> '{}') > 500 then
          raise exception 'publication_block_%_invalid_list_item', v_index;
        end if;
      end loop;
    elsif v_type = 'image' then
      if jsonb_typeof(v_block -> 'url') is distinct from 'string'
         or char_length(v_block ->> 'url') > 500
         or (v_block ->> 'url') !~* '^https://' then
        raise exception 'publication_block_%_invalid_image_url', v_index;
      end if;
      if v_block ? 'alt' and jsonb_typeof(v_block -> 'alt') <> 'string' then
        raise exception 'publication_block_%_invalid_image_alt', v_index;
      end if;
      if v_block ? 'caption' and jsonb_typeof(v_block -> 'caption') <> 'string' then
        raise exception 'publication_block_%_invalid_image_caption', v_index;
      end if;
    elsif v_type = 'component' then
      if jsonb_typeof(v_block -> 'componentId') is distinct from 'string'
         or (v_block ->> 'componentId') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
        raise exception 'publication_block_%_invalid_component', v_index;
      end if;
      if v_block ? 'note' and jsonb_typeof(v_block -> 'note') <> 'string' then
        raise exception 'publication_block_%_invalid_component_note', v_index;
      end if;
    end if;
  end loop;

  return new;
end;
$$;

create trigger publications_validate_content
  before insert or update of content on public.publications
  for each row execute function public.publications_validate_content();

-- Moderación: admin o mod. Se usa en guías y comentarios.
create or replace function public.is_content_moderator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'mod')
  );
$$;

revoke execute on function public.is_content_moderator() from public;
grant execute on function public.is_content_moderator() to authenticated;

alter table public.publication_categories enable row level security;
alter table public.tags enable row level security;
alter table public.publications enable row level security;
alter table public.publication_tags enable row level security;

create policy "publication_categories_select_public"
  on public.publication_categories for select
  to anon, authenticated
  using (true);

create policy "publication_categories_admin_write"
  on public.publication_categories for all
  to authenticated
  using (public.is_content_moderator())
  with check (public.is_content_moderator());

create policy "tags_select_public"
  on public.tags for select
  to anon, authenticated
  using (true);

create policy "tags_insert_authenticated"
  on public.tags for insert
  to authenticated
  with check ((select auth.uid()) is not null);

create policy "tags_admin_update"
  on public.tags for update
  to authenticated
  using (public.is_content_moderator())
  with check (public.is_content_moderator());

create policy "tags_admin_delete"
  on public.tags for delete
  to authenticated
  using (public.is_content_moderator());

create policy "publications_select_published_or_author"
  on public.publications for select
  to anon, authenticated
  using (
    is_published
    or author_id = (select auth.uid())
    or public.is_content_moderator()
  );

create policy "publications_insert_authenticated"
  on public.publications for insert
  to authenticated
  with check (author_id = (select auth.uid()));

create policy "publications_update_author_or_moderator"
  on public.publications for update
  to authenticated
  using (
    author_id = (select auth.uid())
    or public.is_content_moderator()
  )
  with check (
    author_id = (select auth.uid())
    or public.is_content_moderator()
  );

create policy "publications_delete_author_or_moderator"
  on public.publications for delete
  to authenticated
  using (
    author_id = (select auth.uid())
    or public.is_content_moderator()
  );

create policy "publication_tags_select_visible"
  on public.publication_tags for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.publications p
      where p.id = publication_id
    )
  );

create policy "publication_tags_insert_owner"
  on public.publication_tags for insert
  to authenticated
  with check (
    exists (
      select 1 from public.publications p
      where p.id = publication_id
        and (p.author_id = (select auth.uid()) or public.is_content_moderator())
    )
  );

create policy "publication_tags_delete_owner"
  on public.publication_tags for delete
  to authenticated
  using (
    exists (
      select 1 from public.publications p
      where p.id = publication_id
        and (p.author_id = (select auth.uid()) or public.is_content_moderator())
    )
  );

-- Bucket para portadas e imágenes del cuerpo de las guías.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('publication-media', 'publication-media', true, 5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "publication_media_public_read"
  on storage.objects for select
  using (bucket_id = 'publication-media');

create policy "publication_media_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'publication-media'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

create policy "publication_media_update_own"
  on storage.objects for update
  using (
    bucket_id = 'publication-media'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'publication-media'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

create policy "publication_media_delete_own"
  on storage.objects for delete
  using (
    bucket_id = 'publication-media'
    and (select auth.uid())::text = (storage.foldername(name))[1]
  );

revoke all on table public.publication_categories from anon, authenticated;
revoke all on table public.tags from anon, authenticated;
revoke all on table public.publications from anon, authenticated;
revoke all on table public.publication_tags from anon, authenticated;

grant select on table public.publication_categories to anon, authenticated;
grant insert, update, delete on table public.publication_categories to authenticated;

grant select on table public.tags to anon, authenticated;
grant insert, update, delete on table public.tags to authenticated;

grant select on table public.publications to anon, authenticated;
grant insert, update, delete on table public.publications to authenticated;

grant select on table public.publication_tags to anon, authenticated;
grant insert, delete on table public.publication_tags to authenticated;

revoke execute on function public.slugify_text(text) from public;
grant execute on function public.slugify_text(text) to anon, authenticated;
