"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { deleteAllWellnessChecks, deleteWellnessCheck, saveWellnessCheck } from "../app/my-check/actions";
import {
  betterWhen,
  buildReport,
  cleanInput,
  helpers,
  metricUnits,
  overallHelpers,
  toSaved,
  wellnessSources,
  type MetricKey,
  type Rating,
  type SavedCheck,
  type WellnessInput,
} from "../lib/wellness";

/*
 * Update 39: "My fitness check" form, one-page report, comparison and history.
 * Everything is worked out in the browser. Results are saved only when the
 * person chooses: on this device, or (logged in, 18+, consent) to their account.
 */

const LOCAL_KEY = "helasportx-fitness-checks-v1";

const field =
  "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-[#101B2D] outline-none focus:border-[#FF8A36] focus:ring-2 focus:ring-orange-100";
const label = "block text-sm font-bold text-slate-800";

const ratingStyle: Record<Rating, { dot: string; chip: string; word: string }> = {
  green: { dot: "bg-emerald-500", chip: "bg-emerald-50 text-emerald-800 border-emerald-200", word: "Good" },
  amber: { dot: "bg-amber-400", chip: "bg-amber-50 text-amber-900 border-amber-200", word: "Worth a look" },
  red: { dot: "bg-red-500", chip: "bg-red-50 text-red-800 border-red-200", word: "Act on this" },
  info: { dot: "bg-sky-500", chip: "bg-sky-50 text-sky-800 border-sky-200", word: "Track it" },
};

type Form = Record<
  | "age" | "weight" | "height" | "waist" | "restingHr" | "activityMinutes" | "strengthDays"
  | "sleepHours" | "cooperMetres" | "walkMin" | "walkSec" | "walkHr" | "jumpCm",
  string
>;

const emptyForm: Form = {
  age: "", weight: "", height: "", waist: "", restingHr: "", activityMinutes: "", strengthDays: "",
  sleepHours: "", cooperMetres: "", walkMin: "", walkSec: "", walkHr: "", jumpCm: "",
};

const n = (v: string) => {
  if (v.trim() === "") return undefined;
  const x = Number(v.replace(",", "."));
  return Number.isFinite(x) ? x : undefined;
};

function readLocal(): SavedCheck[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    const list = raw ? (JSON.parse(raw) as SavedCheck[]) : [];
    return Array.isArray(list) ? list.slice(0, 30) : [];
  } catch {
    return [];
  }
}

function writeLocal(list: SavedCheck[]) {
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(list.slice(0, 30)));
  } catch {
    /* storage blocked: nothing saved */
  }
}

