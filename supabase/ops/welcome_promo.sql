-- Welcome promo: every new account gets N days of Premium, and you can switch it off at any time.
-- Run in the Supabase SQL Editor (project fuhvcclwsbltqvribpsq). The app needs no update: it already reads profiles.is_premium.
--
-- STATUS: written, tested only against a stand-in database. NOT yet run on the live project.
--
-- Run order:
--   1. supabase/ops/grant_premium.sql  (PART 1 only: it creates expire_manual_premium() and the hourly job that
--      switches expired grants off. This file stops with a clear error if that has not been run.)
--   2. This file, once. It installs everything but leaves the promo OFF.
--   3. When you are ready:   select public.promo_start(30);
--   4. To stop:              select public.promo_stop();
--
-- How it works
--   * An account gets the promo when its email is CONFIRMED (not when it is created), so typing a fake address
--     earns nothing.
--   * Each person gets it once. Emails are compared after removing "+tag" parts and, for Gmail, dots, so
--     me+1@gmail.com and m.e@gmail.com count as the same person. Only a one-way fingerprint of the email is kept,
--     and it stays after the account is deleted, so deleting and re-signing up does not give a second month.
--     (Apple "Hide My Email" addresses are different for every app and cannot be matched.)
--   * It never overwrites a paid subscription, and a grant looks the same as the manual ones in grant_premium.sql
--     (is_premium = true, premium_source null, premium_expires_at set), so the same hourly job ends it.
--   * Stopping the promo does not take Premium away from people who already got it: their month runs out on its
--     own date. A query at the bottom shows how to end those early if you ever need to.
--   * If anything in here fails, sign-up still succeeds (the account just does not get the promo).
--
-- Cost note: Premium raises the AI limits from 5 calls a day to 60 a day (and 400 at the hard cap), so every promo
-- account can cost you more in Anthropic spend. Use the max_grants cap below, and see docs/release/ai-cost-controls.md.

do $$
begin
  if to_regprocedure('public.expire_manual_premium()') is null then
    raise exception 'Run PART 1 of supabase/ops/grant_premium.sql first (it creates expire_manual_premium and the hourly job).';
  end if;
end $$;

-- ---------------------------------------------------------------------------------------------
-- Tables (server-only: row-level security on, no policies, no grants for the app)
-- ---------------------------------------------------------------------------------------------

create table if not exists public.promo_settings (
  id boolean primary key default true check (id),           -- exactly one row
  enabled boolean not null default false,
  days integer not null default 30 check (days between 1 and 366),
  starts_at timestamptz,
  ends_at timestamptz,                                       -- optional automatic stop
  max_grants integer check (max_grants is null or max_grants >= 0)  -- optional cap on how many people get it
);
insert into public.promo_settings (id) values (true) on conflict (id) do nothing;

create table if not exists public.promo_claims (
  email_hash text primary key,                               -- sha256 of the cleaned-up email, never the email itself
  claimed_at timestamptz not null default now()
);

alter table public.promo_settings enable row level security;
alter table public.promo_claims enable row level security;
revoke all on public.promo_settings, public.promo_claims from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Cleaning an email so aliases of the same inbox match
-- ---------------------------------------------------------------------------------------------

create or replace function public.promo_email_fingerprint(p_email text)
returns text
language plpgsql
immutable
as $$
declare
  v_email text := lower(trim(p_email));
  v_local text;
  v_domain text;
begin
  if v_email is null or position('@' in v_email) = 0 then
    return null;
  end if;
  v_local := split_part(v_email, '@', 1);
  v_domain := split_part(v_email, '@', 2);
  v_local := split_part(v_local, '+', 1);
  if v_domain in ('gmail.com', 'googlemail.com') then
    v_local := replace(v_local, '.', '');
    v_domain := 'gmail.com';
  end if;
  if v_local = '' then
    return null;
  end if;
  return encode(sha256(convert_to(v_local || '@' || v_domain, 'UTF8')), 'hex');
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- The grant itself (called only by the triggers below)
-- ---------------------------------------------------------------------------------------------

