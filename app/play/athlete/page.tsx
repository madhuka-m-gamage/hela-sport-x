import type { Metadata } from "next";
import AthleteRoom from "../../../components/athlete-room";
import JavelinTabs from "../../../components/javelin-tabs";
import { GamePage } from "../../../components/game-page";
import { findSiteImage } from "../../../lib/site-images";

/* Update 47d-1: the Avatar Room (build your athlete). Saved on this device. */

export const metadata: Metadata = {
  title: "Avatar Room: build your javelin athlete",
  description: "Win medals, train strength, speed and technique, buy gear, eat well and rest. Career mode only; the online ranking stays pure skill.",
  alternates: { canonical: "/play/athlete" },
};

export default function AthletePage() {
  return (
    <GamePage
      image={(findSiteImage("game-javelin") ?? findSiteImage("sport-athletics"))}
      kicker="Javelin · Avatar Room"
      title="Build your"
      accent="athlete"
      intro="Win medals, train with coins, buy gear, eat well and rest. Step by step your athlete throws a little further in career mode."
      current="/play/athlete"
      sport="athletics"
    >
      <div className="mb-4">
        <JavelinTabs active="athlete" dark={false} />
      </div>
      <AthleteRoom />
    </GamePage>
  );
}
