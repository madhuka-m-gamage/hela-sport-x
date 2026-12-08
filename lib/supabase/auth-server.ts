import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

/**
 * Supabase client for LOGGED-IN features (login, account pages).
 *
 * It keeps the login session in browser cookies. It uses the same
 * publishable key as the rest of the site: what a logged-in person may
 * read or change is decided by Row Level Security in the database.
 *
 * Server Components cannot write cookies, so setAll may fail there; the
 * proxy (proxy.ts) refreshes the session instead.
 */
export async function createAuthServerClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component: ignored, proxy.ts refreshes.
          }
        },
      },
    },
  );
}

export type SignedInUser = {
  id: string;
  email: string | null;
  name: string | null;
  avatarUrl: string | null;
};

/** The logged-in person, or null. Always checked with Supabase Auth. */
export async function getSignedInUser(): Promise<SignedInUser | null> {
  // Login pages are personal, so they are always made fresh for each
  // visitor and never prepared in advance (Next.js "connection").
  await connection();
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
  const name =
    typeof meta.custom_name === "string" && meta.custom_name
      ? meta.custom_name
      : typeof meta.full_name === "string"
      ? meta.full_name
      : typeof meta.name === "string"
        ? meta.name
        : null;

  // Update 26b: a picture the person uploaded comes before the Google one.
  const avatarUrl =
    typeof meta.custom_avatar_url === "string"
      ? meta.custom_avatar_url
      : typeof meta.avatar_url === "string"
        ? meta.avatar_url
        : null;
  return { id: data.user.id, email: data.user.email ?? null, name, avatarUrl };
}

/**
 * Update 26b: true when the person turned on two-step login but has not
 * typed the code from their authenticator app in this login yet.
 */
export async function needsSecondStep(): Promise<boolean> {
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error || !data) return false;
  return data.currentLevel === "aal1" && data.nextLevel === "aal2";
}
