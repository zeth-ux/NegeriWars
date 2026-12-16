// Tug-of-war ring maths. Pure, so it's unit-tested.
import { RING_ORDER, STATE_CODES, type StateCode } from "@/config/states";
import type { Board } from "./board";

export type Momentum = Record<StateCode, number>; // taps per second, smoothed

export function emptyMomentum(): Momentum {
  return Object.fromEntries(STATE_CODES.map((c) => [c, 0])) as Momentum;
}

/** Fold a new board reading into smoothed taps/sec (exponential moving average, tau seconds). */
export function updateMomentum(m: Momentum, prev: Board, next: Board, dtSec: number, tau = 15): Momentum {
  if (dtSec <= 0) return m;
  const a = 1 - Math.exp(-dtSec / tau);
  const out = { ...m };
  for (const c of STATE_CODES) {
    const rate = Math.max(0, (next[c] ?? 0) - (prev[c] ?? 0)) / dtSec;
    out[c] = m[c] + (rate - m[c]) * a;
  }
  return out;
}

/** Decay momentum toward 0 when no new reading arrived. */
export function decayMomentum(m: Momentum, dtSec: number, tau = 15): Momentum {
  const k = Math.exp(-dtSec / tau);
  const out = { ...m };
  for (const c of STATE_CODES) out[c] = m[c] * k;
  return out;
}

/** Angle (radians, 0 = up, clockwise) of each state's stake. */
export function ringAngle(code: StateCode): number {
  return (RING_ORDER.indexOf(code) / RING_ORDER.length) * Math.PI * 2;
}

export type Pull = { code: StateCode; weight: number };

/**
 * Each state's pull: half from its share of this week's total, half from its share of
 * right-now momentum (so a surge visibly yanks the knot even against a big lead).
 */
export function pulls(board: Board, mom: Momentum): Pull[] {
  const total = STATE_CODES.reduce((s, c) => s + (board[c] ?? 0), 0);
  const mTotal = STATE_CODES.reduce((s, c) => s + mom[c], 0);
  const hasM = mTotal > 0.05;
  return STATE_CODES.map((code) => {
    const a = total > 0 ? (board[code] ?? 0) / total : 0;
    const b = hasM ? mom[code] / mTotal : 0;
    return { code, weight: hasM ? 0.5 * a + 0.5 * b : a };
  });
}

/** Where the knot wants to be, in units of the ring radius (|v| <= maxR). */
export function knotTarget(ps: Pull[], gain = 2.4, maxR = 0.78): { x: number; y: number } {
  let x = 0;
  let y = 0;
  for (const p of ps) {
    const a = ringAngle(p.code);
    x += Math.sin(a) * p.weight;
    y -= Math.cos(a) * p.weight;
  }
  x *= gain;
  y *= gain;
  const len = Math.hypot(x, y);
  if (len > maxR) {
    x = (x / len) * maxR;
    y = (y / len) * maxR;
  }
  return { x, y };
}

/** The state the knot is leaning toward most (largest pull along the knot's direction). */
export function leaningTo(ps: Pull[], k: { x: number; y: number }): StateCode | null {
  if (Math.hypot(k.x, k.y) < 0.03) return null;
  let best: StateCode | null = null;
  let bestScore = 0;
  for (const p of ps) {
    const a = ringAngle(p.code);
    const s = (Math.sin(a) * k.x - Math.cos(a) * k.y) * p.weight;
    if (s > bestScore) {
      bestScore = s;
      best = p.code;
    }
  }
  return best;
}
