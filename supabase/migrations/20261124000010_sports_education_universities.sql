-- =====================================================================
-- Migration 010: sports education at state universities (first batch)
--
-- Twelve university departments, institutes and course providers that offer sports degrees,
-- diplomas or certificates. Each was checked on 24 November 2026 on the
-- university's OWN official website. The description only repeats
-- programme names and facts shown on that page. No staff names, phone
-- numbers or emails are added.
--
-- Status of every new listing: Public, Unclaimed, Not checked
-- (verification), Institutional source.
--
-- The National Institute of Sports Science is sourced from the State
-- Ministry of Sports page about it (its own site could not be opened).
--
-- Safety: only adds rows. Running it twice adds nothing the second time.
-- =====================================================================

begin;

create temporary table new_education (
  slug text, name text, sport text, description text,
  province text, district text, city text, website text,
  source_url text, source_label text, subcategory text
) on commit drop;

insert into new_education values
  ('university-of-sri-jayewardenepura-department-of-sports-science',
   'Department of Sports Science, University of Sri Jayewardenepura',
   'Sports science and management',
   'Part of the Faculty of Applied Sciences. Offers the B.Sc. Honours in Sports Science and Management degree (entry through the G.C.E. A/L and an aptitude test) and the Advanced Diploma in Sports Science and Management (4th intake 2026/2027). Programme details as shown on the department''s website.',
   'Western', 'Colombo', 'Nugegoda', 'https://science.sjp.ac.lk/sports/',
   'https://science.sjp.ac.lk/sports/advanced-diploma-in-sports-science-and-management/',
   'University of Sri Jayewardenepura: Department of Sports Science website',
   'organisations-academies-universities'),
  ('university-of-kelaniya-department-of-sport-science-and-physical-education',
   'Department of Sport Science and Physical Education, University of Kelaniya',
   'Sport and recreation management, physical education',
   'The department''s website lists the Bachelor of Arts Special Degree in Sport and Recreation Management, a Higher Diploma in Physical Education and Sport Management, a Diploma in Physical Education and Sport Management, and a Diploma in Sport Management. Please check the website for current intakes.',
   'Western', 'Gampaha', 'Kelaniya', 'https://ss.kln.ac.lk/depts/sportscience/',
   'https://ss.kln.ac.lk/depts/sportscience/',
   'University of Kelaniya: Department of Sport Science and Physical Education website',
   'organisations-academies-universities'),
  ('university-of-jaffna-sports-science-unit',
   'Sports Science Unit, University of Jaffna',
   'Physical education',
   'Part of the Faculty of Allied Health Sciences. Offers the Bachelor of Science Honours in Physical Education (four academic years; applications for the 2025/2026 academic year were called in 2026) and the Higher Diploma in Physical Education (two academic years).',
   'Northern', 'Jaffna', 'Jaffna', 'https://spsu.jfn.ac.lk/',
   'https://jfn.ac.lk/bachelor-of-science-honours-in-physical-education-degree-programme-academic-year-2025-2026/',
   'University of Jaffna: admissions notice, B.Sc. Honours in Physical Education 2025/2026',
   'organisations-academies-universities'),
  ('university-of-colombo-faculty-of-medicine-sports-and-exercise-science',
   'Faculty of Medicine, University of Colombo (Sports and Exercise Science)',
   'Sports and exercise science',
   'Offers a Postgraduate Diploma in Sports & Exercise Science. Applicants need a relevant bachelor''s degree, or another recognised bachelor''s degree with relevant work experience. See the faculty page for full entry requirements.',
   'Western', 'Colombo', 'Colombo', null,
   'https://med.cmb.ac.lk/?p=3749',
   'University of Colombo Faculty of Medicine: Postgraduate Diploma in Sports & Exercise Science',
   'organisations-academies-universities'),
  ('university-of-colombo-ihra-sports-science-management-certificate',
   'Institute of Human Resource Advancement, University of Colombo (Sports Science Management)',
   'Sports science management',
   'Offers a Certificate Course in Sports Science Management (CSSM). See the institute''s page for current intakes.',
   null, null, null, null,
   'https://www.ihra.cmb.ac.lk/certificate-courses/certificate-course-in-sports-science-management-cssm/',
   'University of Colombo IHRA: Certificate Course in Sports Science Management',
   'organisations-academies-sports-education-institutes'),
  ('sabaragamuwa-university-department-of-sport-sciences-and-physical-education',
   'Department of Sport Sciences and Physical Education, Sabaragamuwa University of Sri Lanka',
   'Sport sciences and management, physical education',
   'Part of the Faculty of Applied Sciences. Offers two full-time honours degrees: Bachelor of Science (Honours) in Sports Sciences and Management, and Bachelor of Science (Honours) in Physical Education.',
   'Sabaragamuwa', 'Ratnapura', 'Belihuloya', 'https://www.sab.ac.lk/app/sport-sciences-and-physical-education',
   'https://www.sab.ac.lk/app/sport-sciences-and-physical-education',
   'Sabaragamuwa University: Department of Sport Sciences and Physical Education page',
   'organisations-academies-universities'),
  ('national-institute-of-sports-science',
   'National Institute of Sports Science (NISS)',
   'Sports science, coaching and sport management education',
   'Government institute for sports education under the Ministry of Sports. Its main programmes include a one-year Diploma in Sports Science, an Advanced Diploma in Coaching for sports coaches, a Certificate course in Sport Management and short courses in sport coaching. Check with the institute for current intakes.',
   'Western', 'Colombo', 'Colombo 07', null,
   'http://www.smrssii.gov.lk/national-institute-of-sports-science/',
   'State Ministry of Sports page: National Institute of Sports Science',
   'organisations-academies-sports-education-institutes'),
  ('sri-lanka-cricket-coach-education-unit',
   'Sri Lanka Cricket Coach Education Unit',
   'Cricket coaching qualifications',
   'Runs Sri Lanka Cricket''s coaching pathway: Introduction to Cricket, and Level 1, Level 2 and Level 3 coaching courses. Level 1 is for coaches working with schools and academies; Level 2 for district-level coaches. Application dates and fees are on Sri Lanka Cricket''s website.',
   null, null, null, 'https://srilankacricket.lk/coaching-pathway/',
   'https://srilankacricket.lk/coaching-pathway/',
   'Sri Lanka Cricket: coaching pathway page',
   'organisations-academies-sports-education-institutes'),
  ('university-of-kelaniya-sports-and-exercise-science-unit',
   'Sports & Exercise Science Unit, Faculty of Science, University of Kelaniya',
   'Sports science',
   'Offers the BSc Honours in Sports Science degree programme and other sports science related undergraduate and postgraduate courses at the Faculty of Science.',
   'Western', 'Gampaha', 'Kelaniya', 'https://science.kln.ac.lk/tunits/sports/',
   'https://science.kln.ac.lk/tunits/sports/',
   'University of Kelaniya: Sports & Exercise Science Unit website',
   'organisations-academies-universities'),
  ('university-of-peradeniya-pgims-msc-exercise-and-sport-sciences',
   'Postgraduate Institute of Medical Sciences, University of Peradeniya (Exercise and Sport Sciences)',
   'Exercise and sport sciences',
   'Offers the Master of Science in Exercise and Sport Sciences (M.Sc. ESS). See the 2026 prospectus on the institute''s website for entry requirements and fees.',
   'Central', 'Kandy', 'Peradeniya', null,
   'https://pgims.pdn.ac.lk/assets/docs/Prospectus-%20Master%20of%20Science%20in%20Exercise%20and%20Sport%20Sciences_2026.pdf',
   'University of Peradeniya PGIMS: M.Sc. in Exercise and Sport Sciences prospectus 2026',
   'organisations-academies-universities'),
  ('university-of-peradeniya-department-of-physiotherapy',
   'Department of Physiotherapy, Faculty of Allied Health Sciences, University of Peradeniya',
   'Physiotherapy and sports injury prevention',
   'Offers the Bachelor of Science in Physiotherapy (including sports physiotherapy), the Master of Science in Physiotherapy, and the Diploma in Movement Science and Injury Prevention in Sports.',
   'Central', 'Kandy', 'Peradeniya', 'https://ahs.pdn.ac.lk/dept_and_unit/Physiotherapy_/index',
   'https://ahs.pdn.ac.lk/dept_and_unit/Physiotherapy_/DCMSIPS',
   'University of Peradeniya: Department of Physiotherapy, Diploma in Movement Science and Injury Prevention in Sports',
   'organisations-academies-universities'),
  ('ocean-university-of-sri-lanka-water-sports-courses',
   'Ocean University of Sri Lanka (Water Sports and Swimming Courses)',
   'Water sports and swimming',
   'Offers a Diploma in Recreational Water Sports Science (NVQ 5, 18 months) and a Swimming certificate course (108 hours), as listed on the university''s course pages.',
   null, null, null, 'https://ocu.ac.lk/courses/recreational-water-sports-science-nvq-5',
   'https://ocu.ac.lk/courses/recreational-water-sports-science-nvq-5',
   'Ocean University of Sri Lanka: Recreational Water Sports Science (NVQ 5) course page',
   'organisations-academies-universities');

