import type { Metadata } from "next";
import LongJumpGame from "../../../components/longjump-game";
import { GamePage } from "../../../components/game-page";

/* Update 54: long jump mini-game (results saved on the device only). */

export const metadata: Metadata = {
  title: "Long jump game: hit the board, beat 8.95 m",
  description: "A free one-touch long jump game. Press on the board, hold for the angle and chase the 8.95 m world record.",
  alternates: { canonical: "/play/longjump" },
};

export default function Page() {
  return (
    <GamePage kicker="Play · 3 jumps" title="Long" accent="jump" intro="The athlete runs by himself. Press on the white board, hold to raise the angle, let go at about 20°. Past the line is a foul." current="/play/longjump" sport="athletics">
      <LongJumpGame />
    </GamePage>
  );
}
