import Link from "next/link";
import { LogoMark, Wordmark } from "./brand-logo";
import TranslateLinks from "./translate-links";
import ReportProblem from "./report-problem";

/*
 * Footer, grouped into four short columns (update 31b) so the list of
 * links does not get too long.
 */
const columns: { title: string; links: [string, string][] }[] = [
  {
    title: "Find",
    links: [
      ["/directory", "Directory"],
      ["/districts", "Sports by district"],
      ["/categories/sports-activities", "Explore sports"],
      ["/events", "Events calendar"],
      ["/jobs", "Jobs and opportunities"],
      ["/support", "Support young athletes"],
    ],
  },
  {
    title: "Learn",
    links: [
      ["/tools", "Free fitness tools"],
      ["/articles", "Guides"],
      ["/faq", "Questions (FAQ)"],
      ["/safety", "Safety and helplines"],
    ],
  },
  {
    title: "For providers",
    links: [
      ["/providers", "Provider information"],
      ["/account/profile/new", "Add your profile"],
      ["/about-listings", "About the listings"],
      ["/report", "Report a mistake"],
    ],
  },
  {
    title: "HELASPORTX",
    links: [
      ["/about", "About us"],
      ["/contact", "Contact us"],
      ["/privacy", "Privacy policy"],
      ["/terms", "Terms of use"],
    ],
  },
];

export default function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-[#0B1422]">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#4ade80]/10 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-5 py-12 lg:px-8">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-white/10 pb-8">
          <div>
            <Link href="/" className="flex items-center gap-3" aria-label="HELASPORTX home">
              <LogoMark size={44} />
              <span className="flex flex-col leading-none">
                <Wordmark className="text-2xl" />
                <span className="mt-1.5 text-xs font-semibold text-slate-400">Need It in Sport? Find It Here.</span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-400">
              Sri Lanka&apos;s all-in-one sports discovery and connection
              platform. Every listing shows its source and its claim status.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/providers"
              className="rounded-xl bg-[#FF8A36] px-4 py-2.5 text-sm font-bold text-[#101B2D] hover:bg-[#ff9d57]"
            >
              List your service free
            </Link>
            <Link
              href="/app"
              className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-bold text-slate-200 hover:border-[#4ade80] hover:text-[#4ade80]"
            >
              Get the app
            </Link>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4">
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <p className="text-xs font-extrabold uppercase tracking-widest text-slate-500">{column.title}</p>
              <ul className="mt-3 grid gap-2">
                {column.links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="text-sm font-semibold text-slate-300 hover:text-[#4ade80]">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <p className="mt-8 max-w-3xl text-xs leading-5 text-slate-500">
          A source-linked listing does not mean an organisation has claimed or
          verified its profile, partnered with HELASPORTX, or confirmed public
          services, prices, or availability.
        </p>
        <p className="mt-3 max-w-3xl text-xs leading-5 text-slate-500">
          Some place names and locations:{" "}
          <a
            className="underline underline-offset-2 hover:text-slate-300"
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
          >
            Map data © OpenStreetMap contributors (ODbL)
          </a>
        </p>
        <p className="mt-4 text-sm">
          <ReportProblem className="font-bold text-green-300 underline-offset-4 hover:underline" label="🐞 Something not working? Report a problem" />
        </p>
        <TranslateLinks />
      </div>
      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <span>© 2026 HELASPORTX</span>
          <span>Information only. Contact each provider directly to book.</span>
        </div>
      </div>
    </footer>
  );
}
