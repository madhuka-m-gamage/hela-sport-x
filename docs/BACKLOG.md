# Backlog

## 1. Rebuild on Firebase Authentication and SQL Connect

**Status:** direction agreed 8 December 2026. Not designed or started.

Use Firebase Authentication for sign-in and Firebase SQL Connect (PostgreSQL on Cloud SQL) for data. The live site stays on Supabase until the rebuild is ready. The alternative considered was keeping Supabase and tidying it up.

### Decide first

- Which features in [SPEC.md](SPEC.md) the rebuilt site keeps.
- Whether current accounts and data move across.
- Budget for the monthly cost.

### Before any code

- Export the full current schema and functions from Supabase; the repository does not hold them all.

### Work to plan

- Schema in SQL Connect, and data migration.
- Sign-in, two-step login and account migration.
- Replacement for the database functions and row level security. Existing ones rely on Supabase's `auth.uid()` and `auth.jwt()`.
- Avatar and listing photo storage.
- Push notification and story cleanup jobs.
- Privacy policy update (it names Supabase and Ireland) before the change goes live.

### Costs and requirements (checked 8 December 2026)

- SQL Connect bills for the service and for the Cloud SQL instance, which starts around US$9.37 a month ([pricing](https://firebase.google.com/docs/sql-connect/pricing)).
- Cloud Storage for Firebase needs the pay-as-you-go Blaze plan ([details](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024)).
- Authenticator app two-step login needs the upgrade to Firebase Authentication with Identity Platform ([details](https://firebase.google.com/docs/auth/web/totp-mfa)).

## 2. Other items found while documenting

- The privacy policy says the data protection law's main rules apply from 1 January 2027: check readiness before then.
- Widen the tests: database rules, server actions and pages are not covered.
- Fix the five remaining lint warnings.
- Fix `scripts/export-seed-profiles-csv.mjs`.
- Remove the unused `website/` folder.
- Stop the home and profile pages crashing when the Supabase variables are missing (`lib/posts.ts`).
