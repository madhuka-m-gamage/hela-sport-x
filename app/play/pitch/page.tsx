import type { Metadata } from "next";
import PitchGame from "../../../components/pitch-game";
import { GamePage } from "../../../components/game-page";

/* Update 43: Pitch speed mini-game (results saved on the device only). */

export const metadata: Metadata = {
  title: "Pitch speed game: throw a strike at 170 km/h",
  description: "A free baseball pitching game. Choose your power, aim for the strike zone and chase the fastest pitch ever recorded.",
  alternates: { canonical: "/play/pitch" },
};

export default function Page() {
  return (
    <GamePage kicker="Play · 10 seconds" title="Pitch" accent="speed" intro="Tap once for speed, tap again to aim. Only strikes count. Can you reach 170 km/h?" current="/play/pitch" sport="baseball">
      <PitchGame />
    </GamePage>
  );
}
