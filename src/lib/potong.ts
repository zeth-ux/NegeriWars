// "Potong!" moments: your state overtaking another on the weekly board, or being overtaken.
import type { StateCode } from "@/config/states";
import type { Board } from "./board";

export type PotongEvent = { kind: "gain" | "lost"; other: StateCode };

/**
 * Compares two board snapshots from your state's point of view. Only real overtakes count:
 * the other state must have taps (passing a state on 0 is no news), and the order between the
 * two must have flipped. If several flipped at once, the biggest name (most taps) is reported.
 * A gain wins over a loss in the same update.
 */
export function potong(prev: Board | null, now: Board, me: StateCode): PotongEvent | null {
  // No previous board, or the empty one before the first real read: nothing to compare.
  if (!prev || Object.values(prev).every((v) => !v)) return null;
  const mePrev = prev[me] ?? 0;
  const meNow = now[me] ?? 0;
  let gain: StateCode | null = null;
  let lost: StateCode | null = null;
  for (const code of Object.keys(now) as StateCode[]) {
    if (code === me) continue;
    const p = prev[code] ?? 0;
    const n = now[code] ?? 0;
    if (n <= 0) continue;
    if (p >= mePrev && meNow > n && (!gain || n > (now[gain] ?? 0))) gain = code;
    if (p <= mePrev && mePrev > 0 && n > meNow && (!lost || n > (now[lost] ?? 0))) lost = code;
  }
  if (gain) return { kind: "gain", other: gain };
  if (lost) return { kind: "lost", other: lost };
  return null;
}

/** Brag line for the card and share text. Scoreboard banter only. */
export function potongLine(me: string, other: string, rank: number): string {
  return rank === 1 ? `${me} potong ${other}, naik #1! 👑` : `${me} potong ${other}, naik ke #${rank}! 🔥`;
}
