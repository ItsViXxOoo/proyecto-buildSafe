-- BuildSafe - Endurecimiento social: el slug de una guía queda estable tras crearla.

create or replace function public.publications_protect_slug()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.slug is distinct from old.slug then
    new.slug := old.slug;
  end if;
  return new;
end;
$$;

create trigger publications_protect_slug
  before update on public.publications
  for each row execute function public.publications_protect_slug();
