-- =====================================================================
-- Migration 012: gyms and fitness centres (batch 4)
--
-- Checked on 24 November 2026. Business names and locations only, from
-- recent (2024) news or listings that name the gym and its area. No phone
-- numbers, emails, prices or opening hours: owners can add them after
-- claiming. Most gyms outside Colombo are only on Facebook or Google Maps
-- and are left for the owner's and Gemini's lists.
--
-- Safety: only adds rows. Running it twice adds nothing the second time.
-- =====================================================================

begin;

create temporary table new_places (
  slug text, name text, entity_kind text, record_type text, sport text, description text,
  province text, district text, city text, website text,
  source_type text, source_url text, source_label text, evidence_status text,
  direct_category text, direct_subcategory text, sport_subcategory text
) on commit drop;

insert into new_places values
  ('power-world-gyms', 'Power World Gyms', 'FACILITY', 'facility',
   'Gym chain',
   'Gym chain founded in 1994, with branches across Colombo and its suburbs. Branch list available from the company.',
   'Western', 'Colombo', 'Colombo', null,
   'NEWS_REPORT', 'https://lankabusinessnews.com/?p=100599',
   'Lanka Business News (2024): Power World Gyms Welisara branch moves to new location', 'UNVERIFIED',
   'places-facilities', 'places-facilities-gyms', null),
  ('high-octane-fitness-kohuwala', 'High Octane Fitness, Kohuwala', 'FACILITY', 'facility',
   'Gym and fitness centre',
   'Gym founded in 2012 on Dutugemunu Street, Kohuwala, with cross-fit training, a spin studio, physiotherapy and a recovery spa.',
   'Western', 'Colombo', 'Kohuwala', null,
   'NEWS_REPORT', 'https://www.newswire.lk/business/high-octane-opens-evolution-largest-gym-in-the-sky-on-31st-floor-havelock-city/',
   'Newswire (January 2024): High Octane opens Evolution, Havelock City', 'UNVERIFIED',
   'places-facilities', 'places-facilities-gyms', null),
  ('evolution-by-high-octane-havelock-city', 'Evolution by High Octane, Havelock City', 'FACILITY', 'facility',
   'Gym and fitness centre',
   'Gym on the 31st floor of Mireka Tower, Havelock City, Colombo 05, opened in January 2024 and open to the public.',
   'Western', 'Colombo', 'Colombo 05', null,
   'NEWS_REPORT', 'https://www.newswire.lk/business/high-octane-opens-evolution-largest-gym-in-the-sky-on-31st-floor-havelock-city/',
   'Newswire (January 2024): High Octane opens Evolution, Havelock City', 'UNVERIFIED',
   'places-facilities', 'places-facilities-gyms', null),
  ('fitness-first-colombo-7', 'Fitness First, Colombo 07', 'FACILITY', 'facility',
   'Gym and fitness centre',
   'Gym in Colombo 07 offering classes such as Zumba, MMA and yoga, and personal training.',
   'Western', 'Colombo', 'Colombo 07', 'https://www.fitnessfirst.lk',
   'NEWS_REPORT', 'https://www.yamu.lk/highlights/gym-round-up-2024/',
   'Yamu (January 2024): Gym round-up', 'UNVERIFIED',
   'places-facilities', 'places-facilities-fitness-centres', null),
  ('get-u-fit-gym-colombo-4', 'Get U Fit Gym, Colombo 04', 'FACILITY', 'facility',
   'Gym',
   'Unisex gym on the Colombo - Galle Main Road, Colombo 04.',
   'Western', 'Colombo', 'Colombo 04', null,
   'NEWS_REPORT', 'https://www.yamu.lk/highlights/gym-round-up-2024/',
   'Yamu (January 2024): Gym round-up', 'UNVERIFIED',
   'places-facilities', 'places-facilities-gyms', null),
  ('resistance-gym-colombo-5', 'Resistance Gym, Colombo 05', 'FACILITY', 'facility',
   'Gym',
   'Gym at the Colts Cricket Club building, Colombo 05.',
   'Western', 'Colombo', 'Colombo 05', null,
   'NEWS_REPORT', 'https://www.yamu.lk/highlights/gym-round-up-2024/',
   'Yamu (January 2024): Gym round-up', 'UNVERIFIED',
   'places-facilities', 'places-facilities-gyms', null),
  ('body-bar-colombo-5', 'Body Bar, Colombo 05', 'FACILITY', 'facility',
   'Gym',
   'Gym and fitness studio in Colombo 05.',
   'Western', 'Colombo', 'Colombo 05', null,
   'NEWS_REPORT', 'https://www.yamu.lk/highlights/gym-round-up-2024/',
   'Yamu (January 2024): Gym round-up', 'UNVERIFIED',
   'places-facilities', 'places-facilities-fitness-centres', null),
  ('fitness-factory-dehiwala', 'Fitness Factory, Dehiwala', 'FACILITY', 'facility',
   'Gym',
   'Gym in Dehiwala-Mount Lavinia.',
   'Western', 'Colombo', 'Dehiwala-Mount Lavinia', null,
   'NEWS_REPORT', 'https://www.yamu.lk/highlights/gym-round-up-2024/',
   'Yamu (January 2024): Gym round-up', 'UNVERIFIED',
   'places-facilities', 'places-facilities-gyms', null),
  ('marine-fitness-colombo-6', 'Marine Fitness, Colombo 06', 'FACILITY', 'facility',
   'Gym',
   'Gym off Galle Road, Colombo 06.',
   'Western', 'Colombo', 'Colombo 06', null,
   'NEWS_REPORT', 'https://www.yamu.lk/highlights/gym-round-up-2024/',
   'Yamu (January 2024): Gym round-up', 'UNVERIFIED',
   'places-facilities', 'places-facilities-gyms', null),
  ('crossfit-ceylon-colombo-2', 'CrossFit Ceylon, Colombo 02', 'FACILITY', 'facility',
   'Gym',
   'CrossFit training gym in Colombo 02.',
   'Western', 'Colombo', 'Colombo 02', null,
   'NEWS_REPORT', 'https://www.yamu.lk/highlights/gym-round-up-2024/',
   'Yamu (January 2024): Gym round-up', 'UNVERIFIED',
   'places-facilities', 'places-facilities-fitness-centres', null),
  ('fitness-connection-colombo-7', 'Fitness Connection, Colombo 07', 'FACILITY', 'facility',
   'Gym',
   'Gym at Racecourse Arcade, Colombo 07.',
   'Western', 'Colombo', 'Colombo 07', null,
   'NEWS_REPORT', 'https://www.yamu.lk/highlights/gym-round-up-2024/',
   'Yamu (January 2024): Gym round-up', 'UNVERIFIED',
   'places-facilities', 'places-facilities-gyms', null),
  ('total-uplift-lk-colombo-6', 'Total Uplift LK, Colombo 06', 'FACILITY', 'facility',
   'Gym',
   'Fitness training centre at TURF Colombo, Colombo 06.',
   'Western', 'Colombo', 'Colombo 06', null,
   'NEWS_REPORT', 'https://www.yamu.lk/highlights/gym-round-up-2024/',
   'Yamu (January 2024): Gym round-up', 'UNVERIFIED',
   'places-facilities', 'places-facilities-fitness-centres', null);

