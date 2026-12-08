import type { Metadata } from "next";
import JavelinTabs from "../../../components/javelin-tabs";
import { AvatarShop, CareerMap } from "../../../components/career-ui";
import { GamePage } from "../../../components/game-page";
import { findSiteImage } from "../../../lib/site-images";

/* Update 47a: javelin career map and avatar shop (saved on this device). */

export const metadata: Metadata = {
  title: "Javelin career mode: from first throws to the big stage",
  description: "Start with the standing throw, earn stars and coins, unlock new levels and dress your athlete. Free to play.",
  alternates: { canonical: "/play/career" },
};

export default function CareerPage() {
  return (
    <GamePage
      image={(findSiteImage("game-javelin") ?? findSiteImage("sport-athletics"))}
      kicker="Play · Career mode"
      title="Javelin"
      accent="career"
      intro="Start with a standing throw, earn stars and coins, unlock the next level and choose your athlete's kit."
      current="/play/career"
      sport="athletics"
    >
      {/* Update 53c: one Javelin game with tabs */}
      <div className="mb-4">
        <JavelinTabs active="career" dark={false} />
      </div>
      <CareerMap />
      <AvatarShop />
    </GamePage>
  );
}
