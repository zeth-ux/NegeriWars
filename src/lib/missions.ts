// Daily missions: three small goals per MYT day, the same set for everyone that day.
// All on the phone (localStorage `nw.mis`), no requests. Finishing all three on back-to-back
// days builds a streak.

export type DayCounts = { taps: number; combo: number; shares: number; mapTaps: number; potong: number };

export type MissionDef = {
  id: string;
  text: string;
  goal: number;
  /** Progress from today's counters. `top` = your state was #1 while you tapped. */
  have: (c: DayCounts, top: boolean) => number;
};

const TAPS: MissionDef[] = [
  { id: "tap300", text: "Tekan kerbau 300 kali", goal: 300, have: (c) => c.taps },
  { id: "tap600", text: "Tekan kerbau 600 kali", goal: 600, have: (c) => c.taps },
  { id: "tap1000", text: "Tekan kerbau 1,000 kali", goal: 1000, have: (c) => c.taps },
];
const COMBOS: MissionDef[] = [
  { id: "c40", text: "Buat combo 40", goal: 40, have: (c) => c.combo },
  { id: "c70", text: "Buat combo 70", goal: 70, have: (c) => c.combo },
  { id: "c100", text: "Buat combo 100", goal: 100, have: (c) => c.combo },
];
const EXTRAS: MissionDef[] = [
  { id: "share", text: "Panggil geng atau share kad", goal: 1, have: (c) => c.shares },
  { id: "map50", text: "Tekan 50 kali masa tengok Rebut Tanah", goal: 50, have: (c) => c.mapTaps },
  { id: "potong", text: "Negeri kau potong satu negeri (atau kekal #1)", goal: 1, have: (c, top) => (top ? 1 : c.potong) },
];
export const ALL_MISSIONS = [...TAPS, ...COMBOS, ...EXTRAS];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Today's three: one tap goal, one combo goal, one extra. Same for everyone on that day. */
export function missionsFor(day: string): MissionDef[] {
  const h = hash(day);
  return [TAPS[h % 3], COMBOS[Math.floor(h / 3) % 3], EXTRAS[Math.floor(h / 9) % 3]];
}

export type MissionState = {
  day: string;
  counts: DayCounts;
  /** Mission ids finished today. */
  done: string[];
  /** Days in a row with all three done, and the last such day. */
  streak: number;
  lastFull: string;
};

const zero = (): DayCounts => ({ taps: 0, combo: 0, shares: 0, mapTaps: 0, potong: 0 });

export function parseMissions(raw: string | null, today: string): MissionState {
  let s: MissionState = { day: today, counts: zero(), done: [], streak: 0, lastFull: "" };
  try {
    const v = JSON.parse(raw ?? "null");
    if (v && typeof v === "object") {
      const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
      const isDay = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);
      s = {
        day: isDay(v.day) ? v.day : today,
        counts: { taps: n(v.counts?.taps), combo: n(v.counts?.combo), shares: n(v.counts?.shares), mapTaps: n(v.counts?.mapTaps), potong: n(v.counts?.potong) },
        done: Array.isArray(v.done) ? v.done.filter((x: unknown) => typeof x === "string").slice(0, 3) : [],
        streak: n(v.streak),
        lastFull: isDay(v.lastFull) ? v.lastFull : "",
      };
    }
  } catch {}
  return rollDay(s, today);
}

/** The day before `day` ("2026-12-01" -> "2026-11-30"). */
export function dayBefore(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
}

/** New day: fresh counters. The streak survives only if yesterday was a full day. */
export function rollDay(s: MissionState, today: string): MissionState {
  if (s.day === today) return s;
  const keep = s.lastFull === today || s.lastFull === dayBefore(today);
  return { day: today, counts: zero(), done: [], streak: keep ? s.streak : 0, lastFull: s.lastFull };
}

/**
 * Marks newly finished missions. Returns what just finished, and whether that completed
 * the day (streak already updated).
 */
export function checkMissions(s: MissionState, top: boolean): { finished: MissionDef[]; full: boolean } {
  const finished = missionsFor(s.day).filter((m) => !s.done.includes(m.id) && m.have(s.counts, top) >= m.goal);
  if (!finished.length) return { finished, full: false };
  s.done.push(...finished.map((m) => m.id));
  const full = s.done.length >= 3 && s.lastFull !== s.day;
  if (full) {
    s.streak = s.lastFull === dayBefore(s.day) ? s.streak + 1 : 1;
    s.lastFull = s.day;
  }
  return { finished, full };
}
