-- =====================================================================
-- Update 60: reviews and ratings, review reports, owner statistics.
-- Only NEW tables and functions. Nothing is deleted, no existing
-- record is changed.
--
-- Reviews
--   * logged-in people only, one review per person per listing
--   * a listing's own managers cannot review it
--   * live straight away; anyone logged in can report a review;
--     administrators hide or show reviews
--   * the name shown is a name the reviewer types (not the account name)
--   * reviews never change verification
-- Owner statistics
--   * numbers only: views and taps per listing per day
--   * no user id, no IP address, nothing personal is stored
--   * only the listing's managers and administrators can read them
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Reviews
-- ---------------------------------------------------------------------
create table if not exists public.listing_reviews (
  id             uuid primary key default gen_random_uuid(),
  listing_id     uuid not null references public.directory_listings(id) on delete cascade,
  user_id        uuid not null references auth.users(id) on delete cascade,
  rating         smallint not null check (rating between 1 and 5),
  body           text check (body is null or length(body) between 10 and 1000),
  shown_name     text not null check (length(trim(shown_name)) between 2 and 40),
  status         text not null default 'PUBLIC' check (status in ('PUBLIC', 'HIDDEN')),
  owner_reply    text check (owner_reply is null or length(owner_reply) between 2 and 1000),
  owner_reply_at timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (listing_id, user_id)
);
create index if not exists listing_reviews_listing_idx on public.listing_reviews (listing_id, status, created_at desc);
alter table public.listing_reviews enable row level security;
revoke all on public.listing_reviews from anon, authenticated;
-- No direct table access: everything goes through the functions below.

create table if not exists public.review_reports (
  id               uuid primary key default gen_random_uuid(),
  review_id        uuid not null references public.listing_reviews(id) on delete cascade,
  reporter_user_id uuid references auth.users(id) on delete set null,
  reason           text not null check (reason in ('FAKE', 'ABUSIVE', 'PERSONAL_DETAILS', 'NOT_RELEVANT', 'OTHER')),
  message          text check (message is null or length(message) <= 500),
  status           text not null default 'OPEN' check (status in ('OPEN', 'DONE', 'DISMISSED')),
  created_at       timestamptz not null default now(),
  decided_at       timestamptz
);
create unique index if not exists review_reports_one_open
  on public.review_reports (review_id, reporter_user_id) where status = 'OPEN';
alter table public.review_reports enable row level security;
revoke all on public.review_reports from anon, authenticated;

-- Save (create or edit) my review.
create or replace function public.review_save(p_listing_id uuid, p_rating integer, p_body text, p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_body text := nullif(trim(coalesce(p_body, '')), '');
  v_name text := trim(coalesce(p_name, ''));
  v_problem text;
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Please log in first.' using errcode = '42501';
  end if;
  if not public.is_public_listing(p_listing_id) then
    raise exception 'This profile was not found.' using errcode = 'P0001';
  end if;
  if public.can_manage_listing(p_listing_id) then
    raise exception 'You manage this profile, so you cannot review it.' using errcode = 'P0001';
  end if;
  if p_rating is null or p_rating not between 1 and 5 then
    raise exception 'Please choose 1 to 5 stars.' using errcode = 'P0001';
  end if;
  if length(v_name) not between 2 and 40 then
    raise exception 'Please write a name to show (2 to 40 letters).' using errcode = 'P0001';
  end if;
  if v_body is not null and length(v_body) not between 10 and 1000 then
    raise exception 'The comment must be 10 to 1,000 letters, or empty.' using errcode = 'P0001';
  end if;
  v_problem := coalesce(public.text_problem(v_name, true), public.text_problem(v_body, true));
  if v_problem is not null then
    raise exception '%', v_problem using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.listing_reviews r where r.listing_id = p_listing_id and r.user_id = auth.uid())
     and (select count(*) from public.listing_reviews r
          where r.user_id = auth.uid() and r.created_at > now() - interval '1 day') >= 10 then
    raise exception 'You wrote 10 reviews today. Please try again tomorrow.' using errcode = 'P0001';
  end if;

  -- Editing keeps the status: a review hidden by an administrator stays hidden.
  insert into public.listing_reviews as r (listing_id, user_id, rating, body, shown_name)
  values (p_listing_id, auth.uid(), p_rating, v_body, v_name)
  on conflict (listing_id, user_id) do update
    set rating = excluded.rating, body = excluded.body, shown_name = excluded.shown_name, updated_at = now()
  returning r.id into v_id;
  return v_id;
end;
$$;

