-- Private buckets. Object paths start with the owner's user id:
--   board-assets/{user_id}/{board_id}/{file}
--   avatars/{user_id}/{file}

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('board-assets', 'board-assets', false, 10485760, array['image/png','image/jpeg','image/webp']),
  ('avatars', 'avatars', false, 2097152, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "own files select" on storage.objects for select to authenticated
  using (bucket_id in ('board-assets', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "own avatar insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Uploads must target a board the caller owns.
create policy "own board asset insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'board-assets'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.vision_boards b
      where b.id::text = (storage.foldername(name))[2] and b.user_id = (select auth.uid())));

-- Delete does not require the board to exist, so files can be cleaned up after it.
create policy "own files delete" on storage.objects for delete to authenticated
  using (bucket_id in ('board-assets', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text);
