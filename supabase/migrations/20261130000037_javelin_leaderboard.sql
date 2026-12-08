-- Update 41: online javelin leaderboard (all players, every rank, per level).
--
-- Safety and privacy built into the database:
-- * Only logged-in adults (18+ confirmed) can appear. Nickname only:
--   no real name, no photo, no email is ever shown.
-- * Nicknames: 3 to 16 letters, numbers, space, dot, dash or underscore,
--   unique, with a small blocked-words list. Admins can hide any player.
-- * Players never write to the tables directly. Everything goes through
--   the functions below, which check the level, the distance (the game
--   cannot throw further than about 104 m) and a short wait between throws.
-- * Only each player's best throw per level is kept.
-- * Deleting the account deletes the player and the scores.
-- Safe to run more than once. Changes no existing table or data.

create table if not exists public.javelin_players (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  nickname       text not null,
  nickname_key   text not null unique,
  district       text,
  hidden         boolean not null default false,
  adult_confirmed boolean not null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint javelin_players_adult check (adult_confirmed = true),
  constraint javelin_players_nickname check (nickname ~ '^[A-Za-z0-9 ._-]{3,16}$')
);

create table if not exists public.javelin_scores (
  user_id        uuid not null references public.javelin_players(user_id) on delete cascade,
  level          smallint not null,
  best_m         numeric(5,2) not null,
  best_at        timestamptz not null default now(),
  throws         integer not null default 0,
  last_throw_at  timestamptz not null default now(),
  primary key (user_id, level),
  constraint javelin_scores_level check (level between 1 and 3),
  constraint javelin_scores_distance check (best_m between 0 and 104)
);

create index if not exists javelin_scores_rank_idx on public.javelin_scores (level, best_m desc, best_at asc);

alter table public.javelin_players enable row level security;
alter table public.javelin_scores enable row level security;
-- No policies on purpose: nobody reads or writes these tables directly.
revoke all on public.javelin_players from anon, authenticated;
revoke all on public.javelin_scores from anon, authenticated;

-- ---------------------------------------------------------------------
-- Set or change my nickname (and optional district).
-- Returns OK, NOT_LOGGED_IN, NOT_ADULT, BAD_NAME, BLOCKED_NAME, TAKEN, BAD_DISTRICT
-- ---------------------------------------------------------------------
create or replace function public.javelin_set_player(p_nickname text, p_district text, p_adult boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := btrim(regexp_replace(coalesce(p_nickname, ''), '\s+', ' ', 'g'));
  v_key text;
  v_district text := nullif(btrim(coalesce(p_district, '')), '');
  v_blocked text[] := array['fuck','shit','bitch','sex','porn','nigg','rape','kill','nazi','hitler',
                            'admin','helasport','moderator','official',
                            'pakaya','huththa','hutta','wesi','ponnaya','kariya','paiya','pukaya'];
  v_word text;
begin
  if v_uid is null then return 'NOT_LOGGED_IN'; end if;
  if p_adult is distinct from true then return 'NOT_ADULT'; end if;
  if v_name !~ '^[A-Za-z0-9 ._-]{3,16}$' then return 'BAD_NAME'; end if;
  v_key := lower(regexp_replace(v_name, '[ ._-]', '', 'g'));
  if length(v_key) < 3 then return 'BAD_NAME'; end if;
  foreach v_word in array v_blocked loop
    if position(v_word in v_key) > 0 then return 'BLOCKED_NAME'; end if;
  end loop;
  if v_district is not null and v_district not in (
    'Colombo','Gampaha','Kalutara','Kandy','Matale','Nuwara Eliya','Galle','Matara','Hambantota',
    'Jaffna','Kilinochchi','Mannar','Mullaitivu','Vavuniya','Trincomalee','Batticaloa','Ampara',
    'Kurunegala','Puttalam','Anuradhapura','Polonnaruwa','Badulla','Monaragala','Ratnapura','Kegalle',
    'Outside Sri Lanka') then
    return 'BAD_DISTRICT';
  end if;
  if exists (select 1 from public.javelin_players p where p.nickname_key = v_key and p.user_id <> v_uid) then
    return 'TAKEN';
  end if;
  insert into public.javelin_players (user_id, nickname, nickname_key, district, adult_confirmed)
  values (v_uid, v_name, v_key, v_district, true)
  on conflict (user_id) do update
    set nickname = excluded.nickname, nickname_key = excluded.nickname_key,
        district = excluded.district, updated_at = now();
  return 'OK';
end;
$$;

-- ---------------------------------------------------------------------
-- Send one throw. Keeps only the best per level.
-- Returns json: { status, best, improved, rank, total }
-- status: OK, NOT_LOGGED_IN, NO_PLAYER, BAD_LEVEL, BAD_DISTANCE, TOO_FAST
-- ---------------------------------------------------------------------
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
  return json_build_object('status', 'OK', 'best', v_best, 'improved', v_improved, 'rank', v_rank, 'total', v_total);
end;
$$;

-- ---------------------------------------------------------------------
-- The ranking for one level. Everyone (also visitors) can read it.
-- Ties: whoever threw that distance first ranks higher.
-- ---------------------------------------------------------------------
create or replace function public.javelin_leaderboard(p_level integer, p_limit integer default 50, p_offset integer default 0, p_search text default null)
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
    from public.javelin_scores s
    join public.javelin_players p using (user_id)
    where s.level = p_level and not p.hidden
  )
  select r.rank, r.nickname, r.district, r.best_m, r.is_me, r.total
  from ranked r
  where p_search is null or btrim(p_search) = '' or r.nickname ilike '%' || btrim(p_search) || '%'
  order by r.rank
  limit least(greatest(coalesce(p_limit, 50), 1), 100)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

