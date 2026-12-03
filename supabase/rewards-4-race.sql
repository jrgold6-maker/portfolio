-- Rewards update 4 (v42): race to the top. Run after rewards-3-season.sql.
-- The Visa gift card goes to the player with the most points when each 9-month season ends (rw_close_season).
-- The Signed Photo is a milestone: reach its point total in a season and claim it once that season. Claiming doesn't spend points.

alter table public.rw_claims add column if not exists season int;
update public.rw_rewards set title = 'Signed Photo', blurb = 'Reach 4,000 points in a season and claim a signed photo from Jacob. Claiming doesn''t use up your points.' where id = 'tier1';
update public.rw_rewards set title = 'Visa Gift Card', blurb = 'The player with the most points when the season ends wins. Value to be announced.', active = false where id = 'tier2';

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
  return json_build_object('earned', earned, 'balance', rw_balance(uid), 'streak', st, 'season_points', rw_season_points(uid, se.starts, se.ends));
end $$;

-- Milestone claim: needs the reward's point total this season, once per reward per season; doesn't spend points
create or replace function public.rw_claim(p_reward text) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r rw_rewards; p rw_profiles; cid bigint; se record; pts int;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select * into p from rw_profiles where id = uid for update;
  if not found then raise exception 'not_joined'; end if;
  if p.banned then raise exception 'not_allowed'; end if;
  select * into r from rw_rewards where id = p_reward and active;
  if not found then raise exception 'no_reward'; end if;
  select * into se from rw_season();
  if exists (select 1 from rw_claims where user_id = uid and reward_id = r.id and season = se.n and status <> 'denied') then raise exception 'already_claimed'; end if;
  pts := rw_season_points(uid, se.starts, se.ends);
  if pts < r.cost then raise exception 'not_enough_points'; end if;
  insert into rw_claims (user_id, reward_id, cost, season) values (uid, r.id, 0, se.n) returning id into cid;
  return json_build_object('claim', cid, 'reward', r.title, 'season', se.n, 'season_points', pts);
end $$;

create or replace function public.rw_season_info(uid uuid default null) returns json
language sql stable security definer set search_path = public as $$
  with s as (select * from rw_season()),
  pts as (select p.id, p.name, p.hidden, sum(e.points)::int as points, max(e.created_at) as last_at
            from rw_events e join rw_profiles p on p.id = e.user_id, s
           where e.day >= s.starts and e.day < s.ends and not p.banned group by p.id, p.name, p.hidden)
  select json_build_object(
    'n', s.n, 'starts', s.starts, 'ends', s.ends,
    'prize', (select title from rw_rewards where id = 'tier2'),
    'last', (select json_build_object('n', w.season, 'name', w.name, 'points', w.points) from rw_season_winners w where w.season = s.n - 1),
    'top', coalesce((select json_agg(x) from (select name, points from pts where not hidden order by points desc, last_at limit 10) x), '[]'),
    'mine', case when uid is null then null else json_build_object(
              'points', coalesce((select points from pts where id = uid), 0),
              'rank', (select 1 + count(*) from pts where points > coalesce((select points from pts where id = uid), 0)),
              'claimed', (select json_agg(reward_id) from rw_claims where user_id = uid and season = s.n and status <> 'denied')) end)
  from s
$$;

drop function if exists public.rw_check_winner(uuid);

revoke all on function public.rw_season_info(uuid), public.rw_award_month() from public, anon, authenticated;
revoke all on function public.rw_play(text, int), public.rw_claim(text) from public, anon;
grant execute on function public.rw_play(text, int), public.rw_claim(text) to authenticated;
