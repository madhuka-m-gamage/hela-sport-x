-- Sports Hub Sri Lanka: initial directory and provider-system schema.
-- Generated from the current TypeScript data; review before applying.
-- Legacy taxonomy links are classifications, not relationship evidence.
-- No providers, accounts, bookings, payments, claims, location links, or
-- listing-to-listing relationships are seeded by this migration.

begin;

create table public.categories (
  id text primary key,
  slug text not null unique,
  name text not null,
  short_description text not null,
  description text not null,
  icon text not null,
  listing_mode text not null check (listing_mode in (
    'DIRECT_ORGANISATIONS', 'DIRECT_FACILITIES',
    'RELATED_SPORT_ORGANISATIONS', 'NO_SUPPORTED_LISTINGS'
  )),
  sort_order smallint not null unique check (sort_order > 0)
);

create table public.subcategories (
  id text primary key,
  slug text not null unique,
  category_id text not null references public.categories(id) on delete restrict,
  name text not null,
  description text,
  sort_order smallint not null check (sort_order > 0),
  unique (id, category_id),
  unique (category_id, name),
  unique (category_id, sort_order)
);

create table public.directory_listings (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  slug text not null unique,
  name text not null,
  alternative_name text,
  name_si text,
  name_ta text,
  legacy_category text not null check (legacy_category in ('Sports organization', 'Sports facility')),
  record_type text not null check (record_type in ('organization', 'club', 'facility', 'professional', 'service')),
  subcategory text,
  sport_or_service text,
  description text,
  country text,
  province text,
  district text,
  city text,
  address text,
  latitude double precision,
  longitude double precision,
  official_website text,
  public_email text,
  public_phone text,
  source_type text not null check (source_type in (
    'DOSD_FEDERATION_DIRECTORY', 'DOSD_SPORTS_COMPLEX_LIST', 'SNSCA_VENUES_PAGE'
  )),
  source_checked_at date,
  evidence_status text not null check (evidence_status in (
    'INSTITUTIONAL_SOURCE', 'SELF_REPORTED',
    'INDEPENDENTLY_CORROBORATED', 'UNVERIFIED'
  )),
  data_confidence text,
  listing_status text not null check (listing_status in ('PUBLIC', 'ARCHIVED', 'REMOVED')),
  ownership_status text not null check (ownership_status in ('UNCLAIMED', 'CLAIMED')),
  verification_status text not null check (verification_status in ('NOT_CHECKED', 'PENDING', 'VERIFIED', 'REJECTED')),
  source_created_at timestamptz,
  source_updated_at timestamptz,
  inserted_at timestamptz not null default now(),
  modified_at timestamptz not null default now(),
  check ((latitude is null) = (longitude is null) and
         (latitude is null or latitude between -90 and 90) and
         (longitude is null or longitude between -180 and 180)),
  unique (id, source_type)
);

comment on column public.directory_listings.legacy_id is 'Preserves static TypeScript IDs such as SH015.';
comment on column public.directory_listings.listing_status is 'Listing/publication status, independent of ownership and verification.';
comment on column public.directory_listings.evidence_status is 'Evidence classification, not a verification decision.';

create table public.directory_listing_admin (
  listing_id uuid primary key references public.directory_listings(id) on delete restrict,
  duplicate_review_status text not null check (duplicate_review_status in ('NOT_REVIEWED', 'POSSIBLE_DUPLICATE')),
  review_notes text
);

create table public.directory_entities (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null unique references public.directory_listings(id) on delete restrict,
  legacy_entity_id text not null unique,
  kind text not null check (kind in (
    'ORGANIZATION', 'CLUB', 'FACILITY', 'PROFESSIONAL', 'EVENT',
    'ACADEMY', 'TRAINING_PROGRAMME', 'HEALTH_PERFORMANCE_SERVICE'
  )),
  research_status text not null check (research_status in ('RESEARCH_CANDIDATE', 'RESEARCHED')),
  inserted_at timestamptz not null default now()
);

create table public.evidence_sources (
  id uuid primary key default gen_random_uuid(),
  legacy_source_id text not null unique,
  url text not null unique,
  source_type text not null check (source_type in (
    'DOSD_FEDERATION_DIRECTORY', 'DOSD_SPORTS_COMPLEX_LIST', 'SNSCA_VENUES_PAGE'
  )),
  label text not null,
  visibility text not null default 'PUBLIC' check (visibility in ('PUBLIC', 'INTERNAL')),
  unique (id, source_type)
);

create table public.evidence_records (
  id uuid primary key default gen_random_uuid(),
  legacy_evidence_key text unique,
  listing_id uuid not null,
  source_id uuid not null,
  source_type text not null,
  claim_type text not null check (claim_type in (
    'SOURCE_LISTED_RECORD', 'TAXONOMY_RELATIONSHIP',
    'SPORT_RELATIONSHIP', 'LOCATION_RELATIONSHIP', 'ENTITY_RELATIONSHIP'
  )),
  evidence_status text not null check (evidence_status in (
    'INSTITUTIONAL_SOURCE', 'SELF_REPORTED',
    'INDEPENDENTLY_CORROBORATED', 'UNVERIFIED'
  )),
  checked_at date,
  created_at timestamptz not null default now(),
  foreign key (listing_id, source_type)
    references public.directory_listings(id, source_type) on delete restrict,
  foreign key (source_id, source_type)
    references public.evidence_sources(id, source_type) on delete restrict,
  unique (listing_id, id),
  unique (listing_id, id, claim_type),
  unique (listing_id, source_id, claim_type)
);
create index evidence_records_source_id_idx on public.evidence_records (source_id);

comment on table public.evidence_records is 'Public research provenance only; private uploads are stored separately.';
comment on column public.evidence_records.claim_type is 'SOURCE_LISTED_RECORD establishes source presence only, not a taxonomy or other relationship.';

-- A surrogate PK plus partial unique indexes safely supports null subcategory links.
create table public.listing_category_links (
  id uuid primary key default gen_random_uuid(),
  legacy_link_key text unique,
  listing_id uuid not null references public.directory_listings(id) on delete restrict,
  category_id text not null references public.categories(id) on delete restrict,
  subcategory_id text,
  relationship text not null check (relationship in ('DIRECT_LISTING', 'RELATED_SPORT')),
  classification_origin text not null check (classification_origin in (
    'LEGACY_IMPORT', 'SOURCE_EXPLICIT', 'EDITORIAL_MAPPING', 'PROVIDER_SUBMITTED'
  )),
  source_support_status text not null check (source_support_status in ('UNASSESSED', 'SUPPORTED', 'NOT_SUPPORTED')),
  independent_verification_status text not null check (independent_verification_status in ('NOT_REVIEWED', 'PENDING', 'VERIFIED', 'REJECTED')),
  archived_at timestamptz,
  inserted_at timestamptz not null default now(),
  foreign key (subcategory_id, category_id)
    references public.subcategories(id, category_id) on delete restrict,
  unique (id, listing_id),
  unique (id, listing_id, subcategory_id),
  unique (id, listing_id, subcategory_id, category_id, relationship)
);
create unique index listing_category_only_unique
  on public.listing_category_links (listing_id, category_id, relationship)
  where subcategory_id is null and archived_at is null;
create unique index listing_subcategory_link_unique
  on public.listing_category_links (listing_id, category_id, subcategory_id, relationship)
  where subcategory_id is not null and archived_at is null;
create index listing_category_links_taxonomy_idx
  on public.listing_category_links (category_id, subcategory_id, listing_id)
  where archived_at is null;

create table public.listing_taxonomy_evidence (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null,
  taxonomy_link_id uuid not null,
  evidence_record_id uuid not null,
  claim_type text not null default 'TAXONOMY_RELATIONSHIP' check (claim_type = 'TAXONOMY_RELATIONSHIP'),
  support_note text not null,
  assessed_at timestamptz not null default now(),
  foreign key (taxonomy_link_id, listing_id)
    references public.listing_category_links(id, listing_id) on delete restrict,
  foreign key (listing_id, evidence_record_id, claim_type)
    references public.evidence_records(listing_id, id, claim_type) on delete restrict,
  unique (taxonomy_link_id, evidence_record_id)
);
create index listing_taxonomy_evidence_record_idx
  on public.listing_taxonomy_evidence (listing_id, evidence_record_id);

create table public.listing_sport_links (
  id uuid primary key default gen_random_uuid(),
  legacy_sport_link_key text unique,
  listing_id uuid not null references public.directory_listings(id) on delete restrict,
  taxonomy_link_id uuid not null,
  sport_subcategory_id text not null,
  category_id text not null default 'sports-activities' check (category_id = 'sports-activities'),
  relationship text not null default 'RELATED_SPORT' check (relationship = 'RELATED_SPORT'),
  archived_at timestamptz,
  inserted_at timestamptz not null default now(),
  foreign key (sport_subcategory_id, category_id)
    references public.subcategories(id, category_id) on delete restrict,
  foreign key (taxonomy_link_id, listing_id, sport_subcategory_id, category_id, relationship)
    references public.listing_category_links(id, listing_id, subcategory_id, category_id, relationship) on delete restrict,
  unique (listing_id, sport_subcategory_id),
  unique (id, listing_id)
);
create index listing_sport_links_subcategory_idx
  on public.listing_sport_links (sport_subcategory_id, listing_id)
  where archived_at is null;
comment on table public.listing_sport_links is 'Sports taxonomy links inherit the provenance and assessment state of their linked category relationship.';

create table public.listing_sport_evidence (
  listing_sport_link_id uuid not null,
  listing_id uuid not null,
  evidence_record_id uuid not null,
  claim_type text not null default 'SPORT_RELATIONSHIP' check (claim_type = 'SPORT_RELATIONSHIP'),
  support_note text not null,
  assessed_at timestamptz not null default now(),
  primary key (listing_sport_link_id, evidence_record_id),
  foreign key (listing_sport_link_id, listing_id)
    references public.listing_sport_links(id, listing_id) on delete restrict,
  foreign key (listing_id, evidence_record_id, claim_type)
    references public.evidence_records(listing_id, id, claim_type) on delete restrict
);
create index listing_sport_evidence_record_idx
  on public.listing_sport_evidence (listing_id, evidence_record_id);

create table public.legacy_sport_link_imports (
  listing_sport_link_id uuid primary key,
  listing_id uuid not null,
  record_presence_evidence_id uuid not null,
  evidence_semantics text not null default 'SOURCE_LISTED_RECORD_ONLY'
    check (evidence_semantics = 'SOURCE_LISTED_RECORD_ONLY'),
  foreign key (listing_sport_link_id, listing_id)
    references public.listing_sport_links(id, listing_id) on delete restrict,
  foreign key (listing_id, record_presence_evidence_id)
    references public.evidence_records(listing_id, id) on delete restrict
);
create index legacy_sport_import_evidence_idx
  on public.legacy_sport_link_imports (listing_id, record_presence_evidence_id);
comment on table public.legacy_sport_link_imports is 'Migration lineage only; source-listed evidence is not sport relationship evidence.';

create table public.locations (
  id text primary key,
  name text not null,
  level text not null check (level in ('COUNTRY', 'PROVINCE', 'DISTRICT', 'CITY')),
  parent_id text references public.locations(id) on delete restrict,
  inserted_at timestamptz not null default now(),
  check ((level = 'COUNTRY' and parent_id is null) or (level <> 'COUNTRY' and parent_id is not null)),
  unique (parent_id, level, name)
);
create unique index locations_single_country on public.locations(level) where level = 'COUNTRY';
create index locations_parent_id_idx on public.locations(parent_id);

create function public.enforce_location_parent_level()
returns trigger language plpgsql
set search_path = pg_catalog, public
as $function$
declare parent_level text;
begin
  if new.level = 'COUNTRY' then
    if new.parent_id is not null then
      raise exception 'Country locations cannot have a parent' using errcode = '23514';
    end if;
    return new;
  end if;
  select level into parent_level from public.locations where id = new.parent_id;
  if parent_level is null then
    raise exception 'A non-country location requires an existing parent' using errcode = '23503';
  end if;
  if (new.level = 'PROVINCE' and parent_level <> 'COUNTRY') or
     (new.level = 'DISTRICT' and parent_level <> 'PROVINCE') or
     (new.level = 'CITY' and parent_level <> 'DISTRICT') then
    raise exception 'Invalid location parent level for %', new.level using errcode = '23514';
  end if;
  return new;
