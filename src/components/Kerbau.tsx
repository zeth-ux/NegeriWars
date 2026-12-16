"use client";

import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import type { StateInfo } from "@/config/states";
import { useJelly } from "@/hooks/useJelly";
import { buzz, moo, pop } from "@/lib/feedback";
import { mix, rgb } from "@/pixel/grid";
import { paint } from "@/pixel/canvas";
import { kerbau, KERBAU_SIZE, type KerbauFrame, type KerbauGear } from "@/pixel/kerbau";

const DEFAULT_SCALE = 6;
const MAX_POPS = 14;
const COMBO_GAP_MS = 600;

type Props = {
  me: StateInfo;
  disabled: boolean;
  sound: boolean;
  /** Returns false when the tap was ignored (rate cap, blocked). */
  onTap: () => boolean;
  /** Called after each accepted tap with the current combo. */
  onHit?: (combo: number) => void;
  gear?: readonly KerbauGear[];
  /** Pixel scale of the sprite (6 normally, smaller when floating over the map). */
  scale?: number;
};

function shade(hex: string): string {
  const c = mix(rgb(hex), rgb("#000000"), 0.32);
  const r = c & 255;
  const g = (c >>> 8) & 255;
  const b = (c >>> 16) & 255;
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/** The kerbau IS the tap button: it squashes, moos, blinks, and throws +1s. */
export default function Kerbau({ me, disabled, sound, onTap, onHit, gear = [], scale = DEFAULT_SCALE }: Props) {
  const { ref: jellyRef, kick } = useJelly<HTMLButtonElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const fx = useRef<HTMLDivElement>(null);
  const comboEl = useRef<HTMLSpanElement>(null);
  const st = useRef({ frame: "idle" as KerbauFrame, until: 0, combo: 0, lastTap: 0, taps: 0 });
  const gearRef = useRef(gear);
  const gearKey = gear.join(",");
  useEffect(() => {
    gearRef.current = gear;
    if (canvas.current) paint(canvas.current, kerbau(st.current.frame, me.colour, shade(me.colour), gear));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gearKey]);

  const draw = (frame: KerbauFrame) => {
    if (canvas.current) paint(canvas.current, kerbau(frame, me.colour, shade(me.colour), gearRef.current));
  };

  // Idle life: blink every few seconds, back to idle after a moo.
  useEffect(() => {
    draw("idle");
    const id = setInterval(() => {
      const s = st.current;
      const now = performance.now();
      if (now < s.until) return;
      if (s.frame !== "idle") {
        s.frame = "idle";
        draw("idle");
        return;
      }
      if (Math.random() < 0.06) {
        s.frame = "blink";
        s.until = now + 140;
        draw("blink");
      }
    }, 70);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me.code]);

  const spawn = (x: number, y: number, text: string, big: boolean) => {
    const el = fx.current;
    if (!el || el.childElementCount > MAX_POPS * 4) return;
    const span = document.createElement("span");
    span.className = big ? "pop pop-big" : "pop";
    span.textContent = text;
    span.style.left = `${x}px`;
    span.style.top = `${y}px`;
    span.style.setProperty("--r", `${Math.round(Math.random() * 24 - 12)}deg`);
    span.addEventListener("animationend", () => span.remove(), { once: true });
    el.appendChild(span);
    for (let i = 0; i < 3; i++) {
      const d = document.createElement("i");
      d.className = "dust";
      d.style.left = `${x}px`;
      d.style.top = `${y + 20}px`;
      d.style.setProperty("--dx", `${Math.round(Math.random() * 80 - 40)}px`);
      d.style.setProperty("--dy", `${Math.round(-20 - Math.random() * 40)}px`);
      d.style.background = i === 0 ? me.colour : i === 1 ? "#ffd23f" : "#ffffff";
      d.addEventListener("animationend", () => d.remove(), { once: true });
      el.appendChild(d);
    }
  };

  const hit = (x: number, y: number) => {
    if (!onTap()) return;
    const s = st.current;
    const now = performance.now();
    s.combo = now - s.lastTap < COMBO_GAP_MS ? s.combo + 1 : 1;
    s.lastTap = now;
    s.taps++;
    onHit?.(s.combo);
    s.frame = s.combo >= 20 ? "happy" : "moo";
    s.until = now + 150;
    draw(s.frame);
    kick(Math.min(1.25, 0.85 + s.combo * 0.02));
    spawn(x, y, "+1", s.combo >= 20 && s.combo % 10 === 0);
    if (s.combo >= 20 && s.combo % 10 === 0) spawn(x, y - 30, `${s.combo} COMBO!`, true);
    if (comboEl.current) {
      comboEl.current.textContent = s.combo >= 5 ? `x${s.combo}` : "";
      comboEl.current.classList.remove("combo-bump");
      void comboEl.current.offsetWidth; // restart the bump animation
      comboEl.current.classList.add("combo-bump");
    }
    buzz();
    if (sound) {
      if (s.taps % 25 === 0) moo();
      else pop();
    }
  };

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || disabled) return;
    e.preventDefault();
    const r = fx.current!.getBoundingClientRect();
    hit(e.clientX - r.left, e.clientY - r.top - 24);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (!disabled) hit(96 + Math.random() * 40 - 20, 60);
  };

  return (
    <div ref={fx} className="relative flex flex-col items-center select-none">
      <span ref={comboEl} className="combo pointer-events-none absolute -top-1 right-2 z-10" aria-hidden="true" />
      <button
        ref={jellyRef}
        type="button"
        disabled={disabled}
        aria-label={`Tekan kerbau untuk ${me.name}`}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        onContextMenu={(e) => e.preventDefault()}
        className="tap-button relative cursor-pointer origin-bottom disabled:cursor-not-allowed disabled:opacity-60 disabled:grayscale"
      >
        <canvas
          ref={canvas}
          className="pixelated block"
          style={{ width: KERBAU_SIZE.w * scale, height: KERBAU_SIZE.h * scale }}
        />
      </button>
      {/* ground shadow */}
      <div aria-hidden="true" className="-mt-3 h-4 w-44 bg-[#2b2233]/30 [clip-path:polygon(8%_0,92%_0,100%_50%,92%_100%,8%_100%,0_50%)]" />
    </div>
  );
}
