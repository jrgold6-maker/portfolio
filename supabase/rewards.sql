-- jgoldmedia.com Rewards: database setup (Supabase project ljxejjjnevwmitdhxggm)
-- Points live in a ledger (rw_events). Browsers can't write to any table directly: every change goes
-- through the functions below, which check the signed-in player and enforce the daily limits.

create table if not exists public.rw_profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null,
  code        text not null unique,                       -- invite code, jgoldmedia.com/?ref=<code>
  referred_by uuid references public.rw_profiles(id),
  ref_paid    boolean not null default false,             -- invite bonus already paid for this player
  hidden      boolean not null default false,             -- hide from the Honor Roll (set by Jacob)
  banned      boolean not null default false,             -- stop earning (set by Jacob)
  created_at  timestamptz not null default now()
);

create table if not exists public.rw_events (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.rw_profiles(id) on delete cascade,
  kind       text not null,          -- know, know_perfect, trivia, scramble, streak7, streak30, referral, welcome, bonus
  day        date not null,          -- Eastern date
  points     int  not null,
  meta       jsonb,
  created_at timestamptz not null default now()
);
create unique index if not exists rw_events_once_a_day on public.rw_events (user_id, kind, day)
  where kind in ('know', 'know_perfect', 'trivia', 'streak7', 'streak30', 'welcome');
create index if not exists rw_events_user on public.rw_events (user_id, day);

create table if not exists public.rw_rewards (
  id     text primary key,
  title  text not null,
  blurb  text,
  cost   int  not null,
  active boolean not null default true,
  sort   int not null default 0
);

create table if not exists public.rw_claims (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.rw_profiles(id) on delete cascade,
  reward_id  text not null references public.rw_rewards(id),
  cost       int  not null,
  status     text not null default 'pending' check (status in ('pending', 'approved', 'sent', 'denied')),
  note       text,
  created_at timestamptz not null default now()
);

alter table public.rw_profiles enable row level security;
alter table public.rw_events   enable row level security;
alter table public.rw_rewards  enable row level security;
alter table public.rw_claims   enable row level security;
drop policy if exists "rewards are public" on public.rw_rewards;
create policy "rewards are public" on public.rw_rewards for select to anon, authenticated using (active);

-- ---------- helpers ----------
create or replace function public.rw_today() returns date language sql stable
as $$ select (now() at time zone 'America/New_York')::date $$;

create or replace function public.rw_balance(uid uuid) returns int language sql stable security definer set search_path = public
as $$ select coalesce((select sum(points) from rw_events where user_id = uid), 0)
           - coalesce((select sum(cost) from rw_claims where user_id = uid and status <> 'denied'), 0) $$;

-- Streak = consecutive Eastern days with a daily set (Know Jacob? or Daily Trivia), ending today or yesterday
create or replace function public.rw_streaks(uid uuid, out current int, out best int) language sql stable security definer set search_path = public
as $$
  with d as (select distinct day from rw_events where user_id = uid and kind in ('know', 'trivia')),
       g as (select day, day - (row_number() over (order by day))::int as grp from d),
       runs as (select grp, count(*)::int as n, max(day) as last from g group by grp)
  select coalesce((select n from runs where last >= rw_today() - 1 order by last desc limit 1), 0),
         coalesce((select max(n) from runs), 0)
$$;

-- ---------- player functions ----------
create or replace function public.rw_join(p_name text, p_ref text default null) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); nm text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')); c text; inviter uuid;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if nm !~ '^[A-Za-z0-9 .''-]{2,24}$' then raise exception 'bad_name'; end if;
  if exists (select 1 from rw_profiles where id = uid) then
    update rw_profiles set name = nm where id = uid;
    return rw_me();
  end if;
  loop
    c := substr(md5(random()::text || clock_timestamp()::text || uid::text), 1, 6);
    exit when not exists (select 1 from rw_profiles where code = c);
  end loop;
  select id into inviter from rw_profiles where code = lower(btrim(coalesce(p_ref, ''))) and id <> uid;
  insert into rw_profiles (id, name, code, referred_by) values (uid, nm, c, inviter);
  return rw_me();
