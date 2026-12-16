"use client";

import { useEffect } from "react";
import { STATES } from "@/config/states";
import type { Toast } from "@/hooks/useAchievements";
import { BADGE_BY_ID } from "@/lib/achievements";
import { BadgeTile } from "./Badge";
import Flag from "./Flag";
import Num, { NumText } from "./Num";

const nf = new Intl.NumberFormat("en-MY");

/** Slides in at the top for a new badge or a state checkpoint, then goes away by itself. */
export default function AchievementToast({ toast, onDone }: { toast: Toast | null; onDone: (id: number) => void }) {
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => onDone(toast.id), toast.kind === "milestone" || toast.kind === "missions" ? 4000 : 3200);
    return () => clearTimeout(id);
  }, [toast, onDone]);

  if (!toast) return null;
  return (
    <button
      key={toast.id}
      role="status"
      onClick={() => onDone(toast.id)}
      className="pixel-panel anim-toast fixed top-[max(0.5rem,env(safe-area-inset-top))] left-1/2 z-50 flex w-[min(22rem,calc(100vw-1.5rem))] -translate-x-1/2 items-center gap-3 px-4 py-3 text-left"
    >
      {toast.kind === "badge" ? (
        <>
          <BadgeTile badge={toast.badge} on size={40} />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="text-[12px] text-ink-soft">Pencapaian baru!</span>
            <b className="text-[17px]">{toast.badge.name}</b>
            <span className="truncate text-[12px]">{toast.badge.desc}</span>
          </span>
        </>
      ) : toast.kind === "mission" ? (
        <>
          <BadgeTile badge={BADGE_BY_ID.m1} on size={40} />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="text-[12px] text-ink-soft">Misi harian siap!</span>
            <b className="truncate text-[16px]">
              <NumText text={toast.mission.text} />
            </b>
          </span>
        </>
      ) : toast.kind === "missions" ? (
        <>
          <BadgeTile badge={BADGE_BY_ID.m7} on size={40} />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="text-[12px] text-ink-soft">Semua misi hari ni siap!</span>
            <b className="text-[17px]">
              Streak <Num text={String(toast.streak)} bold /> hari 🔥
            </b>
            <span className="text-[12px]">Datang esok, sambung streak.</span>
          </span>
        </>
      ) : (
        <>
          <Flag code={toast.state} width={40} className="pixel-ring" />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="text-[12px] text-ink-soft">Checkpoint negeri!</span>
            <b className="text-[17px]">
              {STATES[toast.state].short} tembus <Num text={nf.format(toast.value)} bold />
            </b>
            <span className="text-[12px]">tap minggu ni. Teruskan!</span>
          </span>
        </>
      )}
    </button>
  );
}
