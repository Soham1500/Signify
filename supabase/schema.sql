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

-- 9. Contact Us messages table (anyone can submit; only admins can read/manage)
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  name text not null check (char_length(trim(name)) between 2 and 120),
  email text not null check (
    char_length(trim(email)) between 5 and 254
    and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ),
  topic text not null default 'General Question' check (
    topic in (
      'General Question',
      'Bug Report',
      'Feature Request',
      'Sign Accuracy Feedback',
      'Account / Login Help'
    )
  ),
  subject text not null check (char_length(trim(subject)) between 3 and 150),
  message text not null check (char_length(trim(message)) between 10 and 2000),
  status text not null default 'new' check (status in ('new', 'read', 'resolved')),
  source text not null default 'web' check (source in ('web', 'android-app')),
  created_at timestamptz not null default now()
);

create index if not exists idx_contact_messages_created_at
  on public.contact_messages (created_at desc);

create index if not exists idx_contact_messages_new_status
  on public.contact_messages (status)
  where status = 'new';

revoke all on table public.contact_messages from public, anon, authenticated;
grant insert on table public.contact_messages to anon, authenticated;
grant select, update, delete on table public.contact_messages to authenticated;

alter table public.contact_messages enable row level security;

drop policy if exists "Anyone can submit contact messages" on public.contact_messages;
create policy "Anyone can submit contact messages"
on public.contact_messages for insert
to anon, authenticated
with check (
  (user_id is null or (select auth.uid()) = user_id)
  and status = 'new'
);

drop policy if exists "Admins can read contact messages" on public.contact_messages;
create policy "Admins can read contact messages"
on public.contact_messages for select
to authenticated
using (private.is_current_user_admin());

drop policy if exists "Admins can update contact messages" on public.contact_messages;
create policy "Admins can update contact messages"
on public.contact_messages for update
to authenticated
using (private.is_current_user_admin())
with check (private.is_current_user_admin());

drop policy if exists "Admins can delete contact messages" on public.contact_messages;
create policy "Admins can delete contact messages"
on public.contact_messages for delete
to authenticated
using (private.is_current_user_admin());

-- 10. Community searched sentences & words (anonymous aggregate + daily "Today's Most Searched")
create table if not exists public.searched_sentences (
  id uuid primary key default gen_random_uuid(),
  normalized_text text not null unique check (char_length(normalized_text) between 2 and 220),
  text text not null check (char_length(trim(text)) between 2 and 220),
  search_count integer not null default 1 check (search_count >= 1),
  created_at timestamptz not null default now(),
  last_searched_at timestamptz not null default now()
);

-- Relax checks to allow short 2-letter words (e.g. "Hi", "No", "OK") on existing v1 tables
alter table public.searched_sentences
  drop constraint if exists searched_sentences_normalized_text_check,
  drop constraint if exists searched_sentences_text_check;
alter table public.searched_sentences
  add constraint searched_sentences_normalized_text_check check (char_length(normalized_text) between 2 and 220),
  add constraint searched_sentences_text_check check (char_length(trim(text)) between 2 and 220);

create index if not exists idx_searched_sentences_count
  on public.searched_sentences (search_count desc, last_searched_at desc);

create index if not exists idx_searched_sentences_recent
  on public.searched_sentences (last_searched_at desc);

create table if not exists public.daily_searched_sentences (
  search_date date not null default current_date,
  normalized_text text not null check (char_length(normalized_text) between 2 and 220),
  text text not null check (char_length(trim(text)) between 2 and 220),
  search_count integer not null default 1 check (search_count >= 1),
  last_searched_at timestamptz not null default now(),
  primary key (search_date, normalized_text)
);

create index if not exists idx_daily_searched_date_count
  on public.daily_searched_sentences (search_date desc, search_count desc, last_searched_at desc);

revoke all on table public.searched_sentences from public, anon, authenticated;
grant select, delete on table public.searched_sentences to authenticated;

revoke all on table public.daily_searched_sentences from public, anon, authenticated;
grant select, delete on table public.daily_searched_sentences to authenticated;

alter table public.searched_sentences enable row level security;
alter table public.daily_searched_sentences enable row level security;

drop policy if exists "Authenticated users can read searched sentences" on public.searched_sentences;
create policy "Authenticated users can read searched sentences"
on public.searched_sentences for select
to authenticated
using (true);

drop policy if exists "Admins can delete searched sentences" on public.searched_sentences;
create policy "Admins can delete searched sentences"
on public.searched_sentences for delete
to authenticated
using (private.is_current_user_admin());

drop policy if exists "Authenticated users can read daily searched sentences" on public.daily_searched_sentences;
create policy "Authenticated users can read daily searched sentences"
on public.daily_searched_sentences for select
to authenticated
using (true);

drop policy if exists "Admins can delete daily searched sentences" on public.daily_searched_sentences;
create policy "Admins can delete daily searched sentences"
on public.daily_searched_sentences for delete
to authenticated
using (private.is_current_user_admin());

create or replace function public.record_searched_sentence(p_text text)
returns public.searched_sentences
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean text;
  v_norm text;
  v_row public.searched_sentences;
begin
  v_clean := regexp_replace(trim(coalesce(p_text, '')), '\s+', ' ', 'g');
  if char_length(v_clean) < 2 or char_length(v_clean) > 220 then
    raise exception 'Sentence or word must be between 2 and 220 characters';
  end if;

  -- Block accidental emails, URLs, or phone-number-like digit runs from being shared publicly
  if v_clean ~* '[^@\s]+@[^@\s]+\.[^@\s]+'
     or v_clean ~* '(https?://|www\.)'
     or v_clean ~ '\d{7,}' then
    raise exception 'Please avoid emails, links, or phone numbers in searched sentences';
  end if;

  v_norm := lower(v_clean);

  insert into public.searched_sentences (normalized_text, text, search_count, last_searched_at)
  values (v_norm, v_clean, 1, now())
  on conflict (normalized_text) do update
    set search_count = public.searched_sentences.search_count + 1,
        last_searched_at = now()
  returning * into v_row;

  insert into public.daily_searched_sentences (search_date, normalized_text, text, search_count, last_searched_at)
  values (current_date, v_norm, v_clean, 1, now())
  on conflict (search_date, normalized_text) do update
    set search_count = public.daily_searched_sentences.search_count + 1,
        last_searched_at = now();

  return v_row;
end;
$$;

revoke all on function public.record_searched_sentence(text) from public, anon;
grant execute on function public.record_searched_sentence(text) to authenticated;

-- 11. After signing up yourself in the app, run this ONCE (replace with YOUR email)
--     to unlock the owner-only "Users" Admin tab & Contact Inbox inside Signify:
--
--     update public.profiles set is_admin = true where email = 'you@example.com';
