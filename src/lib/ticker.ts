// Live ticker: news worked out on the phone from the board updates it already gets.
// No requests, no Redis. Your own state's overtakes are left to the Potong! popup.
import { STATES, type StateCode } from "@/config/states";
import { MILESTONES } from "./achievements";
import { rankBoard, type Board } from "./board";

export type Snap = { t: number; board: Board };
export type News = { key: string; text: string; t: number; prio: number };

const nf = new Intl.NumberFormat("en-MY");
const short = (c: StateCode) => STATES[c].short;
const SURGE_WINDOW = 45_000; // compare with a board at least this old...
const SURGE_MAX_AGE = 120_000; // ...but not older than this
const SURGE_MIN = 100; // taps per minute before it counts as news

/** Everything worth telling about the step from prev to now (newest first by priority). */
export function newsFor(history: Snap[], prev: Board | null, now: Board, me: StateCode, t: number): News[] {
  if (!prev || Object.values(prev).every((v) => !v)) return [];
  const out: News[] = [];
  const was = rankBoard(prev);
  const is = rankBoard(now);

  // new leader
  const leadWas = was[0]?.total ? was[0].code : null;
  const leadIs = is[0]?.total ? is[0].code : null;
  if (leadIs && leadWas && leadIs !== leadWas && is[0].total > (is[1]?.total ?? 0)) {
    out.push({ key: `lead:${leadIs}`, text: `👑 ${short(leadIs)} rampas #1!`, t, prio: 3 });
  }

  // overtakes between other states (highest place first)
  for (const r of is) {
    if (r.code === me || r.rank === 1) continue;
    const passed = was.find((w) => w.code !== me && w.code !== r.code && w.total > 0 && (prev[r.code] ?? 0) <= w.total && r.total > (now[w.code] ?? 0) && (prev[w.code] ?? 0) >= (prev[r.code] ?? 0));
    if (passed) {
      out.push({ key: `pass:${r.code}:${passed.code}`, text: `${short(r.code)} potong ${short(passed.code)}!`, t, prio: 2 });
      break;
    }
  }

  // milestones crossed (the biggest per state)
  for (const code of Object.keys(now) as StateCode[]) {
    const a = prev[code] ?? 0;
    const b = now[code] ?? 0;
    const m = [...MILESTONES].reverse().find((v) => a < v && b >= v);
    if (m) out.push({ key: `ms:${code}:${m}`, text: `🎉 ${short(code)} tembus ${nf.format(m)}!`, t, prio: 2 });
  }

  // surge: fastest state over the last minute or so
  const old = history.find((s) => t - s.t >= SURGE_WINDOW && t - s.t <= SURGE_MAX_AGE);
  if (old) {
    let best: StateCode | null = null;
    let bestGain = 0;
    for (const code of Object.keys(now) as StateCode[]) {
      const g = (now[code] ?? 0) - (old.board[code] ?? 0);
      if (g > bestGain) {
        best = code;
        bestGain = g;
      }
    }
    const perMin = Math.round((bestGain * 60_000) / (t - old.t));
    if (best && perMin >= SURGE_MIN) {
      out.push({ key: `surge:${best}`, text: `🔥 ${short(best)} +${nf.format(perMin)} seminit!`, t, prio: 1 });
    }
  }
  return out.sort((a, b) => b.prio - a.prio);
}

/**
 * Adds fresh news to the queue: drops repeats of the same key within `repeatMs`,
 * news older than `maxAgeMs`, and keeps at most `max` items, newest first.
 */
export function pushNews(queue: News[], fresh: News[], t: number, max = 4, repeatMs = 180_000, maxAgeMs = 90_000): News[] {
  const kept = queue.filter((n) => t - n.t <= repeatMs);
  const add = fresh.filter((f) => !kept.some((k) => k.key === f.key));
  return [...add, ...kept].filter((n) => t - n.t <= maxAgeMs).slice(0, max);
}
