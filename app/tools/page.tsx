import type { Metadata } from "next";
import Link from "next/link";
import { tools } from "../../lib/tools";

export const metadata: Metadata = {
  title: "Sports performance tools and fitness calculators | HELASPORTX",
  description: "Explore practical fitness calculators and field-test guides for athletes, coaches and active people in Sri Lanka. Transparent formulas and research references.",
  alternates: { canonical: "/tools" },
};

const groups = [
  { name: "Body & measurements", key: "Body", icon: "◉", accent: "from-cyan-400/20 to-blue-500/5", description: "Understand basic body measurements and health-related estimates." },
  { name: "Energy & nutrition", key: "Energy", icon: "✳", accent: "from-amber-300/25 to-orange-500/5", description: "Explore daily energy needs and practical estimates." },
  { name: "Training & performance", key: "Training", icon: "↗", accent: "from-emerald-400/20 to-teal-500/5", description: "Plan training intensities, pace, strength and hydration." },
  { name: "Fitness field tests", key: "Fitness tests", icon: "⌁", accent: "from-violet-400/20 to-indigo-500/5", description: "Use simple field protocols to estimate selected fitness qualities." },
] as const;

const toolIcons: Record<string, string> = {
  bmi: "◎", "waist-to-height": "↔", "energy-needs": "✳", "heart-rate-zones": "♥", "running-pace": "↗", "one-rep-max": "▥", "sweat-rate": "≈", "cooper-test": "◷", "walk-test": "⌁", "vertical-jump": "↑",
};

