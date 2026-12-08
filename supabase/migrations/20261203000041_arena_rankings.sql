-- Update 57: online rankings for all Arena mini games + coins saved to the account.
--
-- What this adds (nothing existing is changed or deleted):
-- * arena_scores      each player's best score per game and level
-- * arena_wallets     coins and a small backup of stars per account
-- * arena_wallet_log  short history of coin changes (to check mistakes)
-- * functions to save a score, read a ranking, read my ranks, read and save my wallet
--
-- Safety:
-- * Uses the same players as the javelin ranking (nickname, district, 18+ confirmed).
--   No real name, photo or email is ever shown. Hidden players are not listed.
-- * Nobody reads or writes the tables directly (RLS on, no policies, all access revoked).
-- * Impossible scores are refused (each game has a min and max), and a score can be
--   saved at most once every 5 seconds per game.
-- * Wallet: the first save copies the phone's coins once (max 2,000). After that a save
--   can add at most 300 coins, at most once every 20 seconds, and at most 3,000 coins a day.
-- * Deleting the account deletes the scores and the wallet.
-- Safe to run more than once.

create table if not exists public.arena_scores (
  user_id   uuid not null references public.javelin_players(user_id) on delete cascade,
  game      text not null,
  level     smallint not null,
  best      numeric(10,3) not null,
  best_at   timestamptz not null default now(),
  plays     integer not null default 0,
  last_at   timestamptz not null default now(),
  primary key (user_id, game, level),
  constraint arena_scores_level check (level between 1 and 3),
  constraint arena_scores_game check (game ~ '^[a-z0-9-]{2,20}$')
);
create index if not exists arena_scores_rank_idx on public.arena_scores (game, level, best);

create table if not exists public.arena_wallets (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  coins         integer not null default 0,
  data          jsonb not null default '{}'::jsonb,
  last_gain_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint arena_wallets_coins check (coins between 0 and 1000000)
);

create table if not exists public.arena_wallet_log (
  id       bigserial primary key,
  user_id  uuid not null references auth.users(id) on delete cascade,
  change   integer not null,
  balance  integer not null,
  reason   text not null,
  at       timestamptz not null default now()
);
create index if not exists arena_wallet_log_user_idx on public.arena_wallet_log (user_id, at desc);

alter table public.arena_scores enable row level security;
alter table public.arena_wallets enable row level security;
alter table public.arena_wallet_log enable row level security;
-- No policies on purpose: nobody reads or writes these tables directly.
revoke all on public.arena_scores from anon, authenticated;
revoke all on public.arena_wallets from anon, authenticated;
revoke all on public.arena_wallet_log from anon, authenticated;
revoke all on sequence public.arena_wallet_log_id_seq from anon, authenticated;

-- ---------------------------------------------------------------------
-- The rules for each game: lower or higher is better, and the possible range.
-- ---------------------------------------------------------------------
create or replace function public.arena_game_rule(p_game text)
returns table (lower_better boolean, min_score numeric, max_score numeric)
language sql
immutable
set search_path = ''
as $$
  select r.lower_better, r.min_score, r.max_score
  from (values
    ('longjump',     false, 0.01::numeric, 9.30::numeric),
    ('agility',      false, 1,    5000),
    ('basketball',   false, 1,    150),
    ('rugby',        false, 1,    45),
    ('darts301',     true,  6,    99),
    ('dartsclock',   true,  20,   99),
    ('reaction',     true,  100,  2000),
    ('memory-pairs', true,  6,    300),
    ('memory-seq',   false, 1,    100),
    ('memory-field', false, 1,    50),
    ('sprint',       true,  8.0,  40),
    ('hurdles',      true,  10.5, 60),
    ('pitch',        false, 20,   200),
    ('cricket',      false, 1,    200),
    ('football',     false, 1,    5)
  ) as r(game, lower_better, min_score, max_score)
  where r.game = p_game;
$$;

