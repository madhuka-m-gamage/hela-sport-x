-- Update 45: fair javelin ranking.
-- The website no longer sends "I threw 95 m". It sends HOW the player threw
-- (power, angle, run-up, release spot) together with a "throw ticket" that
-- the server gave out before the throw. The ticket holds the wind, chosen by
-- the server, and can be used once. The server then works out the distance
-- itself with the same maths as the game (lib/javelin-physics.ts).
--
-- STEP 1 (this file) only ADDS things. Nothing is deleted or changed, so the
-- current website keeps working. STEP 3 (after the new website is live)
-- closes the old "send a distance" door.
-- Safe to run more than once.

create table if not exists public.javelin_tickets (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null references public.javelin_players(user_id) on delete cascade,
  kind      text not null,
  level     smallint not null,
  wind      numeric(4,1) not null,
  issued_at timestamptz not null default now(),
  used_at   timestamptz,
  constraint javelin_ticket_kind check (kind in ('free', 'daily')),
  constraint javelin_ticket_level check (level between 1 and 3)
);

create index if not exists javelin_tickets_open_idx
  on public.javelin_tickets (user_id, kind, level) where used_at is null;

alter table public.javelin_tickets enable row level security;
revoke all on public.javelin_tickets from anon, authenticated;

-- Wind range per level, same as the website.
create or replace function public.javelin_wind_range(p_level integer)
returns numeric language sql immutable set search_path = ''
as $$ select case p_level when 1 then 1.0 when 2 then 1.5 else 2.5 end::numeric $$;

-- Today's daily-challenge wind: the same for everyone, all day.
create or replace function public.javelin_daily_wind()
returns numeric language sql stable set search_path = ''
as $$
  select round(
    ((('x' || substr(md5('helasportx-wind-' || public.javelin_today()::text), 1, 8))::bit(32)::bigint / 4294967295.0) * 2 - 1)
    * public.javelin_wind_range(public.javelin_daily_level()), 1)
$$;

-- The throw maths. Must match lib/javelin-physics.ts exactly.
-- Returns the official mark (0 = foul or flat landing).
create or replace function public.javelin_calc(p_power double precision, p_angle double precision, p_run double precision, p_release double precision, p_wind double precision)
returns numeric
language plpgsql
immutable
set search_path = ''
as $$
declare
  p double precision := least(1, greatest(0, p_power));
  r double precision := least(1, greatest(0, p_run));
  v double precision;
  theta double precision;
  eff double precision;
  vx double precision;
  vy double precision;
  t double precision;
  landing double precision;
begin
  v := 10 + 15 * power(p, 1.5) + 6 * r;
  theta := p_angle * pi() / 180;
  eff := greatest(0.35, 1 - power((p_angle - 36) / 42, 2));
  vx := v * cos(theta);
  vy := v * sin(theta);
  t := (vy + sqrt(vy * vy + 2 * 9.81 * 1.8)) / 9.81;
  landing := floor((p_release + vx * t * eff + p_wind * 0.8) * 100 + 0.5) / 100;
  if p_release > 0 or p_angle < 24 then
    return 0;
  end if;
  return least(103.9, greatest(0, landing))::numeric(6,2);
end;
$$;

-- Get (or keep) a throw ticket. Asking again before using it returns the SAME
-- ticket, so nobody can keep asking until they get a strong tailwind.
create or replace function public.javelin_ticket(p_kind text, p_level integer)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_level smallint;
  v_row public.javelin_tickets%rowtype;
begin
  if v_uid is null then return json_build_object('status', 'NOT_LOGGED_IN'); end if;
  if not exists (select 1 from public.javelin_players where user_id = v_uid) then
    return json_build_object('status', 'NO_PLAYER');
  end if;
  if p_kind not in ('free', 'daily') then return json_build_object('status', 'BAD_KIND'); end if;
  if p_kind = 'daily' then
    v_level := public.javelin_daily_level();
  elsif p_level between 1 and 3 then
    v_level := p_level;
  else
    return json_build_object('status', 'BAD_LEVEL');
  end if;

  -- tidy up this player's old tickets
  delete from public.javelin_tickets
    where user_id = v_uid and (used_at is not null or issued_at < now() - interval '1 day');

  select * into v_row from public.javelin_tickets
    where user_id = v_uid and kind = p_kind and level = v_level and used_at is null
      and issued_at > now() - interval '15 minutes'
      and (p_kind = 'free' or (issued_at at time zone 'Asia/Colombo')::date = public.javelin_today())
    order by issued_at desc
    limit 1;
  if not found then
    insert into public.javelin_tickets (user_id, kind, level, wind)
    values (
      v_uid, p_kind, v_level,
      case when p_kind = 'daily' then public.javelin_daily_wind()
           else round(((random() * 2 - 1) * public.javelin_wind_range(v_level))::numeric, 1) end
    )
    returning * into v_row;
  end if;
  return json_build_object('status', 'OK', 'ticket', v_row.id, 'wind', v_row.wind, 'level', v_row.level, 'kind', v_row.kind);
end;
$$;

-- Send a throw: ticket + how it was thrown. The server works out the distance.
create or replace function public.javelin_submit_throw(p_ticket uuid, p_power double precision, p_angle double precision, p_run double precision, p_release double precision)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_t public.javelin_tickets%rowtype;
  v_mark numeric;
  v_res jsonb;
begin
  if v_uid is null then return json_build_object('status', 'NOT_LOGGED_IN'); end if;
  if p_power is null or p_angle is null or p_run is null or p_release is null
     or p_power < 0 or p_power > 1 or p_angle < 10 or p_angle > 65
     or p_run < 0 or p_run > 1 or p_release < -26 or p_release > 1 then
    return json_build_object('status', 'BAD_INPUT');
  end if;

  select * into v_t from public.javelin_tickets
    where id = p_ticket and user_id = v_uid and used_at is null
    for update;
  if not found then return json_build_object('status', 'BAD_TICKET'); end if;
  update public.javelin_tickets set used_at = now() where id = v_t.id;
  if v_t.issued_at < now() - interval '15 minutes' then return json_build_object('status', 'EXPIRED'); end if;
  if v_t.kind = 'daily' and (v_t.issued_at at time zone 'Asia/Colombo')::date <> public.javelin_today() then
    return json_build_object('status', 'EXPIRED');
  end if;

  v_mark := public.javelin_calc(p_power, p_angle, p_run, p_release, v_t.wind);
  if v_mark < 5 then
    return json_build_object('status', 'NO_MARK', 'distance', v_mark);
  end if;

  if v_t.kind = 'daily' then
    v_res := public.javelin_submit_daily(v_mark)::jsonb;
  else
    v_res := public.javelin_submit(v_t.level, v_mark)::jsonb;
  end if;
  return (v_res || jsonb_build_object('distance', v_mark))::json;
end;
$$;

revoke all on function public.javelin_wind_range(integer) from public, anon, authenticated;
revoke all on function public.javelin_daily_wind() from public, anon, authenticated;
revoke all on function public.javelin_calc(double precision, double precision, double precision, double precision, double precision) from public, anon, authenticated;
revoke all on function public.javelin_ticket(text, integer) from public, anon;
revoke all on function public.javelin_submit_throw(uuid, double precision, double precision, double precision, double precision) from public, anon;
grant execute on function public.javelin_ticket(text, integer) to authenticated;
grant execute on function public.javelin_submit_throw(uuid, double precision, double precision, double precision, double precision) to authenticated;
