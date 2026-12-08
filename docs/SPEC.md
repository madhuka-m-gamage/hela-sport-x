# HELASPORTX: specification of the current build

Written 8 December 2026 from the code, the database files in this repository and the site's own public pages. It describes what exists, not what is planned (see [BACKLOG.md](BACKLOG.md)). Sections marked **Interpretation** are readings of the build, not statements made by the project, and need the owner's confirmation.

## 1. Purpose

**Tagline:** "Need It in Sport? Find It Here."

**Mission:** to connect people in Sri Lanka with the sports places, clubs, coaches and services near them, using information they can trust.

**Vision:** a Sri Lanka where every person, in every district, can easily find a way to play sport and stay active, and where good providers are easy to find.

HELASPORTX is an independent project, not yet a registered company, and is not part of any government body or federation. It is live at https://www.helasportx.lk.

## 2. Business foundations

### 2.1 The problem (Interpretation)

Information about where to play, train or get sports help in Sri Lanka is spread across government lists, federation pages, social media and word of mouth. It is hard to search by sport and district, and hard to know whether it can be trusted.

### 2.2 The answer

One free, searchable directory covering all 25 districts, where every listing links to its source and owners can take over and maintain their own page.

### 2.3 Promises the product makes

These are published to users and constrain every feature and any future business model.

1. Listing a place is free.
2. Every listing has a source link. No organisations, contacts or numbers are invented.
3. "Verified" is never sold. Paid features, if they come, are labelled.
4. Reviews cannot be paid for, moved or removed for money.
5. Private phone numbers and home addresses are not published.
6. Anyone can ask for a correction or removal.
7. The platform never collects, holds or passes on money.
8. Game coins have no money value.

### 2.4 Who it serves

| Group | What they get |
| --- | --- |
| People looking for sport (players, parents, women seeking safe options) | Search by sport, district and audience; direct contact; safety guidance |
| Providers (clubs, gyms, pools, courts, academies, coaches, health services, shops) | Free profile, posts, events, jobs, statistics |
| Event organisers and employers | Events calendar and jobs board |
| Clubs, academies and school teams | Sponsorship requests for young athletes |
| Sponsors | A way to find organisations that need support |
| Adult athletes | Self-made athlete profile, "Open to sponsors" |
| Casual players | Free sports games |

### 2.5 Growth and revenue

**Today:** there is no revenue, and no payments or bookings. An advertising feature is built (home, directory and profile placements, labelled "Sponsored") and can be switched on or off by the administrator.

**Interpretation:** the likely revenue options that keep the promises in 2.3 are labelled advertising, labelled "Featured" placement and sponsorship of pages or games. Search traffic, QR posters for providers, sharing, the installable app and the games look like the routes to growth.

**Not defined anywhere in the build:** target numbers, pricing, costs, competitors and success measures.

## 3. Users and permissions

| Role | Can do |
| --- | --- |
| Visitor | Browse, search, contact providers, use tools, play games, send a contact message |
| Member (Google sign-in, 18+) | Follow, review, report, "I'm going", save fitness results, join rankings, apply as a provider, claim a listing |
| Profile staff | Posts, stories and events for one profile |
| Profile manager | Everything on the profile except managing its team |
| Profile owner | Everything on the profile, including adding and removing helpers |
| Moderator | Reviews, reports, photos, posts, events, jobs, support requests, blocked words, game nicknames |
| Data editor | Listing reports, undoing owners' quick edits |
| Administrator | Everything, including claims, applications, messages, ads, announcements and the team |

Moderator and data editor roles work only with two-step login, their actions are recorded, and they cannot see identity documents, claim evidence, phone numbers, contact messages or fitness results.

## 4. Functional scope

### 4.1 Directory and discovery

- Listings of organisations, facilities, clubs, professionals and services, each with a web address, location, contact details, sources and status labels.
- Eight top-level categories with subcategories; browsing by category and by district.
- Filters including sport, district and who it is for; one site-wide search with suggestions.
- Profile page: description, sections (services, programmes, prices, coaching, club, athlete), photos, map, contacts, reviews, posts, events, jobs, notices and "Report this listing".
- Notices that summarise what a linked source says, for example a suspended registration.
- Status is tracked separately for research, publication, ownership and verification.
- Built-in fallback data (the original 50 records) when the database is unavailable.

### 4.2 Accounts

Google sign-in, optional two-step login with an authenticator app, own name and picture, and self-service account deletion.

### 4.3 Providers

