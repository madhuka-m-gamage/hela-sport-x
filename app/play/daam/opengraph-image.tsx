import { gameShareImage } from "@/lib/game-share-image";

/* Update 67d: this game's own share picture (WhatsApp, Facebook, X). */

export const alt = "HELASPORTX Arena: Daam, a free sports game. Draughts against the computer or a friend";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return gameShareImage("daam");
}
