"use client";

import { useEffect, useRef, useState } from "react";
import { formatCountdown, msUntilMytMidnight } from "@/lib/mytDay";

/** "Reset dalam HH:MM:SS" to 00:00 MYT. Calls onMidnight when it wraps. */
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
    <span className="tabular text-sm font-semibold" aria-label="Masa sebelum reset">
      Reset dalam <span className="font-display">{formatCountdown(ms)}</span>
    </span>
  );
}
