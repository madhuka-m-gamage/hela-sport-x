import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FitnessTool from "../../../components/fitness-tools";
import { findTool, tools } from "../../../lib/tools";

type Props = { params: Promise<{ tool: string }> };

export function generateStaticParams() {
  return tools.map((tool) => ({ tool: tool.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tool: slug } = await params;
  const tool = findTool(slug);
  if (!tool) return {};
  return { title: tool.title, description: tool.short, alternates: { canonical: `/tools/${tool.slug}` } };
}

export default async function ToolPage({ params }: Props) {
  const { tool: slug } = await params;
  const tool = findTool(slug);
  if (!tool) notFound();
  // Update 36: same group first, then other tools, always up to 3.
  const others = [
    ...tools.filter((t) => t.slug !== tool.slug && t.group === tool.group),
    ...tools.filter((t) => t.group !== tool.group),
  ].slice(0, 3);
  const isExerciseTest = tool.group === "Training" || tool.group === "Fitness tests";
  const goodToKnow: Record<string, { title: string; text: string }> = {
    Body: {
      title: "A screening number, not a diagnosis",
      text: "Body measures give a quick first look. Muscle, age and body shape all change what a number means. For a full picture, talk to a doctor or a qualified dietitian.",
    },
    Energy: {
      title: "A starting point, not a rule",
      text: "Energy needs change with training, sleep, illness and growth. Use the result as a guide and adjust it with a qualified dietitian or nutrition professional.",
    },
    Training: {
      title: "Track it the same way each time",
      text: "Use the same method, equipment and time of day when you repeat a measurement, so changes show real progress.",
    },
    "Fitness tests": {
      title: "Repeat under the same conditions",
      text: "Warm up, use the same track or place and test at a similar time of day. Compare your result with your own earlier results first.",
    },
  };
  const note = goodToKnow[tool.group] ?? goodToKnow.Training;

  return (
    <main className="flex-1 bg-[#F5F7FA] text-slate-950">
      <section className="relative overflow-hidden bg-[#101B2D] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(52,211,153,0.2),transparent_32%),linear-gradient(120deg,transparent,rgba(15,118,110,0.14))]" />
        <div className="relative mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
          <Link href="/tools" className="text-sm font-bold text-[#4ade80] hover:text-emerald-200">← Performance tools</Link>
          <p className="mt-6 text-xs font-extrabold uppercase tracking-[0.18em] text-[#4ade80]">{tool.group} · Free calculator</p>
          <h1 className="mt-3 max-w-3xl font-display text-3xl font-black tracking-tight sm:text-5xl">{tool.title}</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">{tool.short}</p>
          <div className="mt-6 flex flex-wrap gap-2 text-xs font-bold text-slate-300"><span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5">Runs on your device</span><span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5">Method and sources included</span></div>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
          <div>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-900/5 sm:p-7" aria-label="Calculator">
          <FitnessTool slug={tool.slug} />
          <p className="mt-5 text-xs text-slate-500">Worked out on your device. Nothing is sent or saved.</p>
        </section>

        <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-7" aria-labelledby="how-heading">
          <h2 id="how-heading" className="text-xl font-extrabold">How it works</h2>
          <div className="mt-3 space-y-3 text-base leading-7 text-slate-700">
            {tool.explain.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>
        </section>

        {tool.findHelp && (
          <Link
            href={tool.findHelp.href}
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#FF8A36] px-5 py-3 text-sm font-bold text-[#101B2D] hover:bg-[#ff9d57]"
          >
            {tool.findHelp.label}
          </Link>
        )}

        <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-7" aria-labelledby="sources-heading">
          <h2 id="sources-heading" className="text-sm font-extrabold uppercase tracking-wide text-slate-500">Sources</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
            {tool.sources.map((source) => <li key={source}>{source}</li>)}
          </ul>
        </section>

        <p className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          {isExerciseTest
            ? "An estimate for healthy adults, not a medical test. Stop exercise and get help if you feel chest pain, faintness or unusual breathlessness."
            : "An estimate for adults, not a medical test or a diagnosis. If you are worried about your weight or health, talk to a doctor or a qualified dietitian."}
        </p>

        </div>
        <aside className="space-y-4 lg:sticky lg:top-28">
          <div className="rounded-3xl bg-[#101B2D] p-6 text-white"><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#4ade80]">Good to know</p><h2 className="mt-3 font-display text-xl font-extrabold">{note.title}</h2><p className="mt-3 text-sm leading-6 text-slate-300">{note.text}</p><Link href="/articles" className="mt-5 inline-flex text-sm font-bold text-[#FF8A36] hover:text-[#ff9d57]">Read sports guides →</Link></div>
          <Link href="/my-check" className="block rounded-3xl bg-[#FF8A36] p-5 text-[#101B2D] hover:bg-[#ff9d57]"><p className="text-xs font-extrabold uppercase tracking-wider">New</p><p className="mt-1 font-display text-lg font-extrabold">Get your full fitness report →</p><p className="mt-1 text-sm">All your numbers on one page, with tracking.</p></Link>
          <div className="rounded-3xl border border-slate-200 bg-white p-5"><p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Privacy</p><p className="mt-2 text-sm leading-6 text-slate-700">Your calculator inputs are processed in your browser and are not submitted to HELASPORTX.</p></div>
        </aside>
        </div>
        {others.length > 0 && (
          <section className="mt-12" aria-labelledby="more-heading">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 id="more-heading" className="font-display text-2xl font-bold text-[#101B2D]">More free tools</h2>
              <Link href="/tools" className="text-sm font-bold text-[#FF8A36] hover:text-[#ff9d57]">All tools →</Link>
            </div>
            <ul className="mt-5 grid gap-4 sm:grid-cols-3">
              {others.map((t) => (
                <li key={t.slug}>
                  <Link
                    href={`/tools/${t.slug}`}
                    className="group flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#4ade80]/60 hover:shadow-lg hover:shadow-slate-900/5"
                  >
                    <span className="w-fit rounded-full bg-[#101B2D] px-2.5 py-1 text-[11px] font-bold text-[#4ade80]">{t.group}</span>
                    <span className="mt-3 font-display font-bold leading-snug text-[#101B2D] group-hover:text-emerald-800">{t.title}</span>
                    <span className="mt-1.5 line-clamp-2 text-sm leading-6 text-slate-600">{t.short}</span>
                    <span className="mt-auto pt-3 text-sm font-bold text-[#FF8A36]">Open tool →</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