create or replace function public.review_delete(p_listing_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Please log in first.' using errcode = '42501';
  end if;
  delete from public.listing_reviews r where r.listing_id = p_listing_id and r.user_id = auth.uid();
end;
$$;

-- The owner's public reply (empty text removes the reply).
create or replace function public.review_reply(p_review_id uuid, p_reply text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_listing uuid;
  v_reply text := nullif(trim(coalesce(p_reply, '')), '');
  v_problem text;
begin
  select r.listing_id into v_listing from public.listing_reviews r where r.id = p_review_id;
  if v_listing is null then
    raise exception 'This review was not found.' using errcode = 'P0001';
  end if;
  if not public.can_manage_listing(v_listing) then
    raise exception 'Only the managers of this profile can reply.' using errcode = '42501';
  end if;
  if v_reply is not null and length(v_reply) not between 2 and 1000 then
    raise exception 'The reply must be 2 to 1,000 letters.' using errcode = 'P0001';
  end if;
  v_problem := public.text_problem(v_reply, false);
  if v_problem is not null then
    raise exception '%', v_problem using errcode = 'P0001';
  end if;
  update public.listing_reviews r
  set owner_reply = v_reply, owner_reply_at = case when v_reply is null then null else now() end
  where r.id = p_review_id;
end;
$$;

create or replace function public.review_report(p_review_id uuid, p_reason text, p_message text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Please log in first.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.listing_reviews r where r.id = p_review_id and r.status = 'PUBLIC') then
    raise exception 'This review was not found.' using errcode = 'P0001';
  end if;
  if p_reason not in ('FAKE', 'ABUSIVE', 'PERSONAL_DETAILS', 'NOT_RELEVANT', 'OTHER') then
    raise exception 'Please choose a reason.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.review_reports x
             where x.review_id = p_review_id and x.reporter_user_id = auth.uid() and x.status = 'OPEN') then
    raise exception 'You already reported this review. We are checking it.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.review_reports x
      where x.reporter_user_id = auth.uid() and x.status = 'OPEN') >= 10 then
    raise exception 'You already have 10 open reports. Please wait for our review.' using errcode = 'P0001';
  end if;
  insert into public.review_reports (review_id, reporter_user_id, reason, message)
  values (p_review_id, auth.uid(), p_reason, left(nullif(trim(coalesce(p_message, '')), ''), 500));
end;
$$;

