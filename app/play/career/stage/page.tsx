import type { Metadata } from "next";
import { Suspense } from "react";
import CareerRun from "../../../../components/career-run";
import JavelinTabs from "../../../../components/javelin-tabs";
import { GamePage } from "../../../../components/game-page";
import { findSiteImage } from "../../../../lib/site-images";

/* Update 47d-2: javelin career Stages 2-10 (full run-up, plant ring, weather). */

export const metadata: Metadata = {
  title: "Javelin career stages: from school meet to Legend",
  description: "Full run-up career stages with weather and the plant ring. Train your athlete and climb to the 120 m Legend stage (game-only).",
  alternates: { canonical: "/play/career/stage" },
};

export default function CareerStagePage() {
  return (
    <GamePage
      image={(findSiteImage("game-javelin") ?? findSiteImage("sport-athletics"))}
      kicker="Javelin · Career"
      title="Career"
      accent="stage"
      intro="Full run-up, weather and the plant ring. Release in the green zone for a bonus. Best of 3 throws counts."
      current="/play/career/stage"
      sport="athletics"
    >
      <div className="mb-4">
        <JavelinTabs active="career" dark={false} />
      </div>
      <Suspense fallback={<div className="aspect-[4/3] animate-pulse rounded-3xl bg-slate-200/60 sm:aspect-[16/7]" aria-label="Loading" />}>
        <CareerRun />
      </Suspense>
    </GamePage>
  );
}
