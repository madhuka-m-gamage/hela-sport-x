"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createAuthServerClient } from "../../lib/supabase/auth-server";

/** The website's own address, e.g. https://www.helasportx.lk (taken from the visit, so every address works) */
async function siteOrigin() {
  const headerList = await headers();
  const host =
    headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "";
  const protocol =
    headerList.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
}

/** Only our own pages may be used as the place to return to after login. */
function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  return /^\/(account|claim|report\/listing|admin|directory|support)(\/[a-z0-9\-\/]*)?$/.test(next) ? next : "/account";
}

export async function signInWithGoogle(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${await siteOrigin()}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error || !data.url) {
    console.error("Login: could not start Google sign-in.", error?.message);
    redirect("/login?error=start");
  }

  redirect(data.url);
}
