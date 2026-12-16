import type { Badge as B, Tier } from "@/lib/achievements";
import { BADGE_ICONS, LockIcon } from "./Icons";

export const TIER: Record<Tier, { bg: string; d: string; ink: string }> = {
  bronze: { bg: "#e0a165", d: "#9c5f2c", ink: "#4a2a12" },
  silver: { bg: "#cfd8e6", d: "#7f8ba6", ink: "#2b2233" },
  gold: { bg: "#ffd23f", d: "#c98f17", ink: "#5a3a00" },
};

/** A badge tile: tier-coloured shield with its pixel picture, or greyed with a lock. */
export function BadgeTile({ badge, on, size = 44 }: { badge: B; on: boolean; size?: number }) {
  const t = TIER[badge.tier];
  const Icon = BADGE_ICONS[badge.icon];
  return (
    <span
      className="relative inline-flex items-center justify-center"
      style={{
        width: size,
        height: size,
        background: on ? t.bg : "#b9ad97",
        boxShadow: `0 0 0 2px #2b2233, inset 0 -4px 0 0 ${on ? t.d : "#968a74"}, inset 0 3px 0 0 rgb(255 255 255 / 0.45)`,
      }}
    >
      {on ? <Icon size={Math.round(size * 0.55)} color={t.ink} /> : <LockIcon size={Math.round(size * 0.4)} color="#6e6352" />}
    </span>
  );
}
