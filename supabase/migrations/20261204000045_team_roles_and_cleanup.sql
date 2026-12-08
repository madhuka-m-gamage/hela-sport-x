-- =====================================================================
-- Update 61: site team roles (Moderator, Data editor), team page,
-- activity log, and an admin button to delete old records.
--
-- * Your ADMIN role and every current record stay exactly as they are.
-- * New roles only work with 2-step login switched on and used.
-- * Moderators and data editors never see: claims, identity documents,
--   applications, phone numbers, contact messages, fitness results,
--   ads, announcements or the team page.
-- * The clean-up deletes NOTHING by itself. It only runs when an admin
--   presses the button, after seeing how many records it will delete.
-- =====================================================================

-- 1. Allowed roles -----------------------------------------------------
alter table public.platform_roles drop constraint if exists platform_roles_role_check;
alter table public.platform_roles
  add constraint platform_roles_role_check check (role in ('ADMIN', 'MODERATOR', 'DATA_EDITOR'));

-- 2. Role checks -------------------------------------------------------
-- A team role (not ADMIN) works only in a 2-step login session.
create or replace function public.team_role_active(p_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.platform_roles r where r.user_id = auth.uid() and r.role = p_role)
     and coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2';
$$;

create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_platform_admin() or public.team_role_active('MODERATOR');
$$;

create or replace function public.is_data_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_platform_admin() or public.team_role_active('DATA_EDITOR');
$$;

-- My own team roles (for the Admin menu).
create or replace function public.my_team_roles()
returns table (role text, active boolean, two_step_on boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select r.role,
         case when r.role = 'ADMIN' then public.is_platform_admin() else public.team_role_active(r.role) end,
         exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status::text = 'verified')
  from public.platform_roles r
  where r.user_id = auth.uid();
$$;

-- 3. Give moderators / data editors the matching existing tools ----------
-- The current definitions are taken from the database and only the admin
-- check is widened, so nothing else in these functions changes.
do $$
declare
  v_item record;
  v_def text;
  v_new text;
begin
  for v_item in
    select p.oid, p.proname,
           case
             when p.proname = 'undo_live_change' then 'public.is_data_editor()'
             when p.proname = 'close_listing_report' then '(public.is_moderator() or public.is_data_editor())'
             else 'public.is_moderator()'
           end as replacement
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('admin_reviews', 'admin_set_review_status', 'delete_listing_post', 'remove_listing_photo',
                        'review_listing_photo', 'review_post_photo', 'review_event_or_job', 'remove_event_or_job',
                        'review_support_request', 'remove_support_request', 'finish_support_request',
                        'javelin_admin_hide', 'close_listing_report', 'undo_live_change')
  loop
    v_def := pg_get_functiondef(v_item.oid);
    v_new := replace(v_def, 'public.is_platform_admin()', v_item.replacement);
    if v_new <> v_def then
      execute v_new;
    end if;
  end loop;
end;
$$;

-- Reading the matching lists (row security).
alter policy "managers and admins see all photos" on public.listing_photos
  using (public.can_manage_listing(listing_id) or public.is_moderator());
alter policy "managers and admins see all posts" on public.listing_posts
  using (public.can_manage_listing(listing_id) or public.is_moderator());
alter policy "managers and admins see their events" on public.events
  using (public.can_manage_listing(listing_id) or public.is_moderator());
alter policy "managers and admins see their jobs" on public.jobs
  using (public.can_manage_listing(listing_id) or public.is_moderator());
alter policy "managers and admins see their support requests" on public.support_requests
  using (public.can_manage_listing(listing_id) or public.is_moderator());
alter policy "admins manage blocked words" on public.blocked_words
  using (public.is_moderator()) with check (public.is_moderator());
alter policy "admins read live changes" on public.listing_live_changes
  using (public.is_data_editor());
alter policy "admins read reports" on public.listing_reports
  using (public.is_moderator() or public.is_data_editor() or reporter_user_id = auth.uid());

-- Photo files (storage). If Supabase does not allow this change, it is
-- skipped and moderators simply see photo names without the picture.
do $$
begin
  execute $p$alter policy "listing managers and admins read photo files" on storage.objects
    using (bucket_id = 'listing-photos' and (public.can_manage_photo_folder(name) or public.is_moderator()))$p$;
  execute $p$alter policy "listing managers and admins delete photo files" on storage.objects
    using (bucket_id = 'listing-photos' and (public.can_manage_photo_folder(name) or public.is_moderator()))$p$;
exception when others then
  raise notice 'Photo file rule not changed: %', sqlerrm;
end;
$$;

-- 4. Team page (admin only) ------------------------------------------
create or replace function public.admin_team_list()
returns table (user_id uuid, email text, role text, granted_at timestamptz, two_step_on boolean, last_sign_in_at timestamptz)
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
  select r.user_id, u.email::text, r.role, r.granted_at,
         exists (select 1 from auth.mfa_factors f where f.user_id = r.user_id and f.status::text = 'verified'),
         u.last_sign_in_at
  from public.platform_roles r
  join auth.users u on u.id = r.user_id
  order by case r.role when 'ADMIN' then 0 when 'MODERATOR' then 1 else 2 end, r.granted_at;
end;
$$;

