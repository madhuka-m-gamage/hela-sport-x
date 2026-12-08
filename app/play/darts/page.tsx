import type { Metadata } from "next";
import DartsGame from "../../../components/darts-game";
import { GamePage } from "../../../components/game-page";

/* Update 55: darts mini-game (results saved on the device only). */

export const metadata: Metadata = {
  title: "Darts game: 301 and Around the clock",
  description: "A free darts game for phones. Slide to aim, let go to throw. Play 301 or Around the clock in as few darts as you can.",
  alternates: { canonical: "/play/darts" },
};

export default function Page() {
  return (
    <GamePage kicker="Play · 3 minutes" title="Play" accent="darts" intro="Touch the board and slide to aim. The cross sits just above your finger. Let go to throw." current="/play/darts" sport="darts">
      <DartsGame />
    </GamePage>
  );
}