end $$;

create or replace function public.rw_me() returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p rw_profiles; s record; t date := rw_today();
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select * into p from rw_profiles where id = uid;
  if not found then return json_build_object('joined', false); end if;
  select * into s from rw_streaks(uid);
  return json_build_object(
    'joined', true, 'name', p.name, 'code', p.code, 'banned', p.banned,
    'balance', rw_balance(uid),
    'earned', coalesce((select sum(points) from rw_events where user_id = uid), 0),
    'streak', s.current, 'best', s.best,
    'today', json_build_object(
      'know',     exists (select 1 from rw_events where user_id = uid and day = t and kind = 'know'),
      'trivia',   exists (select 1 from rw_events where user_id = uid and day = t and kind = 'trivia'),
      'scramble', (select count(*) from rw_events where user_id = uid and day = t and kind = 'scramble')),
    'invited', json_build_object(
      'joined', (select count(*) from rw_profiles where referred_by = uid),
      'paid',   (select count(*) from rw_events where user_id = uid and kind = 'referral')),
    'history', coalesce((select json_agg(h) from (select kind, day, points, created_at from rw_events where user_id = uid order by created_at desc, id desc limit 25) h), '[]'),
    'claims',  coalesce((select json_agg(c) from (select c.id, c.reward_id, r.title, c.cost, c.status, c.created_at from rw_claims c join rw_rewards r on r.id = c.reward_id where c.user_id = uid order by c.created_at desc) c), '[]'));
end $$;

create or replace function public.rw_play(p_game text, p_score int default 0) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p rw_profiles; t date := rw_today(); earned jsonb := '[]'; n int; st int; daily_new boolean := false; days int; inviter_paid int;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select * into p from rw_profiles where id = uid for update;
  if not found then raise exception 'not_joined'; end if;
  if p.banned then return json_build_object('earned', earned, 'balance', rw_balance(uid)); end if;

  if p_game = 'know' then
    insert into rw_events (user_id, kind, day, points, meta) values (uid, 'know', t, 10, json_build_object('score', p_score)) on conflict do nothing;
    get diagnostics n = row_count;
    if n > 0 then
      daily_new := true; earned := earned || jsonb_build_object('kind', 'know', 'points', 10);
      if p_score >= 5 then
        insert into rw_events (user_id, kind, day, points) values (uid, 'know_perfect', t, 5) on conflict do nothing;
        earned := earned || jsonb_build_object('kind', 'know_perfect', 'points', 5);
      end if;
    end if;
  elsif p_game = 'trivia' then
    insert into rw_events (user_id, kind, day, points, meta) values (uid, 'trivia', t, 5, json_build_object('score', p_score)) on conflict do nothing;
    get diagnostics n = row_count;
    if n > 0 then daily_new := true; earned := earned || jsonb_build_object('kind', 'trivia', 'points', 5); end if;
  elsif p_game = 'scramble' then
    if p_score > 0 and (select count(*) from rw_events where user_id = uid and day = t and kind = 'scramble') < 3 then
      insert into rw_events (user_id, kind, day, points, meta) values (uid, 'scramble', t, 2, json_build_object('score', p_score));
      earned := earned || jsonb_build_object('kind', 'scramble', 'points', 2);
    end if;
  else
    raise exception 'unknown_game';
  end if;

  if daily_new then
    -- the streak bonus is paid on the day the streak reaches each 7th / 30th day
    select current into st from rw_streaks(uid);
    if st > 0 and st % 7 = 0 then
      insert into rw_events (user_id, kind, day, points, meta) values (uid, 'streak7', t, 50, json_build_object('streak', st)) on conflict do nothing;
      get diagnostics n = row_count; if n > 0 then earned := earned || jsonb_build_object('kind', 'streak7', 'points', 50, 'streak', st); end if;
    end if;
    if st > 0 and st % 30 = 0 then
      insert into rw_events (user_id, kind, day, points, meta) values (uid, 'streak30', t, 250, json_build_object('streak', st)) on conflict do nothing;
      get diagnostics n = row_count; if n > 0 then earned := earned || jsonb_build_object('kind', 'streak30', 'points', 250, 'streak', st); end if;
    end if;
    -- invite bonus: once an invited player has played on 3 different days
    if p.referred_by is not null and not p.ref_paid then
      select count(distinct day) into days from rw_events where user_id = uid and kind in ('know', 'trivia');
      if days >= 3 then
        select count(*) into inviter_paid from rw_events where user_id = p.referred_by and kind = 'referral';
        if inviter_paid < 20 and not (select banned from rw_profiles where id = p.referred_by) then
          insert into rw_events (user_id, kind, day, points, meta) values (p.referred_by, 'referral', t, 100, json_build_object('friend', p.name));
        end if;
        insert into rw_events (user_id, kind, day, points) values (uid, 'welcome', t, 50) on conflict do nothing;
        earned := earned || jsonb_build_object('kind', 'welcome', 'points', 50);
        update rw_profiles set ref_paid = true where id = uid;
      end if;
    end if;
  end if;

  select current into st from rw_streaks(uid);
  return json_build_object('earned', earned, 'balance', rw_balance(uid), 'streak', st);
