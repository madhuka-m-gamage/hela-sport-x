import type { Metadata } from "next";
import { Suspense } from "react";
import { GamePage } from "../../../../../components/game-page";
import { RoomView } from "../../../../../components/room-ui";

/* Update 58: one online long jump room (waiting room, live turns, final result). */

export const metadata: Metadata = {
  title: "Long jump room: join the competition",
  description: "You are invited to a HELASPORTX long jump competition. Join with your nickname and jump from your own phone.",
  robots: { index: false, follow: false },
};

export default function JumpRoomPage() {
  return (
    <GamePage
      kicker="Play · Online room"
      title="Long jump"
      accent="room"
      intro="Jump in turns. You watch each friend's jump live. The server checks every jump and gives everyone the same wind in each round."
      current="/play/longjump"
      sport="athletics"
    >
      <Suspense fallback={<div className="h-72 animate-pulse rounded-3xl bg-slate-200/60" aria-label="Loading" />}>
        <RoomView kind="longjump" />
      </Suspense>
    </GamePage>
  );
}