end;
$function$;
create trigger locations_parent_level_guard
  before insert or update of level, parent_id on public.locations
  for each row execute function public.enforce_location_parent_level();

create table public.listing_location_links (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.directory_listings(id) on delete restrict,
  location_id text not null references public.locations(id) on delete restrict,
  relationship text not null check (relationship in ('LOCATED_IN', 'SERVES')),
  classification_origin text not null check (classification_origin in (
    'LEGACY_IMPORT', 'SOURCE_EXPLICIT', 'EDITORIAL_MAPPING', 'PROVIDER_SUBMITTED'
  )),
  source_support_status text not null check (source_support_status in ('UNASSESSED', 'SUPPORTED', 'NOT_SUPPORTED')),
  independent_verification_status text not null check (independent_verification_status in ('NOT_REVIEWED', 'PENDING', 'VERIFIED', 'REJECTED')),
  archived_at timestamptz,
  unique (id, listing_id)
);
create unique index listing_location_link_active_unique
  on public.listing_location_links (listing_id, location_id, relationship)
  where archived_at is null;
create index listing_location_links_location_idx
  on public.listing_location_links (location_id, listing_id)
  where archived_at is null;

create table public.listing_location_evidence (
  listing_location_link_id uuid not null,
  listing_id uuid not null,
  evidence_record_id uuid not null,
  claim_type text not null default 'LOCATION_RELATIONSHIP' check (claim_type = 'LOCATION_RELATIONSHIP'),
  support_note text not null,
  assessed_at timestamptz not null default now(),
  primary key (listing_location_link_id, evidence_record_id),
  foreign key (listing_location_link_id, listing_id)
    references public.listing_location_links(id, listing_id) on delete restrict,
  foreign key (listing_id, evidence_record_id, claim_type)
    references public.evidence_records(listing_id, id, claim_type) on delete restrict
);
create index listing_location_evidence_record_idx
  on public.listing_location_evidence (listing_id, evidence_record_id);

create table public.directory_relationships (
  id uuid primary key default gen_random_uuid(),
  from_listing_id uuid not null references public.directory_listings(id) on delete restrict,
  to_listing_id uuid not null references public.directory_listings(id) on delete restrict,
  relationship text not null check (relationship in (
    'ORGANIZED_BY', 'HELD_AT', 'OPERATED_BY', 'AFFILIATED_WITH', 'OFFERS_PROGRAMME', 'PROVIDED_BY'
  )),
  classification_origin text not null check (classification_origin in (
    'LEGACY_IMPORT', 'SOURCE_EXPLICIT', 'EDITORIAL_MAPPING', 'PROVIDER_SUBMITTED'
  )),
  source_support_status text not null check (source_support_status in ('UNASSESSED', 'SUPPORTED', 'NOT_SUPPORTED')),
  independent_verification_status text not null check (independent_verification_status in ('NOT_REVIEWED', 'PENDING', 'VERIFIED', 'REJECTED')),
  archived_at timestamptz,
  inserted_at timestamptz not null default now(),
  check (from_listing_id <> to_listing_id),
  unique (id, from_listing_id),
  unique (id, from_listing_id, relationship)
);
create unique index directory_relationship_active_unique
  on public.directory_relationships (from_listing_id, to_listing_id, relationship)
  where archived_at is null;
create index directory_relationships_to_listing_idx
  on public.directory_relationships (to_listing_id);

create table public.directory_relationship_evidence (
  relationship_id uuid not null,
  from_listing_id uuid not null,
  evidence_record_id uuid not null,
  relationship text not null,
  claim_type text not null default 'ENTITY_RELATIONSHIP' check (claim_type = 'ENTITY_RELATIONSHIP'),
  support_note text not null,
  assessed_at timestamptz not null default now(),
  primary key (relationship_id, evidence_record_id),
  foreign key (relationship_id, from_listing_id, relationship)
    references public.directory_relationships(id, from_listing_id, relationship) on delete restrict,
  foreign key (from_listing_id, evidence_record_id, claim_type)
    references public.evidence_records(listing_id, id, claim_type) on delete restrict
);
create index directory_relationship_evidence_record_idx
  on public.directory_relationship_evidence (from_listing_id, evidence_record_id);

-- Auth/provider workflow tables are deliberately empty. No client mutation policies are added.
create table public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  account_status text not null default 'ACTIVE'
    check (account_status in ('PENDING_EMAIL_VERIFICATION', 'ACTIVE', 'SUSPENDED', 'CLOSED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.platform_roles (
  user_id uuid not null references public.user_profiles(id) on delete cascade,
  role text not null check (role in ('ADMIN', 'REVIEWER')),
  granted_by uuid references public.user_profiles(id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);
create index platform_roles_granted_by_idx on public.platform_roles (granted_by);

create table public.providers (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('INDIVIDUAL', 'ORGANIZATION')),
  public_name text not null,
  slug text not null unique,
  verification_status text not null default 'NOT_STARTED'
    check (verification_status in ('NOT_STARTED', 'PENDING', 'NEEDS_INFORMATION', 'VERIFIED', 'REJECTED')),
  publication_status text not null default 'DRAFT'
    check (publication_status in ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'HIDDEN')),
  created_by_user_id uuid references public.user_profiles(id) on delete set null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.provider_memberships (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete restrict,
  user_id uuid references public.user_profiles(id) on delete set null,
  role text not null check (role in ('OWNER', 'MANAGER', 'STAFF')),
  access_status text not null check (access_status in ('INVITED', 'ACTIVE', 'REVOKED')),
  invited_by uuid references public.user_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create unique index provider_membership_user_unique
  on public.provider_memberships (provider_id, user_id) where user_id is not null;
create index provider_memberships_user_status_idx
  on public.provider_memberships (user_id, access_status);

create table public.provider_applications (
  id uuid primary key default gen_random_uuid(),
  applicant_user_id uuid references public.user_profiles(id) on delete set null,
  provider_id uuid references public.providers(id) on delete restrict,
  provider_kind text not null check (provider_kind in ('INDIVIDUAL', 'ORGANIZATION')),
  proposed_public_name text not null,
  status text not null default 'DRAFT' check (status in (
    'DRAFT', 'SUBMITTED', 'NEEDS_INFORMATION', 'APPROVED', 'REJECTED', 'WITHDRAWN'
  )),
  reviewer_user_id uuid references public.user_profiles(id) on delete set null,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index provider_applications_provider_idx
  on public.provider_applications (provider_id) where provider_id is not null;
create index provider_applications_reviewer_idx
  on public.provider_applications (reviewer_user_id) where reviewer_user_id is not null;
create index provider_applications_applicant_status_idx
  on public.provider_applications (applicant_user_id, status, created_at);

create table public.claim_requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.directory_listings(id) on delete restrict,
  requester_user_id uuid references public.user_profiles(id) on delete set null,
  provider_id uuid references public.providers(id) on delete restrict,
  status text not null default 'SUBMITTED' check (status in (
    'DRAFT', 'SUBMITTED', 'NEEDS_INFORMATION', 'APPROVED', 'REJECTED', 'WITHDRAWN'
  )),
  reviewer_user_id uuid references public.user_profiles(id) on delete set null,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index claim_requests_one_open_per_listing
  on public.claim_requests (listing_id) where status in ('SUBMITTED', 'NEEDS_INFORMATION');
create index claim_requests_requester_status_idx
  on public.claim_requests (requester_user_id, status, created_at);
create index claim_requests_provider_idx
  on public.claim_requests (provider_id) where provider_id is not null;
create index claim_requests_reviewer_idx
  on public.claim_requests (reviewer_user_id) where reviewer_user_id is not null;

create table public.provider_listing_links (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete restrict,
  listing_id uuid not null references public.directory_listings(id) on delete restrict,
  status text not null check (status in ('ACTIVE', 'REVOKED')),
  approved_by_user_id uuid references public.user_profiles(id) on delete set null,
  approved_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, listing_id)
);
create unique index provider_listing_one_active_owner
  on public.provider_listing_links (listing_id) where status = 'ACTIVE';
create index provider_listing_links_provider_status_idx
  on public.provider_listing_links (provider_id, status);

create table public.ownership_transfer_requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.directory_listings(id) on delete restrict,
  from_provider_id uuid not null references public.providers(id) on delete restrict,
  to_provider_id uuid not null references public.providers(id) on delete restrict,
  requester_user_id uuid references public.user_profiles(id) on delete set null,
  status text not null check (status in (
    'PENDING', 'AWAITING_NEW_PROVIDER', 'APPROVED', 'COMPLETED', 'REJECTED', 'CANCELLED'
  )),
  current_owner_authorized_by uuid references public.user_profiles(id) on delete set null,
  current_owner_authorized_at timestamptz,
  new_provider_accepted_by uuid references public.user_profiles(id) on delete set null,
  new_provider_accepted_at timestamptz,
  admin_approved_by uuid references public.user_profiles(id) on delete set null,
  admin_approved_at timestamptz,
  decision_reason text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  check (from_provider_id <> to_provider_id),
  check (status <> 'COMPLETED' or (
    completed_at is not null and new_provider_accepted_at is not null and
    (current_owner_authorized_at is not null or admin_approved_at is not null)
  ))
);
create unique index ownership_transfer_one_open_per_listing
  on public.ownership_transfer_requests (listing_id)
  where status in ('PENDING', 'AWAITING_NEW_PROVIDER', 'APPROVED');
create index ownership_transfer_from_provider_idx
  on public.ownership_transfer_requests (from_provider_id);
create index ownership_transfer_to_provider_idx
  on public.ownership_transfer_requests (to_provider_id);

create table public.verification_reviews (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid references public.providers(id) on delete restrict,
  listing_id uuid references public.directory_listings(id) on delete restrict,
  status text not null check (status in ('PENDING', 'NEEDS_INFORMATION', 'VERIFIED', 'REJECTED')),
  reviewer_user_id uuid references public.user_profiles(id) on delete set null,
  decision_notes text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check (num_nonnulls(provider_id, listing_id) = 1)
);
create index verification_reviews_provider_idx
  on public.verification_reviews (provider_id, created_at) where provider_id is not null;
create index verification_reviews_listing_idx
  on public.verification_reviews (listing_id, created_at) where listing_id is not null;

create table public.private_provider_documents (
  id uuid primary key default gen_random_uuid(),
  uploader_user_id uuid references public.user_profiles(id) on delete set null,
  claim_request_id uuid references public.claim_requests(id) on delete restrict,
  application_id uuid references public.provider_applications(id) on delete restrict,
  verification_review_id uuid references public.verification_reviews(id) on delete restrict,
  bucket_id text not null default 'provider-private',
  object_path text not null unique,
  mime_type text not null,
  byte_size bigint not null check (byte_size > 0),
  created_at timestamptz not null default now(),
  check (num_nonnulls(claim_request_id, application_id, verification_review_id) = 1)
);
create index private_provider_documents_uploader_idx
  on public.private_provider_documents (uploader_user_id, created_at);
create index private_provider_documents_claim_idx
  on public.private_provider_documents (claim_request_id) where claim_request_id is not null;
create index private_provider_documents_application_idx
  on public.private_provider_documents (application_id) where application_id is not null;
create index private_provider_documents_review_idx
  on public.private_provider_documents (verification_review_id) where verification_review_id is not null;

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.user_profiles(id) on delete set null,
  action text not null,
  listing_id uuid references public.directory_listings(id) on delete restrict,
  provider_id uuid references public.providers(id) on delete restrict,
  claim_request_id uuid references public.claim_requests(id) on delete restrict,
  application_id uuid references public.provider_applications(id) on delete restrict,
  ownership_transfer_id uuid references public.ownership_transfer_requests(id) on delete restrict,
  verification_review_id uuid references public.verification_reviews(id) on delete restrict,
  metadata jsonb not null default '{}'::jsonb,
  request_id text,
  created_at timestamptz not null default now(),
  check (num_nonnulls(listing_id, provider_id, claim_request_id, application_id,
                      ownership_transfer_id, verification_review_id) >= 1)
);
create index audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index audit_logs_actor_created_idx on public.audit_logs (actor_user_id, created_at desc);
create index audit_logs_listing_idx on public.audit_logs (listing_id, created_at desc) where listing_id is not null;
create index audit_logs_provider_idx on public.audit_logs (provider_id, created_at desc) where provider_id is not null;
create index audit_logs_claim_idx on public.audit_logs (claim_request_id, created_at desc) where claim_request_id is not null;
create index audit_logs_application_idx on public.audit_logs (application_id, created_at desc) where application_id is not null;
create index audit_logs_transfer_idx on public.audit_logs (ownership_transfer_id, created_at desc) where ownership_transfer_id is not null;
create index audit_logs_verification_idx on public.audit_logs (verification_review_id, created_at desc) where verification_review_id is not null;

