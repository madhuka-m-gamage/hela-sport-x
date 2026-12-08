-- =====================================================================
-- Migration 008: claiming an existing listing ("This is my business")
--
-- What it does
--   * New table listing_claims: a signed-in person asks to manage an
--     existing listing that nobody manages yet.
--   * The person explains how we can check it is theirs (for example a
--     message from the business's official Facebook page or email).
--   * Only an administrator can approve. Approval gives the person the
--     same tools as a profile they created themselves: edit (reviewed),
--     hide and show. The listing becomes "Claimed".
--   * Claiming never marks a listing as verified, and payment plays no
--     part in it.
--   * After an approved edit of a claimed listing, a category chosen by
--     the owner is added if the listing did not have it yet.
--
-- Safety
--   * No existing data is changed or deleted by running this file.
--   * Website keys cannot write to the new table; only the functions
--     below can, and each checks who is calling.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Claims
-- ---------------------------------------------------------------------
create table public.listing_claims (
  id                   uuid primary key default gen_random_uuid(),
  listing_id           uuid not null references public.directory_listings(id) on delete restrict,
  claimant_user_id     uuid references auth.users(id) on delete set null,
  status               text not null default 'SUBMITTED'
                       check (status in ('SUBMITTED', 'APPROVED', 'REJECTED', 'WITHDRAWN')),
  claimant_name        text not null check (length(trim(claimant_name)) between 2 and 120),
  claimant_role        text not null
                       check (claimant_role in ('OWNER', 'MANAGER', 'COMMITTEE_MEMBER', 'STAFF')),
  proof_method         text not null
                       check (proof_method in (
                         'MESSAGE_FROM_OFFICIAL_PAGE', 'EMAIL_FROM_OFFICIAL_ADDRESS', 'OTHER')),
  proof_details        text not null check (length(trim(proof_details)) between 5 and 1000),
  confirms_authorised  boolean not null check (confirms_authorised),
  message_to_claimant  text check (length(message_to_claimant) <= 1000),
  created_provider_id  uuid references public.providers(id) on delete restrict,
  reviewed_at          timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  check ((status = 'APPROVED') = (created_provider_id is not null))
);

-- One open claim per person per listing.
create unique index listing_claims_one_open_per_user
  on public.listing_claims (listing_id, claimant_user_id)
  where status = 'SUBMITTED';
create index listing_claims_user_idx on public.listing_claims (claimant_user_id);
create index listing_claims_status_idx on public.listing_claims (status, created_at);

create trigger listing_claims_updated_at
  before update on public.listing_claims
  for each row execute function public.set_updated_at();

alter table public.listing_claims enable row level security;
revoke all on public.listing_claims from anon, authenticated;
grant select on public.listing_claims to authenticated;

create policy "claimants read own claims" on public.listing_claims
  for select to authenticated
  using (claimant_user_id = auth.uid() or public.is_platform_admin());

-- ---------------------------------------------------------------------
-- 2. Send a claim
-- ---------------------------------------------------------------------
create function public.submit_listing_claim(p_listing_id uuid, p_data jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_name text := public.clean_text(p_data->>'claimant_name');
  v_role text := public.clean_text(p_data->>'claimant_role');
  v_method text := public.clean_text(p_data->>'proof_method');
  v_details text := public.clean_text(p_data->>'proof_details');
  v_missing text[] := array[]::text[];
begin
  if auth.uid() is null then
    raise exception 'Please log in first.' using errcode = '42501';
  end if;

  if not exists (select 1 from public.directory_listings l
                 where l.id = p_listing_id and l.listing_status = 'PUBLIC') then
    raise exception 'This listing cannot be claimed.' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.provider_listing_links k
             where k.listing_id = p_listing_id and k.ended_at is null) then
    raise exception 'This listing is already managed by its owner. If you think this is wrong, please contact us.'
      using errcode = 'P0001';
  end if;

  if exists (select 1 from public.listing_claims c
             where c.listing_id = p_listing_id and c.claimant_user_id = auth.uid()
               and c.status = 'SUBMITTED') then
    raise exception 'You already sent a claim for this listing. Please wait for our review.'
      using errcode = 'P0001';
  end if;

  if (select count(*) from public.listing_claims c
      where c.claimant_user_id = auth.uid() and c.status = 'SUBMITTED') >= 5 then
    raise exception 'You have 5 claims waiting for review. Please wait until they are reviewed.'
      using errcode = 'P0001';
  end if;

  if v_name is null or length(v_name) < 2 then v_missing := array_append(v_missing, 'your name'::text); end if;
  if v_role is null then v_missing := array_append(v_missing, 'your role'::text); end if;
  if v_method is null then v_missing := array_append(v_missing, 'how we can check'::text); end if;
  if v_details is null or length(v_details) < 5 then v_missing := array_append(v_missing, 'the details for checking'::text); end if;
  if coalesce((p_data->>'confirms_authorised')::boolean, false) is false then
    v_missing := array_append(v_missing, 'the confirmation box'::text);
  end if;
  if array_length(v_missing, 1) > 0 then
    raise exception 'Please fill in: %.', array_to_string(v_missing, ', ') using errcode = 'P0001';
  end if;

  insert into public.listing_claims
    (listing_id, claimant_user_id, claimant_name, claimant_role,
     proof_method, proof_details, confirms_authorised)
  values
    (p_listing_id, auth.uid(), v_name, v_role, v_method, v_details, true)
  returning id into v_id;

  perform public.write_audit('CLAIM_SUBMITTED', 'listing_claims', v_id,
    jsonb_build_object('listing_id', p_listing_id));
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Withdraw your own claim
-- ---------------------------------------------------------------------
create function public.withdraw_listing_claim(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.listing_claims
  set status = 'WITHDRAWN'
  where id = p_id and claimant_user_id = auth.uid() and status = 'SUBMITTED';
  if not found then
    raise exception 'This claim cannot be withdrawn.' using errcode = 'P0001';
  end if;
  perform public.write_audit('CLAIM_WITHDRAWN', 'listing_claims', p_id);
end;
$$;

-- ---------------------------------------------------------------------
-- 4. Administrator decision
-- ---------------------------------------------------------------------
create function public.review_listing_claim(p_id uuid, p_decision text, p_message text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.listing_claims%rowtype;
  l public.directory_listings%rowtype;
  v_provider uuid;
  v_message text := public.clean_text(p_message);
begin
  if not public.is_platform_admin() then
    raise exception 'Only administrators can review claims.' using errcode = '42501';
  end if;
  if p_decision not in ('APPROVE', 'REJECT') then
    raise exception 'Unknown decision.' using errcode = 'P0001';
  end if;

  select * into c from public.listing_claims where id = p_id for update;
  if not found or c.status <> 'SUBMITTED' then
    raise exception 'This claim is not waiting for review.' using errcode = 'P0001';
  end if;

  if p_decision = 'REJECT' then
    update public.listing_claims
    set status = 'REJECTED', message_to_claimant = v_message, reviewed_at = now()
    where id = p_id;
    perform public.write_audit('CLAIM_REJECTED', 'listing_claims', p_id);
    return;
  end if;

  if c.claimant_user_id is null then
    raise exception 'The claimant account no longer exists.' using errcode = 'P0001';
  end if;

  select * into l from public.directory_listings where id = c.listing_id for update;
  if exists (select 1 from public.provider_listing_links k
             where k.listing_id = c.listing_id and k.ended_at is null) then
    raise exception 'This listing is already managed by someone.' using errcode = 'P0001';
  end if;

  insert into public.providers (provider_type, display_name)
  values (case when l.entity_kind = 'PROFESSIONAL' then 'INDIVIDUAL' else 'ORGANISATION' end,
          left(l.name, 120))
  returning id into v_provider;

  insert into public.provider_memberships (provider_id, user_id, role)
  values (v_provider, c.claimant_user_id, 'OWNER');

  insert into public.provider_listing_links (provider_id, listing_id, link_origin)
  values (v_provider, c.listing_id, 'CLAIM');

  -- Claiming changes who manages the listing. It does not verify it.
  update public.directory_listings
  set ownership_status = 'CLAIMED'
  where id = c.listing_id;

  update public.listing_claims
  set status = 'APPROVED', message_to_claimant = v_message, reviewed_at = now(),
      created_provider_id = v_provider
  where id = p_id;

  -- Other people's open claims for the same listing are closed.
  update public.listing_claims
  set status = 'REJECTED', reviewed_at = now(),
      message_to_claimant = 'Another claim for this listing was approved. If you think this is wrong, please contact us.'
  where listing_id = c.listing_id and status = 'SUBMITTED' and id <> p_id;

  perform public.write_audit('CLAIM_APPROVED', 'listing_claims', p_id,
    jsonb_build_object('listing_id', c.listing_id, 'provider_id', v_provider));
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Administrator: the claimant's login email (never shown publicly)
-- ---------------------------------------------------------------------
create function public.admin_claimant_email(p_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_email text;
begin
  if not public.is_platform_admin() then
    raise exception 'Only administrators can see this.' using errcode = '42501';
  end if;
  select u.email into v_email
  from public.listing_claims c
  join auth.users u on u.id = c.claimant_user_id
  where c.id = p_id;
  return v_email;
end;
$$;

-- ---------------------------------------------------------------------
-- 6. Owner's category on claimed listings
--    Edits move only the owner's own category link. A claimed listing
--    has none at first, so when an approved edit picks a category the
--    listing does not have yet, it is added as the owner's link.
-- ---------------------------------------------------------------------
create function public.add_owner_category_after_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'APPROVED' and old.status is distinct from 'APPROVED'
     and new.application_kind = 'LISTING_UPDATE' and new.category_id is not null
     and not exists (
       select 1 from public.listing_category_links k
       where k.listing_id = new.target_listing_id
         and k.relationship = 'DIRECT_LISTING'
         and k.classification_origin = 'PROVIDER_SUBMITTED')
     and not exists (
       select 1 from public.listing_category_links k
       where k.listing_id = new.target_listing_id
         and k.relationship = 'DIRECT_LISTING'
         and k.category_id = new.category_id
         and k.subcategory_id is not distinct from new.subcategory_id) then
    insert into public.listing_category_links
      (listing_id, category_id, subcategory_id, relationship, classification_origin)
    values (new.target_listing_id, new.category_id, new.subcategory_id,
            'DIRECT_LISTING', 'PROVIDER_SUBMITTED');
  end if;
  return new;
end;
$$;

create trigger provider_applications_owner_category
  after update of status on public.provider_applications
  for each row execute function public.add_owner_category_after_update();

-- ---------------------------------------------------------------------
-- 7. Who may run what
-- ---------------------------------------------------------------------
revoke all on function public.submit_listing_claim(uuid, jsonb) from public, anon;
revoke all on function public.withdraw_listing_claim(uuid) from public, anon;
revoke all on function public.review_listing_claim(uuid, text, text) from public, anon;
revoke all on function public.admin_claimant_email(uuid) from public, anon;
revoke all on function public.add_owner_category_after_update() from public, anon, authenticated;

grant execute on function public.submit_listing_claim(uuid, jsonb) to authenticated;
grant execute on function public.withdraw_listing_claim(uuid) to authenticated;
grant execute on function public.review_listing_claim(uuid, text, text) to authenticated;
grant execute on function public.admin_claimant_email(uuid) to authenticated;
