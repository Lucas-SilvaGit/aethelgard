-- ============================================================================
-- Aethelgard RPG — Supabase PostgreSQL Schema & Row-Level Security (RLS)
-- Execute this script once in the Supabase SQL Editor (safe to re-run).
-- ============================================================================

-- 1. Player Profiles (public display names for leaderboards)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles for select
  using (true);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Automatically provision a profile whenever a new Auth user signs up (Email or Google)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  fallback_name text;
begin
  fallback_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'heroi'), '@', 1)
  );
  insert into public.profiles (id, display_name)
  values (new.id, left(fallback_name, 32))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Private Character Saves (strictly isolated per user, max 5 enforced by app)
create table if not exists public.characters (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  class_id text not null,
  level integer not null default 1 check (level >= 1 and level <= 100),
  map_id text not null default 'forest_bosque',
  defeated_final_boss boolean not null default false,
  best_rift_floor integer not null default 0 check (best_rift_floor >= 0),
  best_highlander_floor integer not null default 0 check (best_highlander_floor >= 0),
  save_data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_characters_user_id on public.characters(user_id);

alter table public.characters enable row level security;

drop policy if exists "Users can read their own characters" on public.characters;
create policy "Users can read their own characters"
  on public.characters for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own characters" on public.characters;
create policy "Users can insert their own characters"
  on public.characters for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own characters" on public.characters;
create policy "Users can update their own characters"
  on public.characters for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own characters" on public.characters;
create policy "Users can delete their own characters"
  on public.characters for delete
  using (auth.uid() = user_id);

-- 3. Global Campaign Speedrun Leaderboard (Normal & Awakened Nulivoro victories)
create table if not exists public.campaign_runs (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  player_name text not null,
  character_id text not null,
  character_name text not null,
  class_id text not null,
  gender text not null,
  level integer not null check (level >= 1 and level <= 100),
  mode text not null check (mode in ('normal', 'awakened')),
  total_seconds integer not null check (total_seconds > 0),
  core_splits jsonb not null default '{}'::jsonb,
  quest_splits jsonb not null default '{}'::jsonb,
  completed_at timestamptz not null default now()
);

create index if not exists idx_campaign_runs_leaderboard
  on public.campaign_runs(mode, total_seconds asc, completed_at asc);

create index if not exists idx_campaign_runs_user_id
  on public.campaign_runs(user_id);

alter table public.campaign_runs enable row level security;

drop policy if exists "Campaign runs are publicly readable for leaderboard" on public.campaign_runs;
create policy "Campaign runs are publicly readable for leaderboard"
  on public.campaign_runs for select
  using (true);

drop policy if exists "Users can submit their own campaign runs" on public.campaign_runs;
create policy "Users can submit their own campaign runs"
  on public.campaign_runs for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own campaign runs" on public.campaign_runs;
create policy "Users can delete their own campaign runs"
  on public.campaign_runs for delete
  using (auth.uid() = user_id);

-- 4. Global Infinite Rift Leaderboard (Timed & Highlander modes)
create table if not exists public.rift_records (
  character_id text not null,
  mode text not null check (mode in ('timed', 'highlander')),
  user_id uuid not null references auth.users(id) on delete cascade,
  player_name text not null,
  character_name text not null,
  class_id text not null,
  level integer not null check (level >= 1 and level <= 100),
  best_floor integer not null check (best_floor > 0),
  updated_at timestamptz not null default now(),
  primary key (character_id, mode)
);

create index if not exists idx_rift_records_leaderboard
  on public.rift_records(mode, best_floor desc, updated_at asc);

alter table public.rift_records enable row level security;

drop policy if exists "Rift records are publicly readable for leaderboard" on public.rift_records;
create policy "Rift records are publicly readable for leaderboard"
  on public.rift_records for select
  using (true);

drop policy if exists "Users can insert their own rift records" on public.rift_records;
create policy "Users can insert their own rift records"
  on public.rift_records for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own rift records" on public.rift_records;
create policy "Users can update their own rift records"
  on public.rift_records for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own rift records" on public.rift_records;
create policy "Users can delete their own rift records"
  on public.rift_records for delete
  using (auth.uid() = user_id);
