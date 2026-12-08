import type { Metadata } from "next";
import DaamGame from "../../../components/daam-game";
import { GamePage } from "../../../components/game-page";

/* Update 55: Daam (draughts) game (results saved on the device only). */

export const metadata: Metadata = {
  title: "Daam game: play draughts against the computer or a friend",
  description: "Free Daam (draughts) on your phone. Play the computer on Easy, Normal or Hard, or a friend on the same phone.",
  alternates: { canonical: "/play/daam" },
};

export default function Page() {
  return (
    <GamePage kicker="Play · board game" title="Daam" accent="board game" intro="Tap a piece, then a green square. Taking is compulsory. Reach the far side to crown a king." current="/play/daam" sport="chess">
      <DaamGame />
    </GamePage>
  );
}