function niceDate(ymd: string) {
  return new Date(`${ymd}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function Num({ k, text, unit, form, set, hint }: { k: keyof Form; text: string; unit?: string; form: Form; set: (k: keyof Form, v: string) => void; hint?: string }) {
  return (
    <label className={label}>
      {text}
      {unit && <span className="font-normal text-slate-500"> ({unit})</span>}
      <input inputMode="decimal" type="number" step="any" value={form[k]} onChange={(e) => set(k, e.target.value)} className={field} />
      {hint && <span className="mt-1 block text-xs font-normal text-slate-500">{hint}</span>}
    </label>
  );
}

function Spark({ points, better }: { points: number[]; better: "up" | "down" | "range" | "none" }) {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const w = 120;
  const h = 32;
  const d = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${((i / (points.length - 1)) * w).toFixed(1)},${(h - ((p - min) / span) * (h - 4) - 2).toFixed(1)}`)
    .join(" ");
  const last = points[points.length - 1];
  const first = points[0];
  const good = better === "up" ? last >= first : better === "down" ? last <= first : true;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="overflow-visible">
      <path d={d} fill="none" stroke={better === "none" || better === "range" ? "#64748b" : good ? "#10b981" : "#f59e0b"} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function WellnessCheck({
  signedIn,
  accountChecks,
  notice,
}: {
  signedIn: boolean;
  accountChecks: SavedCheck[];
  notice?: string;
}) {
  const [form, setForm] = useState<Form>(emptyForm);
  const [sex, setSex] = useState<"" | "m" | "f">("");
  const [redFlag, setRedFlag] = useState(false);
  const [pain, setPain] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [localChecks, setLocalChecks] = useState<SavedCheck[]>([]);
  const [adult, setAdult] = useState(false);
  const [consent, setConsent] = useState(false);
  const [savedLocal, setSavedLocal] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setLocalChecks(readLocal()), 0);
    return () => clearTimeout(timer);
  }, []);

  const set = (k: keyof Form, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setSavedLocal(false);
  };

  const input: WellnessInput = useMemo(() => {
    const walk = n(form.walkMin) !== undefined ? (n(form.walkMin) ?? 0) + (n(form.walkSec) ?? 0) / 60 : undefined;
    return cleanInput({
      age: n(form.age),
      sex: sex || undefined,
      weight: n(form.weight),
      height: n(form.height),
      waist: n(form.waist),
      restingHr: n(form.restingHr),
      activityMinutes: n(form.activityMinutes),
      strengthDays: n(form.strengthDays),
      sleepHours: n(form.sleepHours),
      cooperMetres: n(form.cooperMetres),
      walkMinutes: walk,
      walkHr: n(form.walkHr),
      jumpCm: n(form.jumpCm),
      redFlag,
      painLimits: pain,
    });
  }, [form, sex, redFlag, pain]);

  const results = useMemo(() => buildReport(input), [input]);
  const who = useMemo(() => overallHelpers(input, results), [input, results]);
  const history = signedIn ? accountChecks : localChecks;
  const previous = history[0];
  const under18 = typeof input.age === "number" && input.age < 18;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });

  function saveHere() {
    const list = [toSaved(input, today), ...readLocal()];
    writeLocal(list);
    setLocalChecks(list.slice(0, 30));
    setSavedLocal(true);
  }

  function deleteLocal(index: number | "all") {
    const list = index === "all" ? [] : readLocal().filter((_, i) => i !== index);
    writeLocal(list);
    setLocalChecks(list);
  }

  const counts = { red: 0, amber: 0, green: 0 };
  for (const r of results) if (r.rating !== "info") counts[r.rating] += 1;

  return (
    <div>
      {notice && (
        <p className="print-hidden mb-6 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm font-semibold text-[#101B2D]">{notice}</p>
      )}

      {/* ---------- Form ---------- */}
      <form
        className="print-hidden grid gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          setShowReport(true);
          setTimeout(() => document.getElementById("report")?.scrollIntoView({ behavior: "smooth" }), 50);
        }}
      >
        <section className="rounded-3xl border border-red-200 bg-red-50 p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold text-red-900">First, two safety questions</h2>
          <label className="mt-3 flex items-start gap-3 text-sm text-red-950">
            <input type="checkbox" checked={redFlag} onChange={(e) => setRedFlag(e.target.checked)} className="mt-1 h-5 w-5 accent-red-600" />
            In the last month I had chest pain, fainting, or very unusual breathlessness during or after exercise.
          </label>
          <label className="mt-3 flex items-start gap-3 text-sm text-red-950">
            <input type="checkbox" checked={pain} onChange={(e) => setPain(e.target.checked)} className="mt-1 h-5 w-5 accent-red-600" />
            I have pain or an injury that stops me training normally.
          </label>
          {redFlag && (
            <p className="mt-4 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white">
              Please see a doctor before doing any fitness test or hard training. You can still fill in the body, sleep and activity parts.
            </p>
          )}
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold text-[#101B2D]">1. About you and your body</h2>
          <p className="mt-1 text-sm text-slate-500">Fill in what you know. Every part is optional.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Num k="age" text="Age" unit="years" form={form} set={set} />
            <label className={label}>
              Sex
              <select value={sex} onChange={(e) => setSex(e.target.value as "" | "m" | "f")} className={field}>
                <option value="">Prefer not to say</option>
                <option value="f">Female</option>
                <option value="m">Male</option>
              </select>
              <span className="mt-1 block text-xs font-normal text-slate-500">Only used for the walk test formula.</span>
            </label>
            <Num k="weight" text="Weight" unit="kg" form={form} set={set} />
            <Num k="height" text="Height" unit="cm" form={form} set={set} />
            <Num k="waist" text="Waist" unit="cm" form={form} set={set} hint="Midway between lowest rib and hip bone, after breathing out." />
            <Num k="restingHr" text="Resting heart rate" unit="bpm" form={form} set={set} hint="Sit quietly 5 minutes, count beats for 60 seconds." />
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold text-[#101B2D]">2. Your week</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Num k="activityMinutes" text="Active minutes per week" unit="min" form={form} set={set} hint="Brisk walking, sport, cycling, training: anything that makes you breathe harder." />
            <Num k="strengthDays" text="Strength training days" unit="per week" form={form} set={set} hint="Weights, body-weight exercises, bands." />
            <Num k="sleepHours" text="Sleep per night" unit="hours" form={form} set={set} hint="Your usual average." />
          </div>
        </section>

        <section className={`rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 ${redFlag ? "opacity-60" : ""}`}>
          <h2 className="font-display text-lg font-bold text-[#101B2D]">3. Fitness tests (optional)</h2>
          <p className="mt-1 text-sm text-slate-500">
            Only if you are healthy and used to exercise. How to do each test:{" "}
            <Link href="/tools/cooper-test" className="font-semibold text-emerald-700 underline">Cooper run</Link>,{" "}
            <Link href="/tools/walk-test" className="font-semibold text-emerald-700 underline">1-mile walk</Link>,{" "}
            <Link href="/tools/vertical-jump" className="font-semibold text-emerald-700 underline">jump</Link>.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Num k="cooperMetres" text="Cooper 12-minute run" unit="metres" form={form} set={set} />
            <Num k="jumpCm" text="Vertical jump" unit="cm" form={form} set={set} />
            <div />
            <Num k="walkMin" text="1-mile walk time" unit="minutes" form={form} set={set} />
            <Num k="walkSec" text="and seconds" form={form} set={set} />
            <Num k="walkHr" text="Heart rate at the end" unit="bpm" form={form} set={set} />
          </div>
        </section>

        <button type="submit" className="w-full rounded-2xl bg-[#FF8A36] px-6 py-4 font-display text-lg font-bold text-[#101B2D] shadow-lg shadow-orange-500/20 hover:bg-[#ff9d57] sm:w-auto">
          Show my report
        </button>
      </form>

      {/* ---------- Report ---------- */}
      {showReport && (
        <section id="report" className="mt-10 scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-lg shadow-slate-900/5 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF8A36]">HELASPORTX · My fitness check</p>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-[#101B2D]">Your report</h2>
              <p className="mt-1 text-sm text-slate-500">{niceDate(today)}{input.age ? ` · age ${input.age}` : ""}</p>
            </div>
            <div className="print-hidden flex flex-wrap gap-2">
              <button type="button" onClick={() => window.print()} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-[#101B2D] hover:border-[#101B2D]">
                Print or save as PDF
              </button>
            </div>
          </div>

          {results.length === 0 ? (
            <p className="mt-6 text-slate-600">Add at least one number above (for example weight and height) to see your report.</p>
          ) : (
            <>
              <div className="mt-5 flex flex-wrap gap-2 text-sm font-bold">
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-800">{counts.green} good</span>
                <span className="rounded-full bg-amber-50 px-3 py-1 text-amber-900">{counts.amber} worth a look</span>
                <span className="rounded-full bg-red-50 px-3 py-1 text-red-800">{counts.red} act on this</span>
              </div>

              {redFlag && (
                <p className="mt-5 rounded-2xl bg-red-600 px-5 py-4 font-bold text-white">
                  You reported chest pain, fainting or unusual breathlessness with exercise. See a doctor before training hard or doing fitness tests.
                </p>
              )}
              {under18 && (
                <p className="mt-5 rounded-2xl bg-amber-50 px-5 py-4 text-sm font-semibold text-amber-900">
                  You are under 18. These cut-offs are for adults. Please look at this together with a parent, coach or doctor. Saving is for adults only.
                </p>
              )}

              <ul className="mt-6 grid gap-3">
                {results.map((r) => {
                  const style = ratingStyle[r.rating];
                  const prev = previous?.values?.[r.key];
                  const diff = typeof prev === "number" ? Math.round((r.value - prev) * 10) / 10 : null;
                  const dir = betterWhen[r.key];
                  const improved = diff === null || diff === 0 ? null : dir === "up" ? diff > 0 : dir === "down" ? diff < 0 : null;
                  const series = [...history].reverse().map((c) => c.values?.[r.key]).filter((v): v is number => typeof v === "number");
                  return (
                    <li key={r.key} className="break-inside-avoid rounded-2xl border border-slate-200 p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 text-sm font-bold text-slate-600">
                            <span className={`h-3 w-3 rounded-full ${style.dot}`} aria-hidden="true" />
                            {r.label}
                          </p>
                          <p className="mt-1 font-display text-3xl font-extrabold text-[#101B2D]">
                            {r.display} <span className="text-base font-semibold text-slate-500">{metricUnits[r.key]}</span>
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <span className={`rounded-full border px-3 py-1 text-xs font-bold ${style.chip}`}>{style.word}</span>
                          {diff !== null && previous && (
                            <span className={`text-xs font-bold ${improved === null ? "text-slate-500" : improved ? "text-emerald-700" : "text-amber-700"}`}>
                              {diff > 0 ? "+" : ""}{diff} since {niceDate(previous.date)}
                            </span>
                          )}
                          {series.length >= 2 && <Spark points={[...series, r.value]} better={dir} />}
                        </div>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-slate-700">{r.meaning}</p>
                      {r.helpers.length > 0 && (
                        <p className="mt-2 flex flex-wrap gap-2">
                          {r.helpers.map((h) => (
                            <Link key={h} href={helpers[h].href} className="print-hidden rounded-full bg-[#F5F7FA] px-3 py-1 text-xs font-bold text-[#101B2D] hover:bg-emerald-50">
                              {helpers[h].label} →
                            </Link>
                          ))}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>

              {who.length > 0 && (
                <div className="mt-6 rounded-2xl bg-[#101B2D] p-5 text-white sm:p-6">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Who could help</p>
                  <p className="mt-1 text-sm text-slate-300">Based on your answers, consider talking to:</p>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {who.map((h) => (
                      <li key={h}>
                        <Link href={helpers[h].href} className="flex items-center justify-between rounded-xl bg-white/10 px-4 py-3 text-sm font-bold hover:bg-white/15">
                          {helpers[h].label} <span aria-hidden="true">→</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
                Not a medical test or diagnosis. These are screening numbers and field estimates for adults. If you are worried about your health,
                talk to a doctor. Retest every 6 to 8 weeks under the same conditions to see your progress.
              </p>
              <details className="mt-4 text-xs text-slate-500">
                <summary className="cursor-pointer font-bold">Sources</summary>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {wellnessSources.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </details>

              {/* ---------- Save ---------- */}
              {!under18 && (
                <div className="print-hidden mt-8 rounded-2xl border border-slate-200 bg-[#F5F7FA] p-5 sm:p-6">
                  <h3 className="font-display text-lg font-bold text-[#101B2D]">Save to track your progress</h3>
                  <label className="mt-3 flex items-start gap-3 text-sm text-slate-700">
                    <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-1 h-5 w-5 accent-emerald-600" />
                    I am 18 or older.
                  </label>
                  <label className="mt-2 flex items-start gap-3 text-sm text-slate-700">
                    <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5 accent-emerald-600" />
                    Yes, save my results. I understand they are health information, only I can see them, and I can delete them at any time.
                  </label>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {signedIn ? (
                      <form action={saveWellnessCheck}>
                        <input type="hidden" name="input" value={JSON.stringify(input)} />
                        <input type="hidden" name="adult" value={adult ? "yes" : "no"} />
                        <input type="hidden" name="consent" value={consent ? "yes" : "no"} />
                        <button disabled={!adult || !consent} className="rounded-xl bg-[#101B2D] px-5 py-3 text-sm font-bold text-white hover:bg-[#1A2840] disabled:cursor-not-allowed disabled:opacity-40">
                          Save to my account
                        </button>
                      </form>
                    ) : (
                      <>
                        <button type="button" onClick={saveHere} disabled={!adult || !consent || savedLocal} className="rounded-xl bg-[#101B2D] px-5 py-3 text-sm font-bold text-white hover:bg-[#1A2840] disabled:cursor-not-allowed disabled:opacity-40">
                          {savedLocal ? "Saved on this device ✓" : "Save on this device only"}
                        </button>
                        <Link href="/login?next=/my-check" className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-[#101B2D] hover:border-[#101B2D]">
                          Log in to save to your account
                        </Link>
                      </>
                    )}
                  </div>
                  <p className="mt-3 text-xs text-slate-500">
                    {signedIn
                      ? "Saved to your account. Never shown to providers, never sold."
                      : "Saved only in this browser. Clearing your browser data removes it."}
                  </p>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* ---------- History ---------- */}
      <section id="history" className="print-hidden mt-10 scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#101B2D]">My saved checks</h2>
            <p className="mt-1 text-sm text-slate-500">
              {signedIn ? "Saved in your account. Only you can see them." : "Saved on this device only."}
            </p>
          </div>
          {history.length > 0 &&
            (signedIn ? (
              <form action={deleteAllWellnessChecks}>
                <button className="text-sm font-bold text-red-700 underline" onClick={(e) => { if (!confirm("Delete all saved checks? This cannot be undone.")) e.preventDefault(); }}>
                  Delete all
                </button>
              </form>
            ) : (
              <button type="button" className="text-sm font-bold text-red-700 underline" onClick={() => { if (confirm("Delete all saved checks on this device?")) deleteLocal("all"); }}>
                Delete all
              </button>
            ))}
        </div>
        {history.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">Nothing saved yet. Fill in the check, show your report and save it to start tracking.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">BMI</th>
                  <th className="py-2 pr-3">Waist/height</th>
                  <th className="py-2 pr-3">Resting HR</th>
                  <th className="py-2 pr-3">Active min</th>
                  <th className="py-2 pr-3">Sleep</th>
                  <th className="py-2 pr-3">VO2max</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {history.map((c, index) => {
                  const v = (k: MetricKey) => (typeof c.values?.[k] === "number" ? String(c.values[k]) : "–");
                  return (
                    <tr key={c.id ?? `${c.date}-${index}`} className="border-b border-slate-100">
                      <td className="py-2.5 pr-3 font-semibold text-[#101B2D]">{niceDate(c.date)}</td>
                      <td className="py-2.5 pr-3">{v("bmi")}</td>
                      <td className="py-2.5 pr-3">{v("whtr")}</td>
                      <td className="py-2.5 pr-3">{v("restingHr")}</td>
                      <td className="py-2.5 pr-3">{v("activity")}</td>
                      <td className="py-2.5 pr-3">{v("sleep")}</td>
                      <td className="py-2.5 pr-3">{v("vo2Cooper") !== "–" ? v("vo2Cooper") : v("vo2Walk")}</td>
                      <td className="py-2.5 text-right">
                        {signedIn && c.id ? (
                          <form action={deleteWellnessCheck}>
                            <input type="hidden" name="id" value={c.id} />
                            <button className="text-xs font-bold text-slate-500 hover:text-red-700">Delete</button>
                          </form>
                        ) : (
                          <button type="button" onClick={() => deleteLocal(index)} className="text-xs font-bold text-slate-500 hover:text-red-700">
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
