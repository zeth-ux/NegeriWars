"use client";

import dynamic from "next/dynamic";
import type { StateCode } from "@/config/states";

// The game lives in localStorage + timers, so render it on the client only.
const Game = dynamic(() => import("./Game"), {
  ssr: false,
  loading: () => (
    <main className="flex min-h-dvh items-center justify-center">
      <p className="font-display title-lime text-4xl font-black">Negeri Wars…</p>
    </main>
  ),
});

export default function ClientGame({ rally }: { rally?: StateCode }) {
  return <Game rally={rally} />;
}
