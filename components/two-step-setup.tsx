"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "../lib/supabase/client";

type State =
  | { step: "loading" }
  | { step: "off" }
  | { step: "scan"; factorId: string; qr: string; secret: string }
  | { step: "on"; factorId: string };

/* Update 26b: turn two-step login with an authenticator app on or off. */
export default function TwoStepSetup() {
  const [state, setState] = useState<State>({ step: "loading" });
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function load() {
    const supabase = createClient();
    const { data } = await supabase.auth.mfa.listFactors();
    const verified = data?.totp?.find((f) => f.status === "verified");
    setState(verified ? { step: "on", factorId: verified.id } : { step: "off" });
  }

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, []);

  async function start() {
    setBusy(true);
    setMessage(null);
    const supabase = createClient();
    // Remove an unfinished set-up from before, if any.
    const { data: list } = await supabase.auth.mfa.listFactors();
    for (const f of list?.all ?? []) {
      if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `HELASPORTX ${Date.now()}` });
    setBusy(false);
    const totp = (data as { totp?: { qr_code: string; secret: string } } | null)?.totp;
    if (error || !data || !totp) {
      setMessage("Two-step login could not be started. Please try again later.");
      return;
    }
    setState({ step: "scan", factorId: data.id, qr: totp.qr_code, secret: totp.secret });
  }

  async function confirm(event: FormEvent) {
    event.preventDefault();
    if (state.step !== "scan") return;
    setBusy(true);
    setMessage(null);
    const supabase = createClient();
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: state.factorId, code: code.trim() });
    setBusy(false);
    if (error) {
      setMessage("That code did not work. Type the newest code from the app.");
      return;
    }
    setCode("");
    setMessage("Two-step login is ON. Next time you log in, we will ask for a code from the app.");
    await load();
  }

  async function turnOff() {
    if (state.step !== "on") return;
    if (!window.confirm("Turn off two-step login? Your account will be less protected.")) return;
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.auth.mfa.unenroll({ factorId: state.factorId });
    setBusy(false);
    setMessage(error ? "It could not be turned off. Log out, log in again with the code, then try again." : "Two-step login is OFF.");
    await load();
  }

  if (state.step === "loading") return <p className="text-sm text-slate-500">Loading…</p>;

  return (
    <div>
      {state.step === "on" && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-800">ON</span>
          <button type="button" onClick={turnOff} disabled={busy} className="text-sm font-semibold text-slate-500 underline hover:text-red-700">
            Turn off
          </button>
        </div>
      )}

      {state.step === "off" && (
        <button
          type="button"
          onClick={start}
          disabled={busy}
          className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 disabled:opacity-50"
        >
          Turn on two-step login
        </button>
      )}

      {state.step === "scan" && (
        <form onSubmit={confirm} className="space-y-4">
          <ol className="list-decimal space-y-1 pl-5 text-sm leading-6 text-slate-700">
            <li>Install Google Authenticator or Microsoft Authenticator on your phone.</li>
            <li>In the app tap + and scan this code.</li>
            <li>Type the 6-digit code the app shows.</li>
          </ol>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={state.qr} alt="QR code to scan with your authenticator app" className="h-48 w-48 rounded-xl border border-slate-200 bg-white p-2" />
          <p className="text-xs text-slate-500">
            Cannot scan? Type this key in the app instead: <code className="break-all font-mono">{state.secret}</code>
          </p>
          <input
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-label="6-digit code"
            placeholder="123456"
            className="block w-full max-w-xs rounded-xl border border-slate-300 px-4 py-3 text-center text-xl tracking-[0.3em]"
          />
          <button
            type="submit"
            disabled={busy || code.length !== 6}
            className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 disabled:opacity-50"
          >
            Confirm and turn on
          </button>
        </form>
      )}

      {message && <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-800">{message}</p>}
    </div>
  );
}
