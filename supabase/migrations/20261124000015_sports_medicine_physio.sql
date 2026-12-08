-- =====================================================================
-- Migration 015: sports medicine, physiotherapy and rehabilitation (batch 7)
--
-- Checked on 24 November 2026. Clinics and units only, never individual
-- doctors or physiotherapists (people are invited, not listed). Sources:
-- official government/university pages, the provider's own page
-- (SELF_REPORTED) or 2024-2025 news. No phones, emails or fees.
--
-- Rows: 9. Safety: only adds rows. Running it twice adds nothing.
-- =====================================================================

begin;

create temporary table new_places (
  slug text, name text, entity_kind text, record_type text, sport text, description text,
  province text, district text, city text, website text,
  source_type text, source_url text, source_label text, evidence_status text,
  direct_category text, direct_subcategory text, sport_subcategory text
) on commit drop;

insert into new_places values
  ('institute-of-sports-medicine', 'Institute of Sports Medicine', 'FACILITY', 'facility', 'Sports medicine for athletes', 'Government institute under the Ministry of Youth Affairs and Sports that looks after the physical and mental health of athletes, with sports medicine, sports physiotherapy and rehabilitation services.', 'Western', 'Colombo', 'Colombo 07', null, 'ORGANISATION_OWN_DOCUMENT', 'https://www.parliament.lk/uploads/businessdocs/english/23856_english_2026-07-07.pdf', 'Ministry of Youth Affairs and Sports: Annual Performance Report 2025 (includes Institute of Sports Medicine)', 'INSTITUTIONAL_SOURCE', 'places-facilities', 'places-facilities-sports-medicine-clinics', null),
  ('university-of-colombo-center-for-sport-and-exercise-medicine', 'Center for Sport and Exercise Medicine (CSEM), University of Colombo', 'FACILITY', 'facility', 'Sport and exercise medicine', 'Centre at the Faculty of Medicine, University of Colombo, giving specialist clinical services to athletes and the public, with education and research in sport and exercise medicine. Includes a hydrotherapy and recovery room opened in February 2025.', 'Western', 'Colombo', 'Colombo', 'https://med.cmb.ac.lk/csem/', 'ORGANISATION_OWN_DOCUMENT', 'https://med.cmb.ac.lk/csem/', 'University of Colombo, Faculty of Medicine: Center for Sport and Exercise Medicine page', 'INSTITUTIONAL_SOURCE', 'places-facilities', 'places-facilities-sports-medicine-clinics', null),
  ('karapitiya-national-hospital-sports-and-exercise-medicine-unit', 'Sports and Exercise Medicine Unit, Karapitiya National Hospital', 'FACILITY', 'facility', 'Sport and exercise medicine', 'Sports and Exercise Medicine Unit at the National Hospital, Karapitiya (Galle), opened by the Minister of Health in early 2025.', 'Southern', 'Galle', 'Karapitiya', null, 'NEWS_REPORT', 'https://www.newswire.lk/3nwa', 'Newswire (February 2025): Sports and Exercise Medicine Unit inaugurated at Karapitiya National Hospital', 'UNVERIFIED', 'places-facilities', 'places-facilities-sports-medicine-clinics', null),
  ('hemas-hospital-thalawathugoda-sports-medicine-unit', 'Orthopaedic Trauma and Sports Medicine Unit, Hemas Hospital Thalawathugoda', 'FACILITY', 'facility', 'Sports medicine and orthopaedics', 'Unit at Hemas Hospital Thalawathugoda for complex musculoskeletal conditions and the needs of athletes.', 'Western', 'Colombo', 'Thalawathugoda', null, 'PROVIDER_OWN_PAGE', 'https://hemas.com/news/hemas-launches-new-state-of-art-hospital-at-thalawathugoda-reinforcing-its-commitment-to-improving-healthcare-in-sri-lanka.html', 'Hemas (October 2025): new hospital at Thalawathugoda', 'SELF_REPORTED', 'places-facilities', 'places-facilities-sports-medicine-clinics', null),
  ('revive-by-durdans', 'Revive by Durdans', 'FACILITY', 'facility', 'Physiotherapy and rehabilitation', 'Wellness and rehabilitation centre of Durdans Hospital, launched in 2025, offering physiotherapy, orthopaedic, neuro and cardiac rehabilitation, fitness training and nutrition guidance.', 'Western', 'Colombo', 'Colombo', null, 'NEWS_REPORT', 'https://www.ft.lk/healthcare/Durdans-Hospital-launches-Sri-Lanka-s-first-premium-multidisciplinary-wellness-and-rehabilitation-centre/45-778241', 'Daily FT (June 2025): Durdans Hospital launches wellness and rehabilitation centre', 'UNVERIFIED', 'places-facilities', 'places-facilities-rehabilitation-centres', null),
  ('revival-physiotherapy-and-pain-management-centres', 'Revival Physiotherapy and Pain Management Centres', 'FACILITY', 'facility', 'Physiotherapy and sports massage', 'Physiotherapy chain offering physiotherapy, pain management, rehabilitation and sports massage, with centres in Colombo 05, Nawala and Kandy. Part of Medihelp Hospitals since December 2024.', 'Western', 'Colombo', 'Colombo 05', null, 'NEWS_REPORT', 'https://www.ft.lk/healthcare/Medihelp-Hospitals-acquires-Revival/45-770358', 'Daily FT (December 2024): Medihelp Hospitals acquires Revival', 'UNVERIFIED', 'places-facilities', 'places-facilities-rehabilitation-centres', null),
  ('asiri-hospital-galle-physiotherapy-and-rehabilitation', 'Physiotherapy and Rehabilitation, Asiri Hospital Galle', 'FACILITY', 'facility', 'Physiotherapy', 'Physiotherapy and rehabilitation service at Asiri Hospital Galle, including treatment for sports injuries.', 'Southern', 'Galle', 'Galle', null, 'PROVIDER_OWN_PAGE', 'https://asirihealth.com/galle-home/service/279', 'Asiri Health: Galle, Physiotherapy and Rehabilitation page', 'SELF_REPORTED', 'places-facilities', 'places-facilities-rehabilitation-centres', null),
  ('asiri-central-hospital-physiotherapy-and-rehabilitation', 'Physiotherapy and Rehabilitation Center, Asiri Central Hospital', 'FACILITY', 'facility', 'Physiotherapy', 'Physiotherapy and rehabilitation centre at Asiri Central Hospital, Colombo.', 'Western', 'Colombo', 'Colombo', null, 'PROVIDER_OWN_PAGE', 'https://asirihealth.com/central-home/service/52', 'Asiri Health: Central, Physiotherapy and Rehabilitation page', 'SELF_REPORTED', 'places-facilities', 'places-facilities-rehabilitation-centres', null),
  ('sri-lanka-sports-medicine-association', 'Sri Lanka Sports Medicine Association (SLSMA)', 'ORGANIZATION', 'organization', 'Sports medicine', 'Non-profit scientific sports medicine organisation; host of Exercise is Medicine Sri Lanka.', null, null, null, null, 'NEWS_REPORT', 'https://acsm.org/sri-lanka-fact-sheet/', 'American College of Sports Medicine: Exercise is Medicine Sri Lanka fact sheet', 'UNVERIFIED', 'organisations-academies', 'organisations-academies-professional-sports-organisations', null);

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
