/*
 * Update 36: HELASPORTX brand pieces, shared by the header and footer.
 * LogoMark is the ORIGINAL running-person symbol, copied unchanged from
 * the earlier header. Do not redraw or replace it.
 */
export function LogoMark({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true" className="shrink-0" style={{ minWidth: size }}>
      <rect width="34" height="34" rx="9" fill="#4ade80" />
      <path d="M9 22c4-1 6-4 8-9s5-6 8-5" stroke="#020617" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="12" cy="11" r="3" fill="#020617" />
    </svg>
  );
}

/* HELASPORT in white, final X in the original logo green and slightly taller. */
export function Wordmark({ className = "text-[19px]" }: { className?: string }) {
  return (
    <span translate="no" className={`notranslate whitespace-nowrap font-display font-extrabold tracking-tight text-white ${className}`}>
      HELASPORT<span className="inline-block origin-bottom-left scale-[1.18] pl-[1px] pr-[2px] text-[#4ade80]">X</span>
    </span>
  );
}
