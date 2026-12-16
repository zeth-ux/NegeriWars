"use client";

import { useCallback, useEffect, useRef } from "react";

const STIFFNESS = 0.22;
const DAMPING = 0.8;

type Spring = { sx: number; sy: number; vx: number; vy: number; raf: number };

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Advance one frame; returns true when settled. */
function advance(st: Spring): boolean {
  st.vx = (st.vx + (1 - st.sx) * STIFFNESS) * DAMPING;
  st.vy = (st.vy + (1 - st.sy) * STIFFNESS) * DAMPING;
  st.sx += st.vx;
  st.sy += st.vy;
  const settled = Math.abs(st.sx - 1) + Math.abs(st.sy - 1) + Math.abs(st.vx) + Math.abs(st.vy) < 0.002;
  if (settled) st.sx = st.sy = 1;
  return settled;
}

/**
 * Squash-and-stretch spring. Writes `transform` straight to the element each frame,
 * so tapping fast doesn't re-render React 60 times a second.
 */
export function useJelly<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const spring = useRef<Spring>({ sx: 1, sy: 1, vx: 0, vy: 0, raf: 0 });

  /** Squash now; `amount` 0..1. */
  const kick = useCallback((amount = 1) => {
    if (reducedMotion()) return;
    const st = spring.current;
    st.sx = 1 + 0.13 * amount;
    st.sy = 1 - 0.16 * amount;
    st.vx = st.vy = 0;
    if (st.raf) return; // loop already running
    const frame = () => {
      const done = advance(st);
      if (ref.current) ref.current.style.transform = `scale(${st.sx.toFixed(4)}, ${st.sy.toFixed(4)})`;
      st.raf = done ? 0 : requestAnimationFrame(frame);
    };
    st.raf = requestAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const st = spring.current;
    return () => cancelAnimationFrame(st.raf);
  }, []);

  return { ref, kick };
}