create function public.reject_audit_log_mutation()
returns trigger language plpgsql
set search_path = pg_catalog, public
as $function$
begin
  raise exception 'Audit log rows are append-only' using errcode = '42501';
end;
$function$;
create trigger audit_logs_append_only
  before update or delete on public.audit_logs
  for each row execute function public.reject_audit_log_mutation();

-- RLS is enabled on every application table. Sensitive tables have no client policies/grants.
alter table public.categories enable row level security;
alter table public.subcategories enable row level security;
alter table public.directory_listings enable row level security;
alter table public.directory_listing_admin enable row level security;
alter table public.directory_entities enable row level security;
alter table public.evidence_sources enable row level security;
alter table public.evidence_records enable row level security;
alter table public.listing_category_links enable row level security;
alter table public.listing_taxonomy_evidence enable row level security;
alter table public.listing_sport_links enable row level security;
alter table public.listing_sport_evidence enable row level security;
alter table public.legacy_sport_link_imports enable row level security;
alter table public.locations enable row level security;
alter table public.listing_location_links enable row level security;
alter table public.listing_location_evidence enable row level security;
alter table public.directory_relationships enable row level security;
alter table public.directory_relationship_evidence enable row level security;
alter table public.user_profiles enable row level security;
alter table public.platform_roles enable row level security;
alter table public.providers enable row level security;
alter table public.provider_memberships enable row level security;
alter table public.provider_applications enable row level security;
alter table public.claim_requests enable row level security;
alter table public.provider_listing_links enable row level security;
alter table public.ownership_transfer_requests enable row level security;
alter table public.verification_reviews enable row level security;
alter table public.private_provider_documents enable row level security;
alter table public.audit_logs enable row level security;

revoke all on table
  public.categories, public.subcategories, public.directory_listings,
  public.directory_listing_admin, public.directory_entities, public.evidence_sources,
  public.evidence_records, public.listing_category_links, public.listing_taxonomy_evidence,
  public.listing_sport_links, public.listing_sport_evidence, public.legacy_sport_link_imports,
  public.locations, public.listing_location_links, public.listing_location_evidence,
  public.directory_relationships, public.directory_relationship_evidence, public.user_profiles,
  public.platform_roles, public.providers, public.provider_memberships, public.provider_applications,
  public.claim_requests, public.provider_listing_links, public.ownership_transfer_requests,
  public.verification_reviews, public.private_provider_documents, public.audit_logs
from anon, authenticated;

grant usage on schema public to anon, authenticated;
grant select on public.categories, public.subcategories, public.locations to anon, authenticated;
grant select (
  id, legacy_id, slug, name, alternative_name, name_si, name_ta, legacy_category,
  record_type, subcategory, sport_or_service, description, country, province, district,
  city, address, latitude, longitude, official_website, public_email, public_phone,
  source_type, source_checked_at, evidence_status, listing_status, ownership_status,
  verification_status
) on public.directory_listings to anon, authenticated;
grant select (id, listing_id, legacy_entity_id, kind, research_status)
  on public.directory_entities to anon, authenticated;
grant select (id, url, source_type, label, visibility)
  on public.evidence_sources to anon, authenticated;
grant select (id, listing_id, source_id, source_type, claim_type, evidence_status, checked_at)
  on public.evidence_records to anon, authenticated;
grant select (id, listing_id, category_id, subcategory_id, relationship,
              classification_origin, source_support_status, independent_verification_status, archived_at)
  on public.listing_category_links to anon, authenticated;
grant select (id, listing_id, taxonomy_link_id, sport_subcategory_id, category_id, relationship, archived_at)
  on public.listing_sport_links to anon, authenticated;
grant select (id, listing_id, location_id, relationship, classification_origin,
              source_support_status, independent_verification_status, archived_at)
  on public.listing_location_links to anon, authenticated;
grant select (id, from_listing_id, to_listing_id, relationship, classification_origin,
              source_support_status, independent_verification_status, archived_at)
  on public.directory_relationships to anon, authenticated;
grant select (id, kind, public_name, slug, verification_status, publication_status)
  on public.providers to anon, authenticated;

create policy categories_public_read on public.categories
  for select to anon, authenticated using (true);
create policy subcategories_public_read on public.subcategories
  for select to anon, authenticated using (true);
create policy locations_public_read on public.locations
  for select to anon, authenticated using (true);
create policy directory_listings_public_read on public.directory_listings
  for select to anon, authenticated using (listing_status = 'PUBLIC');
create policy directory_entities_public_read on public.directory_entities
  for select to anon, authenticated using (
    exists (select 1 from public.directory_listings l
            where l.id = directory_entities.listing_id and l.listing_status = 'PUBLIC')
  );
create policy evidence_sources_public_read on public.evidence_sources
  for select to anon, authenticated using (visibility = 'PUBLIC');
create policy evidence_records_public_read on public.evidence_records
  for select to anon, authenticated using (
    claim_type in ('SOURCE_LISTED_RECORD', 'TAXONOMY_RELATIONSHIP',
                   'SPORT_RELATIONSHIP', 'LOCATION_RELATIONSHIP', 'ENTITY_RELATIONSHIP')
    and exists (select 1 from public.directory_listings l
                where l.id = evidence_records.listing_id and l.listing_status = 'PUBLIC')
    and exists (select 1 from public.evidence_sources s
                where s.id = evidence_records.source_id and s.visibility = 'PUBLIC')
  );
create policy listing_category_links_public_read on public.listing_category_links
  for select to anon, authenticated using (
    archived_at is null and exists (
      select 1 from public.directory_listings l
      where l.id = listing_category_links.listing_id and l.listing_status = 'PUBLIC'
    )
  );
create policy listing_sport_links_public_read on public.listing_sport_links
  for select to anon, authenticated using (
    archived_at is null and exists (
      select 1 from public.directory_listings l
      where l.id = listing_sport_links.listing_id and l.listing_status = 'PUBLIC'
    )
  );
create policy listing_location_links_public_read on public.listing_location_links
  for select to anon, authenticated using (
    archived_at is null and source_support_status = 'SUPPORTED' and exists (
      select 1 from public.directory_listings l
      where l.id = listing_location_links.listing_id and l.listing_status = 'PUBLIC'
    )
  );
create policy directory_relationships_public_read on public.directory_relationships
  for select to anon, authenticated using (
    archived_at is null and source_support_status = 'SUPPORTED' and
    exists (select 1 from public.directory_listings l
            where l.id = directory_relationships.from_listing_id and l.listing_status = 'PUBLIC') and
    exists (select 1 from public.directory_listings l
            where l.id = directory_relationships.to_listing_id and l.listing_status = 'PUBLIC')
  );
create policy providers_public_read on public.providers
  for select to anon, authenticated using (publication_status = 'PUBLISHED');

-- No client grants or policies for private accounts, roles, memberships, claims,
-- applications, admin notes, review evidence, private documents, or audit logs.

-- Private bucket: explicit restrictive policies prevent browser access even if a
-- broader permissive storage policy is added later. Trusted server access is future work.
insert into storage.buckets (id, name, "public")
values ('provider-private', 'provider-private', false)
on conflict (id) do nothing;
do $bucket_check$
begin
  if (select b."public" from storage.buckets b where b.id = 'provider-private') is distinct from false then
    raise exception 'provider-private storage bucket must remain private';
  end if;
end;
$bucket_check$;
create policy provider_private_block_select
  on storage.objects as restrictive for select to anon, authenticated
  using (bucket_id <> 'provider-private');
create policy provider_private_block_insert
  on storage.objects as restrictive for insert to anon, authenticated
  with check (bucket_id <> 'provider-private');
create policy provider_private_block_update
  on storage.objects as restrictive for update to anon, authenticated
  using (bucket_id <> 'provider-private') with check (bucket_id <> 'provider-private');
create policy provider_private_block_delete
  on storage.objects as restrictive for delete to anon, authenticated
  using (bucket_id <> 'provider-private');

insert into public.categories (id, slug, name, short_description, description, icon, listing_mode, sort_order) values
  ('people-professionals', 'people-professionals', 'People and Professionals', 'Athletes, coaches, officials, practitioners and other sports professionals.', 'Discover people and professional roles across sport, fitness and wellness as source-supported profiles become available.', '👤', 'NO_SUPPORTED_LISTINGS', 1),
  ('sports-activities', 'sports-activities', 'Sports and Activities', 'Sports, disciplines, fitness, movement and recreational activities.', 'Explore sports and activities. Current connections are limited to sports named in source-linked organisation records; these do not confirm classes, providers or participation opportunities.', '🏅', 'RELATED_SPORT_ORGANISATIONS', 2),
  ('places-facilities', 'places-facilities', 'Places and Facilities', 'Sports venues, grounds, courts, pools and other places to be active.', 'Browse facilities present in the existing source-linked directory. A listed venue is not proof of public access, bookable inventory or current availability.', '🏟️', 'DIRECT_FACILITIES', 3),
  ('organisations-academies', 'organisations-academies', 'Organisations and Academies', 'Sports organisations, clubs, associations, academies and institutions.', 'Browse organisations already listed from institutional sources. A source listing does not establish recognition, current activity, a partnership or an academy service.', '🏛️', 'DIRECT_ORGANISATIONS', 4),
  ('health-performance', 'health-performance', 'Health and Performance Services', 'Sports medicine, rehabilitation, performance and wellbeing services.', 'This category is ready for source-supported health, rehabilitation and performance-service listings. No such records are currently in the directory.', '🩺', 'NO_SUPPORTED_LISTINGS', 5),
  ('events-opportunities', 'events-opportunities', 'Events and Opportunities', 'Competitions, programmes, camps, workshops and participation opportunities.', 'This category is ready for supported events and opportunities. No event records are currently in the directory.', '📅', 'NO_SUPPORTED_LISTINGS', 6),
  ('business-commerce', 'business-commerce', 'Businesses and Commerce', 'Sports retailers, equipment, sponsors and other sports businesses.', 'This category is ready for source-supported sports businesses and commerce listings. No business records are currently in the directory.', '🛍️', 'NO_SUPPORTED_LISTINGS', 7),
  ('media-technology-community', 'media-technology-community', 'Media, Technology and Community', 'Sports media, technology, digital platforms and community groups.', 'This category is ready for source-supported media, technology and community listings. No such records are currently in the directory.', '📡', 'NO_SUPPORTED_LISTINGS', 8);

