"use server";

import { redirect } from "next/navigation";
import { PHOTO_BUCKET } from "../../lib/listing-photos";
import { friendlyError } from "../../lib/provider-applications";
import { createAuthServerClient } from "../../lib/supabase/auth-server";

/*
 * Administrator decision on a photo. The database checks the admin role.
 * A rejected photo's file is deleted from storage straight away.
 */
export async function reviewPhoto(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const message = String(formData.get("message") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !["APPROVE", "REJECT"].includes(decision)) {
    redirect("/admin");
  }

  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("review_listing_photo", {
    p_id: id,
    p_decision: decision,
    p_message: message,
  });
  if (error) {
    redirect(`/admin?photoError=${encodeURIComponent(friendlyError(error.message))}#photos`);
  }
  if (typeof data === "string" && data) {
    await supabase.storage.from(PHOTO_BUCKET).remove([data]);
  }
  redirect(`/admin?done=PHOTO_${decision}#photos`);
}