insert into public.evidence_sources (source_type, url, label)
select distinct source_type, source_url, source_label from new_places
on conflict (source_type, url) do nothing;

insert into public.directory_listings (
  slug, name, entity_kind, record_type, sport_or_service, description, country,
  province, district, city, official_website, source_checked_at, research_status,
  listing_status, ownership_status, verification_status, evidence_status)
select n.slug, n.name, n.entity_kind, n.record_type, n.sport, n.description, 'Sri Lanka',
       n.province, n.district, n.city, n.website, date '2026-11-24', 'RESEARCHED',
       'PUBLIC', 'UNCLAIMED', 'NOT_CHECKED', n.evidence_status
from new_places n
where not exists (select 1 from public.directory_listings l where l.slug = n.slug);

insert into public.evidence_records (listing_id, source_id, claim_type, evidence_status, checked_at, note)
select l.id, s.id, 'SOURCE_LISTED_RECORD', n.evidence_status, date '2026-11-24',
       'Checked on 24 November 2026. Only facts shown in the source are used.'
from new_places n
join public.directory_listings l on l.slug = n.slug
join public.evidence_sources s on s.source_type = n.source_type and s.url = n.source_url
where not exists (select 1 from public.evidence_records e
                  where e.listing_id = l.id and e.claim_type = 'SOURCE_LISTED_RECORD');

insert into public.listing_category_links (listing_id, category_id, subcategory_id, relationship, classification_origin)
select l.id, n.direct_category, n.direct_subcategory, 'DIRECT_LISTING', 'EDITORIAL_MAPPING'
from new_places n join public.directory_listings l on l.slug = n.slug
where not exists (select 1 from public.listing_category_links k
                  where k.listing_id = l.id and k.relationship = 'DIRECT_LISTING');

insert into public.listing_category_links (listing_id, category_id, subcategory_id, relationship, classification_origin)
select l.id, 'sports-activities', n.sport_subcategory, 'RELATED_SPORT', 'EDITORIAL_MAPPING'
from new_places n join public.directory_listings l on l.slug = n.slug
where n.sport_subcategory is not null
  and not exists (select 1 from public.listing_category_links k
                  where k.listing_id = l.id and k.relationship = 'RELATED_SPORT');

insert into public.listing_sport_links (listing_id, category_link_id, sport_subcategory_id, classification_origin)
select k.listing_id, k.id, k.subcategory_id, 'EDITORIAL_MAPPING'
from new_places n
join public.directory_listings l on l.slug = n.slug
join public.listing_category_links k on k.listing_id = l.id and k.relationship = 'RELATED_SPORT'
where not exists (select 1 from public.listing_sport_links s where s.category_link_id = k.id);

commit;
