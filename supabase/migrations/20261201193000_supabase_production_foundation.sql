-- Supabase foundation for the Kevin & Damaris wedding application.
-- Idempotent on the already-configured project; also supports a fresh project
-- after 202611300001_wedding_invitations.sql has run.

create table if not exists public.wedding_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role = 'admin'),
  created_at timestamptz not null default now()
);

create table if not exists public.wedding_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  status text not null default 'pending' check (status in ('pending','progress','done')),
  due_date date,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wedding_dedications (
  id uuid primary key default gen_random_uuid(),
  guest_name text not null default '',
  message text not null check (char_length(message) between 1 and 3000),
  image_path text,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  check (char_length(guest_name) <= 160)
);

create table if not exists public.wedding_updates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  audience text not null default 'all' check (audience in ('all','civil','parcela')),
  image_path text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.wedding_story (
  id boolean primary key default true check (id),
  story_text text not null default '',
  image_path text,
  updated_at timestamptz not null default now()
);

create table if not exists public.wedding_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

create or replace function public.is_wedding_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.wedding_admins
    where user_id = (select auth.uid()) and role = 'admin'
  );
$$;

-- Default data for the existing wedding. Existing values are not overwritten.
insert into public.wedding_story(id, story_text)
values (true, 'Todo comenzó con una historia que, sin saberlo, nos llevaría a construir una familia y un futuro juntos.')
on conflict (id) do nothing;
insert into public.wedding_settings(key, value) values
  ('theme', '"champagne"'::jsonb),
  ('dedications_enabled', 'false'::jsonb),
  ('photos', '{"login":"https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=1800&q=85","invitation":"https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1800&q=85"}'::jsonb)
on conflict (key) do nothing;

alter table public.weddings enable row level security;
alter table public.events enable row level security;
alter table public.invitation_groups enable row level security;
alter table public.invitation_tokens enable row level security;
alter table public.guests enable row level security;
alter table public.group_event_rules enable row level security;
alter table public.guest_event_access enable row level security;
alter table public.rsvps enable row level security;
alter table public.wedding_admins enable row level security;
alter table public.wedding_tasks enable row level security;
alter table public.wedding_dedications enable row level security;
alter table public.wedding_updates enable row level security;
alter table public.wedding_story enable row level security;
alter table public.wedding_settings enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.weddings, public.events to anon, authenticated;
grant select, insert, update, delete on public.weddings, public.events,
  public.invitation_groups, public.invitation_tokens, public.guests,
  public.group_event_rules, public.guest_event_access, public.rsvps,
  public.wedding_tasks, public.wedding_updates, public.wedding_story,
  public.wedding_settings to authenticated;
grant select, delete on public.wedding_dedications to authenticated;
grant select on public.wedding_admins to authenticated;
grant insert on public.wedding_dedications to anon, authenticated;
grant select on public.wedding_updates, public.wedding_story, public.wedding_settings to anon;

-- Policies are recreated to keep the authorization model deterministic.
drop policy if exists "Public read wedding basics" on public.weddings;
create policy "Public read wedding basics" on public.weddings for select to anon, authenticated using (slug = 'kevin-damaris');
drop policy if exists "Admins manage weddings" on public.weddings;
create policy "Admins manage weddings" on public.weddings for all to authenticated using (public.is_wedding_admin()) with check (public.is_wedding_admin());

drop policy if exists "Public read active events" on public.events;
create policy "Public read active events" on public.events for select to anon, authenticated using (is_active = true);
drop policy if exists "Admins manage events" on public.events;
create policy "Admins manage events" on public.events for all to authenticated using (public.is_wedding_admin()) with check (public.is_wedding_admin());

-- Invitation tables are never directly readable by anonymous visitors.
drop policy if exists "Admins manage invitation_groups" on public.invitation_groups;
create policy "Admins manage invitation_groups" on public.invitation_groups for all to authenticated using (public.is_wedding_admin()) with check (public.is_wedding_admin());
drop policy if exists "Admins manage invitation_tokens" on public.invitation_tokens;
create policy "Admins manage invitation_tokens" on public.invitation_tokens for all to authenticated using (public.is_wedding_admin()) with check (public.is_wedding_admin());
drop policy if exists "Admins manage guests" on public.guests;
create policy "Admins manage guests" on public.guests for all to authenticated using (public.is_wedding_admin()) with check (public.is_wedding_admin());
drop policy if exists "Admins manage group_event_rules" on public.group_event_rules;
create policy "Admins manage group_event_rules" on public.group_event_rules for all to authenticated using (public.is_wedding_admin()) with check (public.is_wedding_admin());
drop policy if exists "Admins manage guest_event_access" on public.guest_event_access;
create policy "Admins manage guest_event_access" on public.guest_event_access for all to authenticated using (public.is_wedding_admin()) with check (public.is_wedding_admin());
drop policy if exists "Admins manage rsvps" on public.rsvps;
create policy "Admins manage rsvps" on public.rsvps for all to authenticated using (public.is_wedding_admin()) with check (public.is_wedding_admin());

