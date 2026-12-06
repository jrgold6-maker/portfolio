-- jgoldmedia.com CFP Pick'em tournament (bragging rights only, no Rewards points).
-- Brackets are saved per signed-in Rewards player. Browsers can't touch the tables directly; they use the cfp_* functions.

create table if not exists public.cfp_brackets (
  id      text primary key,
  lock_at timestamptz not null              -- picks can't change after this (first CFP kickoff)
);
insert into public.cfp_brackets (id, lock_at) values ('cfp-2026', '2026-12-19 01:00:00+00')
  on conflict (id) do update set lock_at = excluded.lock_at;

create table if not exists public.cfp_entries (
  bracket    text not null references public.cfp_brackets(id) on delete cascade,
  user_id    uuid not null references public.rw_profiles(id) on delete cascade,
  picks      jsonb not null,                -- { "fr1": "a", "qf1": "b", ... }
  updated_at timestamptz not null default now(),
  primary key (bracket, user_id)
);
alter table public.cfp_brackets enable row level security;
alter table public.cfp_entries  enable row level security;

-- Save (or replace) the signed-in player's bracket. Refused after lock or for banned players.
create or replace function public.cfp_save(p_bracket text, p_picks jsonb) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); lk timestamptz; k text; v text; n int := 0; t timestamptz := now();
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from rw_profiles where id = uid and not banned) then raise exception 'not_joined'; end if;
  select lock_at into lk from cfp_brackets where id = p_bracket;
  if lk is null then raise exception 'no_bracket'; end if;
  if t >= lk then raise exception 'locked'; end if;
  if jsonb_typeof(p_picks) <> 'object' then raise exception 'bad_picks'; end if;
  for k, v in select key, value #>> '{}' from jsonb_each(p_picks) loop
    n := n + 1;
    if n > 20 or k !~ '^[a-z]{2,3}[0-9]?$' or v not in ('a', 'b') then raise exception 'bad_picks'; end if;
  end loop;
  insert into cfp_entries (bracket, user_id, picks, updated_at) values (p_bracket, uid, p_picks, t)
    on conflict (bracket, user_id) do update set picks = excluded.picks, updated_at = t;
  return t;
end $$;

-- The signed-in player's saved bracket (or null).
create or replace function public.cfp_mine(p_bracket text) returns jsonb
language sql stable security definer set search_path = public as $$
  select picks from cfp_entries where bracket = p_bracket and user_id = auth.uid()
$$;

-- Everyone in the tournament. Picks are only shared after lock so nobody can copy a bracket.
create or replace function public.cfp_board(p_bracket text)
returns table (name text, picks jsonb, is_me boolean, locked boolean)
language sql stable security definer set search_path = public as $$
  select p.name,
         case when now() >= b.lock_at or e.user_id = auth.uid() then e.picks end,
         e.user_id = auth.uid(),
         now() >= b.lock_at
  from cfp_entries e join rw_profiles p on p.id = e.user_id join cfp_brackets b on b.id = e.bracket
  where e.bracket = p_bracket and not p.hidden and not p.banned
$$;

revoke all on function public.cfp_save(text, jsonb) from public, anon;
grant execute on function public.cfp_save(text, jsonb) to authenticated;
revoke all on function public.cfp_mine(text) from public, anon;
grant execute on function public.cfp_mine(text) to authenticated;
grant execute on function public.cfp_board(text) to anon, authenticated;