create or replace function public.promo_try_grant(p_user uuid, p_email text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  s promo_settings%rowtype;
  v_hash text;
  v_inserted integer;
  v_updated integer;
begin
  -- Lock the single settings row so two sign-ups at the same moment cannot both squeeze under the cap.
  select * into s from promo_settings where id for update;
  if not found or not s.enabled then return false; end if;
  if s.starts_at is not null and now() < s.starts_at then return false; end if;
  if s.ends_at is not null and now() > s.ends_at then return false; end if;
  if s.max_grants is not null and (select count(*) from promo_claims) >= s.max_grants then return false; end if;

  v_hash := promo_email_fingerprint(p_email);
  if v_hash is null then return false; end if;

  insert into profiles (id) values (p_user) on conflict (id) do nothing;

  insert into promo_claims (email_hash) values (v_hash) on conflict (email_hash) do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then return false; end if;   -- this person already had their month

  -- Only for accounts with no Premium at all. A paid or open-ended Premium account is left exactly as it is.
  update profiles
     set is_premium = true,
         premium_source = null,
         premium_expires_at = now() + make_interval(days => s.days)
   where id = p_user and not is_premium;
  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$$;

-- Trigger wrapper: a failure here must never block a sign-up.
create or replace function public.promo_on_user_confirmed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    perform promo_try_grant(new.id, new.email);
  exception when others then
    raise warning 'welcome promo skipped for %: %', new.id, sqlerrm;
  end;
  return new;
end;
$$;

revoke all on function public.promo_email_fingerprint(text) from public, anon, authenticated;
revoke all on function public.promo_try_grant(uuid, text) from public, anon, authenticated;
revoke all on function public.promo_on_user_confirmed() from public, anon, authenticated;

-- Fires when an account is created already confirmed (some sign-in methods) ...
drop trigger if exists on_auth_user_created_promo on auth.users;
create trigger on_auth_user_created_promo
  after insert on auth.users
  for each row
  when (new.email_confirmed_at is not null)
  execute function public.promo_on_user_confirmed();

-- ... and when an email address is confirmed for the first time.
drop trigger if exists on_auth_user_confirmed_promo on auth.users;
create trigger on_auth_user_confirmed_promo
  after update of email_confirmed_at on auth.users
  for each row
  when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function public.promo_on_user_confirmed();

-- ---------------------------------------------------------------------------------------------
-- Your controls (SQL Editor only)
-- ---------------------------------------------------------------------------------------------

create or replace function public.promo_start(
  p_days integer default 30,
  p_ends_at timestamptz default null,
  p_max_grants integer default null
) returns text
language plpgsql
set search_path = public
as $$
begin
  update promo_settings
     set enabled = true, days = p_days, starts_at = now(), ends_at = p_ends_at, max_grants = p_max_grants
   where id;
  return format('Promo ON: %s days for each new confirmed account%s%s.',
                p_days,
                case when p_ends_at is null then ', no end date' else ', until ' || to_char(p_ends_at at time zone 'utc', 'YYYY-MM-DD HH24:MI "UTC"') end,
                case when p_max_grants is null then ', no cap' else ', first ' || p_max_grants || ' people only' end);
end;
$$;

create or replace function public.promo_stop()
returns text
language sql
set search_path = public
as $$
  update promo_settings set enabled = false where id returning 'Promo OFF. New accounts get nothing. Existing grants run until their own end dates.';
$$;

revoke all on function public.promo_start(integer, timestamptz, integer) from public, anon, authenticated;
revoke all on function public.promo_stop() from public, anon, authenticated;

create or replace view public.promo_status as
select s.enabled,
       s.days,
       s.starts_at,
       s.ends_at,
       s.max_grants,
       (select count(*) from public.promo_claims) as people_who_got_it,
       (select count(*) from public.profiles p
         where p.is_premium and p.premium_source is null and p.premium_expires_at > now()) as manual_or_promo_premium_now
from public.promo_settings s;
revoke all on public.promo_status from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Use it. Run ONE line at a time.
-- ---------------------------------------------------------------------------------------------

-- See where things stand:
--   select * from public.promo_status;

-- Start: 30 days for everyone who confirms an email from now on, no end date, no cap:
--   select public.promo_start(30);
-- Safer first run: stop on its own after 7 days, and only the first 200 people:
--   select public.promo_start(30, now() + interval '7 days', 200);

-- Stop right now (nobody new gets it; people who already have it keep it until their end date):
--   select public.promo_stop();

-- Emergency only: also take Premium away from everyone who got a free month and has not paid. This does not touch
-- paid subscriptions or open-ended accounts, but it DOES include friends you gave Premium with grant_premium().
-- Look at the count first:
--   select count(*) from profiles where is_premium and premium_source is null and premium_expires_at is not null;
--   update profiles set is_premium = false where is_premium and premium_source is null and premium_expires_at is not null;
