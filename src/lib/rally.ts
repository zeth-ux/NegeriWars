// Invite ("rally") links: one per state, /n/KDH. The page shows that state's own link
// preview and pre-picks it for new players.
import { STATES, isStateCode, type StateCode } from "@/config/states";
import type { Row } from "./board";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://negeri-wars.vercel.app";

export function rallyPath(code: StateCode): string {
  return `/n/${code}`;
}

/** "kdh" / "KDH" -> "KDH", anything else -> null. */
export function parseRallyCode(raw: string): StateCode | null {
  const up = decodeURIComponent(raw).toUpperCase();
  return isStateCode(up) ? up : null;
}

const nf = new Intl.NumberFormat("en-MY");

/** The message that goes with the link: banter about the scoreboard, never about people. */
export function rallyText(code: StateCode, rows: Row[]): string {
  const s = STATES[code].short;
  const i = rows.findIndex((r) => r.code === code);
  const me = rows[i];
  if (!me || me.total === 0) return `Geng ${s}! ${s} belum start lagi minggu ni. Jom tekan kerbau, tarik tali untuk ${s} 🐃`;
  if (me.rank === 1) {
    const next = rows.find((r) => r.rank === 2);
    const lead = next ? ` depan ${nf.format(me.total - next.total)} tap` : "";
    return `Geng ${s}! Kita nombor 1 minggu ni${lead}. Jom jaga takhta 👑🐃`;
  }
  const above = rows[i - 1];
  const gap = above ? above.total - me.total + 1 : 0;
  return `Geng ${s}! Kita #${me.rank} minggu ni, ${nf.format(gap)} tap lagi potong ${STATES[above.code].short}. Jom tekan kerbau 🐃🔥`;
}
