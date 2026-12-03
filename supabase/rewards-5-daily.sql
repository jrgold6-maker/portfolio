-- Rewards update 5 (v43): every game once a day, and a fresh start. Run after rewards-4-race.sql.
-- Headline Scramble is now one round a day for +5 (it was +2 a round, up to 3). Know Jacob? has no bonus round.
-- Jacob asked to reset everyone's points on Dec 3, 2026 when this rule started: points, streaks and claims are cleared; accounts stay.

delete from public.rw_claims;
delete from public.rw_events;
update public.rw_profiles set ref_paid = false;

drop index if exists public.rw_events_once_a_day;
create unique index rw_events_once_a_day on public.rw_events (user_id, kind, day)
  where kind in ('know', 'know_perfect', 'trivia', 'scramble', 'streak7', 'streak30', 'welcome');

create or replace function public.rw_play(p_game text, p_score int default 0) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p rw_profiles; t date := rw_today(); earned jsonb := '[]'; n int; st int; daily_new boolean := false; days int; inviter_paid int;
        sc int := least(greatest(coalesce(p_score, 0), 0), 5); se record;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  perform rw_close_season();
  perform rw_award_month();
  select * into p from rw_profiles where id = uid for update;
  if not found then raise exception 'not_joined'; end if;
  select * into se from rw_season();
  if p.banned then return json_build_object('earned', earned, 'balance', rw_balance(uid), 'season_points', rw_season_points(uid, se.starts, se.ends)); end if;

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
    insert into rw_events (user_id, kind, day, points, meta) values (uid, 'scramble', t, 5, json_build_object('score', greatest(coalesce(p_score, 0), 0))) on conflict do nothing;
    get diagnostics n = row_count;
    if n > 0 then earned := earned || jsonb_build_object('kind', 'scramble', 'points', 5); end if;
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
  return json_build_object('earned', earned, 'balance', rw_balance(uid), 'streak', st, 'season_points', rw_season_points(uid, se.starts, se.ends));
end $$;

create or replace function public.rw_me() returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p rw_profiles; s record; t date := rw_today(); m0 date := date_trunc('month', rw_today())::date; acc json;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  perform rw_close_season();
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
    'season', rw_season_info(uid),
    'today', json_build_object(
      'know',     exists (select 1 from rw_events where user_id = uid and day = t and kind = 'know'),
      'trivia',   exists (select 1 from rw_events where user_id = uid and day = t and kind = 'trivia'),
      'scramble', exists (select 1 from rw_events where user_id = uid and day = t and kind = 'scramble'),
      'scores', (select json_object_agg(kind, (meta->>'score')::int) from rw_events where user_id = uid and day = t and kind in ('know', 'trivia', 'scramble'))),
    'invited', json_build_object(
      'joined', (select count(*) from rw_profiles where referred_by = uid),
      'paid',   (select count(*) from rw_events where user_id = uid and kind = 'referral')),
    'history', coalesce((select json_agg(h) from (select kind, day, points, created_at, meta from rw_events where user_id = uid order by created_at desc, id desc limit 25) h), '[]'),
    'claims',  coalesce((select json_agg(c) from (select c.id, c.reward_id, r.title, c.cost, c.status, c.created_at from rw_claims c join rw_rewards r on r.id = c.reward_id where c.user_id = uid order by c.created_at desc) c), '[]'));
end $$;

revoke all on function public.rw_play(text, int), public.rw_me() from public, anon;
grant execute on function public.rw_play(text, int), public.rw_me() to authenticated;