-- Public reviews of one listing (newest first). "mine" marks my own review.
create or replace function public.listing_reviews_public(p_listing_id uuid, p_limit integer default 50)
returns table (id uuid, rating smallint, body text, shown_name text, created_at timestamptz,
               updated_at timestamptz, owner_reply text, owner_reply_at timestamptz, mine boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.rating, r.body, r.shown_name, r.created_at, r.updated_at, r.owner_reply, r.owner_reply_at,
         coalesce(r.user_id = auth.uid(), false) as mine
  from public.listing_reviews r
  where r.listing_id = p_listing_id and r.status = 'PUBLIC' and public.is_public_listing(p_listing_id)
  order by r.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
$$;

-- My own review of one listing, even if it is hidden.
create or replace function public.review_mine(p_listing_id uuid)
returns table (id uuid, rating smallint, body text, shown_name text, status text)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.rating, r.body, r.shown_name, r.status
  from public.listing_reviews r
  where r.listing_id = p_listing_id and r.user_id = auth.uid();
$$;

-- Average and number of public reviews, for every listing that has any.
create or replace function public.listing_rating_summary()
returns table (listing_id uuid, avg_rating numeric, review_count integer)
language sql
stable
security definer
set search_path = ''
as $$
  select r.listing_id, round(avg(r.rating)::numeric, 1), count(*)::integer
  from public.listing_reviews r
  join public.directory_listings l on l.id = r.listing_id and l.listing_status = 'PUBLIC'
  where r.status = 'PUBLIC'
  group by r.listing_id;
$$;

-- Administrators: reviews with open reports first, then the newest.
create or replace function public.admin_reviews(p_limit integer default 100)
returns table (id uuid, listing_id uuid, listing_name text, listing_slug text, rating smallint, body text,
               shown_name text, status text, owner_reply text, created_at timestamptz,
               open_reports integer, report_reasons text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Only administrators can do this.' using errcode = '42501';
  end if;
  return query
  select r.id, r.listing_id, l.name, l.slug, r.rating, r.body, r.shown_name, r.status, r.owner_reply, r.created_at,
         (select count(*)::integer from public.review_reports x where x.review_id = r.id and x.status = 'OPEN'),
         (select string_agg(distinct x.reason, ', ') from public.review_reports x where x.review_id = r.id and x.status = 'OPEN')
  from public.listing_reviews r
  join public.directory_listings l on l.id = r.listing_id
  order by (select count(*) from public.review_reports x where x.review_id = r.id and x.status = 'OPEN') desc,
           r.created_at desc
  limit least(greatest(coalesce(p_limit, 100), 1), 500);
end;
$$;

-- Administrators: show or hide a review; open reports on it are closed.
create or replace function public.admin_set_review_status(p_review_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Only administrators can do this.' using errcode = '42501';
  end if;
  if p_status not in ('PUBLIC', 'HIDDEN') then
    raise exception 'Unknown decision.' using errcode = 'P0001';
  end if;
  update public.listing_reviews r set status = p_status where r.id = p_review_id;
  if not found then
    raise exception 'This review was not found.' using errcode = 'P0001';
  end if;
  update public.review_reports x
  set status = case when p_status = 'HIDDEN' then 'DONE' else 'DISMISSED' end, decided_at = now()
  where x.review_id = p_review_id and x.status = 'OPEN';
  perform public.write_audit('REVIEW_' || p_status, 'listing_reviews', p_review_id, '{}'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Owner statistics (numbers only)
-- ---------------------------------------------------------------------
create table if not exists public.listing_stats_daily (
  listing_id uuid not null references public.directory_listings(id) on delete cascade,
  day        date not null,
  kind       text not null check (kind in ('VIEW', 'CALL', 'WHATSAPP', 'DIRECTIONS', 'WEBSITE', 'SHARE')),
  hits       integer not null default 0 check (hits >= 0),
  primary key (listing_id, day, kind)
);
alter table public.listing_stats_daily enable row level security;
revoke all on public.listing_stats_daily from anon, authenticated;

-- Count one view or tap. Managers looking at their own profile are not counted.
create or replace function public.listing_stat_hit(p_listing_id uuid, p_kind text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_kind not in ('VIEW', 'CALL', 'WHATSAPP', 'DIRECTIONS', 'WEBSITE', 'SHARE') then
    return;
  end if;
  if not public.is_public_listing(p_listing_id) then
    return;
  end if;
  if auth.uid() is not null and public.can_manage_listing(p_listing_id) then
    return;
  end if;
  insert into public.listing_stats_daily as s (listing_id, day, kind, hits)
  values (p_listing_id, (now() at time zone 'Asia/Colombo')::date, p_kind, 1)
  on conflict (listing_id, day, kind) do update set hits = s.hits + 1
  -- simple safety cap: at most 5,000 of one kind per listing per day
  where s.hits < 5000;
end;
$$;

-- Weekly totals for the last p_weeks weeks (Monday start, Sri Lanka time).
create or replace function public.listing_stats_weekly(p_listing_id uuid, p_weeks integer default 8)
returns table (week_start date, kind text, hits integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (public.can_manage_listing(p_listing_id) or public.is_platform_admin()) then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  return query
  select date_trunc('week', s.day)::date, s.kind, sum(s.hits)::integer
  from public.listing_stats_daily s
  where s.listing_id = p_listing_id
    and s.day >= (date_trunc('week', (now() at time zone 'Asia/Colombo')::date)
                  - make_interval(weeks => least(greatest(coalesce(p_weeks, 8), 1), 52) - 1))::date
  group by 1, 2
  order by 1, 2;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Who may call what
-- ---------------------------------------------------------------------
revoke all on function public.review_save(uuid, integer, text, text) from public;
revoke all on function public.review_delete(uuid) from public;
revoke all on function public.review_reply(uuid, text) from public;
revoke all on function public.review_report(uuid, text, text) from public;
revoke all on function public.listing_reviews_public(uuid, integer) from public;
revoke all on function public.review_mine(uuid) from public;
revoke all on function public.listing_rating_summary() from public;
revoke all on function public.admin_reviews(integer) from public;
revoke all on function public.admin_set_review_status(uuid, text) from public;
revoke all on function public.listing_stat_hit(uuid, text) from public;
revoke all on function public.listing_stats_weekly(uuid, integer) from public;

grant execute on function public.listing_reviews_public(uuid, integer) to anon, authenticated;
grant execute on function public.listing_rating_summary() to anon, authenticated;
grant execute on function public.listing_stat_hit(uuid, text) to anon, authenticated;
grant execute on function public.review_save(uuid, integer, text, text) to authenticated;
grant execute on function public.review_delete(uuid) to authenticated;
grant execute on function public.review_reply(uuid, text) to authenticated;
grant execute on function public.review_report(uuid, text, text) to authenticated;
grant execute on function public.review_mine(uuid) to authenticated;
grant execute on function public.admin_reviews(integer) to authenticated;
grant execute on function public.admin_set_review_status(uuid, text) to authenticated;
grant execute on function public.listing_stats_weekly(uuid, integer) to authenticated;
