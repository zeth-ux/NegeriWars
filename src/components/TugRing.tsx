"use client";

import { useEffect, useRef, useState } from "react";
import { STATES, STATE_LIST, type StateCode } from "@/config/states";
import type { Board } from "@/lib/board";
import { decayMomentum, emptyMomentum, knotTarget, leaningTo, pulls, ringAngle, updateMomentum, type Momentum, type Pull } from "@/lib/tug";
import { paint, reducedMotion } from "@/pixel/canvas";
import { dither, ellipse, grid, hash01, rgb, set, type Grid } from "@/pixel/grid";
import type { Crown } from "@/lib/api";
import Flag from "./Flag";
import { CrownIcon } from "./Icons";

const PX = 2;

type Props = { board: Board; mine: StateCode; size: number; crown?: Crown };

const C = {
  rim: rgb("#5aa43c"),
  rimL: rgb("#7cc451"),
  rimD: rgb("#3f8a32"),
  dirt: rgb("#d2a66a"),
  dirtD: rgb("#b98a52"),
  dirtL: rgb("#e2bd84"),
  pebble: rgb("#9b7446"),
  post: rgb("#7a4a28"),
  postL: rgb("#a8693a"),
  rope: rgb("#fff1cf"),
  ropeD: rgb("#9b6b3a"),
  ropeShadow: rgb("#8f6a3e"),
  gold: rgb("#ffd23f"),
  goldD: rgb("#c98f17"),
  ink: rgb("#2b2233"),
  knot: rgb("#f1d9a4"),
};

/** Static ground: grass rim + dirt arena with dithered edge and pebbles. */
function ground(S: number, R: number): Grid {
  const g = grid(S, S);
  const c = S / 2;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const d = Math.hypot(x + 0.5 - c, y + 0.5 - c);
      if (d > R + 9) continue;
      if (d > R + 8) g.data[y * S + x] = C.rimD;
      else if (d > R) g.data[y * S + x] = dither(x, y, (d - R) / 8) ? C.rimD : dither(x + 1, y, 0.3) ? C.rimL : C.rim;
      else g.data[y * S + x] = dither(x, y, Math.max(0, (d - R * 0.75) / (R * 0.25)) * 0.7) ? C.dirtD : dither(x, y + 2, 0.12) ? C.dirtL : C.dirt;
    }
  for (let i = 0; i < 26; i++) {
    const a = hash01(i, 5) * Math.PI * 2;
    const r = Math.sqrt(hash01(i, 6)) * R * 0.9;
    set(g, c + Math.sin(a) * r, c + Math.cos(a) * r, C.pebble);
  }
  // centre mark
  for (let i = -3; i <= 3; i++) {
    set(g, c + i, c, C.dirtD);
    set(g, c, c + i, C.dirtD);
  }
  return g;
}

/** Quadratic bezier rope with a twisted 2-tone look. */
function rope(g: Grid, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, a: number, b: number, thick: boolean) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(8, Math.ceil(len * 1.6));
  // drop shadow first, so the rope reads on the dirt
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    set(g, u * u * x0 + 2 * u * t * cx + t * t * x1 + 1, u * u * y0 + 2 * u * t * cy + t * t * y1 + 1, C.ropeShadow);
  }
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
    const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    const col = Math.floor(i / 2) % 2 ? a : b;
    set(g, x, y, col);
    if (thick) set(g, x + 1, y, col === a ? b : a);
  }
}

