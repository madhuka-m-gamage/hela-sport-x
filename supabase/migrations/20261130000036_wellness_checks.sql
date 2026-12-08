-- Update 39: personal fitness and wellness check results ("My fitness check").
--
-- Privacy rules built into the database:
-- * Each row belongs to one logged-in person (user_id).
-- * Only that person can read, add or delete their own rows (RLS).
--   No admin policy, no public view, nothing shared with providers.
-- * Rows cannot be edited, only added or deleted.
-- * Deleting the account deletes the rows (on delete cascade).
-- * The website asks for consent and an 18+ confirmation before saving.
-- Safe to run more than once. Changes no existing table or data.

create table if not exists public.wellness_checks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  checked_on  date not null default current_date,
  created_at  timestamptz not null default now(),
  results     jsonb not null,
  consent_18_plus boolean not null,
  constraint wellness_checks_results_object check (jsonb_typeof(results) = 'object'),
  constraint wellness_checks_results_size check (pg_column_size(results) < 8000),
  constraint wellness_checks_consent check (consent_18_plus = true)
);

create index if not exists wellness_checks_user_date_idx
  on public.wellness_checks (user_id, checked_on desc, created_at desc);

alter table public.wellness_checks enable row level security;

drop policy if exists "wellness checks: own rows read" on public.wellness_checks;
create policy "wellness checks: own rows read"
  on public.wellness_checks for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "wellness checks: own rows add" on public.wellness_checks;
create policy "wellness checks: own rows add"
  on public.wellness_checks for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "wellness checks: own rows delete" on public.wellness_checks;
create policy "wellness checks: own rows delete"
  on public.wellness_checks for delete to authenticated
  using (user_id = auth.uid());

revoke all on public.wellness_checks from anon;
grant select, insert, delete on public.wellness_checks to authenticated;
-- Supabase gives new tables every right by default: take the extra ones away.
revoke update, truncate, references, trigger on public.wellness_checks from authenticated;

-- At most 60 saved checks per person (stops accidental or scripted floods).
create or replace function public.wellness_checks_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.wellness_checks where user_id = new.user_id) >= 60 then
    raise exception 'You can keep up to 60 saved checks. Delete older ones first.';
  end if;
  return new;
end;
$$;

drop trigger if exists wellness_checks_limit on public.wellness_checks;
create trigger wellness_checks_limit
  before insert on public.wellness_checks
  for each row execute function public.wellness_checks_limit();
