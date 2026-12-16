// Malaysia time (UTC+8, no DST). The ONLY place day and week keys are made (CLAUDE.md rule 7).

const MYT_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kuala_Lumpur",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** MYT calendar day as YYYY-MM-DD. */
export function mytDay(date: Date = new Date()): string {
  return dayFormat.format(date);
}

/** The MYT day before `date`'s MYT day. */
export function mytYesterday(date: Date = new Date()): string {
  return mytDay(new Date(date.getTime() - DAY_MS));
}

/** Milliseconds until the next 00:00 MYT. */
export function msUntilMytMidnight(date: Date = new Date()): number {
  const sinceMidnight = (date.getTime() + MYT_OFFSET_MS) % DAY_MS;
  return DAY_MS - sinceMidnight;
}

/** "HH:MM:SS" for a countdown. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((x) => String(x).padStart(2, "0")).join(":");
}

const WEEK_MS = 7 * DAY_MS;

/** Start (ms, MYT-shifted) of the MYT week containing `date`. Weeks start Monday 00:00 MYT. */
function mytWeekStart(date: Date): number {
  const myt = date.getTime() + MYT_OFFSET_MS;
  const dayIndex = Math.floor(myt / DAY_MS);
  const sinceMonday = (dayIndex + 3) % 7; // 1970-01-01 was a Thursday
  return (dayIndex - sinceMonday) * DAY_MS;
}

/** The week's id: its Monday as YYYY-MM-DD (MYT). */
export function mytWeek(date: Date = new Date()): string {
  return new Date(mytWeekStart(date)).toISOString().slice(0, 10); // already shifted to MYT, so UTC fields = MYT
}

/** The previous week's id. */
export function mytLastWeek(date: Date = new Date()): string {
  return mytWeek(new Date(date.getTime() - WEEK_MS));
}

/** Milliseconds until the next Monday 00:00 MYT (the weekly reset). */
export function msUntilWeekReset(date: Date = new Date()): number {
  return mytWeekStart(date) + WEEK_MS - (date.getTime() + MYT_OFFSET_MS);
}

/** "3 hari 04:12" when days remain, else "HH:MM:SS". */
export function formatWeekCountdown(ms: number): string {
  const days = Math.floor(Math.max(0, ms) / DAY_MS);
  if (days === 0) return formatCountdown(ms);
  return `${days} hari ${formatCountdown(ms % DAY_MS).slice(0, 5)}`;
}
