-- Signify — Supabase Auth, Profiles, Cloud Progress Sync & Owner Admin Schema
-- Idempotent & hardened for Postgres 17 + opt-in Data API defaults.
-- Run this in: Supabase Dashboard -> SQL Editor -> New query -> Run

-- Private schema for internal SECURITY DEFINER triggers & RLS helpers
-- (not exposed via PostgREST Data API, eliminating advisor warnings)
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

-- 1. Profiles table (tracks every signed-up user + summary learning stats)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  avatar_url text,
  provider text not null default 'email',
  is_admin boolean not null default false,
  xp integer not null default 0,
  streak integer not null default 0,
  best_streak integer not null default 0,
  mastered_count integer not null default 0,
  quizzes_completed integer not null default 0,
  quiz_high_score integer not null default 0,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

-- 2. Cloud progress JSON table (syncs full UserProgressState across devices)
create table if not exists public.user_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  progress jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 3. Explicit least-privilege Data API grants (required when opt-in exposure is enabled)
revoke all on table public.profiles from public, anon, authenticated;
revoke all on table public.user_progress from public, anon, authenticated;
grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update on table public.user_progress to authenticated;

-- 4. Admin check helper in private schema (avoids recursive RLS & hides from Data API)
create or replace function private.is_current_user_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when (select auth.uid()) is null then false
    else coalesce(
      (select p.is_admin from public.profiles p where p.id = (select auth.uid())),
      false
    )
  end;
$$;

revoke all on function private.is_current_user_admin() from public, anon;
grant execute on function private.is_current_user_admin() to authenticated;

-- 5. Prevent regular users from escalating themselves to admin or spoofing email
create or replace function private.protect_profile_privileged_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Allow privileged SQL editor / service_role calls (auth.uid() is null)
  if (select auth.uid()) is not null and not private.is_current_user_admin() then
    if new.is_admin is distinct from old.is_admin then
      raise exception 'Only admins can change admin status';
    end if;
    if new.email is distinct from old.email then
      raise exception 'Email is managed by authentication';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.protect_profile_privileged_fields() from public, anon, authenticated;

drop trigger if exists trg_protect_profile_fields on public.profiles;
create trigger trg_protect_profile_fields
before update on public.profiles
for each row execute function private.protect_profile_privileged_fields();

-- 6. Automatically create profile & progress rows on every new signup (Email or Google)
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_avatar text;
  v_provider text;
begin
  v_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, ''), '@', 1)
  );
  v_avatar := coalesce(
    new.raw_user_meta_data ->> 'avatar_url',
    new.raw_user_meta_data ->> 'picture'
  );
  v_provider := coalesce(new.raw_app_meta_data ->> 'provider', 'email');

  insert into public.profiles (id, email, full_name, avatar_url, provider)
  values (new.id, coalesce(new.email, ''), v_name, v_avatar, v_provider)
  on conflict (id) do update
    set email = excluded.email,
        full_name = case when public.profiles.full_name = '' then excluded.full_name else public.profiles.full_name end,
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
        provider = excluded.provider;

  insert into public.user_progress (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

-- Backfill any existing auth users created before running this script
insert into public.profiles (id, email, full_name, avatar_url, provider, created_at)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', split_part(coalesce(u.email, ''), '@', 1)),
  coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture'),
  coalesce(u.raw_app_meta_data ->> 'provider', 'email'),
  u.created_at
from auth.users u
on conflict (id) do nothing;

insert into public.user_progress (user_id)
select u.id from auth.users u
on conflict (user_id) do nothing;

-- 7. Row Level Security (RLS) — explicitly scoped TO authenticated + (select auth.uid())
alter table public.profiles enable row level security;
alter table public.user_progress enable row level security;

drop policy if exists "Users can read own profile or admins read all" on public.profiles;
create policy "Users can read own profile or admins read all"
on public.profiles for select
to authenticated
using ((select auth.uid()) = id or private.is_current_user_admin());

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
on public.profiles for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
on public.profiles for insert
to authenticated
with check ((select auth.uid()) = id);

drop policy if exists "Users can read own progress" on public.user_progress;
create policy "Users can read own progress"
on public.user_progress for select
to authenticated
using ((select auth.uid()) = user_id or private.is_current_user_admin());

drop policy if exists "Users can insert own progress" on public.user_progress;
create policy "Users can insert own progress"
on public.user_progress for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own progress" on public.user_progress;
create policy "Users can update own progress"
on public.user_progress for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

-- Drop legacy public-schema SECURITY DEFINER functions (if migrating from v1 of this script)
drop function if exists public.is_current_user_admin();
drop function if exists public.protect_profile_privileged_fields();
drop function if exists public.handle_new_user();

-- 8. Safe aggregate count RPC (intentionally public: returns ONLY an integer count, zero PII)
create or replace function public.get_total_user_count()
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select count(*) from public.profiles;
$$;

revoke all on function public.get_total_user_count() from public;
grant execute on function public.get_total_user_count() to anon, authenticated;

-- 9. After signing up yourself in the app, run this ONCE (replace with YOUR email)
--    to unlock the owner-only "Users" Admin tab inside Signify:
--
--    update public.profiles set is_admin = true where email = 'you@example.com';
