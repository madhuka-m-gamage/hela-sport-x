import type { Metadata } from "next";
import HurdlesGame from "../../../components/hurdles-game";
import { GamePage } from "../../../components/game-page";
import { findSiteImage } from "../../../lib/site-images";

/* Update 43: 110 m hurdles mini-game (results saved on the device only). */

export const metadata: Metadata = {
  title: "110 m hurdles game: run, jump, beat 12.75 s",
  description: "A free tap-to-run hurdles game. Run with left-right taps, jump every hurdle and race the world record.",
  alternates: { canonical: "/play/hurdles" },
};

export default function Page() {
  return (
    <GamePage image={findSiteImage("game-hurdles")} kicker="Play · 20 seconds" title="110 m" accent="hurdles" intro="Tap left and right to run, press JUMP just before each of the 10 hurdles. Hit one and you slow down." current="/play/hurdles" sport="athletics">
      <HurdlesGame />
    </GamePage>
  );
}
