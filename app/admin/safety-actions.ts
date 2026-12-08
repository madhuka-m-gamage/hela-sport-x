"use server";

import { redirect } from "next/navigation";
import { createAuthServerClient } from "../../lib/supabase/auth-server";

/* Update 26b: administrator actions. The database checks the admin role. */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function back(page: string, message: string, isError = false) {
  redirect(`${page}?${isError ? "error" : "done"}=${encodeURIComponent(message)}`);
}

export async function closeReport(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const note = String(formData.get("note") ?? "").slice(0, 1000);
  if (!UUID.test(id)) redirect("/admin/safety");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("close_listing_report", { p_id: id, p_status: status, p_note: note });
  if (error) back("/admin/safety", error.message, true);
  back("/admin/safety", "Report closed.");
}

export async function markCodeSent(formData: FormData) {
  const userId = String(formData.get("user_id") ?? "");
  if (!UUID.test(userId)) redirect("/admin/safety");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("admin_mark_code_sent", { p_user_id: userId });
  if (error) back("/admin/safety", error.message, true);
  back("/admin/safety", "Marked as sent. The owner can now type the code.");
}

export async function undoLiveChange(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/admin/safety");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("undo_live_change", { p_change_id: id });
  if (error) back("/admin/safety", error.message, true);
  back("/admin/safety", "Change undone. The profile shows the earlier version again.");
}

export async function addBlockedWord(formData: FormData) {
  const word = String(formData.get("word") ?? "").trim().toLowerCase();
  const supabase = await createAuthServerClient();
  const { error } = await supabase.from("blocked_words").insert({ word });
  if (error) back("/admin/safety", "The word could not be added (2 to 40 letters, no symbols, not already in the list).", true);
  back("/admin/safety", `"${word}" is now blocked.`);
}

export async function removeBlockedWord(formData: FormData) {
  const word = String(formData.get("word") ?? "");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.from("blocked_words").delete().eq("word", word);
  if (error) back("/admin/safety", error.message, true);
  back("/admin/safety", `"${word}" removed from the list.`);
}

/* ---------- Ads (switched off until you turn them on) ---------- */

export async function setAdsEnabled(formData: FormData) {
  const enabled = String(formData.get("enabled") ?? "") === "true";
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("set_ads_enabled", { p_enabled: enabled });
  if (error) back("/admin/ads", error.message, true);
  back("/admin/ads", enabled ? "Ads are ON. Approved ads now show to visitors." : "Ads are OFF. Visitors see no ads.");
}

export async function saveAd(formData: FormData) {
  const text = (key: string) => String(formData.get(key) ?? "").trim() || null;
  const row = {
    advertiser_name: text("advertiser_name"),
    title: text("title"),
    body: text("body"),
    link_url: text("link_url"),
    placement: text("placement"),
    starts_on: text("starts_on"),
    ends_on: text("ends_on"),
    status: "DRAFT",
  };
  const supabase = await createAuthServerClient();
  const { error } = await supabase.from("ads").insert(row);
  if (error) back("/admin/ads", "The ad could not be saved. Check the name, title (2 to 80 letters), link (https://) and dates.", true);
  back("/admin/ads", "Ad saved as a draft.");
}

export async function setAdStatus(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!UUID.test(id)) redirect("/admin/ads");
  const supabase = await createAuthServerClient();
  const { error } =
    status === "DELETE"
      ? await supabase.from("ads").delete().eq("id", id)
      : await supabase.from("ads").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) back("/admin/ads", error.message, true);
  back("/admin/ads", "Ad updated.");
}