export default function TugRing({ board, mine, size, crown = null }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const S = Math.floor(size / PX);
  const R = Math.round(S * 0.34);
  const live = useRef({ board, pulls: [] as Pull[], mom: emptyMomentum() as Momentum, at: 0 });
  const [lean, setLean] = useState<StateCode | null>(null);
  const [surging, setSurging] = useState<Set<StateCode>>(new Set());

  // Fold each new board into the momentum estimate.
  useEffect(() => {
    const l = live.current;
    const now = performance.now();
    if (l.at) l.mom = updateMomentum(l.mom, l.board, board, (now - l.at) / 1000);
    l.board = board;
    l.at = now;
    l.pulls = pulls(board, l.mom);
  }, [board]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const base = ground(S, R);
    const frame = grid(S, S);
    const c = S / 2;
    const k = { x: 0, y: 0, vx: 0, vy: 0 };
    let raf = 0;
    let last = 0;
    let lastUi = 0;
    const still = reducedMotion();

    const draw = (t: number) => {
      const l = live.current;
      const ps = l.pulls.length ? l.pulls : pulls(l.board, l.mom);
      const target = knotTarget(ps);
      // jiggly spring toward the target
      k.vx = (k.vx + (target.x - k.x) * 0.05) * 0.86;
      k.vy = (k.vy + (target.y - k.y) * 0.05) * 0.86;
      k.x += k.vx;
      k.y += k.vy;
      if (still) {
        k.x = target.x;
        k.y = target.y;
      }
      const mTotal = Object.values(l.mom).reduce((s, v) => s + v, 0);
      const tension = Math.min(1, mTotal / 15);
      const s = t / 1000;
      const kx = c + k.x * R + (still ? 0 : Math.sin(s * 23) * tension * 0.8);
      const ky = c + k.y * R + (still ? 0 : Math.cos(s * 19) * tension * 0.8);

      frame.data.set(base.data);
      const maxW = Math.max(...ps.map((p) => p.weight), 0.0001);
      const order = [...ps].sort((a, b) => (a.code === mine ? 1 : 0) - (b.code === mine ? 1 : 0));
      for (const p of order) {
        const a = ringAngle(p.code);
        const shake = still ? 0 : (l.mom[p.code] / (mTotal || 1)) * tension * 1.6;
        const sx = c + Math.sin(a) * (R + 3) + Math.sin(s * 31 + a * 7) * shake;
        const sy = c - Math.cos(a) * (R + 3) + Math.cos(s * 29 + a * 5) * shake;
        const taut = Math.min(1, (p.weight / maxW) * 1.2);
        const mx = (sx + kx) / 2;
        const my = (sy + ky) / 2;
        const nx = -(ky - sy);
        const ny = kx - sx;
        const nl = Math.hypot(nx, ny) || 1;
        const sag = (1 - taut) * 7 * (still ? 1 : 0.8 + 0.2 * Math.sin(s * 1.7 + a * 3));
        const isMine = p.code === mine;
        rope(frame, sx, sy, mx + (nx / nl) * sag, my + (ny / nl) * sag, kx, ky, isMine ? C.gold : C.rope, isMine ? C.goldD : C.ropeD, isMine);
        // stake
        for (let j = -2; j <= 1; j++) {
          set(frame, sx, sy + j, C.post);
          set(frame, sx + 1, sy + j, C.postL);
        }
        set(frame, sx, sy - 3, C.ink);
        set(frame, sx + 1, sy - 3, C.ink);
      }
      // knot: a fat hemp knot with an outline and a gold ring if you lead the pull
      ellipse(frame, kx + 1.5, ky + 2.5, 6, 5, C.ropeShadow);
      ellipse(frame, kx + 0.5, ky + 0.5, 6, 6, C.ink);
      ellipse(frame, kx + 0.5, ky + 0.5, 5, 5, C.knot);
      ellipse(frame, kx + 0.5, ky + 0.5, 2, 2, C.gold);
      set(frame, kx - 1, ky - 1, C.rope);
      set(frame, kx + 1, ky, C.ropeD);
      set(frame, kx, ky + 1, C.ropeD);
      set(frame, kx - 2, ky + 1, C.ropeD);
      set(frame, kx + 2, ky - 2, rgb("#fff3d6"));
      paint(el, frame);

      if (t - lastUi > 800) {
        lastUi = t;
        setLean(leaningTo(ps, { x: k.x, y: k.y }));
        const hot = new Set<StateCode>();
        for (const p of ps) if (mTotal > 0.3 && l.mom[p.code] / mTotal > 0.2) hot.add(p.code);
        setSurging((prev) => (prev.size === hot.size && [...hot].every((x) => prev.has(x)) ? prev : hot));
        live.current.mom = decayMomentum(live.current.mom, 0.8);
        live.current.pulls = pulls(live.current.board, live.current.mom);
      }
    };

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden || t - last < 50) return; // 20 fps is plenty for stepped pixel art
      last = t;
      draw(t);
    };
    draw(0);
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [S, R, mine]);

  const flagR = (R + 15) * PX;
  return (
    <>
    <figure className="relative mx-auto" style={{ width: S * PX, height: S * PX }} aria-label="Tarik tali">
      <canvas ref={canvas} className="pixelated absolute inset-0" style={{ width: S * PX, height: S * PX }} />
      {STATE_LIST.map((st) => {
        const a = ringAngle(st.code);
        const x = S + Math.sin(a) * flagR;
        const y = S - Math.cos(a) * flagR;
        const isMine = st.code === mine;
        const w = isMine ? 30 : 22;
        return (
          <div
            key={st.code}
            className={`absolute ${surging.has(st.code) ? "anim-shake" : ""}`}
            style={{ left: x - w / 2, top: y - w / 4, zIndex: isMine ? 2 : 1 }}
          >
            {crown?.state === st.code && (
              <span className="anim-bob absolute -top-4 left-1/2 -translate-x-1/2" aria-hidden="true">
                <CrownIcon size={16} color="#ffd23f" className="drop-shadow-[1px_1px_0_#2b2233]" />
              </span>
            )}
            <Flag code={st.code} width={w} className={isMine ? "pixel-ring-gold" : "pixel-ring"} />
          </div>
        );
      })}
      <figcaption className="sr-only">
        {crown ? `Juara minggu lepas: ${STATES[crown.state].name}. ` : ""}
        {lean ? `Tali condong ke ${STATES[lean].name}` : "Tali seimbang"}
      </figcaption>
    </figure>
      {/* Captions sit under the ring, never on top of the flags. */}
      <div className="mt-1 flex items-center justify-center gap-2 text-[13px] leading-none" aria-hidden="true">
        <span className="pixel-chip flex items-center gap-1.5 !px-2 py-1.5 whitespace-nowrap">
          {lean ? (
            <>
              Condong ke <b style={{ color: lean === mine ? "#a2700a" : undefined }}>{STATES[lean].short}</b>
            </>
          ) : (
            "Seimbang… tarik!"
          )}
        </span>
        {crown && (
          <span className="pixel-chip flex items-center gap-1.5 !px-2 py-1.5 whitespace-nowrap">
            <CrownIcon size={13} color="#c98f17" />
            <b>{STATES[crown.state].short}</b>
          </span>
        )}
      </div>
    </>
  );
}