insert into public.subcategories (id, slug, category_id, name, description, sort_order) values
  ('people-professionals-athletes', 'people-professionals-athletes', 'people-professionals', 'Athletes', NULL, 1),
  ('people-professionals-sports-coaches', 'people-professionals-sports-coaches', 'people-professionals', 'Sports coaches', NULL, 2),
  ('people-professionals-personal-trainers', 'people-professionals-personal-trainers', 'people-professionals', 'Personal trainers', NULL, 3),
  ('people-professionals-fitness-instructors', 'people-professionals-fitness-instructors', 'people-professionals', 'Fitness instructors', NULL, 4),
  ('people-professionals-strength-and-conditioning-coaches', 'people-professionals-strength-and-conditioning-coaches', 'people-professionals', 'Strength and conditioning coaches', NULL, 5),
  ('people-professionals-sports-doctors', 'people-professionals-sports-doctors', 'people-professionals', 'Sports doctors', NULL, 6),
  ('people-professionals-sports-medicine-specialists', 'people-professionals-sports-medicine-specialists', 'people-professionals', 'Sports medicine specialists', NULL, 7),
  ('people-professionals-physiotherapists', 'people-professionals-physiotherapists', 'people-professionals', 'Physiotherapists', NULL, 8),
  ('people-professionals-sports-massage-therapists', 'people-professionals-sports-massage-therapists', 'people-professionals', 'Sports massage therapists', NULL, 9),
  ('people-professionals-sports-nutritionists-and-dietitians', 'people-professionals-sports-nutritionists-and-dietitians', 'people-professionals', 'Sports nutritionists and dietitians', NULL, 10),
  ('people-professionals-sports-psychologists', 'people-professionals-sports-psychologists', 'people-professionals', 'Sports psychologists', NULL, 11),
  ('people-professionals-sports-scientists', 'people-professionals-sports-scientists', 'people-professionals', 'Sports scientists', NULL, 12),
  ('people-professionals-biomechanics-specialists', 'people-professionals-biomechanics-specialists', 'people-professionals', 'Biomechanics specialists', NULL, 13),
  ('people-professionals-performance-analysts', 'people-professionals-performance-analysts', 'people-professionals', 'Performance analysts', NULL, 14),
  ('people-professionals-referees-and-officials', 'people-professionals-referees-and-officials', 'people-professionals', 'Referees and officials', NULL, 15),
  ('people-professionals-sports-administrators', 'people-professionals-sports-administrators', 'people-professionals', 'Sports administrators', NULL, 16),
  ('people-professionals-sports-agents-and-athlete-managers', 'people-professionals-sports-agents-and-athlete-managers', 'people-professionals', 'Sports agents and athlete managers', NULL, 17),
  ('people-professionals-scouts-and-talent-identification-professionals', 'people-professionals-scouts-and-talent-identification-professionals', 'people-professionals', 'Scouts and talent identification professionals', NULL, 18),
  ('people-professionals-physical-education-teachers', 'people-professionals-physical-education-teachers', 'people-professionals', 'Physical education teachers', NULL, 19),
  ('people-professionals-sports-photographers-and-media-professionals', 'people-professionals-sports-photographers-and-media-professionals', 'people-professionals', 'Sports photographers and media professionals', NULL, 20),
  ('sports-activities-cricket', 'sports-activities-cricket', 'sports-activities', 'Cricket', NULL, 1),
  ('sports-activities-football', 'sports-activities-football', 'sports-activities', 'Football', NULL, 2),
  ('sports-activities-rugby', 'sports-activities-rugby', 'sports-activities', 'Rugby', NULL, 3),
  ('sports-activities-netball', 'sports-activities-netball', 'sports-activities', 'Netball', NULL, 4),
  ('sports-activities-volleyball', 'sports-activities-volleyball', 'sports-activities', 'Volleyball', NULL, 5),
  ('sports-activities-basketball', 'sports-activities-basketball', 'sports-activities', 'Basketball', NULL, 6),
  ('sports-activities-hockey', 'sports-activities-hockey', 'sports-activities', 'Hockey', NULL, 7),
  ('sports-activities-athletics', 'sports-activities-athletics', 'sports-activities', 'Athletics', NULL, 8),
  ('sports-activities-swimming-and-aquatic-sports', 'sports-activities-swimming-and-aquatic-sports', 'sports-activities', 'Swimming and aquatic sports', NULL, 9),
  ('sports-activities-badminton', 'sports-activities-badminton', 'sports-activities', 'Badminton', NULL, 10),
  ('sports-activities-tennis', 'sports-activities-tennis', 'sports-activities', 'Tennis', NULL, 11),
  ('sports-activities-table-tennis', 'sports-activities-table-tennis', 'sports-activities', 'Table tennis', NULL, 12),
  ('sports-activities-martial-arts-and-combat-sports', 'sports-activities-martial-arts-and-combat-sports', 'sports-activities', 'Martial arts and combat sports', NULL, 13),
  ('sports-activities-cycling', 'sports-activities-cycling', 'sports-activities', 'Cycling', NULL, 14),
  ('sports-activities-motorsports', 'sports-activities-motorsports', 'sports-activities', 'Motorsports', NULL, 15),
  ('sports-activities-gymnastics', 'sports-activities-gymnastics', 'sports-activities', 'Gymnastics', NULL, 16),
  ('sports-activities-weightlifting-and-powerlifting', 'sports-activities-weightlifting-and-powerlifting', 'sports-activities', 'Weightlifting and powerlifting', NULL, 17),
  ('sports-activities-bodybuilding', 'sports-activities-bodybuilding', 'sports-activities', 'Bodybuilding', NULL, 18),
  ('sports-activities-golf', 'sports-activities-golf', 'sports-activities', 'Golf', NULL, 19),
  ('sports-activities-rowing-and-canoeing', 'sports-activities-rowing-and-canoeing', 'sports-activities', 'Rowing and canoeing', NULL, 20),
  ('sports-activities-chess', 'sports-activities-chess', 'sports-activities', 'Chess', NULL, 21),
  ('sports-activities-esports', 'sports-activities-esports', 'sports-activities', 'Esports', NULL, 22),
  ('sports-activities-yoga-and-pilates', 'sports-activities-yoga-and-pilates', 'sports-activities', 'Yoga and Pilates', NULL, 23),
  ('sports-activities-recreational-and-traditional-sports', 'sports-activities-recreational-and-traditional-sports', 'sports-activities', 'Recreational and traditional sports', NULL, 24),
  ('sports-activities-para-sports-and-adaptive-sports', 'sports-activities-para-sports-and-adaptive-sports', 'sports-activities', 'Para sports and adaptive sports', NULL, 25),
  ('places-facilities-sports-grounds', 'places-facilities-sports-grounds', 'places-facilities', 'Sports grounds', NULL, 1),
  ('places-facilities-cricket-grounds', 'places-facilities-cricket-grounds', 'places-facilities', 'Cricket grounds', NULL, 2),
  ('places-facilities-football-grounds', 'places-facilities-football-grounds', 'places-facilities', 'Football grounds', NULL, 3),
  ('places-facilities-rugby-grounds', 'places-facilities-rugby-grounds', 'places-facilities', 'Rugby grounds', NULL, 4),
  ('places-facilities-athletics-tracks', 'places-facilities-athletics-tracks', 'places-facilities', 'Athletics tracks', NULL, 5),
  ('places-facilities-stadiums', 'places-facilities-stadiums', 'places-facilities', 'Stadiums', NULL, 6),
  ('places-facilities-indoor-sports-complexes', 'places-facilities-indoor-sports-complexes', 'places-facilities', 'Indoor sports complexes', NULL, 7),
  ('places-facilities-gyms', 'places-facilities-gyms', 'places-facilities', 'Gyms', NULL, 8),
  ('places-facilities-fitness-centres', 'places-facilities-fitness-centres', 'places-facilities', 'Fitness centres', NULL, 9),
  ('places-facilities-swimming-pools', 'places-facilities-swimming-pools', 'places-facilities', 'Swimming pools', NULL, 10),
  ('places-facilities-tennis-courts', 'places-facilities-tennis-courts', 'places-facilities', 'Tennis courts', NULL, 11),
  ('places-facilities-badminton-courts', 'places-facilities-badminton-courts', 'places-facilities', 'Badminton courts', NULL, 12),
  ('places-facilities-basketball-courts', 'places-facilities-basketball-courts', 'places-facilities', 'Basketball courts', NULL, 13),
  ('places-facilities-volleyball-courts', 'places-facilities-volleyball-courts', 'places-facilities', 'Volleyball courts', NULL, 14),
  ('places-facilities-sports-medicine-clinics', 'places-facilities-sports-medicine-clinics', 'places-facilities', 'Sports medicine clinics', NULL, 15),
  ('places-facilities-rehabilitation-centres', 'places-facilities-rehabilitation-centres', 'places-facilities', 'Rehabilitation centres', NULL, 16),
  ('places-facilities-strength-and-conditioning-centres', 'places-facilities-strength-and-conditioning-centres', 'places-facilities', 'Strength and conditioning centres', NULL, 17),
  ('places-facilities-sports-science-laboratories', 'places-facilities-sports-science-laboratories', 'places-facilities', 'Sports science laboratories', NULL, 18),
  ('places-facilities-recreation-and-community-facilities', 'places-facilities-recreation-and-community-facilities', 'places-facilities', 'Recreation and community facilities', NULL, 19),
  ('organisations-academies-national-sports-federations', 'organisations-academies-national-sports-federations', 'organisations-academies', 'National sports federations', NULL, 1),
  ('organisations-academies-provincial-and-district-sports-associations', 'organisations-academies-provincial-and-district-sports-associations', 'organisations-academies', 'Provincial and district sports associations', NULL, 2),
  ('organisations-academies-sports-clubs', 'organisations-academies-sports-clubs', 'organisations-academies', 'Sports clubs', NULL, 3),
  ('organisations-academies-cricket-clubs', 'organisations-academies-cricket-clubs', 'organisations-academies', 'Cricket clubs', NULL, 4),
  ('organisations-academies-football-clubs', 'organisations-academies-football-clubs', 'organisations-academies', 'Football clubs', NULL, 5),
  ('organisations-academies-rugby-clubs', 'organisations-academies-rugby-clubs', 'organisations-academies', 'Rugby clubs', NULL, 6),
  ('organisations-academies-sports-academies', 'organisations-academies-sports-academies', 'organisations-academies', 'Sports academies', NULL, 7),
  ('organisations-academies-youth-development-academies', 'organisations-academies-youth-development-academies', 'organisations-academies', 'Youth development academies', NULL, 8),
  ('organisations-academies-swimming-schools', 'organisations-academies-swimming-schools', 'organisations-academies', 'Swimming schools', NULL, 9),
  ('organisations-academies-martial-arts-academies', 'organisations-academies-martial-arts-academies', 'organisations-academies', 'Martial arts academies', NULL, 10),
  ('organisations-academies-schools', 'organisations-academies-schools', 'organisations-academies', 'Schools', NULL, 11),
  ('organisations-academies-universities', 'organisations-academies-universities', 'organisations-academies', 'Universities', NULL, 12),
  ('organisations-academies-sports-education-institutes', 'organisations-academies-sports-education-institutes', 'organisations-academies', 'Sports education institutes', NULL, 13),
  ('organisations-academies-professional-sports-organisations', 'organisations-academies-professional-sports-organisations', 'organisations-academies', 'Professional sports organisations', NULL, 14),
  ('organisations-academies-community-sports-organisations', 'organisations-academies-community-sports-organisations', 'organisations-academies', 'Community sports organisations', NULL, 15),
  ('health-performance-sports-medicine', 'health-performance-sports-medicine', 'health-performance', 'Sports medicine', NULL, 1),
  ('health-performance-sports-injury-assessment', 'health-performance-sports-injury-assessment', 'health-performance', 'Sports injury assessment', NULL, 2),
  ('health-performance-physiotherapy', 'health-performance-physiotherapy', 'health-performance', 'Physiotherapy', NULL, 3),
  ('health-performance-rehabilitation', 'health-performance-rehabilitation', 'health-performance', 'Rehabilitation', NULL, 4),
  ('health-performance-injury-prevention', 'health-performance-injury-prevention', 'health-performance', 'Injury prevention', NULL, 5),
  ('health-performance-sports-nutrition', 'health-performance-sports-nutrition', 'health-performance', 'Sports nutrition', NULL, 6),
  ('health-performance-sports-psychology', 'health-performance-sports-psychology', 'health-performance', 'Sports psychology', NULL, 7),
  ('health-performance-sports-massage', 'health-performance-sports-massage', 'health-performance', 'Sports massage', NULL, 8),
  ('health-performance-fitness-assessment', 'health-performance-fitness-assessment', 'health-performance', 'Fitness assessment', NULL, 9),
  ('health-performance-exercise-prescription', 'health-performance-exercise-prescription', 'health-performance', 'Exercise prescription', NULL, 10),
  ('health-performance-strength-and-conditioning', 'health-performance-strength-and-conditioning', 'health-performance', 'Strength and conditioning', NULL, 11),
  ('health-performance-performance-testing', 'health-performance-performance-testing', 'health-performance', 'Performance testing', NULL, 12),
  ('health-performance-vo2max-testing', 'health-performance-vo2max-testing', 'health-performance', 'VO2max testing', NULL, 13),
  ('health-performance-biomechanical-assessment', 'health-performance-biomechanical-assessment', 'health-performance', 'Biomechanical assessment', NULL, 14),
  ('health-performance-movement-analysis', 'health-performance-movement-analysis', 'health-performance', 'Movement analysis', NULL, 15),
  ('health-performance-recovery-and-wellness-services', 'health-performance-recovery-and-wellness-services', 'health-performance', 'Recovery and wellness services', NULL, 16),
  ('events-opportunities-tournaments', 'events-opportunities-tournaments', 'events-opportunities', 'Tournaments', NULL, 1),
  ('events-opportunities-leagues', 'events-opportunities-leagues', 'events-opportunities', 'Leagues', NULL, 2),
  ('events-opportunities-competitions', 'events-opportunities-competitions', 'events-opportunities', 'Competitions', NULL, 3),
  ('events-opportunities-matches', 'events-opportunities-matches', 'events-opportunities', 'Matches', NULL, 4),
  ('events-opportunities-marathons', 'events-opportunities-marathons', 'events-opportunities', 'Marathons', NULL, 5),
  ('events-opportunities-sports-camps', 'events-opportunities-sports-camps', 'events-opportunities', 'Sports camps', NULL, 6),
  ('events-opportunities-coaching-workshops', 'events-opportunities-coaching-workshops', 'events-opportunities', 'Coaching workshops', NULL, 7),
  ('events-opportunities-training-courses', 'events-opportunities-training-courses', 'events-opportunities', 'Training courses', NULL, 8),
  ('events-opportunities-coaching-qualifications', 'events-opportunities-coaching-qualifications', 'events-opportunities', 'Coaching qualifications', NULL, 9),
  ('events-opportunities-talent-identification-trials', 'events-opportunities-talent-identification-trials', 'events-opportunities', 'Talent identification trials', NULL, 10),
  ('events-opportunities-scholarships', 'events-opportunities-scholarships', 'events-opportunities', 'Scholarships', NULL, 11),
  ('events-opportunities-sports-jobs', 'events-opportunities-sports-jobs', 'events-opportunities', 'Sports jobs', NULL, 12),
  ('events-opportunities-volunteering-opportunities', 'events-opportunities-volunteering-opportunities', 'events-opportunities', 'Volunteering opportunities', NULL, 13),
  ('events-opportunities-conferences-and-seminars', 'events-opportunities-conferences-and-seminars', 'events-opportunities', 'Conferences and seminars', NULL, 14),
  ('business-commerce-sports-equipment-shops', 'business-commerce-sports-equipment-shops', 'business-commerce', 'Sports equipment shops', NULL, 1),
  ('business-commerce-sports-equipment-suppliers', 'business-commerce-sports-equipment-suppliers', 'business-commerce', 'Sports equipment suppliers', NULL, 2),
  ('business-commerce-sportswear-retailers', 'business-commerce-sportswear-retailers', 'business-commerce', 'Sportswear retailers', NULL, 3),
  ('business-commerce-sports-brands', 'business-commerce-sports-brands', 'business-commerce', 'Sports brands', NULL, 4),
  ('business-commerce-sports-nutrition-businesses', 'business-commerce-sports-nutrition-businesses', 'business-commerce', 'Sports nutrition businesses', NULL, 5),
  ('business-commerce-sports-technology-providers', 'business-commerce-sports-technology-providers', 'business-commerce', 'Sports technology providers', NULL, 6),
  ('business-commerce-event-management-companies', 'business-commerce-event-management-companies', 'business-commerce', 'Event management companies', NULL, 7),
  ('business-commerce-sports-marketing-agencies', 'business-commerce-sports-marketing-agencies', 'business-commerce', 'Sports marketing agencies', NULL, 8),
  ('business-commerce-sports-sponsorship-services', 'business-commerce-sports-sponsorship-services', 'business-commerce', 'Sports sponsorship services', NULL, 9),
  ('business-commerce-sports-agents', 'business-commerce-sports-agents', 'business-commerce', 'Sports agents', NULL, 10),
  ('business-commerce-sports-tourism-providers', 'business-commerce-sports-tourism-providers', 'business-commerce', 'Sports tourism providers', NULL, 11),
  ('business-commerce-corporate-wellness-providers', 'business-commerce-corporate-wellness-providers', 'business-commerce', 'Corporate wellness providers', NULL, 12),
  ('media-technology-community-sports-news-and-media', 'media-technology-community-sports-news-and-media', 'media-technology-community', 'Sports news and media', NULL, 1),
  ('media-technology-community-sports-photographers', 'media-technology-community-sports-photographers', 'media-technology-community', 'Sports photographers', NULL, 2),
  ('media-technology-community-sports-videographers', 'media-technology-community-sports-videographers', 'media-technology-community', 'Sports videographers', NULL, 3),
  ('media-technology-community-sports-broadcasting', 'media-technology-community-sports-broadcasting', 'media-technology-community', 'Sports broadcasting', NULL, 4),
  ('media-technology-community-sports-analytics-services', 'media-technology-community-sports-analytics-services', 'media-technology-community', 'Sports analytics services', NULL, 5),
  ('media-technology-community-video-analysis-providers', 'media-technology-community-video-analysis-providers', 'media-technology-community', 'Video analysis providers', NULL, 6),
  ('media-technology-community-performance-technology', 'media-technology-community-performance-technology', 'media-technology-community', 'Performance technology', NULL, 7),
  ('media-technology-community-wearable-technology', 'media-technology-community-wearable-technology', 'media-technology-community', 'Wearable technology', NULL, 8),
  ('media-technology-community-sports-research-resources', 'media-technology-community-sports-research-resources', 'media-technology-community', 'Sports research resources', NULL, 9),
  ('media-technology-community-community-sports-programmes', 'media-technology-community-community-sports-programmes', 'media-technology-community', 'Community sports programmes', NULL, 10),
  ('media-technology-community-inclusive-sports-programmes', 'media-technology-community-inclusive-sports-programmes', 'media-technology-community', 'Inclusive sports programmes', NULL, 11),
  ('media-technology-community-para-sport-organisations', 'media-technology-community-para-sport-organisations', 'media-technology-community', 'Para-sport organisations', NULL, 12),
  ('media-technology-community-safe-sport-and-athlete-welfare-resources', 'media-technology-community-safe-sport-and-athlete-welfare-resources', 'media-technology-community', 'Safe sport and athlete welfare resources', NULL, 13);

