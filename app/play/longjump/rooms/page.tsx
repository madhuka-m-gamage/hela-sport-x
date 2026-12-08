import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GamePage } from "../../../../components/game-page";
import { RoomsLobby } from "../../../../components/room-ui";

/* Update 58: create or join an online long jump room (friends only, turns, watch each jump). */

export const metadata: Metadata = {
  title: "Long jump online with friends: create a room",
  description: "Create a free long jump room, send the code to friends and jump in turns. Watch every jump live. The server checks every jump.",
  alternates: { canonical: "/play/longjump/rooms" },
};

export default function JumpRoomsPage() {
  return (
    <GamePage
      kicker="Play · Online with friends"
      title="Long jump"
      accent="rooms"
      intro="Make a room, send the code on WhatsApp and jump in turns. You watch each friend's jump live, then it's your turn."
      current="/play/longjump"
      sport="athletics"
    >
      <p className="mb-4 text-sm">
        <Link href="/play/longjump" className="font-bold text-[#FF8A36]">← Back to long jump practice</Link>
      </p>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-3xl bg-slate-200/60" aria-label="Loading" />}>
        <RoomsLobby kind="longjump" />
      </Suspense>
    </GamePage>
  );
}
