"use client";

import { useEffect, useRef } from "react";
import { reducedMotion } from "@/pixel/canvas";
import type { Burst } from "@/hooks/useAchievements";

const PX = 4; // chunky pixels
const LIFE = 1700;

type P = { x: number; y: number; vx: number; vy: number; c: string; t0: number };

/** Pixel fireworks over the whole screen. Runs only while particles are alive. */
export default function Fireworks({ burst }: { burst: Burst | null }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!burst || !canvas || reducedMotion()) return;
    const w = Math.ceil(window.innerWidth / PX);
    const h = Math.ceil(window.innerHeight / PX);
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext("2d")!;
    const ps: P[] = [];
    const shells = burst.big ? 5 : 3;
    const start = performance.now();
    for (let s = 0; s < shells; s++) {
      const cx = w * (0.2 + Math.random() * 0.6);
      const cy = h * (0.15 + Math.random() * 0.3);
      const t0 = start + s * 220;
      const n = burst.big ? 34 : 24;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
        const sp = 0.035 + Math.random() * 0.03;
        ps.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, c: burst.colours[(i + s) % burst.colours.length], t0 });
      }
    }
    let raf = 0;
    const frame = (now: number) => {
      g.clearRect(0, 0, w, h);
      let alive = false;
      for (const p of ps) {
        const t = now - p.t0;
        if (t < 0 || t > LIFE) {
          if (t < 0) alive = true;
          continue;
        }
        alive = true;
        // drift outwards, then fall; flicker near the end
        const x = p.x + p.vx * t;
        const y = p.y + p.vy * t + 0.000012 * t * t;
        if (t > LIFE * 0.7 && ((t / 60) | 0) % 2) continue;
        g.fillStyle = p.c;
        g.fillRect(x | 0, y | 0, 1, 1);
        g.fillStyle = "rgba(43,34,51,0.55)";
        g.fillRect((x | 0) + 1, (y | 0) + 1, 1, 1);
      }
      if (alive) raf = requestAnimationFrame(frame);
      else g.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      g.clearRect(0, 0, w, h);
    };
  }, [burst]);

  return <canvas ref={ref} aria-hidden="true" className="pixelated pointer-events-none fixed inset-0 z-40 h-full w-full" />;
}
