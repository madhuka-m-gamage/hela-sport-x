import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Server-side, read-only Supabase client for PUBLIC directory data.
 *
 * It uses the publishable key, so Row Level Security in the database
 * decides what it can see: published listings, their source evidence,
 * and contact details / notices marked PUBLIC. It cannot write anything.
 * No login session is stored (logins come in Phase 6).
 *
 * Returns null when the environment variables are missing, so pages can
 * fall back to the built-in TypeScript data instead of crashing.
 */
export function createPublicServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    return null;
  }

  return createSupabaseClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
