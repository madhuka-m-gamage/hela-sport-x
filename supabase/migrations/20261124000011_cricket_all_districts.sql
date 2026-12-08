-- =====================================================================
-- Migration 011: cricket across Sri Lanka (batch 3)
--
-- 22 district cricket associations (from the Ministry of Sports list),
-- 7 stadiums and grounds, 3 academies.
--
-- Checked on 24 November 2026. Only organisations and places, never
-- individual people. The description repeats only what the source shows.
-- No phone numbers, emails or addresses are added: owners can add them
-- after claiming the listing.
--
-- Status of every new listing: Public, Unclaimed, Not checked
-- (verification).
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
  ('windies-cricket-academy-matale', 'Windies Cricket Academy, Matale', 'ACADEMY', 'organization',
   'Cricket coaching for young players',
   'Cricket academy in Matale for young players. It has run age-group teams (for example Under-15 and Under-16) and a yearly mini cricket carnival at the Ukuwela ground.',
   'Central', 'Matale', 'Matale', null,
   'NEWS_REPORT', 'https://sundaytimes.lk/online/sport/u-15-cricket-windies-ca-matale-win-four-games-in-malaysian-tour/3-1001996',
   'Sunday Times (October 2026): Windies Cricket Academy Matale Under-15 tour', 'UNVERIFIED',
   'organisations-academies', 'organisations-academies-sports-academies', 'sports-activities-cricket'),
  ('matale-district-cricket-association', 'Matale District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Matale. It organises district cricket and holds annual district cricket awards.',
   'Central', 'Matale', 'Matale', null,
   'NEWS_REPORT', 'https://island.lk/?p=157561',
   'The Island: Matale District Cricket Association annual cricket awards', 'UNVERIFIED',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('rangiri-dambulla-international-cricket-stadium', 'Rangiri Dambulla International Cricket Stadium', 'FACILITY', 'facility',
   'Cricket stadium',
   'International cricket stadium in Dambulla. Sri Lanka Cricket also uses it for coach education programmes and youth development.',
   'Central', 'Matale', 'Dambulla', null,
   'ORGANISATION_OWN_DOCUMENT', 'https://srilankacricket.lk/2022/05/coach-education-programe-for-northcentral-and-northern-provincial-coach-and-distric-coaches-at-dambulla-international-cricket-stadium/',
   'Sri Lanka Cricket news: coach education programme at Dambulla International Cricket Stadium', 'INSTITUTIONAL_SOURCE',
   'places-facilities', 'places-facilities-stadiums', 'sports-activities-cricket'),
  ('ampara-district-cricket-association', 'Ampara District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Ampara, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'Eastern', 'Ampara', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('anuradhapura-district-cricket-association', 'Anuradhapura District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Anuradhapura, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'North Central', 'Anuradhapura', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('badulla-district-cricket-association', 'Badulla District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Badulla, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'Uva', 'Badulla', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('batticaloa-district-cricket-association', 'Batticaloa District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Batticaloa, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'Eastern', 'Batticaloa', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('colombo-district-cricket-association', 'Colombo District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Colombo, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'Western', 'Colombo', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('galle-district-cricket-association', 'Galle District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Galle, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'Southern', 'Galle', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('gampaha-district-cricket-association', 'Gampaha District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Gampaha, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'Western', 'Gampaha', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('hambantota-district-cricket-association', 'Hambantota District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Hambantota, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'Southern', 'Hambantota', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('jaffna-district-cricket-association', 'Jaffna District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Jaffna, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'Northern', 'Jaffna', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('kalutara-district-cricket-association', 'Kalutara District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Kalutara, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'Western', 'Kalutara', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('kandy-district-cricket-association', 'Kandy District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Kandy, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'Central', 'Kandy', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('kegalle-district-cricket-association', 'Kegalle District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Kegalle, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'Sabaragamuwa', 'Kegalle', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('kurunegala-district-cricket-association', 'Kurunegala District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Kurunegala, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'North Western', 'Kurunegala', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('matara-district-cricket-association', 'Matara District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Matara, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'Southern', 'Matara', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('monaragala-district-cricket-association', 'Monaragala District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Monaragala, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'Uva', 'Monaragala', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('nuwara-eliya-district-cricket-association', 'Nuwara Eliya District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Nuwara Eliya, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'Central', 'Nuwara Eliya', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('polonnaruwa-district-cricket-association', 'Polonnaruwa District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Polonnaruwa, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'North Central', 'Polonnaruwa', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('puttalam-district-cricket-association', 'Puttalam District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Puttalam, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'North Western', 'Puttalam', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('ratnapura-district-cricket-association', 'Ratnapura District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Ratnapura, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'Sabaragamuwa', 'Ratnapura', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('trincomalee-district-cricket-association', 'Trincomalee District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Trincomalee, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'Eastern', 'Trincomalee', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('vavuniya-district-cricket-association', 'Vavuniya District Cricket Association', 'ORGANIZATION', 'organization',
   'Cricket',
   'District cricket association for Vavuniya, listed by the Ministry of Sports as a district association of Sri Lanka Cricket.',
   'Northern', 'Vavuniya', null, null,
   'MINISTRY_SPORT_PAGE', 'https://moys.gov.lk/our-sports-inner/159/Cricket',
   'Ministry of Sports page: Cricket (list of district cricket associations)', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-provincial-and-district-sports-associations', 'sports-activities-cricket'),
  ('r-premadasa-international-cricket-stadium', 'R. Premadasa International Cricket Stadium (National High Performance Centre)', 'FACILITY', 'facility',
   'Cricket stadium and high performance centre',
   'International cricket stadium in Colombo and home of Sri Lanka Cricket''s National High Performance Centre, which has a cricket ground, gymnasium, under-lights training, a physiotherapy unit, an eight-lane swimming pool and an indoor training complex (opened December 2025). Mainly for national squads.',
   'Western', 'Colombo', 'Colombo', null,
   'ORGANISATION_OWN_DOCUMENT', 'https://srilankacricket.lk/2025/04/sri-lanka-cricket-unveils-a-state-of-the-art-swimming-pool-facility-at-national-high-performance-center/',
   'Sri Lanka Cricket news: swimming pool at the National High Performance Center (April 2025)', 'INSTITUTIONAL_SOURCE',
   'places-facilities', 'places-facilities-stadiums', 'sports-activities-cricket'),
  ('pallekele-international-cricket-stadium', 'Pallekele International Cricket Stadium', 'FACILITY', 'facility',
   'Cricket stadium',
   'International cricket stadium near Kandy. Sri Lanka Cricket opened an indoor bowling facility and floodlit side wickets here as part of its Kandy high performance centre.',
   'Central', 'Kandy', 'Pallekele', null,
   'NEWS_REPORT', 'https://www.thepapare.com/slc-opens-the-high-performance-centre-in-pallekelle/',
   'ThePapare: SLC opens the High Performance Centre in Pallekele', 'UNVERIFIED',
   'places-facilities', 'places-facilities-stadiums', 'sports-activities-cricket'),
  ('galle-international-cricket-stadium', 'Galle International Cricket Stadium', 'FACILITY', 'facility',
   'Cricket stadium',
   'International cricket stadium in Galle. Sri Lanka Cricket also uses it for coach education programmes in the Southern Province.',
   'Southern', 'Galle', 'Galle', null,
   'ORGANISATION_OWN_DOCUMENT', 'https://srilankacricket.lk/2022/03/southern-province-conducted-a-introduction-to-cricket-programme-level-0-for-2022/',
   'Sri Lanka Cricket news: coach education at Galle International Stadium', 'INSTITUTIONAL_SOURCE',
   'places-facilities', 'places-facilities-stadiums', 'sports-activities-cricket'),
  ('welagedara-stadium-kurunegala', 'Welagedara Stadium, Kurunegala', 'FACILITY', 'facility',
   'Cricket stadium',
   'Multi-use stadium in Kurunegala used for first-class cricket. Sri Lanka Cricket funded its revamp, and it is the home ground of Kurunegala Youth Cricket Club.',
   'North Western', 'Kurunegala', 'Kurunegala', null,
   'NEWS_REPORT', 'https://www.sundaytimes.lk/201101/sports/iconic-welagedara-stadium-ready-to-rock-again-after-revamp-421384.html',
   'Sunday Times: Welagedara Stadium revamp', 'UNVERIFIED',
   'places-facilities', 'places-facilities-stadiums', 'sports-activities-cricket'),
  ('ratnapura-district-cricket-ground-monarawila', 'Ratnapura District Cricket Ground, Monarawila', 'FACILITY', 'facility',
   'Cricket ground',
   'District cricket ground in Monarawila, Ratnapura, built and opened by Sri Lanka Cricket in 2024.',
   'Sabaragamuwa', 'Ratnapura', 'Monarawila', null,
   'ORGANISATION_OWN_DOCUMENT', 'https://srilankacricket.lk/2024/03/sri-lanka-cricket-opens-ratnapura-district-cricket-ground/',
   'Sri Lanka Cricket news: Ratnapura District Cricket Ground opened (March 2024)', 'INSTITUTIONAL_SOURCE',
   'places-facilities', 'places-facilities-cricket-grounds', 'sports-activities-cricket'),
  ('colts-cricket-academy-colombo', 'Colts Cricket Academy', 'ACADEMY', 'organization',
   'Cricket coaching for all ages',
   'Cricket academy of the Colts Cricket Club offering year-round coaching for children and adults, from beginners to professional cricketers.',
   'Western', 'Colombo', 'Colombo', 'https://colombocolts.lk/cricket/cricket-academy',
   'ORGANISATION_OWN_DOCUMENT', 'https://colombocolts.lk/cricket/cricket-academy',
   'Colts Cricket Club: Cricket Academy page', 'INSTITUTIONAL_SOURCE',
   'organisations-academies', 'organisations-academies-sports-academies', 'sports-activities-cricket'),
  ('jaffna-stallions-cricket-academy', 'Jaffna Stallions Cricket Academy', 'ACADEMY', 'organization',
   'Cricket coaching',
   'Cricket academy in Jaffna, the training arm of the Jaffna Stallions franchise, which has developed players to first-class level.',
   'Northern', 'Jaffna', 'Jaffna', null,
   'NEWS_REPORT', 'https://www.sundaytimes.lk/250518/sports/stallions-on-canter-to-make-jaffna-a-cricket-hub-598302.html',
   'Sunday Times (May 2025): Jaffna Stallions Cricket Academy', 'UNVERIFIED',
   'organisations-academies', 'organisations-academies-sports-academies', 'sports-activities-cricket');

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
