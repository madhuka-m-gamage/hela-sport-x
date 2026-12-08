import type { Metadata } from "next";
import AgilityGame from "../../../components/agility-game";
import { GamePage } from "../../../components/game-page";

/* Update 54: agility run mini-game (results saved on the device only). */

export const metadata: Metadata = {
  title: "Agility run game: dodge cones, jump hurdles",
  description: "A free 3-lane agility game. Switch lanes, dodge cones and jump hurdles while the speed keeps rising.",
  alternates: { canonical: "/play/agility" },
};

export default function Page() {
  return (
    <GamePage kicker="Play · endless" title="Agility" accent="run" intro="Switch lanes to dodge the orange cones, jump the white hurdles. The speed keeps rising. 3 hits and you are out." current="/play/agility" sport="athletics">
      <AgilityGame />
    </GamePage>
  );
}
