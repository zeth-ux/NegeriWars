"use client";

import { useEffect, useRef, useState } from "react";
import { formatWeekCountdown, msUntilWeekReset } from "@/lib/mytDay";
import { ClockIcon } from "./Icons";
import { NumText } from "./Num";

/** Chip with time left to the weekly reset (Monday 00:00 MYT). Calls onReset when it wraps. */
export default function Countdown({ onReset }: { onReset: () => void }) {
  const [ms, setMs] = useState(() => msUntilWeekReset());
  const prev = useRef(ms);
  const cb = useRef(onReset);

  useEffect(() => {
    cb.current = onReset;
  }, [onReset]);

  useEffect(() => {
    const id = setInterval(() => {
      const next = msUntilWeekReset();
      if (next > prev.current) cb.current(); // wrapped past Monday 00:00
      prev.current = next;
      setMs(next);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className="pixel-chip tabular flex h-10 shrink-0 items-center gap-1.5 !px-2 text-[15px] max-[359px]:gap-1 max-[359px]:!px-1.5 max-[359px]:text-[13px]" aria-label={`Reset mingguan dalam ${formatWeekCountdown(ms)}`}>
      <ClockIcon size={14} />
      <span aria-hidden className="flex items-center gap-1">
        <NumText text={formatWeekCountdown(ms)} />
      </span>
    </span>
  );
}
