import { ImageResponse } from "next/og";

/* The picture shown when a HELASPORTX link is shared on WhatsApp, Facebook,
   X and other apps (pages with their own picture, such as /play, keep theirs).
   Made once at build time. */

export const alt = "HELASPORTX: Need It in Sport? Find It Here. Coaches, gyms, clubs and events across Sri Lanka";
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
        <div style={{ display: "flex", alignItems: "center", fontSize: 46, fontWeight: 800 }}>
          <div style={{ display: "flex", width: 64, height: 64, borderRadius: 16, background: "#4ade80", marginRight: 20 }} />
          <span>HELASPORT</span>
          <span style={{ color: "#4ade80" }}>X</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 88, fontWeight: 900, lineHeight: 1.05 }}>Need It in Sport?</div>
          <div style={{ display: "flex", fontSize: 88, fontWeight: 900, lineHeight: 1.05, color: "#FF8A36" }}>Find It Here.</div>
          <div style={{ display: "flex", fontSize: 34, color: "#cbd5e1", fontWeight: 600, marginTop: 24 }}>
            Coaches, gyms, clubs, pools, courts and events across all 25 districts
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", background: "#FF8A36", color: "#101B2D", fontSize: 34, fontWeight: 900, padding: "16px 34px", borderRadius: 28 }}>
            www.helasportx.lk
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#94a3b8" }}>Sri Lanka&apos;s sports discovery platform</div>
        </div>
      </div>
    ),
    size,
  );
}
