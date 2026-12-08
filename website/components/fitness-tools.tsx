"use client";

import { useState, type ReactNode } from "react";

/*
 * Update 31: the calculators. Everything is worked out in the browser.
 * Nothing is sent to Sports Hub or saved.
 */

const input =
  "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100";
const labelClass = "block text-sm font-bold text-slate-800";

function num(value: string) {
  const n = Number(value.replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}

function Field({
  label,
  value,
  onChange,
  unit,
  step = "any",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  unit?: string;
  step?: string;
}) {
  return (
    <label className={labelClass}>
      {label}
      {unit && <span className="font-normal text-slate-500"> ({unit})</span>}
      <input inputMode="decimal" type="number" step={step} value={value} onChange={(e) => onChange(e.target.value)} className={input} />
    </label>
  );
}

function Choice<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: [T, string][];
}) {
  return (
    <label className={labelClass}>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className={input}>
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

function Result({ children }: { children: ReactNode }) {
  return (
    <div className="mt-6 rounded-3xl border border-emerald-200 bg-emerald-50 p-5" role="status" aria-live="polite">
      {children}
    </div>
  );
}

function Big({ value, unit, label }: { value: string; unit?: string; label: string }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">{label}</p>
      <p className="mt-1 font-display text-4xl font-bold text-emerald-950">
        {value}
        {unit && <span className="ml-1 text-lg font-semibold">{unit}</span>}
      </p>
    </div>
  );
}

const grid = "grid gap-4 sm:grid-cols-2";

/* ---------- BMI ---------- */
function BmiTool() {
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const w = num(weight);
  const h = num(height) / 100;
  const bmi = w > 20 && w < 300 && h > 1 && h < 2.5 ? w / (h * h) : NaN;
  const who = bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal range" : bmi < 30 ? "Overweight" : "Obesity";
  const asian =
    bmi < 18.5 ? "Underweight" : bmi < 23 ? "Acceptable risk" : bmi < 27.5 ? "Increased risk" : "High risk";
  return (
    <>
      <div className={grid}>
        <Field label="Weight" unit="kg" value={weight} onChange={setWeight} />
        <Field label="Height" unit="cm" value={height} onChange={setHeight} />
      </div>
      {Number.isFinite(bmi) && (
        <Result>
          <Big label="Your BMI" value={bmi.toFixed(1)} unit="kg/m²" />
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-white p-3">
              <dt className="text-xs font-bold uppercase text-slate-500">WHO international</dt>
              <dd className="mt-1 font-bold text-slate-900">{who}</dd>
            </div>
            <div className="rounded-2xl bg-white p-3">
              <dt className="text-xs font-bold uppercase text-slate-500">WHO Asian action points</dt>
              <dd className="mt-1 font-bold text-slate-900">{asian}</dd>
            </div>
          </dl>
          <p className="mt-3 text-sm text-emerald-950">
            Muscular athletes often have a high BMI without extra fat. Use the
            waist-to-height ratio as a second check.
          </p>
        </Result>
      )}
    </>
  );
}

/* ---------- Waist to height ---------- */
function WaistTool() {
  const [waist, setWaist] = useState("");
  const [height, setHeight] = useState("");
  const ratio = num(waist) / num(height);
  const ok = Number.isFinite(ratio) && ratio > 0.25 && ratio < 1.2;
  return (
    <>
      <div className={grid}>
        <Field label="Waist" unit="cm" value={waist} onChange={setWaist} />
        <Field label="Height" unit="cm" value={height} onChange={setHeight} />
      </div>
      {ok && (
        <Result>
          <Big label="Waist-to-height ratio" value={ratio.toFixed(2)} />
          <p className="mt-3 font-semibold text-emerald-950">
            {ratio < 0.5
              ? "Below 0.5: your waist is less than half your height."
              : "0.5 or more: a sign of higher health risk linked to fat around the middle. A health professional can help you check."}
          </p>
        </Result>
      )}
    </>
  );
}

/* ---------- BMR / TDEE ---------- */
const activity: [string, string, number][] = [
  ["1.2", "Mostly sitting, little exercise", 1.2],
  ["1.375", "Light exercise 1 to 3 days a week", 1.375],
  ["1.55", "Moderate exercise 3 to 5 days a week", 1.55],
  ["1.725", "Hard exercise 6 to 7 days a week", 1.725],
  ["1.9", "Very hard training or a physical job plus training", 1.9],
];

function EnergyTool() {
  const [sex, setSex] = useState<"m" | "f">("m");
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [factor, setFactor] = useState("1.55");
  const a = num(age);
  const w = num(weight);
  const h = num(height);
  const valid = a >= 18 && a <= 90 && w > 30 && w < 250 && h > 120 && h < 230;
  const bmr = valid ? 10 * w + 6.25 * h - 5 * a + (sex === "m" ? 5 : -161) : NaN;
  const tdee = bmr * Number(factor);
  return (
    <>
      <div className={grid}>
        <Choice label="Sex" value={sex} onChange={setSex} options={[["m", "Male"], ["f", "Female"]]} />
        <Field label="Age" unit="years, 18 or older" value={age} onChange={setAge} step="1" />
        <Field label="Weight" unit="kg" value={weight} onChange={setWeight} />
        <Field label="Height" unit="cm" value={height} onChange={setHeight} />
        <div className="sm:col-span-2">
          <Choice label="Activity" value={factor} onChange={setFactor} options={activity.map(([v, text]) => [v, text])} />
        </div>
      </div>
      {age && Number(age) < 18 && (
        <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          This calculator is for adults. Young people are still growing: please ask a coach, doctor or dietitian.
        </p>
      )}
      {valid && (
        <Result>
          <div className="grid gap-4 sm:grid-cols-2">
            <Big label="At rest (BMR)" value={Math.round(bmr).toLocaleString("en-GB")} unit="kcal/day" />
            <Big label="To keep your weight steady (TDEE)" value={Math.round(tdee).toLocaleString("en-GB")} unit="kcal/day" />
          </div>
          <p className="mt-3 text-sm text-emerald-950">
            A rough guide: real needs can be about 10 percent higher or lower.
            Eating much less than you need can harm health and performance.
          </p>
        </Result>
      )}
      <p className="mt-4 text-xs leading-5 text-slate-500">
        If food, weight or body shape often worries you, talk to someone you
        trust or a health professional. You do not have to handle it alone.
      </p>
    </>
  );
}

/* ---------- Heart rate zones ---------- */
function HeartRateTool() {
  const [age, setAge] = useState("");
  const [max, setMax] = useState("");
  const a = num(age);
  const measured = num(max);
  const hrMax = measured > 120 && measured < 230 ? measured : a >= 10 && a <= 90 ? 208 - 0.7 * a : NaN;
  const zones: [string, number, number, string][] = [
    ["Zone 1", 0.5, 0.6, "Very easy, recovery"],
    ["Zone 2", 0.6, 0.7, "Easy, you can talk in full sentences"],
    ["Zone 3", 0.7, 0.8, "Steady, harder to talk"],
    ["Zone 4", 0.8, 0.9, "Hard, near your threshold"],
    ["Zone 5", 0.9, 1, "Very hard, short efforts"],
  ];
  return (
    <>
      <div className={grid}>
        <Field label="Age" unit="years" value={age} onChange={setAge} step="1" />
        <Field label="Tested maximum heart rate (optional)" unit="beats/min" value={max} onChange={setMax} step="1" />
      </div>
      {Number.isFinite(hrMax) && (
        <Result>
          <Big
            label={measured > 120 ? "Your tested maximum" : "Estimated maximum (Tanaka)"}
            value={String(Math.round(hrMax))}
            unit="beats/min"
          />
          <table className="mt-4 w-full text-left text-sm">
            <tbody>
              {zones.map(([name, lo, hi, text]) => (
                <tr key={name} className="border-b border-emerald-200">
                  <th scope="row" className="py-2 pr-3 font-bold text-emerald-950">{name}</th>
                  <td className="py-2 pr-3 font-semibold">
                    {Math.round(hrMax * lo)} to {Math.round(hrMax * hi)}
                  </td>
                  <td className="py-2 text-emerald-950">{text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Result>
      )}
    </>
  );
}

/* ---------- Pace and race predictor ---------- */
function fmtTime(seconds: number) {
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
}

function PaceTool() {
  const [distance, setDistance] = useState("5");
  const [hours, setHours] = useState("0");
  const [minutes, setMinutes] = useState("");
  const [seconds, setSeconds] = useState("0");
  const d = num(distance);
  const t = (num(hours) || 0) * 3600 + (num(minutes) || 0) * 60 + (num(seconds) || 0);
  const valid = d > 0.4 && d < 200 && t > 60;
  const targets: [string, number][] = [
    ["5 km", 5],
    ["10 km", 10],
    ["Half marathon", 21.0975],
    ["Marathon", 42.195],
  ];
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Distance" unit="km" value={distance} onChange={setDistance} />
        <Field label="Hours" value={hours} onChange={setHours} step="1" />
        <Field label="Minutes" value={minutes} onChange={setMinutes} step="1" />
        <Field label="Seconds" value={seconds} onChange={setSeconds} step="1" />
      </div>
      {valid && (
        <Result>
          <Big label="Your pace" value={fmtTime(t / d)} unit="per km" />
          <table className="mt-4 w-full text-left text-sm">
            <thead>
              <tr className="text-xs uppercase text-emerald-800">
                <th className="py-1">Distance</th>
                <th className="py-1">Predicted time</th>
                <th className="py-1">Pace per km</th>
              </tr>
            </thead>
            <tbody>
              {targets.map(([name, km]) => {
                const predicted = t * Math.pow(km / d, 1.06);
                return (
                  <tr key={name} className="border-t border-emerald-200">
                    <td className="py-2 font-bold text-emerald-950">{name}</td>
                    <td className="py-2 font-semibold">{fmtTime(predicted)}</td>
                    <td className="py-2">{fmtTime(predicted / km)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Result>
      )}
    </>
  );
}

/* ---------- 1RM ---------- */
function OneRepTool() {
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");
  const w = num(weight);
  const r = num(reps);
  const valid = w > 0 && w < 600 && r >= 1 && r <= 15;
  const epley = r === 1 ? w : w * (1 + r / 30);
  const brzycki = w * (36 / (37 - r));
  return (
    <>
      <div className={grid}>
        <Field label="Weight lifted" unit="kg" value={weight} onChange={setWeight} />
        <Field label="Repetitions done" unit="1 to 15" value={reps} onChange={setReps} step="1" />
      </div>
      {valid && (
        <Result>
          <Big label="Your estimated one-rep max" value={((epley + brzycki) / 2).toFixed(1)} unit="kg" />
          <p className="mt-2 text-sm text-emerald-950">
            {r === 1
              ? "You did 1 repetition, so this weight is your one-rep max."
              : `Likely between ${Math.min(epley, brzycki).toFixed(1)} and ${Math.max(epley, brzycki).toFixed(1)} kg.`}
          </p>
          <p className="mt-1 text-xs text-emerald-900">
            Two research formulas, same person: Epley {epley.toFixed(1)} kg · Brzycki {brzycki.toFixed(1)} kg. The main number is their average.
          </p>
          <h3 className="mt-5 text-sm font-extrabold text-emerald-950">Training weights from your 1RM</h3>
          <table className="mt-2 w-full text-left text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-emerald-800">
                <th scope="col" className="py-1.5 pr-3">% of 1RM</th>
                <th scope="col" className="py-1.5 pr-3">Weight</th>
                <th scope="col" className="py-1.5 pr-3">About how many reps</th>
                <th scope="col" className="py-1.5">Mostly used for</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  [95, "2", "Maximum strength"],
                  [90, "4", "Maximum strength"],
                  [85, "6", "Strength"],
                  [80, "8", "Strength and muscle size"],
                  [75, "10", "Muscle size"],
                  [70, "12", "Muscle size and technique"],
                ] as const
              ).map(([pct, repsAt, use]) => (
                <tr key={pct} className="border-t border-emerald-200">
                  <td className="py-1.5 pr-3 font-bold text-emerald-950">{pct}%</td>
                  <td className="py-1.5 pr-3 font-semibold">{(((epley + brzycki) / 2) * pct / 100).toFixed(1)} kg</td>
                  <td className="py-1.5 pr-3">about {repsAt}</td>
                  <td className="py-1.5 text-emerald-950">{use}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-emerald-900">
            Reps are a general guide: the real number differs between people,
            exercises and training experience. Stop 1 to 2 reps before failure
            for most training.
          </p>
          {r > 10 && <p className="mt-3 text-sm text-emerald-950">More than 10 repetitions makes the estimate less accurate.</p>}
        </Result>
      )}
    </>
  );
}

/* ---------- Sweat rate ---------- */
function SweatTool() {
  const [before, setBefore] = useState("");
  const [after, setAfter] = useState("");
  const [drank, setDrank] = useState("0");
  const [urine, setUrine] = useState("0");
  const [minutes, setMinutes] = useState("60");
  const b = num(before);
  const a = num(after);
  const loss = b - a + (num(drank) || 0) / 1000 - (num(urine) || 0) / 1000;
  const hours = num(minutes) / 60;
  const valid = b > 30 && a > 30 && hours > 0.2 && loss > 0 && loss < 8;
  const percent = ((b - a) / b) * 100;
  return (
    <>
      <div className={grid}>
        <Field label="Weight before" unit="kg" value={before} onChange={setBefore} />
        <Field label="Weight after" unit="kg" value={after} onChange={setAfter} />
        <Field label="Fluid drunk during" unit="ml" value={drank} onChange={setDrank} step="10" />
        <Field label="Urine passed during (if known)" unit="ml" value={urine} onChange={setUrine} step="10" />
        <Field label="Session length" unit="minutes" value={minutes} onChange={setMinutes} step="1" />
      </div>
      {valid && (
        <Result>
          <div className="grid gap-4 sm:grid-cols-2">
            <Big label="Sweat rate" value={(loss / hours).toFixed(2)} unit="litres per hour" />
            <Big label="Body weight lost" value={percent.toFixed(1)} unit="%" />
          </div>
          <p className="mt-3 text-sm text-emerald-950">
            {percent > 2
              ? "You lost more than 2 percent of your body weight. Next time, drink a bit more during training, up to about your sweat rate."
              : "You lost less than 2 percent of your body weight: your drinking plan worked for this session."}
          </p>
        </Result>
      )}
    </>
  );
}

/* ---------- Cooper ---------- */
function CooperTool() {
  const [distance, setDistance] = useState("");
  const d = num(distance);
  const valid = d > 800 && d < 5500;
  return (
    <>
      <Field label="Distance covered in 12 minutes" unit="metres" value={distance} onChange={setDistance} step="10" />
      {valid && (
        <Result>
          <Big label="Estimated VO2max" value={((d - 504.9) / 44.73).toFixed(1)} unit="ml/kg/min" />
          <p className="mt-3 text-sm text-emerald-950">
            Repeat the test every 6 to 8 weeks on the same track, at the same
            time of day, to see your progress.
          </p>
        </Result>
      )}
    </>
  );
}

/* ---------- Rockport walk ---------- */
function WalkTool() {
  const [sex, setSex] = useState<"m" | "f">("m");
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [minutes, setMinutes] = useState("");
  const [seconds, setSeconds] = useState("0");
  const [hr, setHr] = useState("");
  const a = num(age);
  const pounds = num(weight) * 2.20462;
  const time = (num(minutes) || 0) + (num(seconds) || 0) / 60;
  const h = num(hr);
  const valid = a >= 18 && a <= 90 && pounds > 66 && time > 8 && time < 40 && h > 60 && h < 220;
  const vo2 = 132.853 - 0.0769 * pounds - 0.3877 * a + 6.315 * (sex === "m" ? 1 : 0) - 3.2649 * time - 0.1565 * h;
  return (
    <>
      <div className={grid}>
        <Choice label="Sex" value={sex} onChange={setSex} options={[["m", "Male"], ["f", "Female"]]} />
        <Field label="Age" unit="years" value={age} onChange={setAge} step="1" />
        <Field label="Weight" unit="kg" value={weight} onChange={setWeight} />
        <Field label="Heart rate at the end" unit="beats/min" value={hr} onChange={setHr} step="1" />
        <Field label="Walk time: minutes" value={minutes} onChange={setMinutes} step="1" />
        <Field label="Walk time: seconds" value={seconds} onChange={setSeconds} step="1" />
      </div>
      {valid && (
        <Result>
          <Big label="Estimated VO2max" value={vo2.toFixed(1)} unit="ml/kg/min" />
        </Result>
      )}
    </>
  );
}

/* ---------- Vertical jump ---------- */
function JumpTool() {
  const [jump, setJump] = useState("");
  const [weight, setWeight] = useState("");
  const j = num(jump);
  const w = num(weight);
  const valid = j > 5 && j < 120 && w > 30 && w < 200;
  const power = 60.7 * j + 45.3 * w - 2055;
  return (
    <>
      <div className={grid}>
        <Field label="Jump height" unit="cm" value={jump} onChange={setJump} />
        <Field label="Body weight" unit="kg" value={weight} onChange={setWeight} />
      </div>
      {valid && power > 0 && (
        <Result>
          <div className="grid gap-4 sm:grid-cols-2">
            <Big label="Peak power" value={Math.round(power).toLocaleString("en-GB")} unit="W" />
            <Big label="Power per kg" value={(power / w).toFixed(1)} unit="W/kg" />
          </div>
        </Result>
      )}
    </>
  );
}

const registry: Record<string, () => ReactNode> = {
  bmi: () => <BmiTool />,
  "waist-to-height": () => <WaistTool />,
  "energy-needs": () => <EnergyTool />,
  "heart-rate-zones": () => <HeartRateTool />,
  "running-pace": () => <PaceTool />,
  "one-rep-max": () => <OneRepTool />,
  "sweat-rate": () => <SweatTool />,
  "cooper-test": () => <CooperTool />,
  "walk-test": () => <WalkTool />,
  "vertical-jump": () => <JumpTool />,
};

export default function FitnessTool({ slug }: { slug: string }) {
  const render = registry[slug];
  return render ? <>{render()}</> : null;
}
