-- Allow public visitors to read the published music URL.
drop policy if exists "Public read safe wedding settings" on public.wedding_settings;
create policy "Public read safe wedding settings" on public.wedding_settings
  for select to anon, authenticated
  using (key in ('theme','dedications_enabled','photos','music'));

-- The shared bucket also stores the 20 MB MP3 used by the wedding app.
update storage.buckets
set
  public = true,
  file_size_limit = 20971520,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/avif','audio/mpeg']
where id = 'wedding-photos';
