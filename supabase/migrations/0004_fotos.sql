-- Scanwich · Etapa 3B · fotos de platos

-- Almacén público de fotos (la carta la ven todos), máximo 2 MB por archivo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dish-photos', 'dish-photos', true, 2097152, array['image/jpeg'])
on conflict (id) do nothing;

-- Cada restaurante usa su propia carpeta: <id-del-restaurante>/<archivo>.jpg
-- Solo el dueño puede subir o borrar fotos dentro de su carpeta.

create policy "equipo ve fotos de su restaurante"
on storage.objects for select to authenticated
using (
  bucket_id = 'dish-photos'
  and (storage.foldername(name))[1] = public.current_restaurant_id()::text
);

create policy "dueño sube fotos a su carpeta"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'dish-photos'
  and (storage.foldername(name))[1] = public.current_restaurant_id()::text
  and public.current_role_name() = 'owner'
);

create policy "dueño borra fotos de su carpeta"
on storage.objects for delete to authenticated
using (
  bucket_id = 'dish-photos'
  and (storage.foldername(name))[1] = public.current_restaurant_id()::text
  and public.current_role_name() = 'owner'
);