"use server";

import { redirect } from "next/navigation";
import { createAuthServerClient } from "../../../lib/supabase/auth-server";

/* Update 26b: phone confirmation with a WhatsApp code. */

export async function requestPhoneCode(formData: FormData) {
  const phone = String(formData.get("phone") ?? "");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("request_phone_confirmation", { p_phone: phone });
  if (error) redirect(`/account/security?phoneError=${encodeURIComponent(error.message)}#phone`);
  redirect("/account/security?phone=requested#phone");
}

export async function confirmPhoneCode(formData: FormData) {
  const code = String(formData.get("code") ?? "").trim();
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("confirm_my_phone", { p_code: code });
  if (error) redirect(`/account/security?phoneError=${encodeURIComponent(error.message)}#phone`);
  if (data === "OK") redirect("/account/security?phone=confirmed#phone");
  const message =
    data === "LOCKED"
      ? "Too many wrong codes. Please ask for a new code."
      : "That code is not right. Please check the WhatsApp message.";
  redirect(`/account/security?phoneError=${encodeURIComponent(message)}#phone`);
}

/* Update 27: the name shown in the menu (instead of the Google name). */
export async function saveDisplayName(formData: FormData) {
  const name = String(formData.get("display_name") ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
  const supabase = await createAuthServerClient();
  const { error } = await supabase.auth.updateUser({ data: { custom_name: name || null } });
  if (error) redirect(`/account/security?nameError=${encodeURIComponent("The name could not be saved. Please try again.")}#name`);
  redirect("/account/security?name=saved#name");
}
