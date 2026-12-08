import Link from "next/link";

// Update 25: friendly page when an address does not exist.
export default function NotFound() {
  const links = [
    { href: "/directory", label: "Browse the directory" },
    { href: "/categories", label: "See all categories" },
    { href: "/articles", label: "Read the guides" },
    { href: "/contact", label: "Contact us" },
  ];

  return (
    <main className="flex-1 bg-slate-50 text-slate-900">
      <div className="bg-slate-950 px-5 pb-12 pt-12 sm:pt-16">
        <div className="mx-auto max-w-2xl">
          <p className="font-display text-6xl font-bold text-green-400">404</p>
          <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
            We could not find that page
          </h1>
          <p className="mt-3 text-slate-300">
            The link may be old, or the listing may have moved or been removed.
            Try a search:
          </p>
          <form action="/search" method="get" role="search" className="mt-6 flex gap-2 rounded-2xl bg-white p-2">
            <label htmlFor="notfound-search" className="sr-only">Search HELASPORTX</label>
            <input
              id="notfound-search"
              name="q"
              type="search"
              placeholder="Swimming, gym, club name, town…"
              className="min-w-0 flex-1 rounded-xl px-4 py-3 text-base text-slate-950 outline-none placeholder:text-slate-400"
            />
            <button type="submit" className="rounded-xl bg-orange-500 px-5 font-bold text-slate-950 transition hover:bg-orange-400">
              Search
            </button>
          </form>
        </div>
      </div>
      <div className="mx-auto max-w-2xl px-5 py-10">
        <ul className="grid gap-3 sm:grid-cols-2">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 font-semibold text-slate-900 transition hover:border-green-600"
              >
                {link.label}
                <span className="font-bold text-green-700" aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-8">
          <Link href="/" className="font-bold text-green-700 hover:text-green-800">← Back to the home page</Link>
        </p>
      </div>
    </main>
  );
}
