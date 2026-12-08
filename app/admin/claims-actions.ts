"use server";

import { redirect } from "next/navigation";
import { friendlyError } from "../../lib/provider-applications";
import { createAuthServerClient } from "../../lib/supabase/auth-server";

/* Administrator decision on a claim. The database checks the admin role. */
export async function reviewClaim(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const message = String(formData.get("message") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/admin");

  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("review_listing_claim", {
    p_id: id,
    p_decision: decision,
    p_message: message,
  });
  if (error) {
    redirect(`/admin/claims/${id}?error=${encodeURIComponent(friendlyError(error.message))}`);
  }
  redirect(`/admin?done=CLAIM_${encodeURIComponent(decision)}`);
}
