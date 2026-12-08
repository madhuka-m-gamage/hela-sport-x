"use server";

import { redirect } from "next/navigation";
import { friendlyError } from "../../lib/provider-applications";
import { createAuthServerClient } from "../../lib/supabase/auth-server";

/*
 * Administrator decision. The database function itself checks that the
 * logged-in person is an administrator, so this cannot be misused even if
 * someone posts to it directly.
 */
export async function reviewApplication(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const message = String(formData.get("message") ?? "");
  const note = String(formData.get("internal_note") ?? "");

  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/admin");

  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("review_provider_application", {
    p_id: id,
    p_decision: decision,
    p_message: message,
    p_internal_note: note,
  });

  if (error) {
    redirect(`/admin/applications/${id}?error=${encodeURIComponent(friendlyError(error.message))}`);
  }
  redirect(`/admin?done=${encodeURIComponent(decision)}`);
}
