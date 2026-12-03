-- Rewards update 2 (v42): accuracy. Run after rewards.sql.
-- +1 point per correct answer on the daily sets, and monthly accuracy rankings (top 3 get +300 / +200 / +100).

update public.rw_rewards set title = 'Signed Photo', blurb = 'A signed photo from Jacob.' where id = 'tier1';
update public.rw_rewards set title = 'Visa Gift Card', blurb = 'Value to be announced as players get close.' where id = 'tier2';

create table if not exists public.rw_month_awards (month date primary key, created_at timestamptz not null default now());
alter table public.rw_month_awards enable row level security;
revoke all on public.rw_month_awards from anon, authenticated;

-- Accuracy on the daily sets (Know Jacob? and Daily Trivia) between two dates. Players need 10+ sets to qualify.
create or replace function public.rw_accuracy(p_from date, p_to date)
returns table (user_id uuid, name text, hidden boolean, pct numeric, sets int, correct int, first_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.hidden,
         round(100.0 * sum((e.meta->>'score')::int) / (count(*) * 5), 1), count(*)::int, sum((e.meta->>'score')::int)::int, min(e.created_at)
  from rw_events e join rw_profiles p on p.id = e.user_id
  where e.kind in ('know', 'trivia') and e.day >= p_from and e.day < p_to and not p.banned and e.meta ? 'score'
  group by p.id, p.name, p.hidden
  having count(*) >= 10
  order by 4 desc, 5 desc, 7
$$;

-- Pays last month's accuracy bonuses once (runs the first time anyone plays or opens Rewards in a new month)
create or replace function public.rw_award_month() returns void
language plpgsql security definer set search_path = public as $$
declare m date := (date_trunc('month', rw_today()) - interval '1 month')::date; n int; r record; i int := 0;
begin
  insert into rw_month_awards (month) values (m) on conflict do nothing;
  get diagnostics n = row_count; if n = 0 then return; end if;
  for r in select * from rw_accuracy(m, (m + interval '1 month')::date) limit 3 loop
    i := i + 1;
    insert into rw_events (user_id, kind, day, points, meta)
    values (r.user_id, 'accuracy', rw_today(), case i when 1 then 300 when 2 then 200 else 100 end,
            json_build_object('rank', i, 'pct', r.pct, 'month', to_char(m, 'FMMonth YYYY')));
  end loop;
end $$;

create or replace function public.rw_play(p_game text, p_score int default 0) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p rw_profiles; t date := rw_today(); earned jsonb := '[]'; n int; st int; daily_new boolean := false; days int; inviter_paid int;
        sc int := least(greatest(coalesce(p_score, 0), 0), 5);
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  perform rw_award_month();
  select * into p from rw_profiles where id = uid for update;
  if not found then raise exception 'not_joined'; end if;
  if p.banned then return json_build_object('earned', earned, 'balance', rw_balance(uid)); end if;

  if p_game = 'know' then
    insert into rw_events (user_id, kind, day, points, meta) values (uid, 'know', t, 10 + sc, json_build_object('score', sc)) on conflict do nothing;
    get diagnostics n = row_count;
    if n > 0 then
      daily_new := true; earned := earned || jsonb_build_object('kind', 'know', 'points', 10 + sc, 'score', sc);
      if sc >= 5 then
        insert into rw_events (user_id, kind, day, points) values (uid, 'know_perfect', t, 5) on conflict do nothing;
        earned := earned || jsonb_build_object('kind', 'know_perfect', 'points', 5);
      end if;
    end if;
  elsif p_game = 'trivia' then
    insert into rw_events (user_id, kind, day, points, meta) values (uid, 'trivia', t, 5 + sc, json_build_object('score', sc)) on conflict do nothing;
    get diagnostics n = row_count;
    if n > 0 then daily_new := true; earned := earned || jsonb_build_object('kind', 'trivia', 'points', 5 + sc, 'score', sc); end if;
  elsif p_game = 'scramble' then
    if p_score > 0 and (select count(*) from rw_events where user_id = uid and day = t and kind = 'scramble') < 3 then
      insert into rw_events (user_id, kind, day, points, meta) values (uid, 'scramble', t, 2, json_build_object('score', p_score));
      earned := earned || jsonb_build_object('kind', 'scramble', 'points', 2);
    end if;
  else
    raise exception 'unknown_game';
  end if;

  if daily_new then
    select current into st from rw_streaks(uid);
    if st > 0 and st % 7 = 0 then
      insert into rw_events (user_id, kind, day, points, meta) values (uid, 'streak7', t, 50, json_build_object('streak', st)) on conflict do nothing;
      get diagnostics n = row_count; if n > 0 then earned := earned || jsonb_build_object('kind', 'streak7', 'points', 50, 'streak', st); end if;
    end if;
    if st > 0 and st % 30 = 0 then
      insert into rw_events (user_id, kind, day, points, meta) values (uid, 'streak30', t, 250, json_build_object('streak', st)) on conflict do nothing;
      get diagnostics n = row_count; if n > 0 then earned := earned || jsonb_build_object('kind', 'streak30', 'points', 250, 'streak', st); end if;
    end if;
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

create or replace function public.rw_me() returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p rw_profiles; s record; t date := rw_today(); m0 date := date_trunc('month', rw_today())::date; acc json;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  perform rw_award_month();
  select * into p from rw_profiles where id = uid;
  if not found then return json_build_object('joined', false); end if;
  select * into s from rw_streaks(uid);
  select json_build_object(
           'sets', count(*),
           'pct', case when count(*) > 0 then round(100.0 * sum((meta->>'score')::int) / (count(*) * 5), 1) end,
           'rank', (select rk from (select a.user_id, row_number() over (order by a.pct desc, a.sets desc, a.first_at) rk
                                    from rw_accuracy(m0, (m0 + interval '1 month')::date) a) x where x.user_id = uid))
    into acc from rw_events where user_id = uid and kind in ('know', 'trivia') and day >= m0 and meta ? 'score';
  return json_build_object(
    'joined', true, 'name', p.name, 'code', p.code, 'banned', p.banned,
    'balance', rw_balance(uid),
    'earned', coalesce((select sum(points) from rw_events where user_id = uid), 0),
    'streak', s.current, 'best', s.best, 'accuracy', acc,
    'today', json_build_object(
      'know',     exists (select 1 from rw_events where user_id = uid and day = t and kind = 'know'),
      'trivia',   exists (select 1 from rw_events where user_id = uid and day = t and kind = 'trivia'),
      'scramble', (select count(*) from rw_events where user_id = uid and day = t and kind = 'scramble')),
    'invited', json_build_object(
      'joined', (select count(*) from rw_profiles where referred_by = uid),
      'paid',   (select count(*) from rw_events where user_id = uid and kind = 'referral')),
    'history', coalesce((select json_agg(h) from (select kind, day, points, created_at, meta from rw_events where user_id = uid order by created_at desc, id desc limit 25) h), '[]'),
    'claims',  coalesce((select json_agg(c) from (select c.id, c.reward_id, r.title, c.cost, c.status, c.created_at from rw_claims c join rw_rewards r on r.id = c.reward_id where c.user_id = uid order by c.created_at desc) c), '[]'));
end $$;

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
    'accuracy', coalesce((select json_agg(x) from (
        select a.name, a.pct, a.sets from rw_accuracy(date_trunc('month', rw_today())::date, (date_trunc('month', rw_today()) + interval '1 month')::date) a
        where not a.hidden limit 10) x), '[]'),
    'players', (select count(*) from rw_profiles where not banned))
$$;

revoke all on function public.rw_accuracy(date, date), public.rw_award_month() from public, anon, authenticated;
revoke all on function public.rw_play(text, int), public.rw_me(), public.rw_leaderboard() from public, anon;
grant execute on function public.rw_play(text, int), public.rw_me() to authenticated;
grant execute on function public.rw_leaderboard() to anon, authenticated;
