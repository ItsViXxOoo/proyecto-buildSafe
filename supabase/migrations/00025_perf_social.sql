-- BuildSafe - Rendimiento RLS: separa la escritura de moderación en
-- `publication_categories` para no duplicar la política SELECT pública.

drop policy "publication_categories_admin_write" on public.publication_categories;

create policy "publication_categories_admin_insert"
  on public.publication_categories for insert
  to authenticated
  with check (public.is_content_moderator());

create policy "publication_categories_admin_update"
  on public.publication_categories for update
  to authenticated
  using (public.is_content_moderator())
  with check (public.is_content_moderator());

create policy "publication_categories_admin_delete"
  on public.publication_categories for delete
  to authenticated
  using (public.is_content_moderator());