insert into public.directory_listings (id, legacy_id, slug, name, alternative_name, name_si, name_ta, legacy_category, record_type, subcategory, sport_or_service, description, country, province, district, city, address, latitude, longitude, official_website, public_email, public_phone, source_type, source_checked_at, evidence_status, data_confidence, listing_status, ownership_status, verification_status, source_created_at, source_updated_at) values
  (gen_random_uuid(), 'SH001', 'sri-lanka-archery-association-sh001', 'Sri Lanka Archery Association', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Archery', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH002', 'sri-lanka-athletics-sh002', 'Sri Lanka Athletics', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Athletics', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH003', 'sri-lanka-automobile-sports-sh003', 'Sri Lanka Automobile Sports', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Motor sports', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH004', 'sri-lanka-badminton-sh004', 'Sri Lanka Badminton', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Badminton', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH005', 'sri-lanka-national-ball-badminton-federation-sh005', 'Sri Lanka National Ball Badminton Federation', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Ball badminton', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH006', 'sri-lanka-basketball-federation-sh006', 'Sri Lanka Basketball Federation', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Basketball', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH007', 'billiards-and-snooker-association-of-sri-lanka-sh007', 'Billiards & Snooker Association of Sri Lanka', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Billiards and snooker', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH008', 'boxing-association-of-sri-lanka-sh008', 'Boxing Association of Sri Lanka', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Boxing', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH009', 'national-association-of-canoeing-and-kayaking-in-sri-lanka-sh009', 'National Association of Canoeing & Kayaking in Sri Lanka', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Canoeing and kayaking', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH010', 'carrom-federation-of-sri-lanka-sh010', 'Carrom Federation of Sri Lanka', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Carrom', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH011', 'sri-lanka-cesto-ball-federation-sh011', 'Sri Lanka Cesto Ball Federation', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Cesto ball', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH012', 'chess-federation-of-sri-lanka-sh012', 'Chess Federation of Sri Lanka', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Chess', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH013', 'national-association-for-climbing-and-mountaineering-in-sri-lanka-sh013', 'National Association for Climbing & Mountaineering in Sri Lanka', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Climbing and mountaineering', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH014', 'cycling-federation-of-sri-lanka-sh014', 'Cycling Federation of Sri Lanka', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Cycling', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH015', 'sri-lanka-cricket-sh015', 'Sri Lanka Cricket', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Cricket', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH016', 'sri-lanka-equestrian-association-sh016', 'Sri Lanka Equestrian Association', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Equestrian', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH017', 'sri-lanka-esports-association-sh017', 'Sri Lanka Esports Association', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Esports', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH018', 'french-savate-kickboxing-national-federation-sri-lanka-sh018', 'French Savate Kickboxing National Federation Sri Lanka', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Savate kickboxing', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH019', 'national-association-of-fencing-in-sri-lanka-sh019', 'National Association of Fencing in Sri Lanka', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Fencing', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH020', 'sri-lanka-golf-union-sh020', 'Sri Lanka Golf Union', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Golf', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH021', 'national-gymnastics-association-of-sri-lanka-sh021', 'National Gymnastics Association of Sri Lanka', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Gymnastics', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH022', 'handball-federation-of-sri-lanka-sh022', 'Handball Federation of Sri Lanka', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Handball', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH023', 'sri-lanka-hockey-federation-sh023', 'Sri Lanka Hockey Federation', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Hockey', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH024', 'sri-lanka-jeet-kune-do-federation-sh024', 'Sri Lanka Jeet Kune-Do Federation', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Jeet Kune-Do', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH025', 'sri-lanka-judo-association-sh025', 'Sri Lanka Judo Association', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Judo', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH026', 'sri-lanka-kabaddi-federation-sh026', 'Sri Lanka Kabaddi Federation', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Kabaddi', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH027', 'sri-lanka-kho-kho-federation-sh027', 'Sri Lanka Kho-Kho Federation', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Kho-Kho', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH028', 'association-of-korfball-sri-lanka-sh028', 'Association of Korfball Sri Lanka', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Korfball', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH029', 'kudo-federation-sri-lanka-sh029', 'Kudo Federation – Sri Lanka', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Kudo', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH030', 'lawn-bowls-federation-of-sri-lanka-sh030', 'Lawn Bowls Federation of Sri Lanka', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Lawn bowls', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH031', 'sri-lanka-life-saving-sh031', 'Sri Lanka Life Saving', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Lifesaving sport', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH032', 'modern-pentathlon-federation-of-sri-lanka-sh032', 'Modern Pentathlon Federation of Sri Lanka', NULL, NULL, NULL, 'Sports organization', 'organization', NULL, 'Modern pentathlon', NULL, 'Sri Lanka', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'DOSD_FEDERATION_DIRECTORY', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH033', 'north-western-provincial-sports-complex-bingiriya-sh033', 'North Western Provincial Sports Complex – Bingiriya', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'Kurunegala Road, Bingiriya', NULL, NULL, NULL, NULL, NULL, 'DOSD_SPORTS_COMPLEX_LIST', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH034', 'sabaragamuwa-province-sports-complex-ratnapura-sh034', 'Sabaragamuwa Province Sports Complex – Ratnapura', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'New Town, Ratnapura', NULL, NULL, NULL, NULL, NULL, 'DOSD_SPORTS_COMPLEX_LIST', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH035', 'northern-province-sports-complex-kilinochchi-sh035', 'Northern Province Sports Complex – Kilinochchi', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'A-09 Road, Kilinochchi', NULL, NULL, NULL, NULL, NULL, 'DOSD_SPORTS_COMPLEX_LIST', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH036', 'gampaha-district-sports-complex-wathupitiwala-sh036', 'Gampaha District Sports Complex – Wathupitiwala', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'Wathupitiwala, Nittambuwa', NULL, NULL, NULL, NULL, NULL, 'DOSD_SPORTS_COMPLEX_LIST', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH037', 'matara-district-sports-complex-kotawila-sh037', 'Matara District Sports Complex – Kotawila', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'Kotawila, Matara', NULL, NULL, NULL, NULL, NULL, 'DOSD_SPORTS_COMPLEX_LIST', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH038', 'kalutara-district-sports-complex-bandaragama-sh038', 'Kalutara District Sports Complex – Bandaragama', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'Bandaragama', NULL, NULL, NULL, NULL, NULL, 'DOSD_SPORTS_COMPLEX_LIST', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH039', 'galle-district-sports-complex-sh039', 'Galle District Sports Complex', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'Dadalla, Galle', NULL, NULL, NULL, NULL, NULL, 'DOSD_SPORTS_COMPLEX_LIST', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH040', 'polonnaruwa-district-sports-complex-gallella-sh040', 'Polonnaruwa District Sports Complex – Gallella', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'Kaduruwela, Polonnaruwa', NULL, NULL, NULL, NULL, NULL, 'DOSD_SPORTS_COMPLEX_LIST', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH041', 'vavuniya-district-sports-complex-sh041', 'Vavuniya District Sports Complex', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'Weppankulam, Omanthai', NULL, NULL, NULL, NULL, NULL, 'DOSD_SPORTS_COMPLEX_LIST', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH042', 'hambantota-d-a-rajapaksa-stadium-beliatta-sh042', 'Hambantota D.A. Rajapaksa Stadium – Beliatta', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'Beliatta, Hambantota', NULL, NULL, NULL, NULL, NULL, 'DOSD_SPORTS_COMPLEX_LIST', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH043', 'torrington-stadium-sh043', 'Torrington Stadium', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'No. 33, Independence Avenue, Colombo 07', NULL, NULL, NULL, NULL, NULL, 'DOSD_SPORTS_COMPLEX_LIST', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH044', 'uva-province-indoor-stadium-bandarawela-sh044', 'Uva Province Indoor Stadium – Bandarawela', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'Kinigama, Bandarawela', NULL, NULL, NULL, NULL, NULL, 'DOSD_SPORTS_COMPLEX_LIST', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH045', 'mannar-district-sports-complex-swimming-pool-sh045', 'Mannar District Sports Complex – Swimming Pool', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'Naravilakulam, Nanattan', NULL, NULL, NULL, NULL, NULL, 'DOSD_SPORTS_COMPLEX_LIST', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH046', 'sugathadasa-indoor-stadium-sh046', 'Sugathadasa Indoor Stadium', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'Colombo 13', NULL, NULL, NULL, NULL, NULL, 'SNSCA_VENUES_PAGE', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH047', 'sugathadasa-outdoor-stadium-sh047', 'Sugathadasa Outdoor Stadium', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'Colombo 13', NULL, NULL, NULL, NULL, NULL, 'SNSCA_VENUES_PAGE', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH048', 'bogambara-stadium-sh048', 'Bogambara Stadium', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'Kandy', NULL, NULL, NULL, NULL, NULL, 'SNSCA_VENUES_PAGE', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH049', 'beliatta-stadium-sh049', 'Beliatta Stadium', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'Beliatta', NULL, NULL, NULL, NULL, NULL, 'SNSCA_VENUES_PAGE', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL),
  (gen_random_uuid(), 'SH050', 'nuwara-eliya-horse-race-court-sh050', 'Nuwara Eliya Horse Race Court', NULL, NULL, NULL, 'Sports facility', 'facility', NULL, NULL, NULL, 'Sri Lanka', NULL, NULL, NULL, 'Nuwara Eliya', NULL, NULL, NULL, NULL, NULL, 'SNSCA_VENUES_PAGE', '2026-11-17', 'INSTITUTIONAL_SOURCE', NULL, 'PUBLIC', 'UNCLAIMED', 'PENDING', NULL, NULL);

insert into public.directory_listing_admin (listing_id, duplicate_review_status, review_notes) values
  ((select id from public.directory_listings where legacy_id = 'SH001'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH002'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH003'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH004'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH005'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH006'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH007'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH008'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH009'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH010'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH011'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH012'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH013'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH014'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH015'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH016'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH017'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH018'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH019'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH020'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH021'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH022'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH023'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH024'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH025'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH026'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH027'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH028'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH029'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH030'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH031'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH032'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH033'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH034'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH035'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH036'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH037'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH038'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH039'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH040'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH041'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH042'), 'POSSIBLE_DUPLICATE', 'Check possible duplicate with SH049; do not merge without review.'),
  ((select id from public.directory_listings where legacy_id = 'SH043'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH044'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH045'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH046'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH047'), 'NOT_REVIEWED', NULL),
  ((select id from public.directory_listings where legacy_id = 'SH048'), 'NOT_REVIEWED', 'Confirm exact address.'),
  ((select id from public.directory_listings where legacy_id = 'SH049'), 'POSSIBLE_DUPLICATE', 'Check possible duplicate with SH042; do not merge without review.'),
  ((select id from public.directory_listings where legacy_id = 'SH050'), 'NOT_REVIEWED', 'Confirm exact address.');

insert into public.directory_entities (id, listing_id, legacy_entity_id, kind, research_status) values
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH001'), 'SH001', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH002'), 'SH002', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH003'), 'SH003', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH004'), 'SH004', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH005'), 'SH005', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH006'), 'SH006', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH007'), 'SH007', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH008'), 'SH008', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH009'), 'SH009', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH010'), 'SH010', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH011'), 'SH011', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH012'), 'SH012', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH013'), 'SH013', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH014'), 'SH014', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH015'), 'SH015', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH016'), 'SH016', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH017'), 'SH017', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH018'), 'SH018', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH019'), 'SH019', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH020'), 'SH020', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH021'), 'SH021', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH022'), 'SH022', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH023'), 'SH023', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH024'), 'SH024', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH025'), 'SH025', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH026'), 'SH026', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH027'), 'SH027', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH028'), 'SH028', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH029'), 'SH029', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH030'), 'SH030', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH031'), 'SH031', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH032'), 'SH032', 'ORGANIZATION', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH033'), 'SH033', 'FACILITY', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH034'), 'SH034', 'FACILITY', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH035'), 'SH035', 'FACILITY', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH036'), 'SH036', 'FACILITY', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH037'), 'SH037', 'FACILITY', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH038'), 'SH038', 'FACILITY', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH039'), 'SH039', 'FACILITY', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH040'), 'SH040', 'FACILITY', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH041'), 'SH041', 'FACILITY', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH042'), 'SH042', 'FACILITY', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH043'), 'SH043', 'FACILITY', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH044'), 'SH044', 'FACILITY', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH045'), 'SH045', 'FACILITY', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH046'), 'SH046', 'FACILITY', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH047'), 'SH047', 'FACILITY', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH048'), 'SH048', 'FACILITY', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH049'), 'SH049', 'FACILITY', 'RESEARCH_CANDIDATE'),
  (gen_random_uuid(), (select id from public.directory_listings where legacy_id = 'SH050'), 'SH050', 'FACILITY', 'RESEARCH_CANDIDATE');

