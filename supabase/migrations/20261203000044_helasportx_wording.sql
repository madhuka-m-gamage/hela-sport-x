-- Update 60c: the blocked-word message says HELASPORTX instead of the old name.
-- Only the message text changes. Same checks, same words list, same permissions.

create or replace function public.text_problem(p_text text, p_check_contacts boolean default true)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_text  text := lower(coalesce(p_text, ''));
  v_flat  text;
  v_word  text;
begin
  if v_text = '' then
    return null;
  end if;
  for v_word in select w.word from public.blocked_words w loop
    if (v_word ~ '^[a-z0-9 ]+$' and v_text ~ ('\m' || v_word || '\M'))
       or (v_word !~ '^[a-z0-9 ]+$' and strpos(v_text, v_word) > 0) then
      return format('Please remove the word "%s". It is not allowed on HELASPORTX.', v_word);
    end if;
  end loop;
  if p_check_contacts then
    v_flat := regexp_replace(v_text, '[\s().-]', '', 'g');
    if v_flat ~ '(\+94|94|0)7[0-9]{8}' or v_text ~ '[^\s@]+@[^\s@]+\.[a-z]{2,}' then
      return 'Please put phone numbers and emails in the contact boxes, not inside the text.';
    end if;
  end if;
  return null;
end;
$$;
