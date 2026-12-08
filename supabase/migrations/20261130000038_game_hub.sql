-- Update 42: game hub for the javelin game.
--   * weekly ranking (resets every Monday, Sri Lanka time)
--   * daily challenge ranking (one challenge per day, 5 throws each)
--   * district battle (average of the best 5 throws per district)
-- Builds on Update 41 (javelin_players, javelin_scores). Same safety rules:
-- nobody touches the tables directly, nickname only, adults only.
-- Safe to run more than once. Changes no existing data.

create table if not exists public.javelin_period_scores (
  user_id       uuid not null references public.javelin_players(user_id) on delete cascade,
  kind          text not null,
  period        date not null,
  level         smallint not null,
  best_m        numeric(5,2) not null,
  best_at       timestamptz not null default now(),
  throws        integer not null default 0,
  last_throw_at timestamptz not null default now(),
  primary key (user_id, kind, period, level),
  constraint javelin_period_kind check (kind in ('week', 'day')),
  constraint javelin_period_level check (level between 1 and 3),
  constraint javelin_period_distance check (best_m between 0 and 104)
);

create index if not exists javelin_period_rank_idx
  on public.javelin_period_scores (kind, period, level, best_m desc, best_at asc);

alter table public.javelin_period_scores enable row level security;
revoke all on public.javelin_period_scores from anon, authenticated;

create or replace function public.javelin_today()
returns date language sql stable set search_path = ''
as $$ select (now() at time zone 'Asia/Colombo')::date $$;

create or replace function public.javelin_week_start()
returns date language sql stable set search_path = ''
as $$ select date_trunc('week', (now() at time zone 'Asia/Colombo'))::date $$;

-- Daily challenge level: the same rule as the website (day of month 1-3).
create or replace function public.javelin_daily_level()
returns smallint language sql stable set search_path = ''
as $$ select (1 + (extract(day from public.javelin_today())::int % 3))::smallint $$;

-- javelin_submit (from Update 41) now also keeps the weekly best.
create or replace function public.javelin_submit(p_level integer, p_distance numeric)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.javelin_scores%rowtype;
  v_improved boolean := false;
  v_best numeric;
  v_rank bigint;
  v_total bigint;
  v_hidden boolean;
  v_week date := public.javelin_week_start();
  v_week_best numeric;
begin
  if v_uid is null then return json_build_object('status', 'NOT_LOGGED_IN'); end if;
  select hidden into v_hidden from public.javelin_players where user_id = v_uid;
  if not found then return json_build_object('status', 'NO_PLAYER'); end if;
  if p_level is null or p_level not between 1 and 3 then return json_build_object('status', 'BAD_LEVEL'); end if;
  if p_distance is null or p_distance < 5 or p_distance > 104 then return json_build_object('status', 'BAD_DISTANCE'); end if;

  select * into v_row from public.javelin_scores where user_id = v_uid and level = p_level for update;
  if found then
    if v_row.last_throw_at > now() - interval '2 seconds' then
      return json_build_object('status', 'TOO_FAST');
    end if;
    if p_distance > v_row.best_m then
      update public.javelin_scores
        set best_m = round(p_distance, 2), best_at = now(), throws = throws + 1, last_throw_at = now()
        where user_id = v_uid and level = p_level;
      v_improved := true;
    else
      update public.javelin_scores set throws = throws + 1, last_throw_at = now()
        where user_id = v_uid and level = p_level;
    end if;
  else
    insert into public.javelin_scores (user_id, level, best_m, throws)
      values (v_uid, p_level, round(p_distance, 2), 1);
    v_improved := true;
  end if;

  -- Weekly best (Update 42).
  insert into public.javelin_period_scores (user_id, kind, period, level, best_m, throws)
  values (v_uid, 'week', v_week, p_level, round(p_distance, 2), 1)
  on conflict (user_id, kind, period, level) do update
    set throws = public.javelin_period_scores.throws + 1,
        last_throw_at = now(),
        best_at = case when excluded.best_m > public.javelin_period_scores.best_m then now() else public.javelin_period_scores.best_at end,
        best_m = greatest(public.javelin_period_scores.best_m, excluded.best_m);
  select best_m into v_week_best from public.javelin_period_scores
    where user_id = v_uid and kind = 'week' and period = v_week and level = p_level;

  select best_m into v_best from public.javelin_scores where user_id = v_uid and level = p_level;
  select count(*) into v_total from public.javelin_scores s join public.javelin_players p using (user_id)
    where s.level = p_level and not p.hidden;
  if v_hidden then
    v_rank := null;
  else
    select 1 + count(*) into v_rank
      from public.javelin_scores s join public.javelin_players p using (user_id)
      where s.level = p_level and not p.hidden
        and (s.best_m > v_best or (s.best_m = v_best and s.best_at < (select best_at from public.javelin_scores where user_id = v_uid and level = p_level)));
  end if;
  return json_build_object('status', 'OK', 'best', v_best, 'improved', v_improved, 'rank', v_rank, 'total', v_total, 'week_best', v_week_best);
end;
$$;

-- ---------------------------------------------------------------------
-- Daily challenge: up to 5 throws per day, best counts.
-- Returns json { status, best, throws_left, rank, total }
-- ---------------------------------------------------------------------
create or replace function public.javelin_submit_daily(p_distance numeric)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_day date := public.javelin_today();
  v_level smallint := public.javelin_daily_level();
  v_row public.javelin_period_scores%rowtype;
  v_best numeric;
  v_rank bigint;
  v_total bigint;
  v_hidden boolean;
