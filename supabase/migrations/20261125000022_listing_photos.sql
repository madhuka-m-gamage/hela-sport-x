-- =====================================================================
-- Migration 022: photos on listings
--
-- What it does
--   * A storage folder (bucket) "listing-photos" for pictures.
--     Each file at most 1 MB, only JPEG, WebP or PNG.
--   * A table listing_photos: one row per photo, with its status.
--     PENDING   = sent by the owner, waiting for an administrator
--     APPROVED  = shown on the public profile
--     REJECTED  = not shown; the owner sees the reason
--     REMOVED   = taken down by the owner or an administrator
--   * Only people who manage a listing (owner or manager) can add
--     photos to it, at most 6 waiting or shown per listing.
--   * The owner must confirm three things for every photo: they may use
--     it, no recognisable children without parents' agreement, and no
--     personal details (ID cards, phone numbers) in the picture.
--   * The public sees a photo only after an administrator approves it.
--
-- Safety
--   * No existing data is changed or deleted by running this file.
--   * Website keys cannot write to the table directly; only the
--     functions below can, and each checks who is calling.
--   * File names are random, so a photo that is not approved cannot be
--     found by guessing. Rejected and removed files are deleted from
--     storage by the website right after the decision.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. Storage folder
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 1048576,
        array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 2. Photos table
-- ---------------------------------------------------------------------
create table if not exists public.listing_photos (
  id                    uuid primary key default gen_random_uuid(),
  listing_id            uuid not null references public.directory_listings(id) on delete cascade,
  storage_path          text not null unique
                        check (storage_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|webp|png)$'),
  uploaded_by           uuid references auth.users(id) on delete set null,
  caption               text check (caption is null or length(caption) <= 140),
  width                 integer check (width is null or width between 1 and 4000),
  height                integer check (height is null or height between 1 and 4000),
  status                text not null default 'PENDING'
                        check (status in ('PENDING', 'APPROVED', 'REJECTED', 'REMOVED')),
  confirms_rights       boolean not null check (confirms_rights),
  confirms_children     boolean not null check (confirms_children),
  confirms_no_personal  boolean not null check (confirms_no_personal),
  review_message        text check (review_message is null or length(review_message) <= 500),
  reviewed_by           uuid references auth.users(id) on delete set null,
  reviewed_at           timestamptz,
  sort_order            integer not null default 0,
  created_at            timestamptz not null default now(),
  -- the file must sit in the folder of its own listing
  check (split_part(storage_path, '/', 1) = listing_id::text)
);

create index if not exists listing_photos_listing_idx
  on public.listing_photos (listing_id, status, sort_order, created_at);
create index if not exists listing_photos_status_idx
  on public.listing_photos (status, created_at);

alter table public.listing_photos enable row level security;
revoke all on public.listing_photos from anon, authenticated;
grant select on public.listing_photos to anon, authenticated;

drop policy if exists "public sees approved photos of public listings" on public.listing_photos;
create policy "public sees approved photos of public listings" on public.listing_photos
  for select to anon, authenticated
  using (
    status = 'APPROVED'
    -- the listing itself must be visible to this visitor
    and exists (select 1 from public.directory_listings l where l.id = listing_id)
  );

drop policy if exists "managers and admins see all photos" on public.listing_photos;
create policy "managers and admins see all photos" on public.listing_photos
  for select to authenticated
  using (public.can_manage_listing(listing_id) or public.is_platform_admin());

-- ---------------------------------------------------------------------
-- 3. Who may put files in a listing's folder
--    (the first part of the file name is the listing id)
-- ---------------------------------------------------------------------
create or replace function public.can_manage_photo_folder(p_object_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_folder text := split_part(coalesce(p_object_name, ''), '/', 1);
begin
  if v_folder !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return public.can_manage_listing(v_folder::uuid);
end;
$$;

drop policy if exists "listing managers upload photos" on storage.objects;
create policy "listing managers upload photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'listing-photos'
              and public.can_manage_photo_folder(name));

drop policy if exists "listing managers and admins read photo files" on storage.objects;
create policy "listing managers and admins read photo files" on storage.objects
  for select to authenticated
  using (bucket_id = 'listing-photos'
         and (public.can_manage_photo_folder(name) or public.is_platform_admin()));

drop policy if exists "listing managers and admins delete photo files" on storage.objects;
create policy "listing managers and admins delete photo files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'listing-photos'
         and (public.can_manage_photo_folder(name) or public.is_platform_admin()));

