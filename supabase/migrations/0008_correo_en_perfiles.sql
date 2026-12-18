-- Scanwich · Etapa 7 · correo visible en la lista del equipo
alter table public.profiles add column if not exists email text;

update public.profiles p
set email = u.email
from auth.users u
where u.id = p.id
  and p.email is null;