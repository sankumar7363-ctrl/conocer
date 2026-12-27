-- =====================================================================
-- Conocer — Complete Supabase Postgres Schema & Row Level Security (RLS)
-- Paste into: Supabase Dashboard → SQL Editor → Run
-- =====================================================================

-- 1. Profiles (1-to-1 with auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  age int check (age >= 18 and age <= 99),
  phone_hash text unique, -- SHA-256 hash for privacy-safe contact matching
  city text,
  role text,
  company text,
  bio text,
  intent text,
  mode text default 'date' check (mode in ('date', 'friends', 'network')),
  gender text default 'Prefer not to say',
  pronouns text default 'they/them',
  orientation text default 'Prefer not to say',
  relationship_style text default 'Prefer not to say',
  show_identity_on_profile boolean default true,
  hide_exact_distance boolean default false,
  incognito boolean default false,
  hide_from_contacts boolean default false,
  right_now_status text,
  opening_move text,
  interests text[] default '{}',
  looking_for text[] default '{}',
  photos text[] default '{}',
  verified boolean default false,
  lat double precision,
  lng double precision,
  online boolean default true,
  last_active timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Swipes (like / nope / super)
create table if not exists public.swipes (
  id uuid default gen_random_uuid() primary key,
  from_user uuid references public.profiles(id) on delete cascade not null,
  to_user uuid references public.profiles(id) on delete cascade not null,
  mode text not null check (mode in ('date', 'friends', 'network')),
  direction text not null check (direction in ('left', 'right', 'super')),
  created_at timestamptz default now(),
  unique (from_user, to_user, mode)
);

-- 3. Taps (flame / wave / spark)
create table if not exists public.taps (
  id uuid default gen_random_uuid() primary key,
  from_user uuid references public.profiles(id) on delete cascade not null,
  to_user uuid references public.profiles(id) on delete cascade not null,
  mode text not null check (mode in ('date', 'friends', 'network')),
  type text not null check (type in ('flame', 'wave', 'spark', 'superwave')),
  created_at timestamptz default now()
);

-- 4. Favorites (starred profiles)
create table if not exists public.favorites (
  user_id uuid references public.profiles(id) on delete cascade not null,
  target_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamptz default now(),
  primary key (user_id, target_id)
);

-- 5. Blocks
create table if not exists public.blocks (
  blocker_id uuid references public.profiles(id) on delete cascade not null,
  blocked_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamptz default now(),
  primary key (blocker_id, blocked_id)
);

-- 6. Reports
create table if not exists public.reports (
  id uuid default gen_random_uuid() primary key,
  reporter_id uuid references public.profiles(id) on delete set null,
  reported_id uuid references public.profiles(id) on delete cascade not null,
  reason text default 'Reported from profile drawer',
  created_at timestamptz default now()
);

-- 7. Messages (text, photos, meetup spots, call logs)
create table if not exists public.messages (
  id uuid default gen_random_uuid() primary key,
  sender_id uuid references public.profiles(id) on delete cascade not null,
  receiver_id uuid references public.profiles(id) on delete cascade not null,
  mode text not null check (mode in ('date', 'friends', 'network')),
  text text,
  image_url text,
  spot jsonb,
  call_log text check (call_log in ('audio', 'video')),
  read_at timestamptz,
  created_at timestamptz default now()
);

create index if not exists idx_messages_pair
  on public.messages (sender_id, receiver_id, created_at desc);

create index if not exists idx_taps_receiver
  on public.taps (to_user, created_at desc);

-- =====================================================================
-- Grants for authenticated users (required on Supabase Postgres)
-- =====================================================================
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- =====================================================================
-- Row Level Security (RLS)
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.swipes enable row level security;
alter table public.taps enable row level security;
alter table public.favorites enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.messages enable row level security;

-- Profiles: authenticated users can view non-incognito profiles that haven't blocked them
drop policy if exists "Read visible profiles" on public.profiles;
create policy "Read visible profiles" on public.profiles
  for select using (
    auth.uid() = id
    or (
      incognito = false
      and not exists (
        select 1 from public.blocks b
        where (b.blocker_id = profiles.id and b.blocked_id = auth.uid())
           or (b.blocker_id = auth.uid() and b.blocked_id = profiles.id)
      )
    )
  );

drop policy if exists "Insert own profile" on public.profiles;
create policy "Insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "Update own profile" on public.profiles;
create policy "Update own profile" on public.profiles
  for update using (auth.uid() = id);

drop policy if exists "Delete own profile" on public.profiles;
create policy "Delete own profile" on public.profiles
  for delete using (auth.uid() = id);

-- Swipes
create policy "Manage own swipes" on public.swipes
  for all using (auth.uid() = from_user)
  with check (auth.uid() = from_user);

create policy "Read likes received" on public.swipes
  for select using (auth.uid() = to_user and direction in ('right', 'super'));

-- Taps
create policy "Send taps" on public.taps
  for insert with check (auth.uid() = from_user);

create policy "Read own taps" on public.taps
  for select using (auth.uid() = from_user or auth.uid() = to_user);

-- Favorites
create policy "Manage own favorites" on public.favorites
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Blocks
create policy "Manage own blocks" on public.blocks
  for all using (auth.uid() = blocker_id)
  with check (auth.uid() = blocker_id);

-- Reports
create policy "Submit reports" on public.reports
  for insert with check (auth.uid() = reporter_id);

-- Messages
create policy "Read own messages" on public.messages
  for select using (auth.uid() = sender_id or auth.uid() = receiver_id);

create policy "Send own messages" on public.messages
  for insert with check (auth.uid() = sender_id);

create policy "Mark received messages read" on public.messages
  for update using (auth.uid() = receiver_id);

-- =====================================================================
-- Realtime Replication
-- =====================================================================
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.taps;
alter publication supabase_realtime add table public.profiles;

-- =====================================================================
-- Storage Buckets (create in Dashboard → Storage if not auto-created)
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('chat-media', 'chat-media', false)
on conflict (id) do nothing;

-- =====================================================================
-- Geospatial Matching with PostGIS
-- =====================================================================
create extension if not exists postgis;

alter table public.profiles
  add column if not exists location geography(Point, 4326);

-- Keep PostGIS geography point automatically synced with lat/lng updates
create or replace function public.sync_profile_location()
returns trigger
language plpgsql
as $$
begin
  if new.lat is not null and new.lng is not null then
    new.location := ST_SetSRID(ST_MakePoint(new.lng, new.lat), 4326)::geography;
  else
    new.location := null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_profile_location on public.profiles;
create trigger trg_sync_profile_location
  before insert or update of lat, lng on public.profiles
  for each row execute function public.sync_profile_location();

-- GiST spatial index for fast proximity lookups at scale
create index if not exists idx_profiles_location_gist
  on public.profiles using gist (location);

-- RPC: Return nearby visible profiles sorted by real-time distance (meters)
create or replace function public.get_nearby_profiles(
  target_mode text,
  user_lat double precision,
  user_lng double precision,
  max_distance_km double precision default 25,
  min_age int default 18,
  max_age int default 99
)
returns table (
  id uuid,
  name text,
  age int,
  city text,
  role text,
  company text,
  bio text,
  intent text,
  mode text,
  gender text,
  pronouns text,
  orientation text,
  relationship_style text,
  right_now_status text,
  opening_move text,
  interests text[],
  looking_for text[],
  photos text[],
  verified boolean,
  online boolean,
  last_active timestamptz,
  hide_exact_distance boolean,
  distance_meters double precision
)
language sql
stable
security invoker
as $$
  select
    p.id,
    p.name,
    p.age,
    p.city,
    p.role,
    p.company,
    p.bio,
    p.intent,
    p.mode,
    p.gender,
    p.pronouns,
    p.orientation,
    p.relationship_style,
    p.right_now_status,
    p.opening_move,
    p.interests,
    p.looking_for,
    p.photos,
    p.verified,
    p.online,
    p.last_active,
    p.hide_exact_distance,
    -- Fuzz exact meters to nearest 100m when the user enables Hide Exact Distance
    case
      when p.hide_exact_distance then round(ST_Distance(
        p.location,
        ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography
      ) / 100.0) * 100.0
      else ST_Distance(
        p.location,
        ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography
      )
    end as distance_meters
  from public.profiles p
  where p.mode = target_mode
    and p.id <> auth.uid()
    and p.incognito = false
    and p.age between min_age and max_age
    and p.location is not null
    and ST_DWithin(
      p.location,
      ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography,
      max_distance_km * 1000.0
    )
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = p.id and b.blocked_id = auth.uid())
         or (b.blocker_id = auth.uid() and b.blocked_id = p.id)
    )
  order by distance_meters asc
  limit 80;
$$;

grant execute on function public.get_nearby_profiles to authenticated;

-- =====================================================================
-- RPC: Self-service permanent account deletion (removes auth.users row
-- and cascades to profiles, messages, swipes, taps, favorites, blocks)
-- =====================================================================
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_own_account() from public;
grant execute on function public.delete_own_account() to authenticated;
