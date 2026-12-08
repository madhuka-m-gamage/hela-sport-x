import type { Metadata } from "next";
import JavelinTabs from "../../../../components/javelin-tabs";
import { Suspense } from "react";
import StandingThrowGame from "../../../../components/standing-throw-game";
import { GamePage } from "../../../../components/game-page";
import { findSiteImage } from "../../../../lib/site-images";

/* Update 47a: career Stage 1, the standing throw (3 levels). */

export const metadata: Metadata = {
  title: "Standing javelin throw: career Stage 1",
  description: "No run-up: tap at the right power and angle. 3 levels, 3 throws each, up to 3 stars per level.",
  alternates: { canonical: "/play/career/standing" },
};

export default function StandingThrowPage() {
  return (
    <GamePage
      image={(findSiteImage("game-javelin") ?? findSiteImage("sport-athletics"))}
      kicker="Career · Stage 1"
      title="Standing"
      accent="throw"
      intro="No run-up. Tap when the power is high and the angle is in the green. Best of 3 throws counts."
      current="/play/career/standing"
      sport="athletics"
    >
      {/* Update 53c: one Javelin game with tabs */}
      <div className="mb-4">
        <JavelinTabs active="career" dark={false} />
      </div>
      <Suspense fallback={<div className="aspect-[4/3] animate-pulse rounded-3xl bg-slate-200/60 sm:aspect-[16/7]" aria-label="Loading" />}>
        <StandingThrowGame />
      </Suspense>
    </GamePage>
  );
}
