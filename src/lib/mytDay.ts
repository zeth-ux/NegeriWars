// Malaysia time (UTC+8, no DST). The ONLY place day keys are made (CLAUDE.md rule 7).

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
