-- =====================================================================
-- Update 62: profile teams. The owner of a profile adds helpers:
--   MANAGER  edits the profile, photos, posts, events, jobs, replies to
--            reviews, sees statistics (same as before for managers)
--   STAFF    posts, stories and events only
-- * Only the OWNER adds or removes people. A helper can leave by himself.
-- * Removing does not delete anything: the membership is marked REVOKED.
-- * Nothing in the current records changes.
-- =====================================================================

-- Is the logged-in person the OWNER of the organisation behind this listing?
create or replace function public.is_listing_owner(p_listing_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.provider_listing_links k
    join public.provider_memberships m on m.provider_id = k.provider_id
    join public.providers p on p.id = k.provider_id
    where k.listing_id = p_listing_id and k.ended_at is null
      and m.user_id = auth.uid() and m.status = 'ACTIVE' and m.role = 'OWNER'
      and p.account_status = 'ACTIVE')
  and public.mfa_satisfied();
$$;

-- Managers and owners, plus STAFF: may post, add stories and events.
create or replace function public.can_post_for_listing(p_listing_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.can_manage_listing(p_listing_id)
      or (exists (
            select 1
            from public.provider_listing_links k
            join public.provider_memberships m on m.provider_id = k.provider_id
            join public.providers p on p.id = k.provider_id
            where k.listing_id = p_listing_id and k.ended_at is null
              and m.user_id = auth.uid() and m.status = 'ACTIVE' and m.role = 'STAFF'
              and p.account_status = 'ACTIVE')
          and public.mfa_satisfied());
$$;

-- Post photo files go to "<listing id>/posts/...".
create or replace function public.can_post_photo_path(p_object_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_folder text := split_part(coalesce(p_object_name, ''), '/', 1);
begin
  if v_folder !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
     or split_part(p_object_name, '/', 2) <> 'posts' then
    return false;
  end if;
  return public.can_post_for_listing(v_folder::uuid);
end;
$$;

-- Profiles where I am STAFF (managers and owners already see theirs in my_listings).
create or replace function public.my_staff_listings()
returns table (listing_id uuid, name text, slug text)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct l.id, l.name, l.slug
  from public.provider_listing_links k
  join public.provider_memberships m on m.provider_id = k.provider_id
  join public.providers p on p.id = k.provider_id
  join public.directory_listings l on l.id = k.listing_id
  where k.ended_at is null and m.user_id = auth.uid() and m.status = 'ACTIVE' and m.role = 'STAFF'
    and p.account_status = 'ACTIVE'
  order by l.name;
$$;

-- Team of a profile (owners and managers can see it).
create or replace function public.listing_team_list(p_listing_id uuid)
returns table (membership_id uuid, email text, role text, added_at timestamptz, is_me boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.can_manage_listing(p_listing_id) then
    raise exception 'Not allowed.' using errcode = '42501';
  end if;
  return query
  select distinct on (m.id) m.id, coalesce(u.email::text, 'deleted account'), m.role, m.created_at, m.user_id = auth.uid()
  from public.provider_listing_links k
  join public.provider_memberships m on m.provider_id = k.provider_id
  left join auth.users u on u.id = m.user_id
  where k.listing_id = p_listing_id and k.ended_at is null and m.status = 'ACTIVE'
  order by m.id;
end;
$$;

create or replace function public.listing_team_add(p_listing_id uuid, p_email text, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_provider uuid;
  v_user uuid;
begin
  if not public.is_listing_owner(p_listing_id) then
    raise exception 'Only the owner of this profile can add people.' using errcode = '42501';
  end if;
  if p_role not in ('MANAGER', 'STAFF') then
    raise exception 'Please choose Manager or Staff.' using errcode = 'P0001';
  end if;
  select k.provider_id into v_provider
  from public.provider_listing_links k where k.listing_id = p_listing_id and k.ended_at is null limit 1;
  select u.id into v_user from auth.users u where lower(u.email) = lower(trim(coalesce(p_email, ''))) limit 1;
  if v_user is null then
    raise exception 'No account with this email. Ask the person to log in to HELASPORTX once with Google first.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.provider_memberships m
             where m.provider_id = v_provider and m.user_id = v_user and m.status = 'ACTIVE') then
    raise exception 'This person is already in your team.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.provider_memberships m
      where m.provider_id = v_provider and m.status = 'ACTIVE') >= 10 then
    raise exception 'A team can have at most 10 people.' using errcode = 'P0001';
  end if;
  insert into public.provider_memberships (provider_id, user_id, role, status) values (v_provider, v_user, p_role, 'ACTIVE');
  perform public.write_audit('PROFILE_TEAM_ADD', 'provider_memberships', v_user,
                             jsonb_build_object('role', p_role, 'listing_id', p_listing_id));
end;
$$;

-- The owner removes a helper, or a helper leaves. Nothing is deleted.
create or replace function public.listing_team_remove(p_listing_id uuid, p_membership_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member record;
begin
  select m.* into v_member
  from public.provider_memberships m
  join public.provider_listing_links k on k.provider_id = m.provider_id
  where m.id = p_membership_id and k.listing_id = p_listing_id and k.ended_at is null and m.status = 'ACTIVE'
  limit 1;
  if v_member.id is null then
    raise exception 'This person is not in the team.' using errcode = 'P0001';
  end if;
  if v_member.role = 'OWNER' then
    raise exception 'The owner cannot be removed here.' using errcode = 'P0001';
  end if;
  if not (public.is_listing_owner(p_listing_id) or v_member.user_id = auth.uid()) then
    raise exception 'Only the owner of this profile can remove people.' using errcode = '42501';
  end if;
  update public.provider_memberships m set status = 'REVOKED', revoked_at = now() where m.id = p_membership_id;
  perform public.write_audit('PROFILE_TEAM_REMOVE', 'provider_memberships', v_member.user_id,
                             jsonb_build_object('role', v_member.role, 'listing_id', p_listing_id));
end;
$$;

-- Staff may use the posting tools (only the listing check is widened).
do $$
declare
  v_item record;
  v_def text;
  v_new text;
begin
  for v_item in
    select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('create_listing_post', 'add_story_to_highlight', 'delete_listing_post', 'save_event', 'cancel_event')
  loop
    v_def := pg_get_functiondef(v_item.oid);
    v_new := replace(v_def, 'public.can_manage_listing(', 'public.can_post_for_listing(');
    if v_new <> v_def then
      execute v_new;
    end if;
  end loop;
end;
$$;

alter policy "managers and admins see all posts" on public.listing_posts
  using (public.can_post_for_listing(listing_id) or public.is_moderator());
alter policy "managers and admins see their events" on public.events
  using (public.can_post_for_listing(listing_id) or public.is_moderator());

-- Staff may upload and see post photos (only in the "posts" folder).
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and policyname = 'profile staff upload post photos') then
    execute $p$create policy "profile staff upload post photos" on storage.objects for insert to authenticated
      with check (bucket_id = 'listing-photos' and public.can_post_photo_path(name))$p$;
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and policyname = 'profile staff read post photos') then
    execute $p$create policy "profile staff read post photos" on storage.objects for select to authenticated
      using (bucket_id = 'listing-photos' and public.can_post_photo_path(name))$p$;
  end if;
exception when others then
  raise notice 'Post photo rule for staff not added: %', sqlerrm;
end;
$$;

revoke all on function public.is_listing_owner(uuid) from public;
revoke all on function public.can_post_for_listing(uuid) from public;
revoke all on function public.can_post_photo_path(text) from public;
revoke all on function public.my_staff_listings() from public;
revoke all on function public.listing_team_list(uuid) from public;
revoke all on function public.listing_team_add(uuid, text, text) from public;
revoke all on function public.listing_team_remove(uuid, uuid) from public;

grant execute on function public.is_listing_owner(uuid) to anon, authenticated;
grant execute on function public.can_post_for_listing(uuid) to anon, authenticated;
grant execute on function public.can_post_photo_path(text) to authenticated;
grant execute on function public.my_staff_listings() to authenticated;
grant execute on function public.listing_team_list(uuid) to authenticated;
grant execute on function public.listing_team_add(uuid, text, text) to authenticated;
grant execute on function public.listing_team_remove(uuid, uuid) to authenticated;
