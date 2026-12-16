// Achievements: badges, kerbau gear and state checkpoints. All client-side (localStorage),
// no extra requests: badges are bragging rights for this phone, the scoreboard stays on the server.

export type Stats = {
  /** Taps this phone has made, ever (accepted by the client, not the server's word). */
  taps: number;
  bestCombo: number;
  /** MYT days played, newest last, at most 60 kept. */
  days: string[];
  shares: number;
  /** Days with all three daily missions done, and the best mission streak. */
  misFull: number;
  misBest: number;
  /** badge id -> unlock time (ms) */
  unlocked: Record<string, number>;
};

export type Ctx = {
  /** Your state's rank this week (1 = top), 0 if no taps yet. */
  rank: number;
  /** Share of the map your state holds (0..1), or -1 if not measured. */
  mapShare: number;
  /** MYT hour 0..23 */
  hour: number;
  /** ms until the weekly reset */
  msToReset: number;
};

export type Tier = "bronze" | "silver" | "gold";
export type BadgeIcon = "star" | "flame" | "bolt" | "kerbau" | "crown" | "map" | "calendar" | "share" | "moon" | "clock" | "check";

export type Badge = {
  id: string;
  name: string;
  desc: string;
  icon: BadgeIcon;
  tier: Tier;
  /** [now, goal]: unlocked when now >= goal. */
  progress: (s: Stats, c: Ctx) => [number, number];
  /** Shown as a bar in the record sheet (count goals only). */
  bar?: boolean;
};

const flag = (on: boolean): [number, number] => [on ? 1 : 0, 1];

export const BADGES: Badge[] = [
  { id: "first", name: "Tekan Pertama", desc: "Tekan kerbau buat kali pertama.", icon: "star", tier: "bronze", progress: (s) => [s.taps, 1] },
  { id: "t100", name: "Jari Panas", desc: "100 tap.", icon: "flame", tier: "bronze", progress: (s) => [s.taps, 100], bar: true },
  { id: "t1k", name: "Kerbau Kuat", desc: "1,000 tap. Hadiah: topi petani untuk kerbau.", icon: "kerbau", tier: "silver", progress: (s) => [s.taps, 1_000], bar: true },
  { id: "t10k", name: "Legenda Kampung", desc: "10,000 tap.", icon: "kerbau", tier: "gold", progress: (s) => [s.taps, 10_000], bar: true },
  { id: "c50", name: "Laju Gila", desc: "Combo 50 tanpa berhenti.", icon: "bolt", tier: "bronze", progress: (s) => [s.bestCombo, 50], bar: true },
  { id: "c150", name: "Jari Besi", desc: "Combo 150. Hadiah: cermin mata hitam.", icon: "bolt", tier: "gold", progress: (s) => [s.bestCombo, 150], bar: true },
  { id: "d3", name: "Datang Lagi", desc: "Main 3 hari berlainan.", icon: "calendar", tier: "bronze", progress: (s) => [s.days.length, 3], bar: true },
  { id: "d7", name: "Setia Kawan", desc: "Main 7 hari berlainan.", icon: "calendar", tier: "silver", progress: (s) => [s.days.length, 7], bar: true },
  { id: "share", name: "Promoter", desc: "Share kad negeri kau.", icon: "share", tier: "bronze", progress: (s) => [s.shares, 1] },
  { id: "top1", name: "Raja Gelanggang", desc: "Tap masa negeri kau nombor 1.", icon: "crown", tier: "gold", progress: (_, c) => flag(c.rank === 1) },
  { id: "map25", name: "Penakluk", desc: "Tap masa negeri kau pegang 25% peta. Hadiah: kalung bunga.", icon: "map", tier: "gold", progress: (_, c) => flag(c.mapShare >= 0.25) },
  { id: "night", name: "Burung Hantu", desc: "Tap antara 1 pagi dan 4 pagi.", icon: "moon", tier: "silver", progress: (_, c) => flag(c.hour >= 1 && c.hour < 4) },
  { id: "m1", name: "Misi Siap", desc: "Siapkan ketiga-tiga misi harian.", icon: "check", tier: "bronze", progress: (s) => [s.misFull, 1] },
  { id: "m7", name: "Rajin Kampung", desc: "Siapkan semua misi 7 hari berturut-turut.", icon: "check", tier: "gold", progress: (s) => [s.misBest, 7], bar: true },
  { id: "last", name: "Saat Akhir", desc: "Tap dalam sejam terakhir sebelum reset.", icon: "clock", tier: "silver", progress: (_, c) => flag(c.msToReset > 0 && c.msToReset < 3_600_000) },
];

export const BADGE_BY_ID: Record<string, Badge> = Object.fromEntries(BADGES.map((b) => [b.id, b]));

/** Kerbau gear, each unlocked by a badge. */
export type Gear = "hat" | "shades" | "garland";
export const GEAR: { id: Gear; name: string; badge: string }[] = [
  { id: "hat", name: "Topi petani", badge: "t1k" },
  { id: "shades", name: "Cermin mata hitam", badge: "c150" },
  { id: "garland", name: "Kalung bunga", badge: "map25" },
];

export function emptyStats(): Stats {
  return { taps: 0, bestCombo: 0, days: [], shares: 0, misFull: 0, misBest: 0, unlocked: {} };
}

/** Read stats from storage, tolerating junk. */
export function parseStats(raw: string | null): Stats {
  const s = emptyStats();
  if (!raw) return s;
  try {
    const v = JSON.parse(raw);
    const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
    s.taps = num(v.taps);
    s.bestCombo = num(v.bestCombo);
    s.shares = num(v.shares);
    s.misFull = num(v.misFull);
    s.misBest = num(v.misBest);
    if (Array.isArray(v.days)) s.days = v.days.filter((d: unknown) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-60);
    if (v.unlocked && typeof v.unlocked === "object")
      for (const [k, t] of Object.entries(v.unlocked)) if (BADGE_BY_ID[k] && typeof t === "number") s.unlocked[k] = t;
  } catch {
    // start fresh
  }
  return s;
}

/** Record a day played (no duplicates, keeps the newest 60). */
export function addDay(s: Stats, day: string): boolean {
  if (s.days.includes(day)) return false;
  s.days.push(day);
  if (s.days.length > 60) s.days.splice(0, s.days.length - 60);
  return true;
}

/** Badges earned now that weren't before. Marks them unlocked in `s`. */
export function evaluate(s: Stats, c: Ctx, now = Date.now()): Badge[] {
  const out: Badge[] = [];
  for (const b of BADGES) {
    if (s.unlocked[b.id]) continue;
    const [have, goal] = b.progress(s, c);
    if (have >= goal) {
      s.unlocked[b.id] = now;
      out.push(b);
    }
  }
  return out;
}

export function gearUnlocked(s: Stats): Gear[] {
  return GEAR.filter((g) => s.unlocked[g.badge]).map((g) => g.id);
}

/** State checkpoints: fireworks when your state's weekly total passes one. */
export const MILESTONES = [1_000, 5_000, 10_000, 50_000, 100_000, 500_000, 1_000_000, 5_000_000, 10_000_000, 50_000_000];

/** How many milestones `total` has passed. */
export function milestoneLevel(total: number): number {
  let n = 0;
  while (n < MILESTONES.length && total >= MILESTONES[n]) n++;
  return n;
}
