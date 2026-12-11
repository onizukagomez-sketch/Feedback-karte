-- Logos der Firmen. Öffentlich lesbar (erscheinen auf der Bewertungsseite),
-- schreiben nur Inhaber in den Ordner der eigenen Firma: logos/<org_id>/...
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 524288, array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])
on conflict (id) do nothing;

create policy logos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and public.is_org_owner(((storage.foldername(name))[1])::uuid));
create policy logos_update on storage.objects for update to authenticated
  using (bucket_id = 'logos' and public.is_org_owner(((storage.foldername(name))[1])::uuid));
create policy logos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'logos' and public.is_org_owner(((storage.foldername(name))[1])::uuid));
