"use server";

import { redirect } from "next/navigation";
import { createAuthServerClient } from "../../lib/supabase/auth-server";

/* Mark a contact message as handled (or new again). Admin only. */
export async function markMessage(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !["NEW", "HANDLED"].includes(status)) redirect("/admin");
  const supabase = await createAuthServerClient();
  await supabase.rpc("mark_contact_message", { p_id: id, p_status: status });
  redirect("/admin#messages");
}