-- ---------------------------------------------------------------------
-- Save a finished go. Keeps only the best per game and level.
-- Returns OK_BEST, OK, NOT_LOGGED_IN, NO_PLAYER, BAD_GAME, BAD_LEVEL, BAD_SCORE, TOO_FAST
-- ---------------------------------------------------------------------
create or replace function public.arena_submit(p_game text, p_level integer, p_score numeric)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_rule record;
  v_row public.arena_scores%rowtype;
begin
  if v_uid is null then return 'NOT_LOGGED_IN'; end if;
  if not exists (select 1 from public.javelin_players p where p.user_id = v_uid) then return 'NO_PLAYER'; end if;
  select * into v_rule from public.arena_game_rule(p_game);
  if not found then return 'BAD_GAME'; end if;
  if p_level is null or p_level not between 1 and 3 then return 'BAD_LEVEL'; end if;
  if p_score is null or p_score < v_rule.min_score or p_score > v_rule.max_score then return 'BAD_SCORE'; end if;

  select * into v_row from public.arena_scores s where s.user_id = v_uid and s.game = p_game and s.level = p_level for update;
  if not found then
    -- one save per 5 seconds per game (any level)
    if exists (select 1 from public.arena_scores s where s.user_id = v_uid and s.game = p_game and s.last_at > now() - interval '5 seconds') then
      return 'TOO_FAST';
    end if;
    insert into public.arena_scores (user_id, game, level, best, plays) values (v_uid, p_game, p_level, round(p_score, 3), 1);
    return 'OK_BEST';
  end if;
  if exists (select 1 from public.arena_scores s where s.user_id = v_uid and s.game = p_game and s.last_at > now() - interval '5 seconds') then
    return 'TOO_FAST';
  end if;
  if (v_rule.lower_better and p_score < v_row.best) or (not v_rule.lower_better and p_score > v_row.best) then
    update public.arena_scores set best = round(p_score, 3), best_at = now(), plays = plays + 1, last_at = now()
      where user_id = v_uid and game = p_game and level = p_level;
    return 'OK_BEST';
  end if;
  update public.arena_scores set plays = plays + 1, last_at = now() where user_id = v_uid and game = p_game and level = p_level;
  return 'OK';
end;
$$;

