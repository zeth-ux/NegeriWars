"use client";

import { useEffect, useRef, useState } from "react";
import { formatCountdown, msUntilMytMidnight } from "@/lib/mytDay";
import { ClockIcon } from "./Icons";

/** Pill with time left to 00:00 MYT. Calls onMidnight when it wraps. */
export default function Countdown({ onMidnight }: { onMidnight: () => void }) {
  const [ms, setMs] = useState(() => msUntilMytMidnight());
  const prev = useRef(ms);
  const cb = useRef(onMidnight);

  useEffect(() => {
    cb.current = onMidnight;
  }, [onMidnight]);

  useEffect(() => {
    const id = setInterval(() => {
      const next = msUntilMytMidnight();
      if (next > prev.current) cb.current(); // wrapped past midnight
      prev.current = next;
      setMs(next);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <span
      className="tabular flex h-11 items-center gap-1.5 rounded-full bg-ink/75 px-3 text-sm font-bold text-white"
      aria-label={`Reset dalam ${formatCountdown(ms)}`}
    >
      <ClockIcon size={16} color="#E4F84A" />
      <span aria-hidden>{formatCountdown(ms)}</span>
    </span>
  );
}
