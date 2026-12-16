"use client";

import { useEffect, useRef } from "react";
import { paint, reducedMotion } from "@/pixel/canvas";
import { makeScene, mytHour, phaseAt, type Phase } from "@/pixel/scene";

const PX = 2; // one art pixel = 2 CSS px
const FPS = 10;

/** The living pixel kampung behind every screen. Decorative. */
export default function Scene() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let scene = null as ReturnType<typeof makeScene> | null;
    let key = "";
    let raf = 0;
    let last = 0;

    const build = () => {
      const w = Math.ceil(window.innerWidth / PX);
      const h = Math.ceil(window.innerHeight / PX);
      const phase: Phase = phaseAt(mytHour());
      const k = `${w}x${h}:${phase}`;
      if (k === key) return;
      key = k;
      scene = makeScene(w, h, phase);
      canvas.style.width = `${w * PX}px`;
      canvas.style.height = `${h * PX}px`;
      paint(canvas, scene.frame(performance.now()));
    };

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 1000 / FPS || document.hidden || !scene) return;
      last = t;
      paint(canvas, scene.frame(t));
    };

    build();
    if (!reducedMotion()) raf = requestAnimationFrame(loop);
    const onResize = () => build();
    window.addEventListener("resize", onResize);
    const clock = setInterval(build, 60_000); // dawn/day/dusk/night follow the MYT clock
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(clock);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#6fbf4a]">
      <canvas ref={ref} className="pixelated absolute top-0 left-0" />
    </div>
  );
}
