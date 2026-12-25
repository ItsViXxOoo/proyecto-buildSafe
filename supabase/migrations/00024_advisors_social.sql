-- BuildSafe - Higiene de seguridad de la fase social.
-- 1) Las funciones de trigger no deben ser invocables por RPC desde la API.
-- 2) `is_content_moderator()` no necesita SECURITY DEFINER: `profiles` es de lectura pública.
-- 3) La lectura anónima de guías no evalúa funciones de moderación.

revoke execute on function public.publications_set_slug() from public, anon, authenticated;
revoke execute on function public.publications_sync_published_at() from public, anon, authenticated;
revoke execute on function public.publications_validate_content() from public, anon, authenticated;
revoke execute on function public.publications_protect_slug() from public, anon, authenticated;
revoke execute on function public.builds_sync_published_at() from public, anon, authenticated;
revoke execute on function public.comments_validate() from public, anon, authenticated;
revoke execute on function public.build_ratings_guard_update() from public, anon, authenticated;

create or replace function public.is_content_moderator()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'mod')
  );
$$;

revoke execute on function public.is_content_moderator() from public, anon;
grant execute on function public.is_content_moderator() to authenticated;

drop policy "publications_select_published_or_author" on public.publications;

create policy "publications_select_anon_published"
  on public.publications for select
  to anon
  using (is_published);

create policy "publications_select_authenticated"
  on public.publications for select
  to authenticated
  using (
    is_published
    or author_id = (select auth.uid())
    or public.is_content_moderator()
  );
