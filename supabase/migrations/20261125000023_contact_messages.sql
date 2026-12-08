-- =====================================================================
-- Migration 023: contact form messages
--
-- What it does
--   * A table contact_messages for the website's contact form, so the
--     site does not need to show a personal email address.
--   * Anyone (logged in or not) can SEND a message through one function.
--     Nobody but an administrator can READ messages.
--   * Simple spam limits: at most 3 messages an hour from one email
--     address, and at most 30 messages an hour in total.
--   * The administrator can mark a message as handled.
--
-- Safety
--   * No existing data is changed or deleted by running this file.
--   * Website keys cannot read or write the table directly.
-- =====================================================================

begin;

create table if not exists public.contact_messages (
  id            uuid primary key default gen_random_uuid(),
  topic         text not null check (topic in (
                  'GENERAL', 'MISTAKE', 'REMOVAL', 'CLAIM', 'PRIVACY',
                  'TRANSLATION', 'PARTNERSHIP', 'OTHER')),
  sender_name   text not null check (length(trim(sender_name)) between 2 and 120),
  sender_email  text not null check (sender_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
                                     and length(sender_email) <= 200),
  subject       text check (subject is null or length(subject) <= 200),
  message       text not null check (length(trim(message)) between 5 and 4000),
  page          text check (page is null or length(page) <= 300),
  sender_user_id uuid references auth.users(id) on delete set null,
  status        text not null default 'NEW' check (status in ('NEW', 'HANDLED')),
  handled_at    timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists contact_messages_status_idx
  on public.contact_messages (status, created_at desc);
create index if not exists contact_messages_email_idx
  on public.contact_messages (lower(sender_email), created_at desc);

alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from anon, authenticated;
grant select on public.contact_messages to authenticated;

drop policy if exists "admins read contact messages" on public.contact_messages;
create policy "admins read contact messages" on public.contact_messages
  for select to authenticated
  using (public.is_platform_admin());

create or replace function public.send_contact_message(p_data jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(coalesce(p_data->>'sender_email', '')));
  v_topic text := coalesce(nullif(p_data->>'topic', ''), 'GENERAL');
  v_id    uuid;
begin
  if (select count(*) from public.contact_messages
      where lower(sender_email) = v_email
        and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'You have sent several messages in the last hour. Please try again later.';
  end if;
  if (select count(*) from public.contact_messages
      where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'We are receiving many messages right now. Please try again in an hour.';
  end if;

  insert into public.contact_messages
    (topic, sender_name, sender_email, subject, message, page, sender_user_id)
  values (
    case when v_topic in ('GENERAL', 'MISTAKE', 'REMOVAL', 'CLAIM', 'PRIVACY',
                          'TRANSLATION', 'PARTNERSHIP', 'OTHER')
         then v_topic else 'OTHER' end,
    trim(coalesce(p_data->>'sender_name', '')),
    v_email,
    nullif(trim(coalesce(p_data->>'subject', '')), ''),
    trim(coalesce(p_data->>'message', '')),
    nullif(trim(coalesce(p_data->>'page', '')), ''),
    auth.uid())
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.mark_contact_message(p_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Only an administrator can do this.';
  end if;
  if p_status not in ('NEW', 'HANDLED') then
    raise exception 'Unknown status.';
  end if;
  update public.contact_messages
  set status = p_status,
      handled_at = case when p_status = 'HANDLED' then now() else null end
  where id = p_id;
end;
$$;

revoke all on function public.send_contact_message(jsonb) from public;
revoke all on function public.mark_contact_message(uuid, text) from public, anon;
grant execute on function public.send_contact_message(jsonb) to anon, authenticated;
grant execute on function public.mark_contact_message(uuid, text) to authenticated;

commit;
