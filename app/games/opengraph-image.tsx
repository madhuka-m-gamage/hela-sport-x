import { arenaShareImage } from "@/lib/game-share-image";

/* Update 67d: the share picture for the Arena home (/games). */

export const alt = "HELASPORTX Arena: free sports games from Sri Lanka";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return arenaShareImage();
}