insert into public.evidence_sources (source_type, url, label)
select distinct 'ORGANISATION_OWN_DOCUMENT', source_url, source_label from new_education
on conflict (source_type, url) do nothing;

insert into public.directory_listings (
  slug, name, entity_kind, record_type, sport_or_service, description, country,
  province, district, city, official_website, source_checked_at, research_status,
  listing_status, ownership_status, verification_status, evidence_status)
select n.slug, n.name, 'ORGANIZATION', 'organization', n.sport, n.description, 'Sri Lanka',
       n.province, n.district, n.city, n.website, date '2026-11-24', 'RESEARCHED',
       'PUBLIC', 'UNCLAIMED', 'NOT_CHECKED', 'INSTITUTIONAL_SOURCE'
from new_education n
where not exists (select 1 from public.directory_listings l where l.slug = n.slug);

insert into public.evidence_records (listing_id, source_id, claim_type, evidence_status, checked_at, note)
select l.id, s.id, 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', date '2026-11-24',
       'Checked on the university''s own website on 24 November 2026. Programme names as shown there.'
from new_education n
join public.directory_listings l on l.slug = n.slug
join public.evidence_sources s on s.source_type = 'ORGANISATION_OWN_DOCUMENT' and s.url = n.source_url
where not exists (select 1 from public.evidence_records e
                  where e.listing_id = l.id and e.claim_type = 'SOURCE_LISTED_RECORD');

insert into public.listing_category_links (listing_id, category_id, subcategory_id, relationship, classification_origin)
select l.id, 'organisations-academies', n.subcategory, 'DIRECT_LISTING', 'SOURCE_EXPLICIT'
from new_education n join public.directory_listings l on l.slug = n.slug
where not exists (select 1 from public.listing_category_links k
                  where k.listing_id = l.id and k.relationship = 'DIRECT_LISTING');

commit;
