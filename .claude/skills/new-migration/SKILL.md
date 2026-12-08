---
name: new-migration
description: Write the next Supabase migration for this project, with its security and listing-source checks
argument-hint: <what the migration should do>
disable-model-invocation: true
---

# New migration

Task: $ARGUMENTS

Write one new file in `supabase/migrations/`. Do not run it against any database; the owner applies it.

## File

`<YYYYMMDD><NNNNNN>_<snake_case_name>.sql`: today's date, then the highest existing six-digit sequence plus one.

Start with a comment block in plain English saying what it does and whether it changes or deletes existing data. Wrap the statements in `begin;` and `commit;`, and make them safe to run twice (`if not exists`, `create or replace`, `drop policy if exists`).

## Existing objects

Many functions and tables are not defined in this repo. Before replacing or altering one, get its current definition from the database or ask the owner for it. Never rewrite it from what the TypeScript caller suggests.

## Security

- New table: `enable row level security`, `revoke all ... from anon, authenticated`, then grant only what a policy covers.
- New `security definer` function: `set search_path = ''`, schema-qualify every name, and check the caller inside the function (`auth.uid()`, `public.is_platform_admin()`, `public.is_moderator()`, `public.is_data_editor()`).
- Every new function: `revoke all on function ... from public`, then `grant execute` to the roles that need it.
- Public write functions need length limits and a rate limit (see `send_contact_message` in `20261125000023_contact_messages.sql`).

## New listings

Every public listing needs an `evidence_sources` row and a `SOURCE_LISTED_RECORD` row in `evidence_records`, or the site hides it. Follow `20261124000013_swimming.sql`. Use only facts shown in the source; ask for the source URL if there is none.

## After writing

- Renamed a slug: add it to `renamedSlugs` in `app/directory/[slug]/page.tsx`.
- Changed game scoring: change the matching `lib/` physics file too.
- Have the `database-security-reviewer` agent review the file.