-- ---------------------------------------------------------------------
-- 4. Register an uploaded photo (owner or manager)
-- ---------------------------------------------------------------------
create or replace function public.add_listing_photo(p_listing_id uuid, p_data jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_path text := p_data->>'storage_path';
  v_id   uuid;
  v_open integer;
begin
  if auth.uid() is null then
    raise exception 'Please log in first.';
  end if;
  if not public.can_manage_listing(p_listing_id) then
    raise exception 'You can only add photos to a profile you manage.';
  end if;
  if coalesce((p_data->>'confirms_rights')::boolean, false) is not true
     or coalesce((p_data->>'confirms_children')::boolean, false) is not true
     or coalesce((p_data->>'confirms_no_personal')::boolean, false) is not true then
    raise exception 'Please tick all three boxes before sending a photo.';
  end if;

  select count(*) into v_open from public.listing_photos
  where listing_id = p_listing_id and status in ('PENDING', 'APPROVED');
  if v_open >= 6 then
    raise exception 'This profile already has 6 photos. Remove one before adding another.';
  end if;

  if not exists (select 1 from storage.objects o
                 where o.bucket_id = 'listing-photos' and o.name = v_path) then
    raise exception 'The photo file was not found. Please upload it again.';
  end if;

  insert into public.listing_photos
    (listing_id, storage_path, uploaded_by, caption, width, height,
     confirms_rights, confirms_children, confirms_no_personal, sort_order)
  values
    (p_listing_id, v_path, auth.uid(),
     nullif(trim(coalesce(p_data->>'caption', '')), ''),
     nullif(p_data->>'width', '')::integer,
     nullif(p_data->>'height', '')::integer,
     true, true, true,
     v_open)
  returning id into v_id;

  perform public.write_audit('PHOTO_ADDED', 'listing_photos', v_id,
    jsonb_build_object('listing_id', p_listing_id));
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. Remove a photo (owner, manager or administrator).
--    Returns the file name so the website can delete the file.
-- ---------------------------------------------------------------------
create or replace function public.remove_listing_photo(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_photo public.listing_photos%rowtype;
begin
  select * into v_photo from public.listing_photos where id = p_id;
  if not found then
    raise exception 'Photo not found.';
  end if;
  if not (public.can_manage_listing(v_photo.listing_id) or public.is_platform_admin()) then
    raise exception 'You cannot remove this photo.';
  end if;
  if v_photo.status in ('PENDING', 'APPROVED') then
    update public.listing_photos set status = 'REMOVED' where id = p_id;
    perform public.write_audit('PHOTO_REMOVED', 'listing_photos', p_id);
  end if;
  return v_photo.storage_path;
end;
$$;

-- ---------------------------------------------------------------------
-- 6. Administrator decision. Returns the file name when rejected,
--    so the website can delete the file.
-- ---------------------------------------------------------------------
create or replace function public.review_listing_photo(p_id uuid, p_decision text, p_message text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_photo public.listing_photos%rowtype;
begin
  if not public.is_platform_admin() then
    raise exception 'Only an administrator can review photos.';
  end if;
  select * into v_photo from public.listing_photos where id = p_id for update;
  if not found or v_photo.status <> 'PENDING' then
    raise exception 'This photo is no longer waiting for review.';
  end if;

  if p_decision = 'APPROVE' then
    update public.listing_photos
    set status = 'APPROVED', reviewed_by = auth.uid(), reviewed_at = now(),
        review_message = nullif(trim(coalesce(p_message, '')), '')
    where id = p_id;
    perform public.write_audit('PHOTO_APPROVED', 'listing_photos', p_id);
    return null;
  elsif p_decision = 'REJECT' then
    if length(trim(coalesce(p_message, ''))) < 3 then
      raise exception 'Please write a short reason for the owner.';
    end if;
    update public.listing_photos
    set status = 'REJECTED', reviewed_by = auth.uid(), reviewed_at = now(),
        review_message = trim(p_message)
    where id = p_id;
    perform public.write_audit('PHOTO_REJECTED', 'listing_photos', p_id);
    return v_photo.storage_path;
  else
    raise exception 'Unknown decision.';
  end if;
end;
$$;

revoke all on function public.can_manage_photo_folder(text) from public, anon;
revoke all on function public.add_listing_photo(uuid, jsonb) from public, anon;
revoke all on function public.remove_listing_photo(uuid) from public, anon;
revoke all on function public.review_listing_photo(uuid, text, text) from public, anon;
grant execute on function public.can_manage_photo_folder(text) to authenticated;
grant execute on function public.add_listing_photo(uuid, jsonb) to authenticated;
grant execute on function public.remove_listing_photo(uuid) to authenticated;
grant execute on function public.review_listing_photo(uuid, text, text) to authenticated;

commit;
