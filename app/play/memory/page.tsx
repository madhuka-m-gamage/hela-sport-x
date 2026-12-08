import type { Metadata } from "next";
import MemoryGame from "../../../components/memory-game";
import { GamePage } from "../../../components/game-page";

/* Update 55: sports memory mini-game (results saved on the device only). */

export const metadata: Metadata = {
  title: "Sports memory game: pairs, sequences and field positions",
  description: "Free sports memory games: find the pairs, repeat the sequence and remember where the players stood.",
  alternates: { canonical: "/play/memory" },
};

export default function Page() {
  return (
    <GamePage kicker="Play · 3 minutes" title="Sports" accent="memory" intro="Three quick memory games: Pairs, Sequence and Field positions. Train your focus." current="/play/memory" sport="sports">
      <MemoryGame />
    </GamePage>
  );
}
