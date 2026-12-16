import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

// The game admin (Imran). Set ADMIN_KEY (24+ random chars) in Vercel; unset = admin login off.
export function adminKeyOk(given: string): boolean {
  const key = process.env.ADMIN_KEY;
  if (!key || key.length < 24) return false;
  // hash both sides so the compare is constant-time whatever the input length
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(key).digest();
  return timingSafeEqual(a, b);
}
