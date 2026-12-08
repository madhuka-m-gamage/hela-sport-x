import type { Profile } from "./profile";

export type DirectoryListing = Profile;

export type ProviderKind = "INDIVIDUAL" | "ORGANIZATION";
export type ProviderRole = "OWNER" | "MANAGER" | "STAFF";
export type ProviderAccessStatus = "INVITED" | "ACTIVE" | "REVOKED";

export type Provider = {
  id: string;
  kind: ProviderKind;
  public_name: string;
};

export type ProviderListingLink = {
  provider_id: Provider["id"];
  listing_id: DirectoryListing["id"];
  role: ProviderRole;
  access_status: ProviderAccessStatus;
};

export type BookingMethod =
  | "INSTANT_BOOKING"
  | "PROVIDER_APPROVAL"
  | "ENROLMENT"
  | "APPOINTMENT_REQUEST"
  | "EXTERNAL_LINK";

export type ServiceCategory =
  | "FACILITY_RENTAL"
  | "COACHING"
  | "APPOINTMENT"
  | "PROGRAMME"
  | "CLASS"
  | "CAMP"
  | "EVENT_REGISTRATION"
  | "MEMBERSHIP"
  | "OTHER";

export type Money = {
  amount: number;
  currency: string;
};

export type ServiceOffering = {
  id: string;
  provider_id: Provider["id"];
  listing_id: DirectoryListing["id"] | null;
  title: string;
  category: ServiceCategory;
  description: string | null;
  booking_method: BookingMethod | null;
  price: Money | null;
  duration_minutes: number | null;
  enrolment_capacity: number | null;
  external_booking_url: string | null;
};

export type BookableResource = {
  id: string;
  provider_id: Provider["id"];
  listing_id: DirectoryListing["id"] | null;
  name: string;
  resource_type: string;
  capacity: number | null;
};

export type ServiceResourceLink = {
  service_id: ServiceOffering["id"];
  resource_id: BookableResource["id"];
};

export type AvailabilityTarget =
  | { kind: "SERVICE"; service_id: ServiceOffering["id"] }
  | { kind: "RESOURCE"; resource_id: BookableResource["id"] };

export type AvailabilitySchedule = {
  id: string;
  target: AvailabilityTarget;
  time_zone: string;
  recurrence_rule: string | null;
  effective_from: string | null;
  effective_until: string | null;
};

export type AvailabilityException = {
  id: string;
  schedule_id: AvailabilitySchedule["id"];
  starts_at: string;
  ends_at: string;
  kind: "AVAILABLE" | "UNAVAILABLE";
};

export type Customer = {
  id: string;
  account_id: string;
};

export type BookingStatus =
  | "REQUESTED"
  | "CONFIRMED"
  | "DECLINED"
  | "CANCELLED"
  | "RESCHEDULE_REQUESTED"
  | "COMPLETED"
  | "NO_SHOW";

export type Booking = {
  id: string;
  customer_id: Customer["id"];
  provider_id: Provider["id"];
  service_id: ServiceOffering["id"];
  resource_id: BookableResource["id"] | null;
  method: Exclude<BookingMethod, "EXTERNAL_LINK">;
  status: BookingStatus;
  starts_at: string;
  ends_at: string;
};

export type PaymentStatus =
  | "PENDING"
  | "SUCCEEDED"
  | "FAILED"
  | "REFUNDED";

export type Payment = {
  id: string;
  booking_id: Booking["id"];
  amount: Money;
  status: PaymentStatus;
  external_reference: string | null;
};

export type ReviewStatus = "PENDING" | "PUBLISHED" | "REJECTED";

export type Review = {
  id: string;
  booking_id: Booking["id"];
  customer_id: Customer["id"];
  provider_id: Provider["id"];
  rating: 1 | 2 | 3 | 4 | 5;
  text: string | null;
  status: ReviewStatus;
};

export type Favorite = {
  customer_id: Customer["id"];
  provider_id: Provider["id"];
  created_at: string;
};

export type Notification = {
  id: string;
  customer_id: Customer["id"];
  booking_id: Booking["id"] | null;
  kind: "BOOKING_CONFIRMATION" | "BOOKING_REMINDER" | "BOOKING_UPDATE";
  sent_at: string | null;
};
