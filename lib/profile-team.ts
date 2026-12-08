import { createAuthServerClient, getSignedInUser } from "./supabase/auth-server";

/*
 * Update 62: profile teams. OWNER adds MANAGER (everything except the team)
 * and STAFF (posts, stories and events only). The database checks every action.
 */

export type ProfileRole = "OWNER" | "MANAGER" | "STAFF";

export const PROFILE_ROLE_LABELS: Record<ProfileRole, string> = {
  OWNER: "Owner",
  MANAGER: "Manager",
  STAFF: "Staff",
};

export type ProfileTeamMember = { membership_id: string; email: string; role: ProfileRole; added_at: string; is_me: boolean };

export async function getListingTeam(listingId: string) {
  const supabase = await createAuthServerClient();
  const [list, owner] = await Promise.all([
    supabase.rpc("listing_team_list", { p_listing_id: listingId }),
    supabase.rpc("is_listing_owner", { p_listing_id: listingId }),
  ]);
  const order: Record<ProfileRole, number> = { OWNER: 0, MANAGER: 1, STAFF: 2 };
  const team = ((list.error ? [] : (list.data ?? [])) as ProfileTeamMember[]).sort((a, b) => order[a.role] - order[b.role]);
  return { team, isOwner: owner.data === true, error: list.error?.message ?? null };
}

export type StaffListing = { listing_id: string; name: string; slug: string };

export async function getMyStaffListings(): Promise<StaffListing[]> {
  const user = await getSignedInUser();
  if (!user) return [];
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("my_staff_listings");
  return (error ? [] : (data ?? [])) as StaffListing[];
}
