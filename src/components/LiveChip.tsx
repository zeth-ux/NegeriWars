"use client";

import { useEffect, useState } from "react";
import type { News } from "@/lib/ticker";
import { FlameIcon } from "./Icons";
import { NumText } from "./Num";

const STATUS_MS = 5000;
const NEWS_MS = 4500;

/**
 * The status chip, taking turns with live news: your status, one news item, your status,
 * the next item... Same single line, so it costs no screen space.
 */
export default function LiveChip({ status, news }: { status: React.ReactNode; news: News[] }) {
  const [slot, setSlot] = useState<{ on: "status" | "news"; i: number }>({ on: "status", i: 0 });
  const item = slot.on === "news" && news.length ? news[slot.i % news.length] : null;

  useEffect(() => {
    if (!news.length) return;
    const id = setTimeout(
      () => setSlot((s) => (s.on === "status" ? { on: "news", i: s.i } : { on: "status", i: s.i + 1 })),
      slot.on === "status" ? STATUS_MS : NEWS_MS,
    );
    return () => clearTimeout(id);
  }, [slot, news.length]);

  return (
    <p className="pixel-chip flex max-w-full items-center gap-2 self-center overflow-hidden text-[15px]" aria-live="off">
      {item ? (
        <span key={`n${item.key}${slot.i}`} className="anim-tick flex min-w-0 items-center gap-2">
          <span className="shrink-0 bg-[#e0453a] px-1 text-[10px] leading-[14px] font-bold tracking-[1px] text-white">LIVE</span>
          <span className="truncate text-[14px] whitespace-nowrap">
            <NumText text={item.text} />
          </span>
        </span>
      ) : (
        <span key={`s${slot.i}`} className={`flex min-w-0 items-center gap-2 ${slot.i > 0 ? "anim-tick" : ""}`}>
          <FlameIcon size={14} color="#ff7a1a" />
          <span className="truncate whitespace-nowrap">{status}</span>
        </span>
      )}
    </p>
  );
}
