/*
 * Update 22: simple drawn pictures for the home page (our own drawings,
 * no copyright problems). A real photo replaces them when the file exists
 * in public/images (see PHOTO-LIST.txt, "HOME PAGE SLIDES").
 */

export type ArtKind = "run" | "rugby" | "sail" | "cricket" | "photos";

export default function SportArt({ kind, className = "" }: { kind: ArtKind; className?: string }) {
  return (
    <svg
      viewBox="0 0 400 300"
      className={className}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {kind === "run" && (
        <>
          <rect width="400" height="300" fill="#1e3a8a" />
          <circle cx="320" cy="70" r="38" fill="#facc15" />
          <path d="M0 230 Q200 180 400 230 L400 300 L0 300 Z" fill="#0f172a" />
          <path d="M0 250 Q200 205 400 250" stroke="#f8fafc" strokeWidth="3" strokeDasharray="18 14" fill="none" />
          {/* runner */}
          <g stroke="#4ade80" strokeWidth="14" strokeLinecap="round" fill="none">
            <circle cx="190" cy="78" r="16" fill="#4ade80" stroke="none" />
            <path d="M185 100 L170 160" />
            <path d="M183 112 L215 132 L240 118" />
            <path d="M183 112 L150 128 L132 112" />
            <path d="M170 160 L205 185 L200 222" />
            <path d="M170 160 L140 195 L105 192" />
          </g>
          <g stroke="#f97316" strokeWidth="6" strokeLinecap="round">
            <path d="M60 120 H110" />
            <path d="M40 145 H100" />
            <path d="M70 170 H115" />
          </g>
        </>
      )}

      {kind === "rugby" && (
        <>
          <rect width="400" height="300" fill="#064e3b" />
          <g stroke="#bbf7d0" strokeWidth="3" opacity="0.5">
            <path d="M0 80 H400" />
            <path d="M0 160 H400" />
            <path d="M0 240 H400" />
          </g>
          {/* posts */}
          <g stroke="#f8fafc" strokeWidth="9" strokeLinecap="round">
            <path d="M290 40 V250" />
            <path d="M350 40 V250" />
            <path d="M290 170 H350" />
          </g>
          {/* ball */}
          <g transform="rotate(-30 150 160)">
            <ellipse cx="150" cy="160" rx="78" ry="46" fill="#f97316" />
            <path d="M95 160 H205" stroke="#0f172a" strokeWidth="5" />
            <g stroke="#0f172a" strokeWidth="4">
              <path d="M130 150 V170" />
              <path d="M150 150 V170" />
              <path d="M170 150 V170" />
            </g>
          </g>
          <path d="M210 90 Q250 60 280 70" stroke="#facc15" strokeWidth="5" strokeDasharray="10 9" fill="none" strokeLinecap="round" />
        </>
      )}

      {kind === "sail" && (
        <>
          <rect width="400" height="300" fill="#0c4a6e" />
          <circle cx="90" cy="70" r="32" fill="#facc15" />
          <path d="M0 210 Q50 195 100 210 T200 210 T300 210 T400 210 V300 H0 Z" fill="#0369a1" />
          <path d="M0 240 Q50 225 100 240 T200 240 T300 240 T400 240 V300 H0 Z" fill="#075985" />
          {/* small sailing boats */}
          <g>
            <path d="M210 60 L210 185 L290 185 Z" fill="#f8fafc" />
            <path d="M205 70 L205 185 L160 185 Z" fill="#4ade80" />
            <path d="M150 192 H300 L280 210 H170 Z" fill="#f97316" />
          </g>
          <g transform="translate(250 60) scale(0.45)">
            <path d="M210 60 L210 185 L290 185 Z" fill="#f8fafc" />
            <path d="M150 192 H300 L280 210 H170 Z" fill="#facc15" />
          </g>
        </>
      )}

      {kind === "cricket" && (
        <>
          <rect width="400" height="300" fill="#14532d" />
          <ellipse cx="200" cy="300" rx="260" ry="110" fill="#166534" />
          <rect x="170" y="175" width="60" height="125" fill="#a16207" opacity="0.6" />
          {/* stumps */}
          <g stroke="#f8fafc" strokeWidth="7" strokeLinecap="round">
            <path d="M185 120 V200" />
            <path d="M200 120 V200" />
            <path d="M215 120 V200" />
            <path d="M182 118 H218" strokeWidth="5" />
          </g>
          {/* bat */}
          <g transform="rotate(35 110 150)">
            <rect x="100" y="70" width="22" height="130" rx="9" fill="#fde68a" />
            <rect x="106" y="40" width="10" height="36" rx="4" fill="#0f172a" />
          </g>
          {/* ball */}
          <circle cx="300" cy="95" r="22" fill="#dc2626" />
          <path d="M282 85 Q300 95 318 85 M282 105 Q300 95 318 105" stroke="#fecaca" strokeWidth="3" fill="none" />
          <path d="M260 120 Q230 140 235 160" stroke="#facc15" strokeWidth="4" strokeDasharray="8 8" fill="none" />
        </>
      )}

      {kind === "photos" && (
        <>
          <rect width="400" height="300" fill="#431407" />
          <g transform="rotate(-8 150 150)">
            <rect x="70" y="70" width="170" height="130" rx="10" fill="#f8fafc" />
            <rect x="82" y="82" width="146" height="90" fill="#0ea5e9" />
            <path d="M82 172 L130 120 L165 150 L190 130 L228 172 Z" fill="#166534" />
            <circle cx="200" cy="105" r="12" fill="#facc15" />
          </g>
          <g transform="rotate(7 260 160)">
            <rect x="180" y="95" width="170" height="130" rx="10" fill="#f8fafc" />
            <rect x="192" y="107" width="146" height="90" fill="#f97316" />
            <circle cx="265" cy="152" r="26" fill="#4ade80" />
            <path d="M247 152 H283 M265 134 V170" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" />
          </g>
        </>
      )}
    </svg>
  );
}
