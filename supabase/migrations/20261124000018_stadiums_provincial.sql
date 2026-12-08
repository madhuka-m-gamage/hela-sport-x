-- =====================================================================
-- Migration 018: stadiums and provincial sports bodies (extra round 3)
--
-- Checked on 24 November 2026. Stadiums from 2024-2026 news; provincial
-- sports bodies from provincial council pages and gazettes. No people or
-- contact details.
--
-- Rows: 13. Safety: only adds rows. Running it twice adds nothing.
-- =====================================================================

begin;

create temporary table new_places (
  slug text, name text, entity_kind text, record_type text, sport text, description text,
  province text, district text, city text, website text,
  source_type text, source_url text, source_label text, evidence_status text,
  direct_category text, direct_subcategory text, sport_subcategory text
) on commit drop;

insert into new_places values
  ('public-grounds-anuradhapura', 'Public Grounds, Anuradhapura', 'FACILITY', 'facility', 'Multi-sport and athletics', 'Sports ground used as the venue for the 2026 provincial schools games.', 'North Central', 'Anuradhapura', 'Anuradhapura', null, 'NEWS_REPORT', 'https://www.dailymirror.lk/print/sports/Samaposha-Sri-Lanka-Schools-Provincial-Games-to-begin-tomorrow/244-346101', 'Daily Mirror (July 2026): Sri Lanka Schools Provincial Games venues', 'UNVERIFIED', 'places-facilities', 'places-facilities-stadiums', 'sports-activities-athletics'),
  ('vincent-dias-stadium-badulla', 'Vincent Dias Stadium, Badulla', 'FACILITY', 'facility', 'Multi-sport and athletics', 'Sports ground used as the venue for the 2026 provincial schools games.', 'Uva', 'Badulla', 'Badulla', null, 'NEWS_REPORT', 'https://www.dailymirror.lk/print/sports/Samaposha-Sri-Lanka-Schools-Provincial-Games-to-begin-tomorrow/244-346101', 'Daily Mirror (July 2026): Sri Lanka Schools Provincial Games venues', 'UNVERIFIED', 'places-facilities', 'places-facilities-stadiums', 'sports-activities-athletics'),
  ('mahinda-rajapaksa-stadium-diyagama', 'Mahinda Rajapaksa Stadium, Diyagama', 'FACILITY', 'facility', 'Multi-sport and athletics', 'Sports ground used as the venue for the 2026 provincial schools games.', 'Western', 'Colombo', 'Diyagama', null, 'NEWS_REPORT', 'https://www.dailymirror.lk/print/sports/Samaposha-Sri-Lanka-Schools-Provincial-Games-to-begin-tomorrow/244-346101', 'Daily Mirror (July 2026): Sri Lanka Schools Provincial Games venues', 'UNVERIFIED', 'places-facilities', 'places-facilities-stadiums', 'sports-activities-athletics'),
  ('albert-f-peiris-stadium-wennappuwa', 'Albert F. Peiris Stadium, Wennappuwa', 'FACILITY', 'facility', 'Multi-sport and athletics', 'Sports ground used as the venue for the 2026 provincial schools games.', 'North Western', 'Puttalam', 'Wennappuwa', null, 'NEWS_REPORT', 'https://www.dailymirror.lk/print/sports/Samaposha-Sri-Lanka-Schools-Provincial-Games-to-begin-tomorrow/244-346101', 'Daily Mirror (July 2026): Sri Lanka Schools Provincial Games venues', 'UNVERIFIED', 'places-facilities', 'places-facilities-stadiums', 'sports-activities-athletics'),
  ('weber-stadium-batticaloa', 'Weber Stadium, Batticaloa', 'FACILITY', 'facility', 'Multi-sport and athletics', 'Sports ground used as the venue for the 2026 provincial schools games.', 'Eastern', 'Batticaloa', 'Batticaloa', null, 'NEWS_REPORT', 'https://www.dailymirror.lk/print/sports/Samaposha-Sri-Lanka-Schools-Provincial-Games-to-begin-tomorrow/244-346101', 'Daily Mirror (July 2026): Sri Lanka Schools Provincial Games venues', 'UNVERIFIED', 'places-facilities', 'places-facilities-stadiums', 'sports-activities-athletics'),
  ('mahaweli-public-grounds-embilipitiya', 'Mahaweli Public Grounds, Embilipitiya', 'FACILITY', 'facility', 'Multi-sport and athletics', 'Sports ground used as the venue for the 2026 provincial schools games.', 'Sabaragamuwa', 'Ratnapura', 'Embilipitiya', null, 'NEWS_REPORT', 'https://www.dailymirror.lk/print/sports/Samaposha-Sri-Lanka-Schools-Provincial-Games-to-begin-tomorrow/244-346101', 'Daily Mirror (July 2026): Sri Lanka Schools Provincial Games venues', 'UNVERIFIED', 'places-facilities', 'places-facilities-stadiums', 'sports-activities-athletics'),
  ('nsca-ground-and-stadium-complex', 'NSCA Ground and Stadium Complex', 'FACILITY', 'facility', 'Cricket', 'Ground and stadium complex of the Nationalised Services Cricket Association, renovated with Sri Lanka Cricket support and reopened in December 2024.', null, null, null, null, 'NEWS_REPORT', 'https://www.ft.lk/Sports/Nationalised-Services-CA-ground-and-stadium-complex-opens/23-770547', 'Daily FT (December 2024): NSCA ground and stadium complex opens', 'UNVERIFIED', 'places-facilities', 'places-facilities-cricket-grounds', 'sports-activities-cricket'),
  ('polonnaruwa-national-cricket-stadium', 'Polonnaruwa National Cricket Stadium', 'FACILITY', 'facility', 'Cricket', 'Cricket stadium in Polonnaruwa; first phase opened in July 2024.', 'North Central', 'Polonnaruwa', 'Polonnaruwa', null, 'NEWS_REPORT', 'https://ft.lk/sports/Opening-of-Polonnaruwa-National-Cricket-Stadium/23-764690', 'Daily FT (July 2024): Opening of Polonnaruwa National Cricket Stadium', 'UNVERIFIED', 'places-facilities', 'places-facilities-cricket-grounds', 'sports-activities-cricket'),
  ('nandimithra-ekanayake-international-artificial-hockey-stadium-matale', 'Nandimithra Ekanayake International Artificial Hockey Stadium, Matale', 'FACILITY', 'facility', 'Hockey', 'Artificial-turf hockey stadium in Matale, renovated and reopened to the public in December 2024.', 'Central', 'Matale', 'Matale', null, 'NEWS_REPORT', 'https://www.newswire.lk/82pz', 'Newswire (December 2024): Renovated Matale Hockey Stadium opened', 'UNVERIFIED', 'places-facilities', 'places-facilities-stadiums', 'sports-activities-hockey'),
  ('duraiappah-stadium-jaffna', 'Duraiappah Stadium, Jaffna', 'FACILITY', 'facility', 'Multi-sport', 'Stadium in Jaffna, renovated with support from the Government of India, seating about 1,850.', 'Northern', 'Jaffna', 'Jaffna', null, 'NEWS_REPORT', 'https://www.narendramodi.in/ma/dedication-of-the-duraiappah-stadium-in-jaffna-renovated-by-india-to-the-people-of-sri-lanka', 'Prime Minister of India website: Dedication of the Duraiappah Stadium in Jaffna', 'UNVERIFIED', 'places-facilities', 'places-facilities-stadiums', null),
  ('central-province-department-of-sports', 'Central Province Department of Sports', 'ORGANIZATION', 'organization', 'Provincial sports administration', 'Provincial government department that encourages sport and upgrades sports facilities in the Central Province.', 'Central', null, null, null, 'ORGANISATION_OWN_DOCUMENT', 'https://cp.gov.lk/institutions/departments2/department-of-sports.html', 'Central Provincial Council: Department of Sports page', 'INSTITUTIONAL_SOURCE', 'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', null),
  ('southern-provincial-department-of-sports', 'Southern Provincial Department of Sports', 'ORGANIZATION', 'organization', 'Provincial sports administration', 'Provincial government department for sport in the Southern Province, established by the Southern Provincial Council.', 'Southern', null, null, null, 'GOVERNMENT_GAZETTE', 'https://documents.gov.lk/view/extra-gazettes/2016/4/1964-67_E.pdf', 'Gazette Extraordinary 1964/67 (2016): establishment of the Southern Provincial Department of Sports', 'INSTITUTIONAL_SOURCE', 'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', null),
  ('north-western-province-sports-council', 'North Western Province Sports Council', 'ORGANIZATION', 'organization', 'Provincial sports administration', 'Provincial sports council established under the North Western Province sports statute.', 'North Western', null, null, null, 'GOVERNMENT_GAZETTE', 'https://www.lawnet.gov.lk/?p=70370', 'LawNet: North Western Province sports statute (establishment of the N.W. Sports Council)', 'INSTITUTIONAL_SOURCE', 'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', null);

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
