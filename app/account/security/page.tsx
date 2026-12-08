import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AvatarUploader from "../../../components/avatar-uploader";
import TwoStepSetup from "../../../components/two-step-setup";
import { createAuthServerClient, getSignedInUser, needsSecondStep } from "../../../lib/supabase/auth-server";
import { confirmPhoneCode, requestPhoneCode, saveDisplayName } from "./actions";

export const metadata: Metadata = {
  title: "Picture, phone and security",
  robots: { index: false, follow: false },
};

type Query = { phone?: string; phoneError?: string; name?: string; nameError?: string };
type PhoneStatus = { phone: string; status: "WAITING" | "SENT" | "CONFIRMED" } | null;

const card = "scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm";

async function SecurityBody({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await getSignedInUser();
  if (!user) redirect("/login?next=/account/security");
  if (await needsSecondStep()) redirect("/login/verify?next=/account/security");
  const query = await searchParams;
  const supabase = await createAuthServerClient();
  const [{ data: phoneData }, { data: auth }] = await Promise.all([
    supabase.rpc("my_phone_confirmation"),
    supabase.auth.getUser(),
  ]);
  const phone = (phoneData ?? null) as PhoneStatus;
  const hasCustom = typeof auth.user?.user_metadata?.custom_avatar_url === "string";
  const customName = typeof auth.user?.user_metadata?.custom_name === "string" ? auth.user.user_metadata.custom_name : "";

  return (
    <div className="mt-6 space-y-5">
      <section className={card} aria-labelledby="picture-heading">
        <div className="flex flex-wrap items-center gap-4">
          {user.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.avatarUrl} alt="" className="h-16 w-16 rounded-full object-cover" referrerPolicy="no-referrer" />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-800">
              {(user.name ?? user.email ?? "?").charAt(0).toUpperCase()}
            </span>
          )}
          <div>
            <h2 id="picture-heading" className="text-lg font-extrabold">Your picture</h2>
            <p className="text-sm text-slate-600">Shown in your menu at the top right of every page.</p>
          </div>
        </div>
        <div className="mt-4">
          <AvatarUploader hasCustom={hasCustom} />
        </div>
        <p className="mt-3 text-xs text-slate-500">
          This is your own account picture. The logo on your public profile is
          added on the Photos page of that profile.
        </p>
      </section>

      <section id="name" className={card} aria-labelledby="name-heading">
        <h2 id="name-heading" className="text-lg font-extrabold">Your name</h2>
        <p className="mt-1 text-sm text-slate-600">
          The name shown in your menu at the top right. Leave it empty to use
          your Google name. It does not change your Google account.
        </p>
        {query.name === "saved" && <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">Saved.</p>}
        {query.nameError && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">{query.nameError}</p>}
        <form action={saveDisplayName} className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-sm font-bold text-slate-800">
            Name
            <input
              name="display_name"
              maxLength={40}
              defaultValue={customName}
              placeholder={user.name ?? ""}
              className="mt-1 block w-64 rounded-xl border border-slate-300 px-3 py-2.5 font-normal"
            />
          </label>
          <button type="submit" className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-900">
            Save name
          </button>
        </form>
      </section>

      <section id="phone" className={card} aria-labelledby="phone-heading">
        <h2 id="phone-heading" className="text-lg font-extrabold">Confirm your phone number</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Profiles you manage get a &quot;Phone confirmed&quot; badge. Your number
          stays private: it is not shown on your profile unless you add it as
          a public contact.
        </p>
        {query.phoneError && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">{query.phoneError}</p>}
        {query.phone === "confirmed" && (
          <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">Your phone number is confirmed. Thank you.</p>
        )}

        {phone?.status === "CONFIRMED" ? (
          <p className="mt-4 text-sm">
            <span className="rounded-full bg-emerald-50 px-3 py-1 font-bold text-emerald-800">Confirmed</span>{" "}
            <span className="text-slate-600">{phone.phone}</span>
          </p>
        ) : phone ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm leading-6 text-slate-700">
              {phone.status === "WAITING"
                ? `We will send a 6-digit code to ${phone.phone} on WhatsApp, usually within a day.`
                : `We sent a 6-digit code to ${phone.phone} on WhatsApp. Type it here.`}
            </p>
            <form action={confirmPhoneCode} className="flex flex-wrap items-end gap-3">
              <label className="text-sm font-bold text-slate-800">
                Code
                <input
                  name="code"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  className="mt-1 block w-36 rounded-xl border border-slate-300 px-3 py-2.5 text-center text-lg tracking-[0.3em]"
                />
              </label>
              <button type="submit" className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-900">
                Confirm
              </button>
            </form>
          </div>
        ) : null}

        {phone?.status !== "CONFIRMED" && (
          <form action={requestPhoneCode} className="mt-4 flex flex-wrap items-end gap-3">
            <label className="text-sm font-bold text-slate-800">
              {phone ? "Use another number" : "Your mobile number (with WhatsApp)"}
              <input
                name="phone"
                type="tel"
                required
                placeholder="077 123 4567"
                className="mt-1 block w-56 rounded-xl border border-slate-300 px-3 py-2.5"
              />
            </label>
            <button type="submit" className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-800 hover:border-emerald-600">
              Ask for a code
            </button>
          </form>
        )}
        <p className="mt-3 text-xs text-slate-500">
          A confirmed phone shows that you can receive messages on it. It does
          not mean HELASPORTX has checked your business (&quot;Verified&quot; is a
          separate check).
        </p>
      </section>

      <section className={card} aria-labelledby="mfa-heading">
        <h2 id="mfa-heading" className="text-lg font-extrabold">Two-step login</h2>
        <p className="mt-1 mb-4 text-sm leading-6 text-slate-600">
          For extra safety: after Google login, HELASPORTX also asks for a code
          from an app on your phone. Then nobody can change your profiles
          without your phone. Also turn on 2-Step Verification in your Google
          account.
        </p>
        <TwoStepSetup />
      </section>
    </div>
  );
}

export default function SecurityPage({ searchParams }: { searchParams: Promise<Query> }) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <Link href="/account" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">
          ← My account
        </Link>
        <h1 className="mt-3 font-display text-3xl font-bold">Picture, phone and security</h1>
        <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Loading…</p>}>
          <SecurityBody searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
