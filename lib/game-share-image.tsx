import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ARENA_GAMES, CATEGORIES, PLAYABLE } from "./arena";

/* Update 67d: the picture people see when a game link is shared on
   WhatsApp, Facebook, X and other apps. Each game gets its own card with
   its own picture (the owner's AI illustration from public/images), so a
   Long jump link no longer shows the Javelin card. Made once at build time. */

export const GAME_SHARE_SIZE = { width: 1200, height: 630 };

async function pictureData(photo: string | null): Promise<string | null> {
  if (!photo) return null;
  try {
    const file = await readFile(join(process.cwd(), "public", "images", `${photo}.jpg`));
    return `data:image/jpeg;base64,${file.toString("base64")}`;
  } catch {
    return null; // no picture: the card still works with text only
  }
}

function Brand() {
  return (
    <div style={{ display: "flex", fontSize: 40, fontWeight: 800 }}>
      <span>HELA</span>
      <span style={{ color: "#FF8A36" }}>SPORTX</span>
      <span style={{ color: "#4ade80", marginLeft: 14 }}>ARENA</span>
    </div>
  );
}

function Card({ kicker, title, line, picture }: { kicker: string; title: string; line: string; picture: string | null }) {
  const count = PLAYABLE.length;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "linear-gradient(135deg, #101B2D 0%, #1A2840 60%, #24456b 100%)",
        color: "#ffffff",
        fontFamily: "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: picture ? 700 : 1200,
          height: "100%",
          padding: "56px 60px",
        }}
      >
        <Brand />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 26, color: "#94a3b8", fontWeight: 700, letterSpacing: 4 }}>{kicker}</div>
          <div style={{ display: "flex", fontSize: title.length > 14 ? 66 : 80, fontWeight: 900, lineHeight: 1.05, marginTop: 12 }}>{title}</div>
          <div style={{ display: "flex", fontSize: 32, color: "#4ade80", fontWeight: 700, marginTop: 18, lineHeight: 1.25 }}>{line}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ display: "flex", background: "#FF8A36", color: "#101B2D", fontSize: 34, fontWeight: 900, padding: "16px 34px", borderRadius: 28 }}>
            Play free
          </div>
          <div style={{ display: "flex", fontSize: 24, color: "#cbd5e1", marginLeft: 24 }}>{`${count} sports games · No download`}</div>
        </div>
      </div>
      {picture ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={picture} width={500} height={630} alt="" style={{ width: 500, height: 630, objectFit: "cover" }} />
      ) : null}
    </div>
  );
}

/** Share card for one game, by its id in lib/arena.ts. */
export async function gameShareImage(id: string) {
  const game = ARENA_GAMES.find((g) => g.id === id);
  const category = CATEGORIES.find((c) => c.id === game?.category);
  const picture = await pictureData(game?.photo ?? null);
  return new ImageResponse(
    (
      <Card
        kicker={`FREE ${(category?.name ?? "sports").toUpperCase()} GAME`}
        title={game?.name ?? "HELASPORTX Arena"}
        line={game?.tagline ?? "Free sports games from Sri Lanka"}
        picture={picture}
      />
    ),
    GAME_SHARE_SIZE,
  );
}

/** Share card for the Arena home (/games). */
export async function arenaShareImage() {
  const picture = await pictureData("game-sprint");
  return new ImageResponse(
    (
      <Card
        kicker="FREE SPORTS GAMES"
        title="HELASPORTX Arena"
        line="Athletics, ball sports, darts, daam and more. Climb the Sri Lanka ranking."
        picture={picture}
      />
    ),
    GAME_SHARE_SIZE,
  );
}
