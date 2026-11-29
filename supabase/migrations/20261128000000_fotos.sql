-- Bucket público de fotos de hallazgos. El nombre del archivo es el SHA-256 de la foto,
-- el mismo hash que queda en la cadena. Solo JPEG de hasta 1 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

-- Cualquiera puede subir una foto nueva; nadie puede modificarla ni borrarla desde la app.
-- La lectura es por URL pública del bucket (no se permite listar).
create policy "fotos: subir" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'fotos' and name ~ '^[0-9a-f]{64}\.jpg$');
