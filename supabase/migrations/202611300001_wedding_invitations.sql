-- Esquema inicial del módulo de invitaciones.
-- Ejecutar en un proyecto Supabase NUEVO o adaptar a tu esquema existente.
create extension if not exists pgcrypto;

create table if not exists public.weddings (
 id uuid primary key default gen_random_uuid(), name text not null,
 slug text unique not null, wedding_date date not null,
 timezone text not null default 'America/Santiago', created_at timestamptz not null default now()
);
create table if not exists public.events (
 id uuid primary key default gen_random_uuid(), wedding_id uuid not null references public.weddings(id) on delete cascade,
 code text not null, name text not null, description text, starts_at timestamptz, venue text, address text,
 is_active boolean not null default true, created_at timestamptz not null default now(),
 unique(wedding_id,code), unique(id,wedding_id)
);
create table if not exists public.invitation_groups (
 id uuid primary key default gen_random_uuid(), wedding_id uuid not null references public.weddings(id) on delete cascade,
 invitation_code text not null, display_name text not null, contact_name text, contact_phone text, contact_email text,
 status text not null default 'active' check(status in ('active','revoked','archived')),
 notes text, created_at timestamptz not null default now(), unique(wedding_id,invitation_code), unique(id,wedding_id)
);
create table if not exists public.invitation_tokens (
 id uuid primary key default gen_random_uuid(), group_id uuid not null references public.invitation_groups(id) on delete cascade,
 token_hash text not null unique, expires_at timestamptz, revoked_at timestamptz, last_used_at timestamptz,
 created_at timestamptz not null default now()
);
create table if not exists public.guests (
 id uuid primary key default gen_random_uuid(), group_id uuid not null references public.invitation_groups(id) on delete cascade,
 full_name text not null, birth_date date, guest_type text not null default 'member'
 check(guest_type in ('titular','member','child','companion')), is_active boolean not null default true,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,group_id)
);
create table if not exists public.group_event_rules (
 id uuid primary key default gen_random_uuid(), group_id uuid not null references public.invitation_groups(id) on delete cascade,
 event_id uuid not null references public.events(id) on delete cascade, max_people integer not null check(max_people>=0),
 allow_additional_people boolean not null default false, created_at timestamptz not null default now(), unique(group_id,event_id)
);
create table if not exists public.guest_event_access (
 guest_id uuid not null references public.guests(id) on delete cascade,
 event_id uuid not null references public.events(id) on delete cascade,
 created_at timestamptz not null default now(), primary key(guest_id,event_id)
);
create table if not exists public.rsvps (
 id uuid primary key default gen_random_uuid(), guest_id uuid not null, event_id uuid not null,
 status text not null default 'pending' check(status in ('pending','confirmed','declined')),
 response_at timestamptz, updated_at timestamptz not null default now(),
 foreign key(guest_id,event_id) references public.guest_event_access(guest_id,event_id) on delete cascade,
 unique(guest_id,event_id)
);
create index if not exists guests_group_id_idx on public.guests(group_id);
create index if not exists group_event_rules_event_idx on public.group_event_rules(event_id);
create index if not exists guest_event_access_event_idx on public.guest_event_access(event_id);
create index if not exists rsvps_event_status_idx on public.rsvps(event_id,status);
create index if not exists invitation_tokens_group_idx on public.invitation_tokens(group_id);

-- RLS habilitado como postura segura. No se crean políticas públicas permisivas.
alter table public.weddings enable row level security;
alter table public.events enable row level security;
alter table public.invitation_groups enable row level security;
alter table public.invitation_tokens enable row level security;
alter table public.guests enable row level security;
alter table public.group_event_rules enable row level security;
alter table public.guest_event_access enable row level security;
alter table public.rsvps enable row level security;

-- NOTA: antes de conectar un frontend a estas tablas, implementar políticas
-- para administradores y endpoints/RPC de servidor para invitados. Nunca exponer
-- invitation_tokens ni permitir que anon consulte/modifique estas tablas libremente.