-- ---------------------------------------------------------------------
-- Ranking for one game and level (anyone can read; nickname and district only).
-- ---------------------------------------------------------------------
create or replace function public.arena_ranking(p_game text, p_level integer, p_limit integer default 50, p_offset integer default 0, p_search text default null)
returns table (rank bigint, nickname text, district text, best numeric, is_me boolean, total bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with rule as (select * from public.arena_game_rule(p_game)),
  ranked as (
    select row_number() over (
             order by case when (select lower_better from rule) then s.best else -s.best end, s.best_at asc
           ) as rank,
           p.nickname, p.district, s.best, (s.user_id = auth.uid()) as is_me,
           count(*) over () as total
    from public.arena_scores s
    join public.javelin_players p using (user_id)
    where s.game = p_game and s.level = p_level and not p.hidden and exists (select 1 from rule)
  )
  select r.rank, r.nickname, r.district, r.best, r.is_me, r.total
  from ranked r
  where p_search is null or btrim(p_search) = '' or r.nickname ilike '%' || btrim(p_search) || '%'
  order by r.rank
  limit least(greatest(coalesce(p_limit, 50), 1), 100)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

-- ---------------------------------------------------------------------
-- My best and rank on each level of one game (logged-in only).
-- ---------------------------------------------------------------------
create or replace function public.arena_my_ranks(p_game text)
returns table (level smallint, best numeric, rank bigint, total bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with rule as (select * from public.arena_game_rule(p_game)),
  ranked as (
    select s.user_id, s.level, s.best,
           row_number() over (
             partition by s.level
             order by case when (select lower_better from rule) then s.best else -s.best end, s.best_at asc
           ) as rank,
           count(*) over (partition by s.level) as total
    from public.arena_scores s join public.javelin_players p using (user_id)
    where s.game = p_game and not p.hidden
  )
  select r.level, r.best, r.rank, r.total from ranked r where r.user_id = auth.uid() order by r.level;
$$;

-- ---------------------------------------------------------------------
-- My wallet (logged-in only). No row yet = nothing saved yet.
-- ---------------------------------------------------------------------
create or replace function public.arena_wallet_get()
returns table (coins integer, data jsonb, updated_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select w.coins, w.data, w.updated_at from public.arena_wallets w where w.user_id = auth.uid();
$$;

-- ---------------------------------------------------------------------
-- Save my wallet from the phone.
-- First save: copies the phone's coins once, max 2,000 ('IMPORTED').
-- Later: spending is always saved; earning is limited (see the top of this file).
-- Returns (status, coins): status SAVED, IMPORTED, LIMITED, NOT_LOGGED_IN, BAD_DATA
-- ---------------------------------------------------------------------
create or replace function public.arena_wallet_save(p_coins integer, p_data jsonb)
returns table (status text, coins integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_w public.arena_wallets%rowtype;
  v_target integer := greatest(0, least(coalesce(p_coins, 0), 1000000));
  v_data jsonb := coalesce(p_data, '{}'::jsonb);
  v_gain integer;
  v_today integer;
  v_status text := 'SAVED';
begin
  if v_uid is null then return query select 'NOT_LOGGED_IN'::text, 0; return; end if;
  if jsonb_typeof(v_data) <> 'object' or length(v_data::text) > 20000 then return query select 'BAD_DATA'::text, 0; return; end if;

  select * into v_w from public.arena_wallets w where w.user_id = v_uid for update;
  if not found then
    v_target := least(v_target, 2000);
    insert into public.arena_wallets (user_id, coins, data, last_gain_at) values (v_uid, v_target, v_data, now());
    insert into public.arena_wallet_log (user_id, change, balance, reason) values (v_uid, v_target, v_target, 'import from phone');
    return query select 'IMPORTED'::text, v_target;
    return;
  end if;

  v_gain := v_target - v_w.coins;
  if v_gain > 0 then
    select coalesce(sum(l.change), 0) into v_today from public.arena_wallet_log l
      where l.user_id = v_uid and l.change > 0 and l.at > now() - interval '1 day' and l.reason <> 'import from phone';
    if v_w.last_gain_at is not null and v_w.last_gain_at > now() - interval '20 seconds' then
      v_gain := 0; v_status := 'LIMITED';
    else
      if v_gain > 300 then v_gain := 300; v_status := 'LIMITED'; end if;
      if v_today + v_gain > 3000 then v_gain := greatest(0, 3000 - v_today); v_status := 'LIMITED'; end if;
    end if;
  end if;

  if v_gain <> 0 then
    update public.arena_wallets w set coins = w.coins + v_gain, data = v_data, updated_at = now(),
           last_gain_at = case when v_gain > 0 then now() else w.last_gain_at end
      where w.user_id = v_uid;
    insert into public.arena_wallet_log (user_id, change, balance, reason)
      values (v_uid, v_gain, v_w.coins + v_gain, case when v_gain > 0 then 'earned in games' else 'spent in games' end);
  else
    update public.arena_wallets w set data = v_data, updated_at = now() where w.user_id = v_uid;
  end if;
  return query select v_status, v_w.coins + v_gain;
end;
$$;

revoke all on function public.arena_game_rule(text) from public;
revoke all on function public.arena_submit(text, integer, numeric) from public, anon;
revoke all on function public.arena_ranking(text, integer, integer, integer, text) from public;
revoke all on function public.arena_my_ranks(text) from public, anon;
revoke all on function public.arena_wallet_get() from public, anon;
revoke all on function public.arena_wallet_save(integer, jsonb) from public, anon;
grant execute on function public.arena_game_rule(text) to anon, authenticated;
grant execute on function public.arena_submit(text, integer, numeric) to authenticated;
grant execute on function public.arena_ranking(text, integer, integer, integer, text) to anon, authenticated;
grant execute on function public.arena_my_ranks(text) to authenticated;
grant execute on function public.arena_wallet_get() to authenticated;
grant execute on function public.arena_wallet_save(integer, jsonb) to authenticated;
