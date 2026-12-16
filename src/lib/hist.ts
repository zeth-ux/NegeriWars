// Past weekly champions, from the Redis hash nw:hist (week -> "CODE:total").
import { isStateCode, type StateCode } from "@/config/states";

export type Champion = { week: string; state: StateCode; total: number };

/** Flat HGETALL reply -> champions, newest week first. Weeks nobody tapped ("-:0") are skipped. */
export function parseHist(raw: unknown): Champion[] {
  if (!Array.isArray(raw)) return [];
  const out: Champion[] = [];
  for (let i = 0; i + 1 < raw.length; i += 2) {
    const week = String(raw[i]);
    const [code, n] = String(raw[i + 1]).split(":");
    const total = Number(n);
    if (/^\d{4}-\d{2}-\d{2}$/.test(week) && isStateCode(code) && total > 0) out.push({ week, state: code, total });
  }
  return out.sort((a, b) => (a.week < b.week ? 1 : -1));
}

/** Crowns per state, most first (ties: most recent crown first). */
export function crownTally(list: Champion[]): { state: StateCode; crowns: number; last: string }[] {
  const m = new Map<StateCode, { state: StateCode; crowns: number; last: string }>();
  for (const c of list) {
    const e = m.get(c.state) ?? { state: c.state, crowns: 0, last: "" };
    e.crowns++;
    if (c.week > e.last) e.last = c.week;
    m.set(c.state, e);
  }
  return [...m.values()].sort((a, b) => b.crowns - a.crowns || (a.last < b.last ? 1 : -1));
}

const MONTHS = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];

/** "2026-12-07" (a Monday) -> "7–13 Dis 2026" (or "28 Dis – 3 Jan 2027" across months). */
export function weekLabel(week: string): string {
  const [y, m, d] = week.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, d));
  const end = new Date(start.getTime() + 6 * 86_400_000);
  const sd = start.getUTCDate(), ed = end.getUTCDate();
  const sm = MONTHS[start.getUTCMonth()], em = MONTHS[end.getUTCMonth()];
  if (start.getUTCMonth() === end.getUTCMonth()) return `${sd}–${ed} ${em} ${end.getUTCFullYear()}`;
  if (start.getUTCFullYear() === end.getUTCFullYear()) return `${sd} ${sm} – ${ed} ${em} ${end.getUTCFullYear()}`;
  return `${sd} ${sm} ${start.getUTCFullYear()} – ${ed} ${em} ${end.getUTCFullYear()}`;
}
