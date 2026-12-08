import { createClient } from "@supabase/supabase-js";

/*
 * Update 27: a server-only Supabase client with the SECRET key
 * (SUPABASE_SERVICE_ROLE_KEY). It is used only to find who gets a
 * notification and to clean up old stories. It must never reach the
 * browser, so only server actions and server pages import this file.
 * Returns null when the key is not set, so the site keeps working.
 */
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
