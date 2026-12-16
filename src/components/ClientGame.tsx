"use client";

import dynamic from "next/dynamic";

// The game lives in localStorage + timers, so render it on the client only.
const Game = dynamic(() => import("./Game"), {
  ssr: false,
  loading: () => (
    <main className="flex min-h-dvh items-center justify-center">
      <p className="font-display text-3xl">Negeri Wars…</p>
    </main>
  ),
});

export default function ClientGame() {
  return <Game />;
}