-- ---------------------------------------------------------------------
-- My nickname, district and my rank on each level (logged-in only).
-- ---------------------------------------------------------------------
create or replace function public.javelin_my_status()
returns table (nickname text, district text, hidden boolean, level smallint, best_m numeric, rank bigint, total bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select p.user_id, p.nickname, p.district, p.hidden from public.javelin_players p where p.user_id = auth.uid()
  ),
  ranked as (
    select s.user_id, s.level, s.best_m,
           row_number() over (partition by s.level order by s.best_m desc, s.best_at asc) as rank,
           count(*) over (partition by s.level) as total
    from public.javelin_scores s join public.javelin_players p using (user_id)
    where not p.hidden
  )
  select me.nickname, me.district, me.hidden, s.level, s.best_m,
         (select r.rank from ranked r where r.user_id = me.user_id and r.level = s.level),
         (select count(*) from public.javelin_scores s2 join public.javelin_players p2 using (user_id) where s2.level = s.level and not p2.hidden)
  from me
  left join public.javelin_scores s on s.user_id = me.user_id;
$$;

-- ---------------------------------------------------------------------
-- Admin: hide or show a player by nickname.
-- ---------------------------------------------------------------------
create or replace function public.javelin_admin_hide(p_nickname text, p_hidden boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then return 'NOT_ADMIN'; end if;
  update public.javelin_players set hidden = coalesce(p_hidden, true), updated_at = now()
    where nickname_key = lower(regexp_replace(coalesce(p_nickname, ''), '[ ._-]', '', 'g'));
  if not found then return 'NOT_FOUND'; end if;
  return 'OK';
end;
$$;

revoke all on function public.javelin_set_player(text, text, boolean) from public, anon;
revoke all on function public.javelin_submit(integer, numeric) from public, anon;
revoke all on function public.javelin_my_status() from public, anon;
revoke all on function public.javelin_admin_hide(text, boolean) from public, anon;
revoke all on function public.javelin_leaderboard(integer, integer, integer, text) from public;
grant execute on function public.javelin_set_player(text, text, boolean) to authenticated;
grant execute on function public.javelin_submit(integer, numeric) to authenticated;
grant execute on function public.javelin_my_status() to authenticated;
grant execute on function public.javelin_admin_hide(text, boolean) to authenticated;
grant execute on function public.javelin_leaderboard(integer, integer, integer, text) to anon, authenticated;
