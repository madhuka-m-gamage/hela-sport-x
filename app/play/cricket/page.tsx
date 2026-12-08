import type { Metadata } from "next";
import CricketGame from "../../../components/cricket-game";
import { GamePage } from "../../../components/game-page";
import { findSiteImage } from "../../../lib/site-images";

/* Update 43: Longest six mini-game (results saved on the device only). */

export const metadata: Metadata = {
  title: "Longest six cricket game: bat one over",
  description: "A free cricket timing game. Swing at the right moment, clear the rope and hit the longest six.",
  alternates: { canonical: "/play/cricket" },
};

export default function Page() {
  return (
    <GamePage image={findSiteImage("game-cricket")} kicker="Play · 1 over" title="Longest" accent="six" intro="Bat one over of 6 balls. Swing when the ball reaches the bat. Perfect timing clears the rope." current="/play/cricket" sport="cricket">
      <CricketGame />
    </GamePage>
  );
}
