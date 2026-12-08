"use server";

import { redirect } from "next/navigation";
import { createAuthServerClient } from "../../lib/supabase/auth-server";

export async function signOut() {
  const supabase = await createAuthServerClient();
  await supabase.auth.signOut();
  redirect("/");
}

/* Update 25b: the person deletes their own account (they must type DELETE). */
export async function deleteMyAccount(formData: FormData) {
  const confirm = String(formData.get("confirm") ?? "").trim();
  const supabase = await createAuthServerClient();
  // Update 26b: remove the person's own picture files first.
  const { data: auth } = await supabase.auth.getUser();
  if (auth.user && confirm === "DELETE") {
    const { data: files } = await supabase.storage.from("avatars").list(auth.user.id);
    if (files?.length) {
      await supabase.storage.from("avatars").remove(files.map((f) => `${auth.user!.id}/${f.name}`));
    }
  }
  const { error } = await supabase.rpc("delete_my_account", { p_confirm: confirm });
  if (error) {
    redirect(`/account?deleteError=${encodeURIComponent(error.message)}#delete-account`);
  }
  await supabase.auth.signOut();
  redirect("/goodbye");
}
