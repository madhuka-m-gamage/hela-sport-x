import { gameShareImage } from "@/lib/game-share-image";

/* Update 67d: this game's own share picture (WhatsApp, Facebook, X). */

export const alt = "HELASPORTX Arena: 110 m hurdles, a free sports game. Run and jump every hurdle";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return gameShareImage("hurdles");
}