- **New profile:** application with draft, submitted, needs information, approved, rejected and withdrawn states.
- **Claim:** request access to an existing listing and describe how to prove it. A claim is not verification.
- **Editing:** "quick edit" fields (audience, facilities, prices, coaching details, qualifications, Sinhala and Tamil text, social links) go live at once. Name, description, category, contacts and photos are reviewed first.
- Up to 10 photos plus a logo, phone confirmation, hide or show the profile, a team with roles, view and tap statistics, and a printable QR poster.

### 4.4 Community

- Reviews: star rating and optional comment, one per person per listing, live at once, owner may reply, managers cannot review their own listing, anyone signed in may report.
- Follow, posts, 24-hour stories, highlights and group activities with "I'm going".
- Followed districts and "I'm travelling to", with no location tracking.
- Push notifications, off by default.
- No private messaging.

### 4.5 Events, jobs and athlete support

- Events (competition, tournament, race, course, workshop, trials, camp, seminar, other) with calendar file download, and a jobs board. Both are reviewed before publication.
- Support requests from organisations with a confirmed phone or verified profile, reviewed by the team, naming no child.

### 4.6 Health tools and content

- Calculators and field tests, such as BMI with Asian cut-offs, waist-to-height, energy needs, heart rate zones, running pace, one-rep max, sweat rate and jump power.
- "My fitness check": a self-screening report, never a diagnosis, saved only with consent.
- Articles, some with translations.

### 4.7 Games (the Arena)

- Javelin (flagship, with career mode, athlete development, daily challenge, rankings and rooms), sprint, hurdles, long jump, cricket, penalty shootout, basketball, rugby kick, pitch speed, darts, Daam, memory, reaction and agility.
- Playable without an account; progress stays on the device.
- Optional rankings for adults, showing nickname, district and score.
- Turn-based friend rooms for javelin and long jump, with a 60-second turn timer.
- Ranked throws and room jumps are calculated by the server from the player's inputs.
- A break reminder after 30 minutes.

### 4.8 Administration

Review queues for applications, claims, photos, events, jobs, support requests, reviews and reports; contact messages; ads; announcements; team roles; activity log; and deletion of old records on request.

### 4.9 Out of scope today

Payments, bookings, private chat, native mobile apps, offline use, children's accounts and a public API.

## 5. Non-functional scope

### 5.1 Security

- Permissions are enforced in the database (row level security and database functions), not only in the interface.
- Two-step login for team roles.
- Rate limits, input checks and blocked words on public input.
- Photos and most public submissions are reviewed before publication.

### 5.2 Privacy and law

- The privacy policy names Sri Lanka's Personal Data Protection Act No. 9 of 2022 and the EU GDPR. It states that the Act's main rules for organisations apply from 1 January 2027.
- Fitness results are treated as health data and need clear consent.
- Statistics are daily counts with no personal data; there are no advertising or tracking cookies.
- Stated retention: contact messages and closed reports up to 12 months, unconfirmed phone codes up to 30 days.
- Stated providers and location: Supabase (European Union, Ireland), Vercel, Google. Replies to requests are aimed within 14 days.

### 5.3 Child safety

Accounts are 18+, children are not listed as athletes, support requests identify no child, group activities for children need a guardian, helplines are published and safety reports are handled first.

### 5.4 Performance and availability

- Public pages are prerendered or partly prerendered; pages that depend on a person are rendered per request.
- Short caching for game rankings and hourly caching for the search index.
- Directory pages still work from built-in data if the database fails.
- No stated targets for speed, uptime or capacity.

### 5.5 Usability and languages

- Mobile first, installable as an app on Android and iPhone.
- English, with Sinhala and Tamil through Google Translate; forms, accounts and games stay in English.
- No accessibility standard is stated and none has been audited.

### 5.6 Search visibility

Page titles and descriptions, canonical addresses, sitemap, structured data on profiles, social preview images and redirects for renamed listings.

### 5.7 Operations and quality

CI runs lint, type check, a small set of tests and the build. No error monitoring, no documented backup or recovery, and the database schema in the repository is incomplete.

## 6. Technology

Next.js 16 and React 19 on Vercel, Tailwind CSS 4, Supabase (PostgreSQL, sign-in, file storage), Web Push, QR code generation. Architecture notes are in [CLAUDE.md](../CLAUDE.md).

## 7. Limits of this document

- Many database functions are not in the repository, so rules enforced only there are described from the site's pages and code comments, and were not verified.
- The live database, its data volumes and its user numbers were not inspected.
- Admin screens and signed-in flows were read in code, not exercised.

## 8. Questions for the owner

1. Is the problem statement in 2.1 right?
2. Who comes first: people looking for sport, or providers?
3. How should the project earn money, and when?
4. What would count as success in the first year?
5. Are the games a way to attract visitors, or a product in their own right?