insert into public.evidence_sources (id, legacy_source_id, url, source_type, label, visibility) values
  (gen_random_uuid(), 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', 'https://mms.dosd.gov.lk/federations-2/', 'DOSD_FEDERATION_DIRECTORY', 'Listed by DSD · federation directory', 'PUBLIC'),
  (gen_random_uuid(), 'DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/', 'https://mms.dosd.gov.lk/about-us/sports-complex/', 'DOSD_SPORTS_COMPLEX_LIST', 'Listed by DSD · sports-complex list', 'PUBLIC'),
  (gen_random_uuid(), 'SNSCA_VENUES_PAGE:https://snsca.gov.lk/sports-venues-2/', 'https://snsca.gov.lk/sports-venues-2/', 'SNSCA_VENUES_PAGE', 'Institutional source · SNSCA venues', 'PUBLIC');

insert into public.evidence_records (id, legacy_evidence_key, listing_id, source_id, source_type, claim_type, evidence_status, checked_at) values
  (gen_random_uuid(), 'SH001:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH001'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH002:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH002'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH003:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH003'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH004:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH004'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH005:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH005'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH006:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH006'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH007:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH007'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH008:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH008'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH009:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH009'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH010:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH010'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH011:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH011'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH012:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH012'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH013:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH013'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH014:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH014'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH015:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH015'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH016:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH016'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH017:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH017'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH018:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH018'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH019:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH019'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH020:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH020'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH021:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH021'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH022:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH022'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH023:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH023'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH024:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH024'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH025:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH025'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH026:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH026'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH027:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH027'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH028:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH028'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH029:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH029'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH030:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH030'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH031:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH031'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH032:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/', (select id from public.directory_listings where legacy_id = 'SH032'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'DOSD_FEDERATION_DIRECTORY', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH033:DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/', (select id from public.directory_listings where legacy_id = 'SH033'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/'), 'DOSD_SPORTS_COMPLEX_LIST', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH034:DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/', (select id from public.directory_listings where legacy_id = 'SH034'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/'), 'DOSD_SPORTS_COMPLEX_LIST', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH035:DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/', (select id from public.directory_listings where legacy_id = 'SH035'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/'), 'DOSD_SPORTS_COMPLEX_LIST', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH036:DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/', (select id from public.directory_listings where legacy_id = 'SH036'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/'), 'DOSD_SPORTS_COMPLEX_LIST', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH037:DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/', (select id from public.directory_listings where legacy_id = 'SH037'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/'), 'DOSD_SPORTS_COMPLEX_LIST', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH038:DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/', (select id from public.directory_listings where legacy_id = 'SH038'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/'), 'DOSD_SPORTS_COMPLEX_LIST', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH039:DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/', (select id from public.directory_listings where legacy_id = 'SH039'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/'), 'DOSD_SPORTS_COMPLEX_LIST', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH040:DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/', (select id from public.directory_listings where legacy_id = 'SH040'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/'), 'DOSD_SPORTS_COMPLEX_LIST', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH041:DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/', (select id from public.directory_listings where legacy_id = 'SH041'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/'), 'DOSD_SPORTS_COMPLEX_LIST', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH042:DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/', (select id from public.directory_listings where legacy_id = 'SH042'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/'), 'DOSD_SPORTS_COMPLEX_LIST', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH043:DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/', (select id from public.directory_listings where legacy_id = 'SH043'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/'), 'DOSD_SPORTS_COMPLEX_LIST', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH044:DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/', (select id from public.directory_listings where legacy_id = 'SH044'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/'), 'DOSD_SPORTS_COMPLEX_LIST', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH045:DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/', (select id from public.directory_listings where legacy_id = 'SH045'), (select id from public.evidence_sources where legacy_source_id = 'DOSD_SPORTS_COMPLEX_LIST:https://mms.dosd.gov.lk/about-us/sports-complex/'), 'DOSD_SPORTS_COMPLEX_LIST', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH046:SNSCA_VENUES_PAGE:https://snsca.gov.lk/sports-venues-2/', (select id from public.directory_listings where legacy_id = 'SH046'), (select id from public.evidence_sources where legacy_source_id = 'SNSCA_VENUES_PAGE:https://snsca.gov.lk/sports-venues-2/'), 'SNSCA_VENUES_PAGE', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH047:SNSCA_VENUES_PAGE:https://snsca.gov.lk/sports-venues-2/', (select id from public.directory_listings where legacy_id = 'SH047'), (select id from public.evidence_sources where legacy_source_id = 'SNSCA_VENUES_PAGE:https://snsca.gov.lk/sports-venues-2/'), 'SNSCA_VENUES_PAGE', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH048:SNSCA_VENUES_PAGE:https://snsca.gov.lk/sports-venues-2/', (select id from public.directory_listings where legacy_id = 'SH048'), (select id from public.evidence_sources where legacy_source_id = 'SNSCA_VENUES_PAGE:https://snsca.gov.lk/sports-venues-2/'), 'SNSCA_VENUES_PAGE', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH049:SNSCA_VENUES_PAGE:https://snsca.gov.lk/sports-venues-2/', (select id from public.directory_listings where legacy_id = 'SH049'), (select id from public.evidence_sources where legacy_source_id = 'SNSCA_VENUES_PAGE:https://snsca.gov.lk/sports-venues-2/'), 'SNSCA_VENUES_PAGE', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17'),
  (gen_random_uuid(), 'SH050:SNSCA_VENUES_PAGE:https://snsca.gov.lk/sports-venues-2/', (select id from public.directory_listings where legacy_id = 'SH050'), (select id from public.evidence_sources where legacy_source_id = 'SNSCA_VENUES_PAGE:https://snsca.gov.lk/sports-venues-2/'), 'SNSCA_VENUES_PAGE', 'SOURCE_LISTED_RECORD', 'INSTITUTIONAL_SOURCE', '2026-11-17');

insert into public.listing_category_links (id, legacy_link_key, listing_id, category_id, subcategory_id, relationship, classification_origin, source_support_status, independent_verification_status) values
  (gen_random_uuid(), 'SH001|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH001'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH001|sports-activities|RELATED_SPORT|', (select id from public.directory_listings where legacy_id = 'SH001'), 'sports-activities', NULL, 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH002|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH002'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH002|sports-activities|RELATED_SPORT|sports-activities-athletics', (select id from public.directory_listings where legacy_id = 'SH002'), 'sports-activities', 'sports-activities-athletics', 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH003|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH003'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH003|sports-activities|RELATED_SPORT|sports-activities-motorsports', (select id from public.directory_listings where legacy_id = 'SH003'), 'sports-activities', 'sports-activities-motorsports', 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH004|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH004'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH004|sports-activities|RELATED_SPORT|sports-activities-badminton', (select id from public.directory_listings where legacy_id = 'SH004'), 'sports-activities', 'sports-activities-badminton', 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH005|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH005'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH005|sports-activities|RELATED_SPORT|', (select id from public.directory_listings where legacy_id = 'SH005'), 'sports-activities', NULL, 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH006|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH006'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH006|sports-activities|RELATED_SPORT|sports-activities-basketball', (select id from public.directory_listings where legacy_id = 'SH006'), 'sports-activities', 'sports-activities-basketball', 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH007|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH007'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH007|sports-activities|RELATED_SPORT|', (select id from public.directory_listings where legacy_id = 'SH007'), 'sports-activities', NULL, 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH008|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH008'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH008|sports-activities|RELATED_SPORT|sports-activities-martial-arts-and-combat-sports', (select id from public.directory_listings where legacy_id = 'SH008'), 'sports-activities', 'sports-activities-martial-arts-and-combat-sports', 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH009|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH009'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH009|sports-activities|RELATED_SPORT|sports-activities-rowing-and-canoeing', (select id from public.directory_listings where legacy_id = 'SH009'), 'sports-activities', 'sports-activities-rowing-and-canoeing', 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH010|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH010'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH010|sports-activities|RELATED_SPORT|', (select id from public.directory_listings where legacy_id = 'SH010'), 'sports-activities', NULL, 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH011|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH011'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH011|sports-activities|RELATED_SPORT|', (select id from public.directory_listings where legacy_id = 'SH011'), 'sports-activities', NULL, 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH012|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH012'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH012|sports-activities|RELATED_SPORT|sports-activities-chess', (select id from public.directory_listings where legacy_id = 'SH012'), 'sports-activities', 'sports-activities-chess', 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH013|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH013'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH013|sports-activities|RELATED_SPORT|', (select id from public.directory_listings where legacy_id = 'SH013'), 'sports-activities', NULL, 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH014|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH014'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH014|sports-activities|RELATED_SPORT|sports-activities-cycling', (select id from public.directory_listings where legacy_id = 'SH014'), 'sports-activities', 'sports-activities-cycling', 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH015|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH015'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH015|sports-activities|RELATED_SPORT|sports-activities-cricket', (select id from public.directory_listings where legacy_id = 'SH015'), 'sports-activities', 'sports-activities-cricket', 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH016|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH016'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH016|sports-activities|RELATED_SPORT|', (select id from public.directory_listings where legacy_id = 'SH016'), 'sports-activities', NULL, 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH017|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH017'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH017|sports-activities|RELATED_SPORT|sports-activities-esports', (select id from public.directory_listings where legacy_id = 'SH017'), 'sports-activities', 'sports-activities-esports', 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH018|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH018'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH018|sports-activities|RELATED_SPORT|sports-activities-martial-arts-and-combat-sports', (select id from public.directory_listings where legacy_id = 'SH018'), 'sports-activities', 'sports-activities-martial-arts-and-combat-sports', 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH019|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH019'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH019|sports-activities|RELATED_SPORT|', (select id from public.directory_listings where legacy_id = 'SH019'), 'sports-activities', NULL, 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH020|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH020'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH020|sports-activities|RELATED_SPORT|sports-activities-golf', (select id from public.directory_listings where legacy_id = 'SH020'), 'sports-activities', 'sports-activities-golf', 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH021|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH021'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH021|sports-activities|RELATED_SPORT|sports-activities-gymnastics', (select id from public.directory_listings where legacy_id = 'SH021'), 'sports-activities', 'sports-activities-gymnastics', 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH022|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH022'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH022|sports-activities|RELATED_SPORT|', (select id from public.directory_listings where legacy_id = 'SH022'), 'sports-activities', NULL, 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH023|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH023'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH023|sports-activities|RELATED_SPORT|sports-activities-hockey', (select id from public.directory_listings where legacy_id = 'SH023'), 'sports-activities', 'sports-activities-hockey', 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH024|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH024'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH024|sports-activities|RELATED_SPORT|sports-activities-martial-arts-and-combat-sports', (select id from public.directory_listings where legacy_id = 'SH024'), 'sports-activities', 'sports-activities-martial-arts-and-combat-sports', 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH025|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH025'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH025|sports-activities|RELATED_SPORT|sports-activities-martial-arts-and-combat-sports', (select id from public.directory_listings where legacy_id = 'SH025'), 'sports-activities', 'sports-activities-martial-arts-and-combat-sports', 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH026|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH026'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH026|sports-activities|RELATED_SPORT|', (select id from public.directory_listings where legacy_id = 'SH026'), 'sports-activities', NULL, 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH027|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH027'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH027|sports-activities|RELATED_SPORT|', (select id from public.directory_listings where legacy_id = 'SH027'), 'sports-activities', NULL, 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH028|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH028'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH028|sports-activities|RELATED_SPORT|', (select id from public.directory_listings where legacy_id = 'SH028'), 'sports-activities', NULL, 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH029|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH029'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH029|sports-activities|RELATED_SPORT|sports-activities-martial-arts-and-combat-sports', (select id from public.directory_listings where legacy_id = 'SH029'), 'sports-activities', 'sports-activities-martial-arts-and-combat-sports', 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH030|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH030'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH030|sports-activities|RELATED_SPORT|', (select id from public.directory_listings where legacy_id = 'SH030'), 'sports-activities', NULL, 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH031|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH031'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH031|sports-activities|RELATED_SPORT|', (select id from public.directory_listings where legacy_id = 'SH031'), 'sports-activities', NULL, 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH032|organisations-academies|DIRECT_LISTING|organisations-academies-national-sports-federations', (select id from public.directory_listings where legacy_id = 'SH032'), 'organisations-academies', 'organisations-academies-national-sports-federations', 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH032|sports-activities|RELATED_SPORT|', (select id from public.directory_listings where legacy_id = 'SH032'), 'sports-activities', NULL, 'RELATED_SPORT', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH033|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH033'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH034|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH034'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH035|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH035'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH036|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH036'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH037|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH037'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH038|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH038'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH039|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH039'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH040|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH040'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH041|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH041'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH042|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH042'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH043|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH043'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH044|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH044'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH045|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH045'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH046|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH046'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH047|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH047'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH048|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH048'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH049|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH049'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED'),
  (gen_random_uuid(), 'SH050|places-facilities|DIRECT_LISTING|', (select id from public.directory_listings where legacy_id = 'SH050'), 'places-facilities', NULL, 'DIRECT_LISTING', 'LEGACY_IMPORT', 'UNASSESSED', 'NOT_REVIEWED');

insert into public.listing_sport_links (id, legacy_sport_link_key, listing_id, taxonomy_link_id, sport_subcategory_id, category_id, relationship) values
  (gen_random_uuid(), 'SH002|sports-activities-athletics', (select id from public.directory_listings where legacy_id = 'SH002'), (select id from public.listing_category_links where legacy_link_key = 'SH002|sports-activities|RELATED_SPORT|sports-activities-athletics'), 'sports-activities-athletics', 'sports-activities', 'RELATED_SPORT'),
  (gen_random_uuid(), 'SH003|sports-activities-motorsports', (select id from public.directory_listings where legacy_id = 'SH003'), (select id from public.listing_category_links where legacy_link_key = 'SH003|sports-activities|RELATED_SPORT|sports-activities-motorsports'), 'sports-activities-motorsports', 'sports-activities', 'RELATED_SPORT'),
  (gen_random_uuid(), 'SH004|sports-activities-badminton', (select id from public.directory_listings where legacy_id = 'SH004'), (select id from public.listing_category_links where legacy_link_key = 'SH004|sports-activities|RELATED_SPORT|sports-activities-badminton'), 'sports-activities-badminton', 'sports-activities', 'RELATED_SPORT'),
  (gen_random_uuid(), 'SH006|sports-activities-basketball', (select id from public.directory_listings where legacy_id = 'SH006'), (select id from public.listing_category_links where legacy_link_key = 'SH006|sports-activities|RELATED_SPORT|sports-activities-basketball'), 'sports-activities-basketball', 'sports-activities', 'RELATED_SPORT'),
  (gen_random_uuid(), 'SH008|sports-activities-martial-arts-and-combat-sports', (select id from public.directory_listings where legacy_id = 'SH008'), (select id from public.listing_category_links where legacy_link_key = 'SH008|sports-activities|RELATED_SPORT|sports-activities-martial-arts-and-combat-sports'), 'sports-activities-martial-arts-and-combat-sports', 'sports-activities', 'RELATED_SPORT'),
  (gen_random_uuid(), 'SH009|sports-activities-rowing-and-canoeing', (select id from public.directory_listings where legacy_id = 'SH009'), (select id from public.listing_category_links where legacy_link_key = 'SH009|sports-activities|RELATED_SPORT|sports-activities-rowing-and-canoeing'), 'sports-activities-rowing-and-canoeing', 'sports-activities', 'RELATED_SPORT'),
  (gen_random_uuid(), 'SH012|sports-activities-chess', (select id from public.directory_listings where legacy_id = 'SH012'), (select id from public.listing_category_links where legacy_link_key = 'SH012|sports-activities|RELATED_SPORT|sports-activities-chess'), 'sports-activities-chess', 'sports-activities', 'RELATED_SPORT'),
  (gen_random_uuid(), 'SH014|sports-activities-cycling', (select id from public.directory_listings where legacy_id = 'SH014'), (select id from public.listing_category_links where legacy_link_key = 'SH014|sports-activities|RELATED_SPORT|sports-activities-cycling'), 'sports-activities-cycling', 'sports-activities', 'RELATED_SPORT'),
  (gen_random_uuid(), 'SH015|sports-activities-cricket', (select id from public.directory_listings where legacy_id = 'SH015'), (select id from public.listing_category_links where legacy_link_key = 'SH015|sports-activities|RELATED_SPORT|sports-activities-cricket'), 'sports-activities-cricket', 'sports-activities', 'RELATED_SPORT'),
  (gen_random_uuid(), 'SH017|sports-activities-esports', (select id from public.directory_listings where legacy_id = 'SH017'), (select id from public.listing_category_links where legacy_link_key = 'SH017|sports-activities|RELATED_SPORT|sports-activities-esports'), 'sports-activities-esports', 'sports-activities', 'RELATED_SPORT'),
  (gen_random_uuid(), 'SH018|sports-activities-martial-arts-and-combat-sports', (select id from public.directory_listings where legacy_id = 'SH018'), (select id from public.listing_category_links where legacy_link_key = 'SH018|sports-activities|RELATED_SPORT|sports-activities-martial-arts-and-combat-sports'), 'sports-activities-martial-arts-and-combat-sports', 'sports-activities', 'RELATED_SPORT'),
  (gen_random_uuid(), 'SH020|sports-activities-golf', (select id from public.directory_listings where legacy_id = 'SH020'), (select id from public.listing_category_links where legacy_link_key = 'SH020|sports-activities|RELATED_SPORT|sports-activities-golf'), 'sports-activities-golf', 'sports-activities', 'RELATED_SPORT'),
  (gen_random_uuid(), 'SH021|sports-activities-gymnastics', (select id from public.directory_listings where legacy_id = 'SH021'), (select id from public.listing_category_links where legacy_link_key = 'SH021|sports-activities|RELATED_SPORT|sports-activities-gymnastics'), 'sports-activities-gymnastics', 'sports-activities', 'RELATED_SPORT'),
  (gen_random_uuid(), 'SH023|sports-activities-hockey', (select id from public.directory_listings where legacy_id = 'SH023'), (select id from public.listing_category_links where legacy_link_key = 'SH023|sports-activities|RELATED_SPORT|sports-activities-hockey'), 'sports-activities-hockey', 'sports-activities', 'RELATED_SPORT'),
  (gen_random_uuid(), 'SH024|sports-activities-martial-arts-and-combat-sports', (select id from public.directory_listings where legacy_id = 'SH024'), (select id from public.listing_category_links where legacy_link_key = 'SH024|sports-activities|RELATED_SPORT|sports-activities-martial-arts-and-combat-sports'), 'sports-activities-martial-arts-and-combat-sports', 'sports-activities', 'RELATED_SPORT'),
  (gen_random_uuid(), 'SH025|sports-activities-martial-arts-and-combat-sports', (select id from public.directory_listings where legacy_id = 'SH025'), (select id from public.listing_category_links where legacy_link_key = 'SH025|sports-activities|RELATED_SPORT|sports-activities-martial-arts-and-combat-sports'), 'sports-activities-martial-arts-and-combat-sports', 'sports-activities', 'RELATED_SPORT'),
  (gen_random_uuid(), 'SH029|sports-activities-martial-arts-and-combat-sports', (select id from public.directory_listings where legacy_id = 'SH029'), (select id from public.listing_category_links where legacy_link_key = 'SH029|sports-activities|RELATED_SPORT|sports-activities-martial-arts-and-combat-sports'), 'sports-activities-martial-arts-and-combat-sports', 'sports-activities', 'RELATED_SPORT');

insert into public.legacy_sport_link_imports (listing_sport_link_id, listing_id, record_presence_evidence_id, evidence_semantics) values
  ((select id from public.listing_sport_links where legacy_sport_link_key = 'SH002|sports-activities-athletics'), (select id from public.directory_listings where legacy_id = 'SH002'), (select id from public.evidence_records where legacy_evidence_key = 'SH002:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'SOURCE_LISTED_RECORD_ONLY'),
  ((select id from public.listing_sport_links where legacy_sport_link_key = 'SH003|sports-activities-motorsports'), (select id from public.directory_listings where legacy_id = 'SH003'), (select id from public.evidence_records where legacy_evidence_key = 'SH003:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'SOURCE_LISTED_RECORD_ONLY'),
  ((select id from public.listing_sport_links where legacy_sport_link_key = 'SH004|sports-activities-badminton'), (select id from public.directory_listings where legacy_id = 'SH004'), (select id from public.evidence_records where legacy_evidence_key = 'SH004:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'SOURCE_LISTED_RECORD_ONLY'),
  ((select id from public.listing_sport_links where legacy_sport_link_key = 'SH006|sports-activities-basketball'), (select id from public.directory_listings where legacy_id = 'SH006'), (select id from public.evidence_records where legacy_evidence_key = 'SH006:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'SOURCE_LISTED_RECORD_ONLY'),
  ((select id from public.listing_sport_links where legacy_sport_link_key = 'SH008|sports-activities-martial-arts-and-combat-sports'), (select id from public.directory_listings where legacy_id = 'SH008'), (select id from public.evidence_records where legacy_evidence_key = 'SH008:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'SOURCE_LISTED_RECORD_ONLY'),
  ((select id from public.listing_sport_links where legacy_sport_link_key = 'SH009|sports-activities-rowing-and-canoeing'), (select id from public.directory_listings where legacy_id = 'SH009'), (select id from public.evidence_records where legacy_evidence_key = 'SH009:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'SOURCE_LISTED_RECORD_ONLY'),
  ((select id from public.listing_sport_links where legacy_sport_link_key = 'SH012|sports-activities-chess'), (select id from public.directory_listings where legacy_id = 'SH012'), (select id from public.evidence_records where legacy_evidence_key = 'SH012:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'SOURCE_LISTED_RECORD_ONLY'),
  ((select id from public.listing_sport_links where legacy_sport_link_key = 'SH014|sports-activities-cycling'), (select id from public.directory_listings where legacy_id = 'SH014'), (select id from public.evidence_records where legacy_evidence_key = 'SH014:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'SOURCE_LISTED_RECORD_ONLY'),
  ((select id from public.listing_sport_links where legacy_sport_link_key = 'SH015|sports-activities-cricket'), (select id from public.directory_listings where legacy_id = 'SH015'), (select id from public.evidence_records where legacy_evidence_key = 'SH015:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'SOURCE_LISTED_RECORD_ONLY'),
  ((select id from public.listing_sport_links where legacy_sport_link_key = 'SH017|sports-activities-esports'), (select id from public.directory_listings where legacy_id = 'SH017'), (select id from public.evidence_records where legacy_evidence_key = 'SH017:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'SOURCE_LISTED_RECORD_ONLY'),
  ((select id from public.listing_sport_links where legacy_sport_link_key = 'SH018|sports-activities-martial-arts-and-combat-sports'), (select id from public.directory_listings where legacy_id = 'SH018'), (select id from public.evidence_records where legacy_evidence_key = 'SH018:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'SOURCE_LISTED_RECORD_ONLY'),
  ((select id from public.listing_sport_links where legacy_sport_link_key = 'SH020|sports-activities-golf'), (select id from public.directory_listings where legacy_id = 'SH020'), (select id from public.evidence_records where legacy_evidence_key = 'SH020:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'SOURCE_LISTED_RECORD_ONLY'),
  ((select id from public.listing_sport_links where legacy_sport_link_key = 'SH021|sports-activities-gymnastics'), (select id from public.directory_listings where legacy_id = 'SH021'), (select id from public.evidence_records where legacy_evidence_key = 'SH021:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'SOURCE_LISTED_RECORD_ONLY'),
  ((select id from public.listing_sport_links where legacy_sport_link_key = 'SH023|sports-activities-hockey'), (select id from public.directory_listings where legacy_id = 'SH023'), (select id from public.evidence_records where legacy_evidence_key = 'SH023:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'SOURCE_LISTED_RECORD_ONLY'),
  ((select id from public.listing_sport_links where legacy_sport_link_key = 'SH024|sports-activities-martial-arts-and-combat-sports'), (select id from public.directory_listings where legacy_id = 'SH024'), (select id from public.evidence_records where legacy_evidence_key = 'SH024:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'SOURCE_LISTED_RECORD_ONLY'),
  ((select id from public.listing_sport_links where legacy_sport_link_key = 'SH025|sports-activities-martial-arts-and-combat-sports'), (select id from public.directory_listings where legacy_id = 'SH025'), (select id from public.evidence_records where legacy_evidence_key = 'SH025:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'SOURCE_LISTED_RECORD_ONLY'),
  ((select id from public.listing_sport_links where legacy_sport_link_key = 'SH029|sports-activities-martial-arts-and-combat-sports'), (select id from public.directory_listings where legacy_id = 'SH029'), (select id from public.evidence_records where legacy_evidence_key = 'SH029:DOSD_FEDERATION_DIRECTORY:https://mms.dosd.gov.lk/federations-2/'), 'SOURCE_LISTED_RECORD_ONLY');

insert into public.locations (id, name, level, parent_id) values
  ('country-sri-lanka', 'Sri Lanka', 'COUNTRY', NULL),
  ('province-western', 'Western', 'PROVINCE', 'country-sri-lanka'),
  ('district-colombo', 'Colombo', 'DISTRICT', 'province-western'),
  ('district-gampaha', 'Gampaha', 'DISTRICT', 'province-western'),
  ('district-kalutara', 'Kalutara', 'DISTRICT', 'province-western'),
  ('province-central', 'Central', 'PROVINCE', 'country-sri-lanka'),
  ('district-kandy', 'Kandy', 'DISTRICT', 'province-central'),
  ('district-matale', 'Matale', 'DISTRICT', 'province-central'),
  ('district-nuwara-eliya', 'Nuwara Eliya', 'DISTRICT', 'province-central'),
  ('province-southern', 'Southern', 'PROVINCE', 'country-sri-lanka'),
  ('district-galle', 'Galle', 'DISTRICT', 'province-southern'),
  ('district-matara', 'Matara', 'DISTRICT', 'province-southern'),
  ('district-hambantota', 'Hambantota', 'DISTRICT', 'province-southern'),
  ('province-northern', 'Northern', 'PROVINCE', 'country-sri-lanka'),
  ('district-jaffna', 'Jaffna', 'DISTRICT', 'province-northern'),
  ('district-kilinochchi', 'Kilinochchi', 'DISTRICT', 'province-northern'),
  ('district-mannar', 'Mannar', 'DISTRICT', 'province-northern'),
  ('district-mullaitivu', 'Mullaitivu', 'DISTRICT', 'province-northern'),
  ('district-vavuniya', 'Vavuniya', 'DISTRICT', 'province-northern'),
  ('province-eastern', 'Eastern', 'PROVINCE', 'country-sri-lanka'),
  ('district-trincomalee', 'Trincomalee', 'DISTRICT', 'province-eastern'),
  ('district-batticaloa', 'Batticaloa', 'DISTRICT', 'province-eastern'),
  ('district-ampara', 'Ampara', 'DISTRICT', 'province-eastern'),
  ('province-north-western', 'North Western', 'PROVINCE', 'country-sri-lanka'),
  ('district-kurunegala', 'Kurunegala', 'DISTRICT', 'province-north-western'),
  ('district-puttalam', 'Puttalam', 'DISTRICT', 'province-north-western'),
  ('province-north-central', 'North Central', 'PROVINCE', 'country-sri-lanka'),
  ('district-anuradhapura', 'Anuradhapura', 'DISTRICT', 'province-north-central'),
  ('district-polonnaruwa', 'Polonnaruwa', 'DISTRICT', 'province-north-central'),
  ('province-uva', 'Uva', 'PROVINCE', 'country-sri-lanka'),
  ('district-badulla', 'Badulla', 'DISTRICT', 'province-uva'),
  ('district-monaragala', 'Monaragala', 'DISTRICT', 'province-uva'),
  ('province-sabaragamuwa', 'Sabaragamuwa', 'PROVINCE', 'country-sri-lanka'),
  ('district-ratnapura', 'Ratnapura', 'DISTRICT', 'province-sabaragamuwa'),
  ('district-kegalle', 'Kegalle', 'DISTRICT', 'province-sabaragamuwa');

do $migration_assertions$
begin
  if (select count(*) from public.directory_listings) <> 50 then raise exception 'Expected 50 listings'; end if;
  if (select count(*) from public.directory_entities) <> 50 then raise exception 'Expected 50 entities'; end if;
  if (select count(*) from public.categories) <> 8 then raise exception 'Expected 8 categories'; end if;
  if (select count(*) from public.subcategories) <> 134 then raise exception 'Expected 134 subcategories'; end if;
  if (select count(*) from public.listing_category_links) <> 82 then raise exception 'Expected 82 category links'; end if;
  if (select count(*) from public.listing_sport_links) <> 17 then raise exception 'Expected 17 sport links'; end if;
  if (select count(*) from public.legacy_sport_link_imports) <> 17 then raise exception 'Expected 17 lineage rows'; end if;
  if (select count(*) from public.evidence_records where claim_type = 'SOURCE_LISTED_RECORD') <> 50 then raise exception 'Expected 50 source-listed records'; end if;
  if (select count(*) from public.evidence_sources) <> 3 then raise exception 'Expected 3 distinct sources'; end if;
  if (select count(*) from public.locations) <> 35 then raise exception 'Expected 35 location nodes'; end if;
  if exists (select 1 from public.listing_taxonomy_evidence) or exists (select 1 from public.listing_sport_evidence) or exists (select 1 from public.listing_location_links) or exists (select 1 from public.directory_relationships) then raise exception 'Initial import contains unsupported evidence or relationships'; end if;
  if exists (select 1 from public.listing_category_links where classification_origin <> 'LEGACY_IMPORT' or source_support_status <> 'UNASSESSED' or independent_verification_status <> 'NOT_REVIEWED') then raise exception 'Legacy taxonomy provenance mismatch'; end if;
end;
$migration_assertions$;

commit;
