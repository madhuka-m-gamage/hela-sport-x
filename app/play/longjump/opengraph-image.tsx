import { gameShareImage } from "@/lib/game-share-image";

/* Update 67d: this game's own share picture (WhatsApp, Facebook, X). */

export const alt = "HELASPORTX Arena: Long jump, a free sports game. Hit the board, pick your angle";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return gameShareImage("longjump");
}
