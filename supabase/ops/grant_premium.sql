-- Give someone free Premium for a set number of days, and have it switch itself off.
-- Run in the Supabase SQL Editor (project fuhvcclwsbltqvribpsq). Nothing here is reachable from the app.
--
-- A "manual grant" is a profile with is_premium = true, premium_source = null and premium_expires_at set.
-- Apple, Google and Stripe grants always set premium_source, so this never touches paying subscribers, and
-- accounts that are Premium with no expiry date (your own, demo and reviewer accounts) are never switched off.
--
-- PART 1: run once (safe to run again).
-- PART 2: run every time you want to give someone Premium (see the bottom of the file).

-- ---------------------------------------------------------------------------------------------
-- PART 1a: the grant / revoke / expire functions
-- ---------------------------------------------------------------------------------------------

create or replace function public.grant_premium(p_email text, p_days integer default 30)
returns text
language plpgsql
set search_path = public
as $$
declare
  v_id uuid;
  v_source text;
  v_premium boolean;
  v_expires timestamptz;
  v_new_expiry timestamptz;
begin
  if p_days is null or p_days < 1 or p_days > 366 then
    raise exception 'Days must be between 1 and 366.';
  end if;

  select u.id into v_id from auth.users u where lower(u.email) = lower(trim(p_email));
  if v_id is null then
    raise exception 'No account with the email %. They need to sign up in the app first.', p_email;
  end if;

  select is_premium, premium_source, premium_expires_at
    into v_premium, v_source, v_expires
    from profiles where id = v_id;
  if not found then
    raise exception 'That account has no profile row yet. Ask them to open the app once.';
  end if;

  -- Never overwrite someone who is paying through Apple, Google or Stripe.
  if v_premium and v_source is not null then
    raise exception 'This account already has Premium from % (a paid subscription). Nothing changed.', v_source;
  end if;
  -- Never turn an open-ended Premium account (yours, demo accounts) into one that expires.
  if v_premium and v_source is null and v_expires is null then
    raise exception 'This account already has Premium with no end date. Nothing changed.';
  end if;

  -- Granting again to someone who still has time left adds days on top.
  v_new_expiry := greatest(now(), coalesce(case when v_premium then v_expires end, now())) + make_interval(days => p_days);

  update profiles
     set is_premium = true, premium_source = null, premium_expires_at = v_new_expiry
   where id = v_id;

  return format('Premium until %s for %s', to_char(v_new_expiry at time zone 'utc', 'YYYY-MM-DD HH24:MI "UTC"'), p_email);
end;
$$;

create or replace function public.revoke_manual_premium(p_email text)
returns text
language plpgsql
set search_path = public
as $$
declare
  v_count integer;
begin
  update profiles p
     set is_premium = false, premium_expires_at = null
    from auth.users u
   where u.id = p.id
     and lower(u.email) = lower(trim(p_email))
     and p.is_premium and p.premium_source is null and p.premium_expires_at is not null;
  get diagnostics v_count = row_count;
  if v_count = 0 then
    return 'Nothing changed: no manual grant found for that email (paid subscriptions are never touched here).';
  end if;
  return 'Manual Premium removed for ' || p_email;
end;
$$;

create or replace function public.expire_manual_premium()
returns integer
language plpgsql
set search_path = public
as $$
declare
  v_count integer;
begin
  update profiles
     set is_premium = false
   where is_premium
     and premium_source is null
     and premium_expires_at is not null
     and premium_expires_at < now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- These are for the SQL Editor only. Functions in the public schema can be called through the app's
-- API, so nobody except the database owner may run them.
revoke all on function public.grant_premium(text, integer) from public, anon, authenticated;
revoke all on function public.revoke_manual_premium(text) from public, anon, authenticated;
revoke all on function public.expire_manual_premium() from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- PART 1b: the hourly job that switches expired grants off.
-- If "create extension" is refused, turn on pg_cron in the dashboard (Database > Extensions) and run it again.
-- ---------------------------------------------------------------------------------------------

create extension if not exists pg_cron;

select cron.schedule('expire-manual-premium', '0 * * * *', $$select public.expire_manual_premium()$$);

-- ---------------------------------------------------------------------------------------------
-- PART 2: use it. Change the email (and the number of days), then run ONE line at a time.
-- ---------------------------------------------------------------------------------------------

-- Give someone 30 days of Premium:
--   select public.grant_premium('friend@example.com', 30);

-- Take it away early:
--   select public.revoke_manual_premium('friend@example.com');

-- See everyone who currently has a manual grant, and when it ends:
--   select u.email, p.premium_expires_at
--   from profiles p join auth.users u on u.id = p.id
--   where p.is_premium and p.premium_source is null and p.premium_expires_at is not null
--   order by p.premium_expires_at;

-- Switch off anything already past its end date right now, without waiting for the hourly job:
--   select public.expire_manual_premium();
