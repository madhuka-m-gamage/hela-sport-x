import Link from "next/link";

/*
 * Update 53c: one Javelin game with tabs, instead of 3 separate cards.
 * Plain links (no hooks), so it works on every page, also /play/rooms/CODE.
 */
export type JavelinTab = "play" | "career" | "athlete" | "rooms" | "ranking";

const TABS: { id: JavelinTab; label: string; icon: string; href: string }[] = [
  { id: "play", label: "Play", icon: "🎯", href: "/play" },
  { id: "career", label: "Career", icon: "🗺️", href: "/play/career" },
  { id: "athlete", label: "Athlete", icon: "🏋️", href: "/play/athlete" }, // Update 47d-1
  { id: "rooms", label: "Rooms", icon: "🏟️", href: "/play/rooms" },
  { id: "ranking", label: "Ranking", icon: "🏆", href: "/play#ranking" },
];

export default function JavelinTabs({ active, dark = true }: { active: JavelinTab; dark?: boolean }) {
  return (
    <nav aria-label="Javelin" className="-mx-1 flex min-w-0 gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {TABS.map((t) => {
        const on = t.id === active;
        return (
          <Link
            key={t.id}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold transition sm:px-4 sm:py-2 sm:text-sm ${
              on
                ? "bg-[#FF8A36] text-[#101B2D]"
                : dark
                  ? "border border-white/20 text-white hover:border-[#4ade80]"
                  : "bg-white text-[#101B2D] ring-1 ring-slate-200 hover:ring-[#FF8A36]"
            }`}
          >
            <span aria-hidden="true">{t.icon}</span> {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
