-- =====================================================================
-- Migration 009: fourteen more national sports organisations
--
-- Each listing was checked on 24 November 2026 against a reliable public
-- source: the Ministry of Sports page for that sport, the international
-- federation's page, or (for three) an official Sri Lankan institution's
-- news page showing the organisation's recent activity. Only facts shown on that
-- source are added: name, sport, and (where shown) office address and
-- official website. No phone numbers or emails are added; the
-- federations can add them after claiming their listing.
--
-- Status of every new listing: Public, Unclaimed, Not checked
-- (verification), Institutional source.
--
-- Not added on purpose: federations whose registration is currently
-- suspended or placed under a Competent Authority.
--
-- Safety: only adds rows. Nothing existing is changed or deleted.
-- Running it twice adds nothing the second time.
-- =====================================================================

begin;

create temporary table new_federations (
  slug text, name text, sport text, address text, website text,
  source_type text, source_url text, source_label text, sport_subcategory text,
  direct_subcategory text default 'organisations-academies-national-sports-federations'
) on commit drop;

insert into new_federations
  (slug, name, sport, address, website, source_type, source_url, source_label, sport_subcategory)
values
  ('football-federation-of-sri-lanka', 'Football Federation of Sri Lanka', 'Football',
   '100/9 Independence Avenue, Colombo 07', 'https://www.football.lk',
   'INTERNATIONAL_FEDERATION_DIRECTORY', 'https://inside.fifa.com/associations/SRI/organisation',
   'FIFA member association page', 'sports-activities-football'),
  ('sri-lanka-rugby', 'Sri Lanka Rugby', 'Rugby union',
   null, null,
   'INTERNATIONAL_FEDERATION_DIRECTORY', 'https://www.asiarugby.com/unions/sri-lanka/',
   'Asia Rugby member union page', 'sports-activities-rugby'),
  ('sri-lanka-tennis-association', 'Sri Lanka Tennis Association', 'Tennis',
   '45, Sir Marcus Fernando Mawatha, Colombo 07', 'https://www.sltennis.lk',
   'MINISTRY_SPORT_PAGE', 'https://www.moys.gov.lk/our-sports-inner/206/Tennis',
   'Ministry of Sports page: Tennis', 'sports-activities-tennis'),
  ('sri-lanka-volleyball-federation', 'Sri Lanka Volleyball Federation', 'Volleyball and beach volleyball',
   'No. 33, Torrington Place, Colombo 07', null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/197/Volleyball',
   'Ministry of Sports page: Volleyball', 'sports-activities-volleyball'),
  ('national-shooting-sport-federation-of-sri-lanka', 'National Shooting Sport Federation of Sri Lanka', 'Shooting',
   null, 'https://www.nssfsrilanka.lk',
   'INTERNATIONAL_FEDERATION_DIRECTORY', 'https://asia-shooting.org/federation/sri-sri-lanka',
   'Asian Shooting Confederation member page', null),
  ('sri-lanka-squash', 'Sri Lanka Squash', 'Squash',
   null, 'https://srilankasquash.lk',
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/183/Squash',
   'Ministry of Sports page: Squash', null),
  ('sri-lanka-aquatic-sports-union', 'Sri Lanka Aquatic Sports Union', 'Swimming, diving, water polo and artistic swimming',
   null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/199/Aquatic',
   'Ministry of Sports page: Aquatics', 'sports-activities-swimming-and-aquatic-sports'),
  ('sri-lanka-weightlifting-federation', 'Sri Lanka Weightlifting Federation', 'Weightlifting',
   null, null,
   'NEWS_REPORT', 'https://airforce.lk/news.php?news=7831',
   'Sri Lanka Air Force news: National Weightlifting Championship organised by the federation (January 2026)',
   'sports-activities-weightlifting-and-powerlifting'),
  ('sri-lanka-taekwondo-federation', 'Sri Lanka Taekwondo Federation', 'Taekwondo',
   null, null,
   'INTERNATIONAL_FEDERATION_DIRECTORY', 'https://www.worldtaekwondo.org/wtnews/view.html?nid=134825',
   'World Taekwondo news: projects carried out by the Sri Lanka Taekwondo Federation',
   'sports-activities-martial-arts-and-combat-sports'),
  ('sri-lanka-triathlon', 'Sri Lanka Triathlon', 'Triathlon',
   null, null,
   'INTERNATIONAL_FEDERATION_DIRECTORY', 'https://triathlon.org/federations/sri-lanka-triathlon',
   'World Triathlon member federation page', null),
  ('national-paralympic-committee-of-sri-lanka', 'National Paralympic Committee of Sri Lanka', 'Para sports',
   null, null,
   'MINISTRY_SPORT_PAGE', 'https://www.moys.gov.lk/our-sports-inner/188/Paralympic-Games',
   'Ministry of Sports page: Paralympic Games (registration no. 37)', 'sports-activities-para-sports-and-adaptive-sports'),
  ('sri-lanka-baseball-softball-association', 'Sri Lanka Baseball/Softball Association', 'Baseball and softball',
   'No. 44, Guildford Crescent, Colombo 07', 'https://srilankabaseball.lk',
   'INTERNATIONAL_FEDERATION_DIRECTORY', 'https://wbscasia.org/en/members/profile/baseball/193',
   'WBSC Asia member federation page', null),
  ('yachting-association-of-sri-lanka', 'Yachting Association of Sri Lanka', 'Sailing',
   null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/191/Yachting',
   'Ministry of Sports page: Yachting', null);

