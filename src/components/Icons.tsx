// Line icons (decorative; buttons that use them carry their own aria-label).
type P = { size?: number; color?: string; className?: string };

const base = (size: number) => ({ width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": true as const });

export function ClockIcon({ size = 16, color = "currentColor", className }: P) {
  return (
    <svg {...base(size)} className={className} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round">
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 2M9 2h6" />
    </svg>
  );
}
export function CrownIcon({ size = 20, className }: P) {
  return (
    <svg {...base(size)} className={className} fill="#FFB800" stroke="#0E2233" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 10H5z" />
    </svg>
  );
}
export function FlameIcon({ size = 16, className }: P) {
  return (
    <svg {...base(size)} className={className} fill="#FF7A1A">
      <path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.5 1.2-4 2.2-5 .2 2 1 3 2 3.4C11 8.5 11 5 12 2z" />
    </svg>
  );
}
export function SoundIcon({ size = 20, color = "currentColor", on }: P & { on: boolean }) {
  return (
    <svg {...base(size)} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9v6h4l5 4V5L8 9z" />
      {on ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
    </svg>
  );
}
export function SwapIcon({ size = 16, color = "currentColor" }: P) {
  return (
    <svg {...base(size)} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 8h13l-3-3M20 16H7l3 3" />
    </svg>
  );
}
export function ArrowIcon({ size = 20, color = "currentColor" }: P) {
  return (
    <svg {...base(size)} fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
export function InfoIcon({ size = 20, color = "currentColor" }: P) {
  return (
    <svg {...base(size)} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  );
}
export function ListIcon({ size = 16, color = "currentColor" }: P) {
  return (
    <svg {...base(size)} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round">
      <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
    </svg>
  );
}
export function WifiOffIcon({ size = 18, color = "currentColor" }: P) {
  return (
    <svg {...base(size)} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round">
      <path d="M2 8.5a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18" />
    </svg>
  );
}
