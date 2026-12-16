"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { STATES, STATE_CODES, type StateCode } from "@/config/states";
import type { Crown } from "@/lib/api";
import type { Board } from "@/lib/board";
import { conquer, landShare, mapData, shares, type TerritoryMode } from "@/lib/territory";
import { reducedMotion } from "@/pixel/canvas";
import { hash01, mix, rgb } from "@/pixel/grid";
import Flag from "./Flag";
import { CrownIcon } from "./Icons";
import Num from "./Num";

type Props = { board: Board; mine: StateCode; width: number; height: number; mode: TerritoryMode; crown?: Crown };

const SEA = rgb("#3f86d8");
const SEA_D = rgb("#3577c4");
const SEA_L = rgb("#6aa6e6");
const INK = rgb("#2b2233");
const WHITE = rgb("#fff8e1");
const FLIPS_PER_FRAME = 90; // pixels that change owner per frame, so conquests spread visibly

const colours = STATE_CODES.map((c) => rgb(STATES[c].colour));
const dark = colours.map((c) => mix(c, INK, 0.45));
const light = colours.map((c) => mix(c, WHITE, 0.28));

/** Live territory map: each state's land grows or shrinks with its share of the week's taps. */
export default function MapView({ board, mine, width: boxW, height: boxH, mode, crown = null }: Props) {
  const m = useMemo(() => mapData(), []);
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useMemo(() => conquer(m, shares(board, mode)), [m, board, mode]);
  const share = useMemo(() => landShare(m, target), [m, target]);
  const targetRef = useRef(target);
  const [tip, setTip] = useState<{ x: number; y: number; owner: number; home: number } | null>(null);

  useEffect(() => {
    targetRef.current = target;
  }, [target]);

  // Flag spots: centre of each state's current territory (only states that hold land).
  const spots = useMemo(() => {
    const sx = new Array<number>(16).fill(0);
    const sy = new Array<number>(16).fill(0);
    const n = new Array<number>(16).fill(0);
    for (let i = 0; i < target.length; i++) {
      const o = target[i];
      if (o < 0) continue;
      sx[o] += i % m.w;
      sy[o] += Math.floor(i / m.w);
      n[o]++;
    }
    // Only flags that fit: yours always, others when their land is big enough; then drop
    // any flag that would sit on top of a bigger one.
    const all = STATE_CODES.map((code, s) => ({ code, n: n[s], x: n[s] ? sx[s] / n[s] : 0, y: n[s] ? sy[s] / n[s] : 0 }))
      .filter((p) => p.n > 0 && (p.code === mine || p.n >= 120))
      .sort((a, b) => (a.code === mine ? -1 : b.code === mine ? 1 : b.n - a.n));
    const kept: typeof all = [];
    for (const p of all) if (kept.every((k) => Math.abs(k.x - p.x) > 11 || Math.abs(k.y - p.y) > 8)) kept.push(p);
    return kept;
  }, [target, m.w, mine]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const { w, h, home } = m;
    el.width = w;
    el.height = h;
    const img = ctx.createImageData(w, h);
    const out = new Uint32Array(img.data.buffer);
    const shown = Int8Array.from(home); // what's on screen; walks toward targetRef
    const flash = new Uint8Array(w * h);
    const me = STATE_CODES.indexOf(mine);
    const still = reducedMotion();
    let raf = 0;
    let last = 0;
    let t = 0;

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - last < 80) return; // ~12 fps is plenty for pixel art
      last = now;
      t++;
      const goal = targetRef.current;
      // Move toward the goal a few pixels at a time, in a scattered order (looks like it spreads).
      let flips = 0;
      const start = (t * 7919) % shown.length;
      for (let k = 0; k < shown.length && (still || flips < FLIPS_PER_FRAME); k++) {
        const i = (start + k * 31) % shown.length;
        if (shown[i] !== goal[i]) {
          shown[i] = goal[i];
          flash[i] = still ? 0 : 3;
          flips++;
        }
      }
      const pulse = Math.sin(t / 5) > 0.3;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const o = shown[i];
          if (o < 0) {
            // sea: soft waves drifting sideways
            const wave = !still && hash01((x + (t >> 2)) >> 2, y >> 1) > 0.93;
            out[i] = wave ? SEA_L : (x + y * 3) % 11 === 0 ? SEA_D : SEA;
            continue;
          }
          if (flash[i]) {
            flash[i]--;
            out[i] = WHITE;
            continue;
          }
          const edge =
            (x > 0 && shown[i - 1] !== o) || (x < w - 1 && shown[i + 1] !== o) || (y > 0 && shown[i - w] !== o) || (y < h - 1 && shown[i + w] !== o);
          if (edge) {
            out[i] = dark[o];
            continue;
          }
          const occupied = home[i] !== o; // conquered land gets stripes
          let c = colours[o];
          if (occupied && (x + y) % 4 === 0) c = dark[o];
          else if (o === me && pulse && (x * 3 + y) % 7 === 0) c = light[o];
          out[i] = c;
        }
      ctx.putImageData(img, 0, 0);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [m, mine]);

  // Fit the map inside the box; the sea colour fills the rest so it reads as one big map.
  const scale = Math.min(boxW / m.w, boxH / m.h);
  const width = Math.round(m.w * scale);
  const height = Math.round(m.h * scale);
  const ox = Math.round((boxW - width) / 2);
  // Sit near the top so spare height ends up at the bottom, where the kerbau floats.
  const oy = Math.min(Math.round((boxH - height) / 2), 6);
  const leader = share.reduce((b, v, s) => (v > share[b] ? s : b), 0);
  const mineShare = share[STATE_CODES.indexOf(mine)];
  const pct = (v: number) => `${Math.round(v * 100)}%`;

  const onTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * m.w);
    const y = Math.floor(((e.clientY - r.top) / r.height) * m.h);
    const i = y * m.w + x;
    if (x < 0 || y < 0 || x >= m.w || y >= m.h || target[i] < 0) return setTip(null);
    setTip({ x: ox + (x + 0.5) * scale, y: oy + y * scale, owner: target[i], home: m.home[i] });
  };

  return (
    <figure className="relative overflow-hidden bg-[#3f86d8]" style={{ width: boxW, height: boxH }} aria-label="Peta rebut tanah">
      <canvas ref={canvas} onPointerDown={onTap} className="pixelated absolute" style={{ left: ox, top: oy, width, height }} />
      {spots.map((p) => {
        const isMine = p.code === mine;
        const w = isMine ? 22 : p.n > 600 ? 18 : 15;
        return (
          <div
            key={p.code}
            className="pointer-events-none absolute transition-[left,top] duration-700"
            style={{ left: ox + (p.x + 0.5) * scale - w / 2, top: oy + (p.y + 0.5) * scale - w / 3, zIndex: isMine ? 2 : 1 }}
          >
            {crown?.state === p.code && (
              <span className="anim-bob absolute -top-4 left-1/2 -translate-x-1/2" aria-hidden="true">
                <CrownIcon size={14} color="#ffd23f" className="drop-shadow-[1px_1px_0_#2b2233]" />
              </span>
            )}
            <Flag code={p.code} width={w} className={isMine ? "pixel-ring-gold" : "pixel-ring"} />
          </div>
        );
      })}
      {tip && (
        <button
          onClick={() => setTip(null)}
          className="pixel-chip absolute z-[4] -translate-x-1/2 -translate-y-full whitespace-nowrap !px-2 text-[12px] leading-tight"
          style={{ left: Math.min(Math.max(tip.x, 70), boxW - 70), top: Math.max(tip.y - 4, 28) }}
        >
          <b>{STATES[STATE_CODES[tip.owner]].short}</b>
          {tip.owner !== tip.home && <> rampas tanah {STATES[STATE_CODES[tip.home]].short}</>}
        </button>
      )}
      <figcaption className="sr-only">
        {STATES[STATE_CODES[leader]].name} kuasai {pct(share[leader])} peta. {STATES[mine].name} {pct(mineShare)}.
      </figcaption>
      <p className="pixel-chip absolute top-12 left-2 z-[3] !px-2 text-[13px] leading-tight" aria-hidden="true">
        <b>{STATES[STATE_CODES[leader]].short}</b> kuasai <Num text={pct(share[leader])} />
        {STATE_CODES[leader] !== mine && (
          <>
            <br />
            {STATES[mine].short} <Num text={pct(mineShare)} />
          </>
        )}
      </p>
    </figure>
  );
}
