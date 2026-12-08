import type { Metadata } from "next";
import JavelinTabs from "../../../../components/javelin-tabs";
import { Suspense } from "react";
import { GamePage } from "../../../../components/game-page";
import { RoomView } from "../../../../components/room-ui";

/* Update 47c: one online javelin room (waiting room, live game, final result). */

export const metadata: Metadata = {
  title: "Javelin room: join the competition",
  description: "You are invited to a HELASPORTX javelin competition. Join with your nickname and throw from your own phone.",
  robots: { index: false, follow: false },
};

export default function RoomPage() {
  return (
    <GamePage
      kicker="Play · Online room"
      title="Javelin"
      accent="room"
      intro="Everyone throws on their own phone. The server checks every throw and gives everyone the same wind in each round."
      current="/play/rooms"
      sport="athletics"
    >
      {/* Update 53c: one Javelin game with tabs */}
      <div className="mb-4">
        <JavelinTabs active="rooms" dark={false} />
      </div>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-3xl bg-slate-200/60" aria-label="Loading" />}>
        <RoomView />
      </Suspense>
    </GamePage>
  );
}
