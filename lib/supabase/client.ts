
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}

/*
 * Update 36: true only when the public Supabase settings exist.
 * A new test folder without .env.local used to crash every page
 * (the red issue icon in the browser), because the header asked
 * Supabase who is logged in. Now the header simply shows "Sign in".
 */
export function hasSupabaseBrowserEnv() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