insert into new_federations
  (slug, name, sport, address, website, source_type, source_url, source_label, sport_subcategory, direct_subcategory)
values
  ('sri-lanka-universities-sports-association', 'Sri Lanka Universities Sports Association (SLUSA)', 'University sport',
   null, null,
   'NEWS_REPORT', 'https://uom.lk/university_news/sri-lanka-university-games-slug',
   'University of Moratuwa news: Sri Lanka University Games, organised with the 14 SLUSA member universities', null,
   'organisations-academies-universities');

-- Sources
insert into public.evidence_sources (source_type, url, label)
select distinct source_type, source_url, source_label from new_federations
on conflict (source_type, url) do nothing;

-- Listings (skipped if a listing with the same web address already exists)
insert into public.directory_listings (
  slug, name, entity_kind, record_type, sport_or_service, country, province, district,
  city, address, official_website, source_checked_at, research_status,
  listing_status, ownership_status, verification_status, evidence_status)
select n.slug, n.name, 'ORGANIZATION', 'organization', n.sport, 'Sri Lanka',
       case when n.address is not null then 'Western' end,
       case when n.address is not null then 'Colombo' end,
       case when n.address is not null then 'Colombo 07' end,
       n.address, n.website, date '2026-11-24', 'RESEARCHED',
       'PUBLIC', 'UNCLAIMED', 'NOT_CHECKED', 'INSTITUTIONAL_SOURCE'
from new_federations n
where not exists (select 1 from public.directory_listings l where l.slug = n.slug);

-- Evidence: the source lists this organisation
insert into public.evidence_records (listing_id, source_id, claim_type, evidence_status, checked_at, note)
select l.id, s.id, 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', date '2026-11-24',
       'Checked against the source on 24 November 2026. Address and website only where the source shows them.'
from new_federations n
join public.directory_listings l on l.slug = n.slug
join public.evidence_sources s on s.source_type = n.source_type and s.url = n.source_url
where not exists (select 1 from public.evidence_records e
                  where e.listing_id = l.id and e.claim_type = 'SOURCE_LISTED_RECORD');

-- Category: national sports federations
insert into public.listing_category_links (listing_id, category_id, subcategory_id, relationship, classification_origin)
select l.id, 'organisations-academies', n.direct_subcategory,
       'DIRECT_LISTING', 'SOURCE_EXPLICIT'
from new_federations n join public.directory_listings l on l.slug = n.slug
where not exists (select 1 from public.listing_category_links k
                  where k.listing_id = l.id and k.relationship = 'DIRECT_LISTING');

-- Related sport (where the sport has its own subcategory)
insert into public.listing_category_links (listing_id, category_id, subcategory_id, relationship, classification_origin)
select l.id, 'sports-activities', n.sport_subcategory, 'RELATED_SPORT', 'EDITORIAL_MAPPING'
from new_federations n join public.directory_listings l on l.slug = n.slug
where n.sport_subcategory is not null
  and not exists (select 1 from public.listing_category_links k
                  where k.listing_id = l.id and k.relationship = 'RELATED_SPORT');

insert into public.listing_sport_links (listing_id, category_link_id, sport_subcategory_id, classification_origin)
select k.listing_id, k.id, k.subcategory_id, 'EDITORIAL_MAPPING'
from new_federations n
join public.directory_listings l on l.slug = n.slug
join public.listing_category_links k on k.listing_id = l.id and k.relationship = 'RELATED_SPORT'
where not exists (select 1 from public.listing_sport_links s where s.category_link_id = k.id);

commit;
