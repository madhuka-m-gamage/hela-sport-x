-- Update 58: live turns in javelin rooms + new long jump rooms.
--
-- Javelin rooms (existing tables get NEW EMPTY columns; nothing is deleted):
-- * javelin_room_throws: + power, angle, run, release, wind, passed
--   (so every player can watch a friend's throw exactly as it was thrown).
-- * javelin_rooms: + turn_since (when the current turn started).
-- * Players now throw in turns: join order, and a different player starts each round
--   (so nobody always has the advantage of going last).
-- * 60-second turn timer: if the player whose turn it is does not throw in time,
--   that turn counts as a pass (no mark), so nobody waits forever.
-- * The javelin ranking, history and all other tables are not touched.
--
-- Long jump rooms (all new): the same idea for the long jump, friends only, no bots.
-- The server works out every jump from the take-off point, the angle and the wind,
-- so nobody can send a made-up distance.
--
-- Safe to run more than once.

-- ---------------------------------------------------------------------
-- JAVELIN ROOMS: new columns
-- ---------------------------------------------------------------------
alter table public.javelin_room_throws add column if not exists power double precision;
alter table public.javelin_room_throws add column if not exists angle double precision;
alter table public.javelin_room_throws add column if not exists run double precision;
alter table public.javelin_room_throws add column if not exists release double precision;
alter table public.javelin_room_throws add column if not exists wind numeric(4,1);
alter table public.javelin_room_throws add column if not exists passed boolean not null default false;
alter table public.javelin_rooms add column if not exists turn_since timestamptz;

-- Whose turn is it? Round = lowest throw count + 1. In round r the start player
-- moves one place on (join order rotated by r-1). Returns nothing when all are done.
create or replace function public.javelin_room_turn(p_room uuid)
returns table (turn_round integer, turn_user uuid)
language plpgsql stable set search_path = ''
as $$
declare
  v_rounds integer;
  v_n integer;
  v_round integer;
begin
  select r.rounds into v_rounds from public.javelin_rooms r where r.id = p_room;
  select count(*) into v_n from public.javelin_room_players rp where rp.room_id = p_room;
  if v_n = 0 then return; end if;
  select coalesce(min(c), 0) + 1 into v_round from (
    select (select count(*) from public.javelin_room_throws t where t.room_id = p_room and t.user_id = rp.user_id) as c
    from public.javelin_room_players rp where rp.room_id = p_room
  ) x;
  if v_round > v_rounds then return; end if;
  return query
    with ordered as (
      select rp.user_id, (row_number() over (order by rp.joined_at, rp.user_id) - 1) as idx
      from public.javelin_room_players rp where rp.room_id = p_room
    )
    select v_round, o.user_id
    from ordered o
    where (select count(*) from public.javelin_room_throws t where t.room_id = p_room and t.user_id = o.user_id) < v_round
    order by (o.idx - (v_round - 1) % v_n + v_n) % v_n
    limit 1;
end;
$$;

-- Pass the turn of a player who did not throw within 60 seconds. Called by state and ticket.
create or replace function public.javelin_room_tick(p_room uuid)
returns void
language plpgsql set search_path = ''
as $$
declare
  v_room public.javelin_rooms%rowtype;
  v_turn record;
begin
  select * into v_room from public.javelin_rooms where id = p_room for update;
  if not found or v_room.status <> 'live' then return; end if;
  if v_room.turn_since is null then
    update public.javelin_rooms set turn_since = now() where id = p_room;
    return;
  end if;
  if v_room.turn_since > now() - interval '60 seconds' then return; end if;
  select * into v_turn from public.javelin_room_turn(p_room);
  if not found then return; end if;
  insert into public.javelin_room_throws (room_id, user_id, round, mark, passed)
    values (p_room, v_turn.turn_user, v_turn.turn_round, 0, true)
    on conflict do nothing;
  update public.javelin_room_tickets set used_at = now()
    where room_id = p_room and user_id = v_turn.turn_user and round = v_turn.turn_round and used_at is null;
  update public.javelin_rooms set turn_since = now() where id = p_room;
  if not exists (select 1 from public.javelin_room_turn(p_room)) then
    update public.javelin_rooms set status = 'done', finished_at = now() where id = p_room;
  end if;
end;
$$;

-- Start: the first turn starts now.
create or replace function public.javelin_room_start(p_code text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.javelin_rooms%rowtype;
begin
  if v_uid is null then return json_build_object('status', 'NOT_LOGGED_IN'); end if;
  select * into v_room from public.javelin_rooms where id = public.javelin_room_find(p_code) for update;
  if not found or v_room.expires_at < now() then return json_build_object('status', 'NO_ROOM'); end if;
  if v_room.host_id <> v_uid then return json_build_object('status', 'NOT_HOST'); end if;
  if v_room.status <> 'open' then return json_build_object('status', 'OK'); end if;
  if (select count(*) from public.javelin_room_players where room_id = v_room.id) < 2 then
    return json_build_object('status', 'NEED_PLAYERS');
  end if;
  update public.javelin_rooms set status = 'live', started_at = now(), turn_since = now() where id = v_room.id;
  return json_build_object('status', 'OK');
end;
$$;

-- Everything the room page shows, now with whose turn it is and the last throws (for replays).
create or replace function public.javelin_room_state(p_code text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_room public.javelin_rooms%rowtype;
  v_players json;
  v_mine integer;
  v_turn record;
  v_turn_json json := null;
  v_recent json;
begin
  if v_uid is null then return json_build_object('status', 'NOT_LOGGED_IN'); end if;
  v_id := public.javelin_room_find(p_code);
  if v_id is null then return json_build_object('status', 'NO_ROOM'); end if;
  perform public.javelin_room_tick(v_id);
  select * into v_room from public.javelin_rooms where id = v_id;

  select count(*) into v_mine from public.javelin_room_throws where room_id = v_room.id and user_id = v_uid;

  select coalesce(json_agg(x order by x.best desc, x.second desc, x.joined_at), '[]'::json) into v_players
  from (
    select p.nickname,
           (rp.user_id = v_uid) as is_me,
           (rp.user_id = v_room.host_id) as is_host,
           rp.joined_at,
           coalesce((select json_agg(t.mark order by t.round) from public.javelin_room_throws t
                      where t.room_id = v_room.id and t.user_id = rp.user_id), '[]'::json) as marks,
           coalesce((select max(t.mark) from public.javelin_room_throws t
                      where t.room_id = v_room.id and t.user_id = rp.user_id), 0) as best,
           coalesce((select t.mark from public.javelin_room_throws t
                      where t.room_id = v_room.id and t.user_id = rp.user_id
                      order by t.mark desc offset 1 limit 1), 0) as second
    from public.javelin_room_players rp
    join public.javelin_players p on p.user_id = rp.user_id
    where rp.room_id = v_room.id
  ) x;

  if v_room.status = 'live' and v_room.expires_at >= now() then
    select * into v_turn from public.javelin_room_turn(v_room.id);
    if found then
      select json_build_object(
        'round', v_turn.turn_round,
        'nickname', p.nickname,
        'is_me', v_turn.turn_user = v_uid,
        'seconds_left', greatest(0, 60 - extract(epoch from (now() - coalesce(v_room.turn_since, now()))))::integer
      ) into v_turn_json
      from public.javelin_players p where p.user_id = v_turn.turn_user;
    end if;
  end if;

  select coalesce(json_agg(r order by r.thrown_at), '[]'::json) into v_recent from (
    select p.nickname, (t.user_id = v_uid) as is_me, t.round, t.mark, t.passed,
           t.power, t.angle, t.run, t.release, t.wind, t.thrown_at
    from public.javelin_room_throws t join public.javelin_players p on p.user_id = t.user_id
    where t.room_id = v_room.id
    order by t.thrown_at desc
    limit 12
  ) r;

  return json_build_object(
    'status', 'OK',
    'code', v_room.code,
    'level', v_room.level,
    'rounds', v_room.rounds,
    'room_status', case when v_room.status <> 'done' and v_room.expires_at < now() then 'done' else v_room.status end,
    'expired', v_room.expires_at < now(),
    'expires_at', v_room.expires_at,
    'is_host', v_room.host_id = v_uid,
    'am_in', exists (select 1 from public.javelin_room_players where room_id = v_room.id and user_id = v_uid),
    'my_throws', v_mine,
    'players', v_players,
    'turn', v_turn_json,
    'recent', v_recent
  );
end;
$$;

-- A throw ticket, only when it is my turn.
create or replace function public.javelin_room_ticket(p_code text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_room public.javelin_rooms%rowtype;
  v_turn record;
  v_t public.javelin_room_tickets%rowtype;
begin
  if v_uid is null then return json_build_object('status', 'NOT_LOGGED_IN'); end if;
  v_id := public.javelin_room_find(p_code);
  if v_id is null then return json_build_object('status', 'NO_ROOM'); end if;
  perform public.javelin_room_tick(v_id);
  select * into v_room from public.javelin_rooms where id = v_id;
  if v_room.expires_at < now() then return json_build_object('status', 'NO_ROOM'); end if;
  if not exists (select 1 from public.javelin_room_players where room_id = v_room.id and user_id = v_uid) then
    return json_build_object('status', 'NOT_IN_ROOM');
  end if;
  if v_room.status <> 'live' then return json_build_object('status', 'NOT_LIVE'); end if;
  select * into v_turn from public.javelin_room_turn(v_room.id);
  if not found then return json_build_object('status', 'NO_THROWS_LEFT'); end if;
  if v_turn.turn_user <> v_uid then return json_build_object('status', 'NOT_YOUR_TURN'); end if;

  select * into v_t from public.javelin_room_tickets
    where room_id = v_room.id and user_id = v_uid and round = v_turn.turn_round and used_at is null
    order by issued_at desc limit 1;
  if not found then
    insert into public.javelin_room_tickets (room_id, user_id, round, wind)
    values (v_room.id, v_uid, v_turn.turn_round, public.javelin_room_wind(v_room.id, v_turn.turn_round, v_room.level))
    returning * into v_t;
  end if;
  return json_build_object('status', 'OK', 'ticket', v_t.id, 'wind', v_t.wind, 'round', v_t.round, 'level', v_room.level,
    'seconds_left', greatest(0, 60 - extract(epoch from (now() - coalesce(v_room.turn_since, now()))))::integer);
end;
$$;

-- Send a room throw. Now also keeps how it was thrown (for replays) and starts the next turn.
create or replace function public.javelin_room_throw(p_ticket uuid, p_power double precision, p_angle double precision, p_run double precision, p_release double precision)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_t public.javelin_room_tickets%rowtype;
  v_room public.javelin_rooms%rowtype;
  v_mark numeric;
  v_left integer;
begin
  if v_uid is null then return json_build_object('status', 'NOT_LOGGED_IN'); end if;
  if p_power is null or p_angle is null or p_run is null or p_release is null
     or p_power < 0 or p_power > 1 or p_angle < 10 or p_angle > 65
     or p_run < 0 or p_run > 1 or p_release < -26 or p_release > 1 then
    return json_build_object('status', 'BAD_INPUT');
  end if;

  select * into v_t from public.javelin_room_tickets
    where id = p_ticket and user_id = v_uid and used_at is null
    for update;
  if not found then return json_build_object('status', 'BAD_TICKET'); end if;
  update public.javelin_room_tickets set used_at = now() where id = v_t.id;

  select * into v_room from public.javelin_rooms where id = v_t.room_id for update;
  if v_room.status <> 'live' or v_room.expires_at < now() then return json_build_object('status', 'NOT_LIVE'); end if;
  if exists (select 1 from public.javelin_room_throws where room_id = v_room.id and user_id = v_uid and round = v_t.round) then
    return json_build_object('status', 'TOO_LATE'); -- the 60 seconds ran out and the turn was passed
  end if;

  v_mark := public.javelin_calc(p_power, p_angle, p_run, p_release, v_t.wind);
  insert into public.javelin_room_throws (room_id, user_id, round, mark, power, angle, run, release, wind)
    values (v_room.id, v_uid, v_t.round, v_mark, p_power, p_angle, p_run, p_release, v_t.wind);
  update public.javelin_rooms set turn_since = now() where id = v_room.id;

  if not exists (select 1 from public.javelin_room_turn(v_room.id)) then
    update public.javelin_rooms set status = 'done', finished_at = now() where id = v_room.id;
  end if;

  select v_room.rounds - count(*) into v_left from public.javelin_room_throws where room_id = v_room.id and user_id = v_uid;
  return json_build_object('status', 'OK', 'distance', v_mark, 'round', v_t.round, 'throws_left', v_left);
end;
$$;

revoke all on function public.javelin_room_turn(uuid) from public, anon, authenticated;
revoke all on function public.javelin_room_tick(uuid) from public, anon, authenticated;
revoke all on function public.javelin_room_start(text) from public, anon;
revoke all on function public.javelin_room_state(text) from public, anon;
revoke all on function public.javelin_room_ticket(text) from public, anon;
revoke all on function public.javelin_room_throw(uuid, double precision, double precision, double precision, double precision) from public, anon;
grant execute on function public.javelin_room_start(text) to authenticated;
grant execute on function public.javelin_room_state(text) to authenticated;
grant execute on function public.javelin_room_ticket(text) to authenticated;
grant execute on function public.javelin_room_throw(uuid, double precision, double precision, double precision, double precision) to authenticated;

-- ---------------------------------------------------------------------
-- LONG JUMP ROOMS (all new)
-- ---------------------------------------------------------------------
create table if not exists public.longjump_rooms (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  host_id     uuid not null references public.javelin_players(user_id) on delete cascade,
  level       smallint not null,
  rounds      smallint not null,
  status      text not null default 'open',
  created_at  timestamptz not null default now(),
  started_at  timestamptz,
  finished_at timestamptz,
  turn_since  timestamptz,
  expires_at  timestamptz not null default now() + interval '24 hours',
  constraint longjump_rooms_code check (code ~ '^[A-Z2-9]{4}$'),
  constraint longjump_rooms_level check (level between 1 and 3),
  constraint longjump_rooms_rounds check (rounds in (3, 6)),
  constraint longjump_rooms_status check (status in ('open', 'live', 'done'))
);

create table if not exists public.longjump_room_players (
  room_id   uuid not null references public.longjump_rooms(id) on delete cascade,
  user_id   uuid not null references public.javelin_players(user_id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create table if not exists public.longjump_room_jumps (
  room_id   uuid not null references public.longjump_rooms(id) on delete cascade,
  user_id   uuid not null references public.javelin_players(user_id) on delete cascade,
  round     smallint not null,
  mark      numeric(5,2) not null,
  takeoff   double precision,
  angle     double precision,
  wind      numeric(4,1),
  passed    boolean not null default false,
  jumped_at timestamptz not null default now(),
  primary key (room_id, user_id, round),
  constraint longjump_room_jumps_round check (round between 1 and 6),
  constraint longjump_room_jumps_mark check (mark between 0 and 10)
);

create table if not exists public.longjump_room_tickets (
  id        uuid primary key default gen_random_uuid(),
  room_id   uuid not null references public.longjump_rooms(id) on delete cascade,
  user_id   uuid not null references public.javelin_players(user_id) on delete cascade,
  round     smallint not null,
  wind      numeric(4,1) not null,
  issued_at timestamptz not null default now(),
  used_at   timestamptz
);

create index if not exists longjump_room_players_user_idx on public.longjump_room_players (user_id);
create index if not exists longjump_rooms_host_idx on public.longjump_rooms (host_id, created_at desc);
create index if not exists longjump_room_tickets_open_idx on public.longjump_room_tickets (room_id, user_id) where used_at is null;

alter table public.longjump_rooms enable row level security;
alter table public.longjump_room_players enable row level security;
alter table public.longjump_room_jumps enable row level security;
alter table public.longjump_room_tickets enable row level security;
revoke all on public.longjump_rooms from anon, authenticated;
revoke all on public.longjump_room_players from anon, authenticated;
revoke all on public.longjump_room_jumps from anon, authenticated;
revoke all on public.longjump_room_tickets from anon, authenticated;

-- The jump, worked out on the server (same maths as the game, Update 58 run-up).
-- Run-up 20 m, top speed 10.65 m/s, acceleration time 0.5 s. A foot past the line = foul (0).
create or replace function public.longjump_calc(p_takeoff double precision, p_angle double precision, p_wind double precision)
returns numeric
language plpgsql immutable set search_path = ''
as $$
declare
  v_lo double precision := 0;
  v_hi double precision := 20;
  v_mid double precision;
  v_pos double precision;
  v_speed double precision;
  v_eff double precision;
  v_flight double precision;
  i integer;
begin
  if p_takeoff > 0 then return 0; end if;
  for i in 1..50 loop
    v_mid := (v_lo + v_hi) / 2;
    v_pos := -20 + 10.65 * (v_mid - 0.5 * (1 - exp(-v_mid / 0.5)));
    if v_pos < p_takeoff then v_lo := v_mid; else v_hi := v_mid; end if;
  end loop;
  v_speed := 10.65 * (1 - exp(-((v_lo + v_hi) / 2) / 0.5));
  v_eff := greatest(0.3, 1 - power((p_angle - 21) / 26.0, 2));
  v_flight := greatest(0, v_speed * v_speed / 12.4 * v_eff + p_wind * 0.06);
  return round(greatest(0, v_flight + p_takeoff)::numeric, 2);
end;
$$;

-- The wind for a round: the same for every player in that round.
create or replace function public.longjump_room_wind(p_room uuid, p_round integer, p_level integer)
returns numeric language sql immutable set search_path = ''
as $$
  select case
    when p_level = 1 then 0::numeric
    else round(
      (case when p_level = 2 then -1.5 else -2.5 end)
      + (('x' || substr(md5('helasportx-lj-' || p_room::text || '-' || p_round::text), 1, 8))::bit(32)::bigint / 4294967295.0)
        * (case when p_level = 2 then 4.5 else 6.0 end),
      1)
  end
$$;

create or replace function public.longjump_room_find(p_code text)
returns uuid language sql stable set search_path = ''
as $$
  select id from public.longjump_rooms where code = upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'))
$$;

create or replace function public.longjump_room_turn(p_room uuid)
returns table (turn_round integer, turn_user uuid)
language plpgsql stable set search_path = ''
as $$
declare
  v_rounds integer;
  v_n integer;
  v_round integer;
begin
  select r.rounds into v_rounds from public.longjump_rooms r where r.id = p_room;
  select count(*) into v_n from public.longjump_room_players rp where rp.room_id = p_room;
  if v_n = 0 then return; end if;
  select coalesce(min(c), 0) + 1 into v_round from (
    select (select count(*) from public.longjump_room_jumps t where t.room_id = p_room and t.user_id = rp.user_id) as c
    from public.longjump_room_players rp where rp.room_id = p_room
  ) x;
  if v_round > v_rounds then return; end if;
  return query
    with ordered as (
      select rp.user_id, (row_number() over (order by rp.joined_at, rp.user_id) - 1) as idx
      from public.longjump_room_players rp where rp.room_id = p_room
    )
    select v_round, o.user_id
    from ordered o
    where (select count(*) from public.longjump_room_jumps t where t.room_id = p_room and t.user_id = o.user_id) < v_round
    order by (o.idx - (v_round - 1) % v_n + v_n) % v_n
    limit 1;
end;
$$;

create or replace function public.longjump_room_tick(p_room uuid)
returns void
language plpgsql set search_path = ''
as $$
declare
  v_room public.longjump_rooms%rowtype;
  v_turn record;
begin
  select * into v_room from public.longjump_rooms where id = p_room for update;
  if not found or v_room.status <> 'live' then return; end if;
  if v_room.turn_since is null then
    update public.longjump_rooms set turn_since = now() where id = p_room;
    return;
  end if;
  if v_room.turn_since > now() - interval '60 seconds' then return; end if;
  select * into v_turn from public.longjump_room_turn(p_room);
  if not found then return; end if;
  insert into public.longjump_room_jumps (room_id, user_id, round, mark, passed)
    values (p_room, v_turn.turn_user, v_turn.turn_round, 0, true)
    on conflict do nothing;
  update public.longjump_room_tickets set used_at = now()
    where room_id = p_room and user_id = v_turn.turn_user and round = v_turn.turn_round and used_at is null;
  update public.longjump_rooms set turn_since = now() where id = p_room;
  if not exists (select 1 from public.longjump_room_turn(p_room)) then
    update public.longjump_rooms set status = 'done', finished_at = now() where id = p_room;
  end if;
end;
$$;

create or replace function public.longjump_room_create(p_level integer, p_rounds integer)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_code text;
  v_id uuid;
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  i integer;
  tries integer := 0;
begin
  if v_uid is null then return json_build_object('status', 'NOT_LOGGED_IN'); end if;
  if not exists (select 1 from public.javelin_players where user_id = v_uid and not hidden) then
    return json_build_object('status', 'NO_PLAYER');
  end if;
  if p_level not between 1 and 3 or p_rounds not in (3, 6) then return json_build_object('status', 'BAD_INPUT'); end if;
  if (select count(*) from public.longjump_rooms where host_id = v_uid and created_at > now() - interval '1 hour') >= 10 then
    return json_build_object('status', 'TOO_MANY');
  end if;
  delete from public.longjump_rooms where created_at < now() - interval '7 days';
  loop
    v_code := '';
    for i in 1..4 loop
      v_code := v_code || substr(v_chars, 1 + floor(random() * length(v_chars))::integer, 1);
    end loop;
    exit when not exists (select 1 from public.longjump_rooms where code = v_code);
    tries := tries + 1;
    if tries > 50 then return json_build_object('status', 'ERROR'); end if;
  end loop;
  insert into public.longjump_rooms (code, host_id, level, rounds) values (v_code, v_uid, p_level, p_rounds) returning id into v_id;
  insert into public.longjump_room_players (room_id, user_id) values (v_id, v_uid);
  return json_build_object('status', 'OK', 'code', v_code);
end;
$$;

create or replace function public.longjump_room_join(p_code text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.longjump_rooms%rowtype;
begin
  if v_uid is null then return json_build_object('status', 'NOT_LOGGED_IN'); end if;
  if not exists (select 1 from public.javelin_players where user_id = v_uid and not hidden) then
    return json_build_object('status', 'NO_PLAYER');
  end if;
  select * into v_room from public.longjump_rooms where id = public.longjump_room_find(p_code) for update;
  if not found or v_room.expires_at < now() then return json_build_object('status', 'NO_ROOM'); end if;
  if exists (select 1 from public.longjump_room_players where room_id = v_room.id and user_id = v_uid) then
    return json_build_object('status', 'OK', 'code', v_room.code);
  end if;
  if v_room.status <> 'open' then return json_build_object('status', 'STARTED'); end if;
  if (select count(*) from public.longjump_room_players where room_id = v_room.id) >= 8 then return json_build_object('status', 'FULL'); end if;
  insert into public.longjump_room_players (room_id, user_id) values (v_room.id, v_uid);
  return json_build_object('status', 'OK', 'code', v_room.code);
end;
$$;

create or replace function public.longjump_room_leave(p_code text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.longjump_rooms%rowtype;
begin
  if v_uid is null then return json_build_object('status', 'NOT_LOGGED_IN'); end if;
  select * into v_room from public.longjump_rooms where id = public.longjump_room_find(p_code);
  if not found then return json_build_object('status', 'NO_ROOM'); end if;
  if v_room.status <> 'open' or v_room.host_id = v_uid then return json_build_object('status', 'NOT_ALLOWED'); end if;
  delete from public.longjump_room_players where room_id = v_room.id and user_id = v_uid;
  return json_build_object('status', 'OK');
end;
$$;

create or replace function public.longjump_room_start(p_code text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.longjump_rooms%rowtype;
begin
  if v_uid is null then return json_build_object('status', 'NOT_LOGGED_IN'); end if;
  select * into v_room from public.longjump_rooms where id = public.longjump_room_find(p_code) for update;
  if not found or v_room.expires_at < now() then return json_build_object('status', 'NO_ROOM'); end if;
  if v_room.host_id <> v_uid then return json_build_object('status', 'NOT_HOST'); end if;
  if v_room.status <> 'open' then return json_build_object('status', 'OK'); end if;
  if (select count(*) from public.longjump_room_players where room_id = v_room.id) < 2 then return json_build_object('status', 'NEED_PLAYERS'); end if;
  update public.longjump_rooms set status = 'live', started_at = now(), turn_since = now() where id = v_room.id;
  return json_build_object('status', 'OK');
end;
$$;

create or replace function public.longjump_room_finish(p_code text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_room public.longjump_rooms%rowtype;
begin
  if v_uid is null then return json_build_object('status', 'NOT_LOGGED_IN'); end if;
  select * into v_room from public.longjump_rooms where id = public.longjump_room_find(p_code) for update;
  if not found then return json_build_object('status', 'NO_ROOM'); end if;
  if v_room.host_id <> v_uid then return json_build_object('status', 'NOT_HOST'); end if;
  if v_room.status = 'live' then update public.longjump_rooms set status = 'done', finished_at = now() where id = v_room.id; end if;
  return json_build_object('status', 'OK');
end;
$$;

create or replace function public.longjump_room_state(p_code text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_room public.longjump_rooms%rowtype;
  v_players json;
  v_mine integer;
  v_turn record;
  v_turn_json json := null;
  v_recent json;
begin
  if v_uid is null then return json_build_object('status', 'NOT_LOGGED_IN'); end if;
  v_id := public.longjump_room_find(p_code);
  if v_id is null then return json_build_object('status', 'NO_ROOM'); end if;
  perform public.longjump_room_tick(v_id);
  select * into v_room from public.longjump_rooms where id = v_id;
  select count(*) into v_mine from public.longjump_room_jumps where room_id = v_room.id and user_id = v_uid;

  select coalesce(json_agg(x order by x.best desc, x.second desc, x.joined_at), '[]'::json) into v_players
  from (
    select p.nickname, (rp.user_id = v_uid) as is_me, (rp.user_id = v_room.host_id) as is_host, rp.joined_at,
           coalesce((select json_agg(t.mark order by t.round) from public.longjump_room_jumps t where t.room_id = v_room.id and t.user_id = rp.user_id), '[]'::json) as marks,
           coalesce((select max(t.mark) from public.longjump_room_jumps t where t.room_id = v_room.id and t.user_id = rp.user_id), 0) as best,
           coalesce((select t.mark from public.longjump_room_jumps t where t.room_id = v_room.id and t.user_id = rp.user_id order by t.mark desc offset 1 limit 1), 0) as second
    from public.longjump_room_players rp join public.javelin_players p on p.user_id = rp.user_id
    where rp.room_id = v_room.id
  ) x;

  if v_room.status = 'live' and v_room.expires_at >= now() then
    select * into v_turn from public.longjump_room_turn(v_room.id);
    if found then
      select json_build_object('round', v_turn.turn_round, 'nickname', p.nickname, 'is_me', v_turn.turn_user = v_uid,
             'seconds_left', greatest(0, 60 - extract(epoch from (now() - coalesce(v_room.turn_since, now()))))::integer)
        into v_turn_json from public.javelin_players p where p.user_id = v_turn.turn_user;
    end if;
  end if;

  select coalesce(json_agg(r order by r.jumped_at), '[]'::json) into v_recent from (
    select p.nickname, (t.user_id = v_uid) as is_me, t.round, t.mark, t.passed, t.takeoff, t.angle, t.wind, t.jumped_at
    from public.longjump_room_jumps t join public.javelin_players p on p.user_id = t.user_id
    where t.room_id = v_room.id order by t.jumped_at desc limit 12
  ) r;

  return json_build_object(
    'status', 'OK', 'code', v_room.code, 'level', v_room.level, 'rounds', v_room.rounds,
    'room_status', case when v_room.status <> 'done' and v_room.expires_at < now() then 'done' else v_room.status end,
    'expired', v_room.expires_at < now(), 'expires_at', v_room.expires_at,
    'is_host', v_room.host_id = v_uid,
    'am_in', exists (select 1 from public.longjump_room_players where room_id = v_room.id and user_id = v_uid),
    'my_throws', v_mine, 'players', v_players, 'turn', v_turn_json, 'recent', v_recent
  );
end;
$$;

create or replace function public.longjump_room_ticket(p_code text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_room public.longjump_rooms%rowtype;
  v_turn record;
  v_t public.longjump_room_tickets%rowtype;
begin
  if v_uid is null then return json_build_object('status', 'NOT_LOGGED_IN'); end if;
  v_id := public.longjump_room_find(p_code);
  if v_id is null then return json_build_object('status', 'NO_ROOM'); end if;
  perform public.longjump_room_tick(v_id);
  select * into v_room from public.longjump_rooms where id = v_id;
  if v_room.expires_at < now() then return json_build_object('status', 'NO_ROOM'); end if;
  if not exists (select 1 from public.longjump_room_players where room_id = v_room.id and user_id = v_uid) then return json_build_object('status', 'NOT_IN_ROOM'); end if;
  if v_room.status <> 'live' then return json_build_object('status', 'NOT_LIVE'); end if;
  select * into v_turn from public.longjump_room_turn(v_room.id);
  if not found then return json_build_object('status', 'NO_THROWS_LEFT'); end if;
  if v_turn.turn_user <> v_uid then return json_build_object('status', 'NOT_YOUR_TURN'); end if;
  select * into v_t from public.longjump_room_tickets
    where room_id = v_room.id and user_id = v_uid and round = v_turn.turn_round and used_at is null order by issued_at desc limit 1;
  if not found then
    insert into public.longjump_room_tickets (room_id, user_id, round, wind)
      values (v_room.id, v_uid, v_turn.turn_round, public.longjump_room_wind(v_room.id, v_turn.turn_round, v_room.level))
      returning * into v_t;
  end if;
  return json_build_object('status', 'OK', 'ticket', v_t.id, 'wind', v_t.wind, 'round', v_t.round, 'level', v_room.level,
    'seconds_left', greatest(0, 60 - extract(epoch from (now() - coalesce(v_room.turn_since, now()))))::integer);
end;
$$;

-- Send a jump: ticket + take-off point (metres from the line, negative = behind) + angle.
create or replace function public.longjump_room_jump(p_ticket uuid, p_takeoff double precision, p_angle double precision)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_t public.longjump_room_tickets%rowtype;
  v_room public.longjump_rooms%rowtype;
  v_mark numeric;
  v_left integer;
begin
  if v_uid is null then return json_build_object('status', 'NOT_LOGGED_IN'); end if;
  if p_takeoff is null or p_angle is null or p_takeoff < -20 or p_takeoff > 1 or p_angle < 8 or p_angle > 40 then
    return json_build_object('status', 'BAD_INPUT');
  end if;
  select * into v_t from public.longjump_room_tickets where id = p_ticket and user_id = v_uid and used_at is null for update;
  if not found then return json_build_object('status', 'BAD_TICKET'); end if;
  update public.longjump_room_tickets set used_at = now() where id = v_t.id;
  select * into v_room from public.longjump_rooms where id = v_t.room_id for update;
  if v_room.status <> 'live' or v_room.expires_at < now() then return json_build_object('status', 'NOT_LIVE'); end if;
  if exists (select 1 from public.longjump_room_jumps where room_id = v_room.id and user_id = v_uid and round = v_t.round) then
    return json_build_object('status', 'TOO_LATE');
  end if;
  v_mark := public.longjump_calc(p_takeoff, p_angle, v_t.wind);
  insert into public.longjump_room_jumps (room_id, user_id, round, mark, takeoff, angle, wind)
    values (v_room.id, v_uid, v_t.round, v_mark, p_takeoff, p_angle, v_t.wind);
  update public.longjump_rooms set turn_since = now() where id = v_room.id;
  if not exists (select 1 from public.longjump_room_turn(v_room.id)) then
    update public.longjump_rooms set status = 'done', finished_at = now() where id = v_room.id;
  end if;
  select v_room.rounds - count(*) into v_left from public.longjump_room_jumps where room_id = v_room.id and user_id = v_uid;
  return json_build_object('status', 'OK', 'distance', v_mark, 'round', v_t.round, 'throws_left', v_left);
end;
$$;

revoke all on function public.longjump_calc(double precision, double precision, double precision) from public, anon, authenticated;
revoke all on function public.longjump_room_wind(uuid, integer, integer) from public, anon, authenticated;
revoke all on function public.longjump_room_find(text) from public, anon, authenticated;
revoke all on function public.longjump_room_turn(uuid) from public, anon, authenticated;
revoke all on function public.longjump_room_tick(uuid) from public, anon, authenticated;
revoke all on function public.longjump_room_create(integer, integer) from public, anon;
revoke all on function public.longjump_room_join(text) from public, anon;
revoke all on function public.longjump_room_leave(text) from public, anon;
revoke all on function public.longjump_room_start(text) from public, anon;
revoke all on function public.longjump_room_finish(text) from public, anon;
revoke all on function public.longjump_room_state(text) from public, anon;
revoke all on function public.longjump_room_ticket(text) from public, anon;
revoke all on function public.longjump_room_jump(uuid, double precision, double precision) from public, anon;
grant execute on function public.longjump_room_create(integer, integer) to authenticated;
grant execute on function public.longjump_room_join(text) to authenticated;
grant execute on function public.longjump_room_leave(text) to authenticated;
grant execute on function public.longjump_room_start(text) to authenticated;
grant execute on function public.longjump_room_finish(text) to authenticated;
grant execute on function public.longjump_room_state(text) to authenticated;
grant execute on function public.longjump_room_ticket(text) to authenticated;
grant execute on function public.longjump_room_jump(uuid, double precision, double precision) to authenticated;
