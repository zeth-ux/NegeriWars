"use client";

import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import type { StateInfo } from "@/config/states";
import { useJelly } from "@/hooks/useJelly";
import { buzz, tok } from "@/lib/feedback";
import Flag from "./Flag";

const MAX_POPS = 12;

type Props = {
  me: StateInfo;
  disabled: boolean;
  sound: boolean;
  /** Returns false when the tap was ignored (rate cap, blocked). */
  onTap: () => boolean;
};

export default function TapButton({ me, disabled, sound, onTap }: Props) {
  const { ref, kick } = useJelly<HTMLButtonElement>();
  const box = useRef<HTMLDivElement>(null);

  const pop = (x: number, y: number) => {
    const el = box.current;
    if (!el || el.childElementCount >= MAX_POPS + 2) return;
    const span = document.createElement("span");
    span.className = "pop";
    span.textContent = "+1";
    span.style.left = `${x}px`;
    span.style.top = `${y}px`;
    span.style.setProperty("--r", `${Math.round(Math.random() * 30 - 15)}deg`);
    span.addEventListener("animationend", () => span.remove(), { once: true });
    el.appendChild(span);
  };

  const hit = (x: number, y: number) => {
    if (!onTap()) return;
    kick();
    pop(x, y);
    buzz();
    if (sound) tok();
  };

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || disabled) return;
    e.preventDefault(); // no focus flicker / text selection
    const r = box.current!.getBoundingClientRect();
    hit(e.clientX - r.left, e.clientY - r.top - 20);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (!disabled) hit(107 + Math.random() * 40 - 20, 60);
  };

  const lightText = me.text.toUpperCase() === "#FFFFFF";

  return (
    <div ref={box} className="relative flex size-[214px] items-center justify-center self-center">
      {!disabled && (
        <div className="anim-ring absolute size-[198px] rounded-full border-4 border-lime" aria-hidden="true" />
      )}
      <button
        ref={ref}
        type="button"
        disabled={disabled}
        aria-label={`Tekan untuk ${me.name}`}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        onContextMenu={(e) => e.preventDefault()}
        className="tap-button relative flex size-[192px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-full border-[6px] border-ink disabled:cursor-not-allowed disabled:opacity-50 disabled:grayscale"
        style={{
          background: `radial-gradient(circle at 35% 30%, color-mix(in srgb, ${me.colour} 55%, white) 0%, ${me.colour} 45%, color-mix(in srgb, ${me.colour} 72%, black) 100%)`,
          boxShadow:
            "0 10px 0 #0E2233, 0 18px 30px rgba(14,34,51,.35), inset 0 -10px 0 rgba(0,0,0,.18), inset 0 8px 0 rgba(255,255,255,.25)",
        }}
      >
        <Flag code={me.code} width={64} wave className="shadow-[0_0_0_2px_#fff,0_3px_0_2px_rgba(14,34,51,.4)]" />
        <span
          className="font-display text-[38px] leading-none font-black"
          style={{
            color: me.text,
            textShadow: lightText ? "0 3px 0 #0E2233" : "0 2px 0 rgba(255,255,255,.6)",
          }}
        >
          TEKAN!
        </span>
      </button>
    </div>
  );
}