create or replace function public.admin_team_add(p_email text, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'Only administrators can do this.' using errcode = '42501';
  end if;
  if p_role not in ('MODERATOR', 'DATA_EDITOR') then
    raise exception 'Please choose Moderator or Data editor.' using errcode = 'P0001';
  end if;
  select u.id into v_user from auth.users u where lower(u.email) = lower(trim(coalesce(p_email, ''))) limit 1;
  if v_user is null then
    raise exception 'No account with this email. Ask the person to log in to HELASPORTX once with Google first.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.platform_roles r where r.user_id = v_user and r.role = p_role) then
    raise exception 'This person already has this role.' using errcode = 'P0001';
  end if;
  insert into public.platform_roles (user_id, role) values (v_user, p_role);
  perform public.write_audit('TEAM_ADD', 'platform_roles', v_user, jsonb_build_object('role', p_role));
end;
$$;

create or replace function public.admin_team_remove(p_user_id uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Only administrators can do this.' using errcode = '42501';
  end if;
  if p_role not in ('MODERATOR', 'DATA_EDITOR') then
    raise exception 'Administrator roles cannot be removed here.' using errcode = 'P0001';
  end if;
  delete from public.platform_roles r where r.user_id = p_user_id and r.role = p_role;
  if not found then
    raise exception 'This person does not have this role.' using errcode = 'P0001';
  end if;
  perform public.write_audit('TEAM_REMOVE', 'platform_roles', p_user_id, jsonb_build_object('role', p_role));
end;
$$;

-- Activity log: the latest recorded actions, with who did them.
create or replace function public.admin_activity(p_limit integer default 100)
returns table (created_at timestamptz, actor_email text, action text, target_table text, target_id uuid)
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
  select a.created_at, coalesce(u.email::text, 'deleted account'), a.action, a.target_table, a.target_id
  from public.audit_events a
  left join auth.users u on u.id = a.actor_user_id
  order by a.created_at desc
  limit least(greatest(coalesce(p_limit, 100), 1), 300);
end;
$$;

-- 5. Delete old records (admin button, never automatic) ----------------
--   contact messages marked handled, older than 12 months
--   closed reports (listings and reviews), older than 12 months
--   phone codes never confirmed, older than 30 days
create or replace function public.admin_cleanup_preview()
returns table (item text, records integer)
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
  select 'Handled contact messages older than 12 months', (select count(*)::integer from public.contact_messages m
         where m.status = 'HANDLED' and coalesce(m.handled_at, m.created_at) < now() - interval '12 months')
  union all
  select 'Closed listing reports older than 12 months', (select count(*)::integer from public.listing_reports x
         where x.status in ('DONE', 'DISMISSED') and coalesce(x.decided_at, x.created_at) < now() - interval '12 months')
  union all
  select 'Closed review reports older than 12 months', (select count(*)::integer from public.review_reports x
         where x.status in ('DONE', 'DISMISSED') and coalesce(x.decided_at, x.created_at) < now() - interval '12 months')
  union all
  select 'Phone codes never confirmed, older than 30 days', (select count(*)::integer from public.phone_confirmations p
         where p.status in ('WAITING', 'SENT') and p.created_at < now() - interval '30 days');
end;
$$;

create or replace function public.admin_cleanup_run()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total integer := 0;
  v_n integer;
begin
  if not public.is_platform_admin() then
    raise exception 'Only administrators can do this.' using errcode = '42501';
  end if;
  delete from public.contact_messages m
  where m.status = 'HANDLED' and coalesce(m.handled_at, m.created_at) < now() - interval '12 months';
  get diagnostics v_n = row_count; v_total := v_total + v_n;
  delete from public.listing_reports x
  where x.status in ('DONE', 'DISMISSED') and coalesce(x.decided_at, x.created_at) < now() - interval '12 months';
  get diagnostics v_n = row_count; v_total := v_total + v_n;
  delete from public.review_reports x
  where x.status in ('DONE', 'DISMISSED') and coalesce(x.decided_at, x.created_at) < now() - interval '12 months';
  get diagnostics v_n = row_count; v_total := v_total + v_n;
  delete from public.phone_confirmations p
  where p.status in ('WAITING', 'SENT') and p.created_at < now() - interval '30 days';
  get diagnostics v_n = row_count; v_total := v_total + v_n;
  perform public.write_audit('CLEANUP_OLD_RECORDS', 'many', null, jsonb_build_object('deleted', v_total));
  return v_total;
end;
$$;

-- 6. Who may call what -------------------------------------------------
revoke all on function public.team_role_active(text) from public;
revoke all on function public.is_moderator() from public;
revoke all on function public.is_data_editor() from public;
revoke all on function public.my_team_roles() from public;
revoke all on function public.admin_team_list() from public;
revoke all on function public.admin_team_add(text, text) from public;
revoke all on function public.admin_team_remove(uuid, text) from public;
revoke all on function public.admin_activity(integer) from public;
revoke all on function public.admin_cleanup_preview() from public;
revoke all on function public.admin_cleanup_run() from public;

grant execute on function public.team_role_active(text) to anon, authenticated;
grant execute on function public.is_moderator() to anon, authenticated;
grant execute on function public.is_data_editor() to anon, authenticated;
grant execute on function public.my_team_roles() to authenticated;
grant execute on function public.admin_team_list() to authenticated;
grant execute on function public.admin_team_add(text, text) to authenticated;
grant execute on function public.admin_team_remove(uuid, text) to authenticated;
grant execute on function public.admin_activity(integer) to authenticated;
grant execute on function public.admin_cleanup_preview() to authenticated;
grant execute on function public.admin_cleanup_run() to authenticated;
