import type { Metadata } from "next";
import SprintGame from "../../../components/sprint-game";
import { GamePage } from "../../../components/game-page";
import { findSiteImage } from "../../../lib/site-images";

/* Update 42: 100 m sprint mini-game (best time saved on the device only). Update 43: shared page layout. */

export const metadata: Metadata = {
  title: "100 m sprint game: can you beat 9.58 seconds?",
  description: "A free tap-to-run 100 m sprint game. Tap left and right as fast as you can and race the world-record pace. Play with friends on one phone.",
  alternates: { canonical: "/play/sprint" },
};

export default function SprintPage() {
  return (
    <GamePage image={findSiteImage("game-sprint")}
      kicker="Play · 15 seconds"
      title="100 m"
      accent="sprint"
      intro="Wait for GO, then tap left and right as fast as you can. Race the world-record pace of 9.58 seconds."
      current="/play/sprint"
      sport="athletics"
    >
      <SprintGame />
    </GamePage>
  );
}
