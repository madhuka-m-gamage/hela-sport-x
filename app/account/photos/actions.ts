"use server";

import { redirect } from "next/navigation";
import { friendlyError } from "../../../lib/provider-applications";
import { PHOTO_BUCKET } from "../../../lib/listing-photos";
import { createAuthServerClient } from "../../../lib/supabase/auth-server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|webp|png)$/;

export type AddPhotoInput = {
  listingId: string;
  path: string;
  caption: string;
  width: number;
  height: number;
  confirmsRights: boolean;
  confirmsChildren: boolean;
  confirmsNoPersonal: boolean;
  /** Update 26: "LOGO" for the profile picture / logo. */
  purpose?: "GALLERY" | "LOGO";
};

/*
 * Register a photo that the browser has just uploaded.
 * The database checks that the person manages the listing, that the
 * three boxes are ticked and that the listing has room for it.
 * If it says no, the uploaded file is deleted again.
 */
export async function addPhoto(input: AddPhotoInput): Promise<{ error: string | null }> {
  if (!UUID.test(input.listingId) || !PATH.test(input.path)) {
    return { error: "Something went wrong. Please try again." };
  }
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("add_listing_photo", {
    p_listing_id: input.listingId,
    p_data: {
      storage_path: input.path,
      caption: input.caption.slice(0, 140),
      width: Math.round(input.width),
      height: Math.round(input.height),
      confirms_rights: input.confirmsRights,
      confirms_children: input.confirmsChildren,
      confirms_no_personal: input.confirmsNoPersonal,
      purpose: input.purpose === "LOGO" ? "LOGO" : "GALLERY",
    },
  });
  if (error) {
    await supabase.storage.from(PHOTO_BUCKET).remove([input.path]);
    return { error: friendlyError(error.message) };
  }
  return { error: null };
}

/* Owner removes a photo: the row is marked removed and the file deleted. */
export async function removePhoto(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const listingId = String(formData.get("listing_id") ?? "");
  if (!UUID.test(id) || !UUID.test(listingId)) redirect("/account");

  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("remove_listing_photo", { p_id: id });
  if (error) {
    redirect(
      `/account/photos/${listingId}?error=${encodeURIComponent(friendlyError(error.message))}`,
    );
  }
  if (typeof data === "string" && data) {
    await supabase.storage.from(PHOTO_BUCKET).remove([data]);
  }
  redirect(`/account/photos/${listingId}?removed=1`);
}
