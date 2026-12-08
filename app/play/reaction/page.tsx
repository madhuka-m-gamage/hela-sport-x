import type { Metadata } from "next";
import ReactionGame from "../../../components/reaction-game";
import { GamePage } from "../../../components/game-page";

/* Update 55: reaction start mini-game (results saved on the device only). */

export const metadata: Metadata = {
  title: "Reaction start game: beat the starter's gun",
  description: "A free sprint start reaction game. Wait for the gun and tap as fast as you can. Under 0.100 s is a false start.",
  alternates: { canonical: "/play/reaction" },
};

export default function Page() {
  return (
    <GamePage kicker="Play · 30 seconds" title="Reaction" accent="start" intro="On your marks, set, BANG! Tap the moment the gun goes. 5 starts, your fastest counts." current="/play/reaction" sport="athletics">
      <ReactionGame />
    </GamePage>
  );
}
