import { gameShareImage } from "@/lib/game-share-image";

/* Update 67d: this game's own share picture (WhatsApp, Facebook, X). */

export const alt = "HELASPORTX Arena: Penalty shootout, a free sports game. 5 shots past the keeper";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return gameShareImage("football");
}