begin
  if v_uid is null then return json_build_object('status', 'NOT_LOGGED_IN'); end if;
  select hidden into v_hidden from public.javelin_players where user_id = v_uid;
  if not found then return json_build_object('status', 'NO_PLAYER'); end if;
  if p_distance is null or p_distance < 5 or p_distance > 104 then return json_build_object('status', 'BAD_DISTANCE'); end if;

  select * into v_row from public.javelin_period_scores
    where user_id = v_uid and kind = 'day' and period = v_day and level = v_level for update;
  if found then
    if v_row.throws >= 5 then return json_build_object('status', 'NO_THROWS_LEFT', 'best', v_row.best_m, 'throws_left', 0); end if;
    if v_row.last_throw_at > now() - interval '2 seconds' then return json_build_object('status', 'TOO_FAST'); end if;
    update public.javelin_period_scores
      set throws = throws + 1, last_throw_at = now(),
          best_at = case when p_distance > best_m then now() else best_at end,
          best_m = greatest(best_m, round(p_distance, 2))
      where user_id = v_uid and kind = 'day' and period = v_day and level = v_level;
  else
    insert into public.javelin_period_scores (user_id, kind, period, level, best_m, throws)
      values (v_uid, 'day', v_day, v_level, round(p_distance, 2), 1);
  end if;

  select * into v_row from public.javelin_period_scores
    where user_id = v_uid and kind = 'day' and period = v_day and level = v_level;
  v_best := v_row.best_m;
  select count(*) into v_total from public.javelin_period_scores s join public.javelin_players p using (user_id)
    where s.kind = 'day' and s.period = v_day and s.level = v_level and not p.hidden;
  if v_hidden then
    v_rank := null;
  else
    select 1 + count(*) into v_rank from public.javelin_period_scores s join public.javelin_players p using (user_id)
      where s.kind = 'day' and s.period = v_day and s.level = v_level and not p.hidden
        and (s.best_m > v_best or (s.best_m = v_best and s.best_at < v_row.best_at));
  end if;
  return json_build_object('status', 'OK', 'best', v_best, 'throws_left', 5 - v_row.throws, 'rank', v_rank, 'total', v_total);
end;
$$;

-- ---------------------------------------------------------------------
-- Ranking for this week or today's challenge (same columns as the all-time list).
-- ---------------------------------------------------------------------
create or replace function public.javelin_period_leaderboard(p_kind text, p_level integer, p_limit integer default 50, p_offset integer default 0)
returns table (rank bigint, nickname text, district text, best_m numeric, is_me boolean, total bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with ranked as (
    select row_number() over (order by s.best_m desc, s.best_at asc) as rank,
           p.nickname, p.district, s.best_m, (s.user_id = auth.uid()) as is_me,
           count(*) over () as total
    from public.javelin_period_scores s
    join public.javelin_players p using (user_id)
    where not p.hidden
      and s.kind = p_kind
      and s.period = case when p_kind = 'day' then public.javelin_today() else public.javelin_week_start() end
      and s.level = case when p_kind = 'day' then public.javelin_daily_level() else p_level end
  )
  select r.rank, r.nickname, r.district, r.best_m, r.is_me, r.total
  from ranked r
  order by r.rank
  limit least(greatest(coalesce(p_limit, 50), 1), 100)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

-- My throws used today (for the "throws left" counter).
create or replace function public.javelin_my_daily()
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'throws', coalesce((select s.throws from public.javelin_period_scores s
       where s.user_id = auth.uid() and s.kind = 'day' and s.period = public.javelin_today()
         and s.level = public.javelin_daily_level()), 0),
    'best', (select s.best_m from public.javelin_period_scores s
       where s.user_id = auth.uid() and s.kind = 'day' and s.period = public.javelin_today()
         and s.level = public.javelin_daily_level()));
$$;

-- ---------------------------------------------------------------------
-- District battle: average of each district's 5 best players (all-time, one level).
-- Districts with fewer than 2 players are not ranked yet.
-- ---------------------------------------------------------------------
create or replace function public.javelin_district_battle(p_level integer)
returns table (rank bigint, district text, players bigint, average_m numeric, best_m numeric)
language sql
stable
security definer
set search_path = ''
as $$
  with per_player as (
    select p.district, s.best_m,
           row_number() over (partition by p.district order by s.best_m desc) as n
    from public.javelin_scores s join public.javelin_players p using (user_id)
    where s.level = p_level and not p.hidden and p.district is not null and p.district <> 'Outside Sri Lanka'
  ),
  grouped as (
    select district,
           (select count(*) from per_player x where x.district = pp.district) as players,
           round(avg(best_m), 2) as average_m,
           max(best_m) as best_m
    from per_player pp
    where n <= 5
    group by district
  )
  select row_number() over (order by average_m desc, best_m desc) as rank, district, players, average_m, best_m
  from grouped
  where players >= 2
  order by average_m desc, best_m desc;
$$;

revoke all on function public.javelin_submit_daily(numeric) from public, anon;
revoke all on function public.javelin_my_daily() from public, anon;
revoke all on function public.javelin_period_leaderboard(text, integer, integer, integer) from public;
revoke all on function public.javelin_district_battle(integer) from public;
revoke all on function public.javelin_submit(integer, numeric) from public, anon;
grant execute on function public.javelin_submit_daily(numeric) to authenticated;
grant execute on function public.javelin_my_daily() to authenticated;
grant execute on function public.javelin_submit(integer, numeric) to authenticated;
grant execute on function public.javelin_period_leaderboard(text, integer, integer, integer) to anon, authenticated;
grant execute on function public.javelin_district_battle(integer) to anon, authenticated;
