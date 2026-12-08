"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "../lib/supabase/client";

/* Update 26b: type the 6-digit code from the authenticator app. */
export default function TwoStepCode({ next }: { next: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    const supabase = createClient();
    const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
    const factor = factors?.totp?.find((f) => f.status === "verified");
    if (listError || !factor) {
      setBusy(false);
      setMessage("Two-step login is not set up for this account. Please log in again.");
      return;
    }
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.trim() });
    setBusy(false);
    if (error) {
      setMessage("That code did not work. Check the newest code in your app and try again.");
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <label className="block text-sm font-bold text-slate-800">
        6-digit code from your authenticator app
        <input
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          minLength={6}
          maxLength={6}
          className="mt-1.5 block w-full max-w-xs rounded-xl border border-slate-300 px-4 py-3 text-center text-2xl tracking-[0.4em]"
        />
      </label>
      {message && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{message}</p>}
      <button
        type="submit"
        disabled={busy || code.length !== 6}
        className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-900 disabled:opacity-50"
      >
        {busy ? "Checking…" : "Continue"}
      </button>
    </form>
  );
}
