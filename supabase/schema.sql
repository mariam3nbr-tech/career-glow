-- Screenshot Spark Replica / PharmaMind AI
-- Supabase schema for the application data model.
-- Run this file in the Supabase SQL Editor.

create extension if not exists pgcrypto;

-- Profiles are keyed by the Supabase Auth user id.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  profession text not null default '',
  preferred_language text not null default 'English',
  created_at timestamptz not null default now(),
  constraint profiles_preferred_language_check
    check (preferred_language in ('English', 'Arabic'))
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  category text not null default '',
  description text not null default '',
  status text not null default 'Draft',
  created_at timestamptz not null default now()
);

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  product text not null default '',
  objective text not null default '',
  audience text not null default '',
  channels text not null default '',
  budget numeric not null default 0,
  start_date date,
  end_date date,
  status text not null default 'Draft',
  created_at timestamptz not null default now()
);

create table if not exists public.personas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  age_group text not null default '',
  profession text not null default '',
  interests text not null default '',
  needs text not null default '',
  behavior text not null default '',
  preferences text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.competitor_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  category text not null default '',
  positioning text not null default '',
  strengths text not null default '',
  weaknesses text not null default '',
  strategy text not null default '',
  opportunities text not null default '',
  swot text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.generated_content (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  content_type text not null default '',
  language text not null default 'English',
  brief text not null default '',
  body text not null default '',
  review_status text not null default 'Requires review',
  created_at timestamptz not null default now()
);

-- Helpful indexes for the app's user-scoped listing and dashboard counts.
create index if not exists projects_user_id_created_at_idx
  on public.projects (user_id, created_at desc);
create index if not exists campaigns_user_id_created_at_idx
  on public.campaigns (user_id, created_at desc);
create index if not exists campaigns_user_id_status_idx
  on public.campaigns (user_id, status);
create index if not exists personas_user_id_created_at_idx
  on public.personas (user_id, created_at desc);
create index if not exists competitor_analyses_user_id_created_at_idx
  on public.competitor_analyses (user_id, created_at desc);
create index if not exists generated_content_user_id_created_at_idx
  on public.generated_content (user_id, created_at desc);

-- Create a profile automatically when a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Enable row-level security on all application tables.
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.campaigns enable row level security;
alter table public.personas enable row level security;
alter table public.competitor_analyses enable row level security;
alter table public.generated_content enable row level security;

-- Recreate policies so this script can be safely re-run.
drop policy if exists "Users can view their own profile" on public.profiles;
drop policy if exists "Users can update their own profile" on public.profiles;
drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select to authenticated
  using (auth.uid() = id);
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);
create policy "Users can insert their own profile"
  on public.profiles for insert to authenticated
  with check (auth.uid() = id);

-- User-owned CRUD policies for workspace records.
drop policy if exists "Users can manage their own projects" on public.projects;
create policy "Users can manage their own projects"
  on public.projects for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can manage their own campaigns" on public.campaigns;
create policy "Users can manage their own campaigns"
  on public.campaigns for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can manage their own personas" on public.personas;
create policy "Users can manage their own personas"
  on public.personas for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can manage their own competitor analyses" on public.competitor_analyses;
create policy "Users can manage their own competitor analyses"
  on public.competitor_analyses for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can manage their own generated content" on public.generated_content;
create policy "Users can manage their own generated content"
  on public.generated_content for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- The frontend/server uses the publishable key with authenticated sessions.
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.profiles,
  public.projects,
  public.campaigns,
  public.personas,
  public.competitor_analyses,
  public.generated_content
  to authenticated;
