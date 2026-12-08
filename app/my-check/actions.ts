"use server";

import { redirect } from "next/navigation";
import { createAuthServerClient } from "../../lib/supabase/auth-server";
import { cleanInput, toSaved, type WellnessInput } from "../../lib/wellness";

/*
 * Update 39: save and delete "My fitness check" results.
 * The database only lets each person read, add and delete their own rows,
 * so even these actions cannot touch anyone else's results.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function todayInSriLanka() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });
}

export async function saveWellnessCheck(formData: FormData) {
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/my-check");

  if (formData.get("consent") !== "yes" || formData.get("adult") !== "yes") {
    redirect("/my-check?error=consent");
  }

  let raw: WellnessInput = {};
  try {
    const parsed: unknown = JSON.parse(String(formData.get("input") ?? "{}"));
    if (parsed && typeof parsed === "object") raw = parsed as WellnessInput;
  } catch {
    redirect("/my-check?error=data");
  }

  const input = cleanInput(raw);
  if (typeof input.age === "number" && input.age < 18) redirect("/my-check?error=age");

  const saved = toSaved(input, todayInSriLanka());
  if (Object.keys(saved.values).length === 0) redirect("/my-check?error=empty");

  const { error } = await supabase.from("wellness_checks").insert({
    checked_on: saved.date,
    results: { input: saved.input, values: saved.values },
    consent_18_plus: true,
  });
  if (error) redirect(`/my-check?error=${error.message.includes("60") ? "limit" : "save"}`);
  redirect("/my-check?saved=1#history");
}

export async function deleteWellnessCheck(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/my-check");
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/my-check");
  await supabase.from("wellness_checks").delete().eq("id", id);
  redirect("/my-check?deleted=1#history");
}

export async function deleteAllWellnessChecks() {
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/my-check");
  await supabase.from("wellness_checks").delete().eq("user_id", auth.user.id);
  redirect("/my-check?deleted=all#history");
}
