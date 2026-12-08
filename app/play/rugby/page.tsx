import type { Metadata } from "next";
import RugbyGame from "../../../components/rugby-game";
import { GamePage } from "../../../components/game-page";

/* Update 55: rugby goal kick mini-game (results saved on the device only). */

export const metadata: Metadata = {
  title: "Rugby goal kick game: aim against the wind",
  description: "A free rugby kicking game. Stop the aim arrow, set the power and kick between the posts. 5 kicks, longer kicks score more.",
  alternates: { canonical: "/play/rugby" },
};

export default function Page() {
  return (
    <GamePage kicker="Play · 5 kicks" title="Rugby" accent="goal kick" intro="Stop the aim arrow, then the power bar. Aim against the wind. Between the posts and over the bar!" current="/play/rugby" sport="rugby">
      <RugbyGame />
    </GamePage>
  );
}