export default function ToolsPage() {
  return (
    <main className="flex-1 bg-[#F5F7FA] text-slate-950">
      <section className="relative isolate overflow-hidden bg-[#101B2D] text-white">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_78%_18%,rgba(52,211,153,0.22),transparent_30%),radial-gradient(circle_at_15%_90%,rgba(74,222,128,0.22),transparent_35%)]" />
        <div className="absolute -right-20 top-8 -z-10 h-80 w-80 rounded-full border border-emerald-300/10 sm:right-16 sm:h-[28rem] sm:w-[28rem]" />
        <div className="absolute -right-8 top-20 -z-10 h-64 w-64 rounded-full border border-emerald-300/10 sm:right-28 sm:h-80 sm:w-80" />
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-5 sm:px-8 sm:py-20 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:py-24">
          <div>
            <div className="hidden items-center gap-2 rounded-full border border-emerald-300/25 sm:inline-flex bg-emerald-300/10 px-3.5 py-1.5 text-xs font-bold tracking-wide text-emerald-200"><span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> HELASPORTX PERFORMANCE CENTRE</div>
            <h1 className="max-w-3xl font-display text-2xl font-black leading-[1.1] tracking-tight sm:mt-6 sm:text-6xl sm:leading-[1.05]">Make every training decision <span className="text-[#4ade80]">more informed.</span></h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300 sm:mt-6 sm:text-lg sm:leading-8">Practical calculators and field-test guides for athletes, coaches and active people. Understand the numbers behind training, fitness and performance.</p>
            <div className="mt-8 hidden flex-wrap gap-3 sm:flex">
              <a href="#tool-library" className="inline-flex items-center gap-2 rounded-xl bg-emerald-300 px-5 py-3.5 text-sm font-extrabold text-emerald-950 shadow-lg shadow-emerald-950/20 transition hover:-translate-y-0.5 hover:bg-emerald-200">Explore all tools <span aria-hidden="true">↓</span></a>
              <Link href="/articles" className="inline-flex items-center rounded-xl border border-white/15 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-white/10">Read sports guides <span className="ml-2" aria-hidden="true">↗</span></Link>
            </div>
            <div className="mt-10 hidden flex-wrap gap-x-8 gap-y-3 border-t border-white/10 pt-6 text-sm text-slate-300 sm:flex">
              <span><strong className="text-2xl font-black text-white">{tools.length}</strong><span className="ml-2">free tools</span></span>
              <span><strong className="text-2xl font-black text-white">{groups.length}</strong><span className="ml-2">tool collections</span></span>
              <span><strong className="text-2xl font-black text-white">100%</strong><span className="ml-2">on-device calculations</span></span>
            </div>
          </div>
          <div className="relative mx-auto hidden w-full max-w-md lg:block">
            <div className="rounded-[2rem] border border-white/10 bg-white/[0.06] p-4 shadow-2xl shadow-black/30 backdrop-blur-sm sm:p-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#4ade80]">Performance snapshot</p><p className="mt-1 text-sm text-slate-300">Example training metrics</p></div><span className="rounded-full bg-emerald-300/10 px-3 py-1 text-xs font-bold text-emerald-200">Illustrative</span></div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                {[{ label: "Heart-rate zones", value: "5 zones", icon: "♥" }, { label: "Running pace", value: "min / km", icon: "↗" }, { label: "Strength estimate", value: "1RM", icon: "▥" }, { label: "Jump performance", value: "Power", icon: "↑" }].map((item) => <div key={item.label} className="rounded-2xl border border-white/10 bg-slate-950/40 p-4"><span className="text-2xl text-[#4ade80]">{item.icon}</span><p className="mt-3 text-xs text-slate-400">{item.label}</p><p className="mt-1 font-display text-lg font-extrabold text-white">{item.value}</p></div>)}
              </div>
              <div className="mt-4 rounded-2xl bg-gradient-to-r from-emerald-300 to-teal-300 p-4 text-emerald-950"><p className="text-xs font-bold uppercase tracking-wider">Built for learning</p><p className="mt-1 text-sm font-semibold leading-6">Every tool explains its method, assumptions and research source.</p></div>
            </div>
            <div className="absolute -bottom-5 -left-5 hidden rounded-2xl border border-white/10 bg-slate-900 px-4 py-3 shadow-xl sm:block"><span className="text-xs text-slate-400">Privacy first</span><p className="text-sm font-extrabold text-white">Your inputs stay on your device</p></div>
          </div>
        </div>
      </section>

      {/* Update 39: link to the personal report */}
      <section className="mx-auto max-w-7xl px-4 pt-4 sm:px-8 sm:pt-10">
        <Link href="/my-check" className="group relative flex flex-col gap-4 overflow-hidden rounded-3xl bg-gradient-to-r from-[#101B2D] to-[#1A2840] p-6 text-white shadow-xl shadow-slate-900/10 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <span aria-hidden="true" className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-[#4ade80]/15 blur-2xl" />
          <span className="relative">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#FF8A36]">New · free</span>
            <span className="mt-2 block font-display text-2xl font-extrabold sm:text-3xl">My fitness check: your one-page report</span>
            <span className="mt-2 block max-w-2xl text-sm leading-6 text-slate-300">Body, activity, sleep and fitness tests in one place, with plain explanations, who could help, and progress tracking.</span>
          </span>
          <span className="relative inline-flex w-fit shrink-0 items-center gap-2 rounded-xl bg-[#FF8A36] px-5 py-3 text-sm font-bold text-[#101B2D] group-hover:bg-[#ff9d57]">Start my check <span aria-hidden="true">→</span></span>
        </Link>
      </section>

      {/* Update 67: on phones the tool list comes straight after (the group cards repeat it) */}
      <section className="mx-auto hidden max-w-7xl px-5 py-12 sm:block sm:px-8 sm:py-16">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800">Explore by purpose</p><h2 className="mt-2 font-display text-2xl font-black tracking-tight sm:text-3xl">Find the right tool for your goal</h2></div><p className="max-w-md text-sm leading-6 text-slate-500">Start with a collection, then choose a calculator or test that fits your question.</p></div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map((group, index) => <a key={group.key} href={`#group-${index}`} className={`group rounded-3xl border border-slate-200 bg-gradient-to-br ${group.accent} bg-white p-5 transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl hover:shadow-slate-900/5`}><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl font-black text-emerald-800 shadow-sm">{group.icon}</span><h3 className="mt-5 font-display text-lg font-extrabold">{group.name}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{group.description}</p><span className="mt-5 inline-flex text-sm font-extrabold text-emerald-800">Explore collection <span className="ml-2 transition group-hover:translate-x-1">→</span></span></a>)}
        </div>
      </section>

      <section id="tool-library" className="mx-auto max-w-7xl scroll-mt-24 px-4 pb-16 pt-6 sm:px-8 sm:pb-20 sm:pt-0">
        <div className="mb-5 sm:mb-8"><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800">The tool library</p><h2 className="mt-2 font-display text-2xl font-black tracking-tight sm:text-3xl">Calculators, tests and training helpers</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Choose a tool to open its calculator, read how it works and review the supporting references.</p></div>
        <div className="space-y-12">
          {groups.map((group, index) => {
            const items = tools.filter((tool) => tool.group === group.key);
            return <section key={group.key} id={`group-${index}`} className="scroll-mt-28"><div className="mb-4 flex items-center justify-between gap-4"><div><h3 className="font-display text-xl font-extrabold">{group.name}</h3><p className="mt-1 text-sm text-slate-500">{items.length} {items.length === 1 ? "tool" : "tools"}</p></div><span className="hidden rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-500 sm:inline">Collection {String(index + 1).padStart(2, "0")}</span></div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((tool) => <Link key={tool.slug} href={`/tools/${tool.slug}`} className="group flex min-h-48 flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl hover:shadow-slate-900/5"><div className="flex items-start justify-between"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-2xl font-black text-emerald-800">{toolIcons[tool.slug] ?? "✦"}</span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Free tool</span></div><h4 className="mt-5 font-display text-lg font-extrabold leading-snug text-slate-900 group-hover:text-emerald-800">{tool.title}</h4><p className="mt-2 text-sm leading-6 text-slate-600">{tool.short}</p><span className="mt-auto inline-flex items-center pt-5 text-sm font-extrabold text-emerald-800">Open tool <span className="ml-2 transition group-hover:translate-x-1">→</span></span></Link>)}</div>
            </section>;
          })}
        </div>
      </section>
      <section className="border-t border-slate-200 bg-white"><div className="mx-auto grid max-w-7xl gap-6 px-5 py-10 sm:px-8 md:grid-cols-[1fr_auto] md:items-center"><div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800">Use tools responsibly</p><h2 className="mt-2 font-display text-xl font-black">Useful estimates, not medical diagnoses.</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Results depend on the accuracy of your inputs and the assumptions behind each formula. Field tests are not a substitute for laboratory assessment or advice from a qualified professional. Stop if you feel unwell during exercise.</p></div><Link href="/articles" className="inline-flex w-fit items-center rounded-xl bg-slate-950 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-900">Explore expert guides <span className="ml-2">→</span></Link></div></section>
    </main>
  );
}
