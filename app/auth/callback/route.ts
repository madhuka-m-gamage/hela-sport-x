import { NextResponse, type NextRequest } from "next/server";
import { createAuthServerClient } from "../../../lib/supabase/auth-server";

/*
 * Google sends people back here after they log in. The one-time code is
 * swapped for a login session (stored in cookies), then the person goes
 * to their account page.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  let next = searchParams.get("next") ?? "/account";
  if (!next.startsWith("/") || next.startsWith("//")) {
    next = "/account";
  }

  const forwardedHost = request.headers.get("x-forwarded-host");
  const base =
    process.env.NODE_ENV === "development" || !forwardedHost
      ? origin
      : `https://${forwardedHost}`;

  if (code) {
    const supabase = await createAuthServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Update 26b: two-step login asks for the app code first.
      const { data: level } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (level && level.currentLevel === "aal1" && level.nextLevel === "aal2") {
        return NextResponse.redirect(`${base}/login/verify?next=${encodeURIComponent(next)}`);
      }
      return NextResponse.redirect(`${base}${next}`);
    }
    console.error("Login: code exchange failed.", error.message);
  }

  return NextResponse.redirect(`${base}/login?error=callback`);
}
