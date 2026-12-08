import type { Metadata } from "next";
import FootballGame from "../../../components/football-game";
import { GamePage } from "../../../components/game-page";
import { findSiteImage } from "../../../lib/site-images";

/* Update 43: Penalty shootout mini-game (results saved on the device only). */

export const metadata: Metadata = {
  title: "Penalty shootout game: 5 shots past the keeper",
  description: "A free football penalty game. Aim, choose the height and power, and beat the goalkeeper.",
  alternates: { canonical: "/play/football" },
};

export default function Page() {
  return (
    <GamePage image={findSiteImage("game-football")} kicker="Play · 5 penalties" title="Penalty" accent="shootout" intro="Three taps per shot: left-right, height, power. Corners are hard to save, but do not miss the goal!" current="/play/football" sport="football">
      <FootballGame />
    </GamePage>
  );
}