drop policy if exists "Admins can read own admin membership" on public.wedding_admins;
create policy "Admins can read own admin membership" on public.wedding_admins for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Admins manage wedding tasks" on public.wedding_tasks;
create policy "Admins manage wedding tasks" on public.wedding_tasks for all to authenticated using (public.is_wedding_admin()) with check (public.is_wedding_admin());

drop policy if exists "Public can submit dedications" on public.wedding_dedications;
create policy "Public can submit dedications" on public.wedding_dedications for insert to anon, authenticated
with check (char_length(message) between 1 and 3000 and char_length(guest_name) <= 160);
drop policy if exists "Admins read dedications" on public.wedding_dedications;
create policy "Admins read dedications" on public.wedding_dedications for select to authenticated using (public.is_wedding_admin());
drop policy if exists "Admins can delete dedications" on public.wedding_dedications;
create policy "Admins can delete dedications" on public.wedding_dedications for delete to authenticated using (public.is_wedding_admin());

drop policy if exists "Public read wedding updates" on public.wedding_updates;
create policy "Public read wedding updates" on public.wedding_updates for select to anon, authenticated using (true);
drop policy if exists "Admins manage wedding updates" on public.wedding_updates;
create policy "Admins manage wedding updates" on public.wedding_updates for all to authenticated using (public.is_wedding_admin()) with check (public.is_wedding_admin());

drop policy if exists "Public read wedding story" on public.wedding_story;
create policy "Public read wedding story" on public.wedding_story for select to anon, authenticated using (true);
drop policy if exists "Admins manage wedding story" on public.wedding_story;
create policy "Admins manage wedding story" on public.wedding_story for all to authenticated using (public.is_wedding_admin()) with check (public.is_wedding_admin());

drop policy if exists "Public read safe wedding settings" on public.wedding_settings;
create policy "Public read safe wedding settings" on public.wedding_settings for select to anon, authenticated using (key in ('theme','dedications_enabled','photos','music'));
drop policy if exists "Admins manage wedding settings" on public.wedding_settings;
create policy "Admins manage wedding settings" on public.wedding_settings for all to authenticated using (public.is_wedding_admin()) with check (public.is_wedding_admin());

-- Enable Postgres Changes for the tables used by the app's Realtime subscriptions.
do $$
declare v_table text;
begin
  foreach v_table in array array['wedding_settings','wedding_story','wedding_updates','invitation_groups','guests','rsvps','wedding_tasks','wedding_dedications'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = v_table) then
      execute format('alter publication supabase_realtime add table public.%I', v_table);
    end if;
  end loop;
end $$;

-- Public bucket for website photography; writes are controlled by Storage RLS.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('wedding-photos', 'wedding-photos', true, 20971520, array['image/jpeg','image/png','image/webp','image/avif','audio/mpeg'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view wedding photos" on storage.objects;
create policy "Public can view wedding photos" on storage.objects for select to anon, authenticated using (bucket_id = 'wedding-photos');
drop policy if exists "Admins upload wedding photos" on storage.objects;
create policy "Admins upload wedding photos" on storage.objects for insert to authenticated with check (bucket_id = 'wedding-photos' and public.is_wedding_admin());
drop policy if exists "Admins update wedding photos" on storage.objects;
create policy "Admins update wedding photos" on storage.objects for update to authenticated using (bucket_id = 'wedding-photos' and public.is_wedding_admin()) with check (bucket_id = 'wedding-photos' and public.is_wedding_admin());
drop policy if exists "Admins delete wedding photos" on storage.objects;
create policy "Admins delete wedding photos" on storage.objects for delete to authenticated using (bucket_id = 'wedding-photos' and public.is_wedding_admin());
