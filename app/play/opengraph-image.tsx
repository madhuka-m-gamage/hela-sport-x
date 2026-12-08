import { ImageResponse } from "next/og";
import { PLAYABLE } from "@/lib/arena";

/* Update 44: the picture people see when the /play link is shared on
   WhatsApp, Facebook, X and other apps. Made once at build time.
   Update 67d: the "more games" count now follows the real game list. */

export const alt = "HELASPORTX javelin challenge: can you beat the world record of 98.48 m?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #101B2D 0%, #1A2840 60%, #24456b 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 44, fontWeight: 800 }}>
          <span>HELA</span>
          <span style={{ color: "#FF8A36" }}>SPORTX</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 30, color: "#94a3b8", fontWeight: 700, letterSpacing: 4 }}>FREE JAVELIN GAME</div>
          <div style={{ display: "flex", fontSize: 84, fontWeight: 900, lineHeight: 1.05, marginTop: 12 }}>Can you beat 98.48 m?</div>
          <div style={{ display: "flex", fontSize: 34, color: "#4ade80", fontWeight: 700, marginTop: 18 }}>
            Run, throw, climb the Sri Lanka ranking
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", background: "#FF8A36", color: "#101B2D", fontSize: 36, fontWeight: 900, padding: "18px 36px", borderRadius: 28 }}>
            Play now
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#cbd5e1" }}>{`Daily challenge · District battle · ${PLAYABLE.length - 1} more games`}</div>
        </div>
      </div>
    ),
    size,
  );
}
