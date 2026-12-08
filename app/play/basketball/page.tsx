import type { Metadata } from "next";
import BasketballGame from "../../../components/basketball-game";
import { GamePage } from "../../../components/game-page";

/* Update 55: basketball shots mini-game (results saved on the device only). */

export const metadata: Metadata = {
  title: "Basketball shots game: 60 seconds, 3-pointers, streaks",
  description: "A free basketball shooting game. Press, hold and let go in the green zone. Score as many points as you can in 60 seconds.",
  alternates: { canonical: "/play/basketball" },
};

export default function Page() {
  return (
    <GamePage kicker="Play · 60 seconds" title="Basketball" accent="shots" intro="Press and hold, let go in the green zone. The spot changes after every shot. 3 in a row puts you on fire." current="/play/basketball" sport="basketball">
      <BasketballGame />
    </GamePage>
  );
}