end $$;

create or replace function public.rw_claim(p_reward text) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r rw_rewards; p rw_profiles; cid bigint;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select * into p from rw_profiles where id = uid for update;
  if not found then raise exception 'not_joined'; end if;
  if p.banned then raise exception 'not_allowed'; end if;
  select * into r from rw_rewards where id = p_reward and active;
  if not found then raise exception 'no_reward'; end if;
  if exists (select 1 from rw_claims where user_id = uid and status = 'pending') then raise exception 'claim_pending'; end if;
  if rw_balance(uid) < r.cost then raise exception 'not_enough_points'; end if;
  insert into rw_claims (user_id, reward_id, cost) values (uid, r.id, r.cost) returning id into cid;
  return json_build_object('claim', cid, 'reward', r.title, 'cost', r.cost, 'balance', rw_balance(uid));
end $$;

-- Honor Roll: longest active streaks and most points this month (display names only)
create or replace function public.rw_leaderboard() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'streaks', coalesce((select json_agg(x) from (
        select p.name, s.current as streak from rw_profiles p cross join lateral rw_streaks(p.id) s
        where not p.hidden and not p.banned and s.current > 0 order by s.current desc, p.created_at limit 10) x), '[]'),
    'month', coalesce((select json_agg(x) from (
        select p.name, sum(e.points)::int as points from rw_events e join rw_profiles p on p.id = e.user_id
        where not p.hidden and not p.banned and e.day >= date_trunc('month', rw_today())::date
        group by p.id, p.name order by points desc, min(e.created_at) limit 10) x), '[]'),
    'players', (select count(*) from rw_profiles where not banned))
$$;

-- ---------- permissions ----------
revoke all on public.rw_profiles, public.rw_events, public.rw_claims from anon, authenticated;
revoke all on function public.rw_today(), public.rw_balance(uuid), public.rw_streaks(uuid) from public, anon, authenticated;
revoke all on function public.rw_join(text, text), public.rw_me(), public.rw_play(text, int), public.rw_claim(text), public.rw_leaderboard() from public, anon;
grant execute on function public.rw_join(text, text), public.rw_me(), public.rw_play(text, int), public.rw_claim(text) to authenticated;
grant execute on function public.rw_leaderboard() to anon, authenticated;

-- Prizes (titles and costs can be changed any time)
insert into public.rw_rewards (id, title, blurb, cost, sort) values
  ('tier1', 'Gold Fan Prize', 'Prize to be announced', 4000, 1),
  ('tier2', 'Grand Prize',    'Prize to be announced', 10000, 2)
on conflict (id) do nothing;
