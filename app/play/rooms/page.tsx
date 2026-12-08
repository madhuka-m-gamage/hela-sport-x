import type { Metadata } from "next";
import JavelinTabs from "../../../components/javelin-tabs";
import { Suspense } from "react";
import { GamePage } from "../../../components/game-page";
import { RoomsLobby } from "../../../components/room-ui";
import { findSiteImage } from "../../../lib/site-images";

/* Update 47c: create or join an online javelin room. */

export const metadata: Metadata = {
  title: "Play javelin online with friends: create a room",
  description: "Create a free javelin room, send the code to friends and compete from anywhere. Best throw wins. Every throw is checked by the server.",
  alternates: { canonical: "/play/rooms" },
};

export default function RoomsPage() {
  return (
    <GamePage
      image={(findSiteImage("game-javelin") ?? findSiteImage("sport-athletics"))}
      kicker="Play · Online with friends"
      title="Javelin"
      accent="rooms"
      intro="Make a room, send the code on WhatsApp and throw from anywhere. Up to 8 players, best throw wins."
      current="/play/rooms"
      sport="athletics"
    >
      {/* Update 53c: one Javelin game with tabs */}
      <div className="mb-4">
        <JavelinTabs active="rooms" dark={false} />
      </div>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-3xl bg-slate-200/60" aria-label="Loading" />}>
        <RoomsLobby />
      </Suspense>
    </GamePage>
  );
}
