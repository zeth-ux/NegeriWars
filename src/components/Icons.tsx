// Pixel icons: tiny grids rendered as crisp SVG rects. Decorative; buttons carry their own labels.
type Props = { size?: number; color?: string; className?: string };

function make(rows: string[]) {
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const rects: [number, number, number][] = [];
  rows.forEach((r, y) => {
    let x = 0;
    while (x < r.length) {
      if (r[x] !== "o") {
        x++;
        continue;
      }
      let run = 1;
      while (r[x + run] === "o") run++;
      rects.push([x, y, run]);
      x += run;
    }
  });
  return function Icon({ size = 18, color = "currentColor", className }: Props) {
    return (
      <svg width={size} height={(size * h) / w} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" aria-hidden="true" className={className}>
        {rects.map(([x, y, n]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={n} height={1} fill={color} />
        ))}
      </svg>
    );
  };
}

export const SoundOnIcon = make(["...o.....", "..oo..o..", "oooo...o.", "oooo.o.o.", "oooo.o.o.", "oooo...o.", "..oo..o..", "...o....."]);
export const SoundOffIcon = make(["...o.....", "..oo.....", "oooo.o.o.", "oooo..o..", "oooo.o.o.", "..oo.....", "...o.....", "........."]);
export const InfoIcon = make([".ooooo.", "oo.o.oo", "ooooooo", "oo..ooo", "ooo.ooo", "ooo.ooo", "oo...oo", ".ooooo."]);
export const ShareIcon = make(["...o...", "..ooo..", ".o.o.o.", "...o...", "o..o..o", "o.....o", "ooooooo"]);
export const ListIcon = make(["oo.oooo", ".......", "oo.oooo", ".......", "oo.oooo", ".......", "oo.oooo"]);
export const SwapIcon = make(["....o..", "oooooo.", "....o..", ".o.....", "oooooo.", ".o....."]);
export const ClockIcon = make([".ooooo.", "o..o..o", "o..o..o", "o..ooo.", "o.....o", ".ooooo."]);
export const CrownIcon = make(["o..o..o", "oo.o.oo", "ooooooo", "ooooooo", ".ooooo."]);
export const FlameIcon = make(["...o...", "..oo...", "..ooo.o", ".oooooo", "ooo.ooo", "oo...oo", ".ooooo."]);
export const ArrowIcon = make(["...o...", "...oo..", "oooooo.", "ooooooo", "oooooo.", "...oo..", "...o..."]);
export const WifiOffIcon = make(["o.......", ".ooooo..", "o.o...o.", "..ooo...", ".o..o...", "...oo.o.", "......o.", "...o...o"]);
export const TrophyIcon = make(["ooooooo", "o.ooo.o", "o.ooo.o", ".ooooo.", "..ooo..", "...o...", "..ooo..", ".ooooo."]);
export const LockIcon = make(["..ooo..", ".o...o.", ".o...o.", "ooooooo", "ooo.ooo", "ooo.ooo", "ooooooo"]);
export const RopeIcon = make(["..ooo..", ".o...o.", "o.ooo.o", "o.o.o.o", "o.ooo.o", ".o...o.", "..ooo.."]);
export const MapIcon = make(["o.....", "oooo..", "ooooo.", "oooo..", "o.....", "o.....", "o....."]);

// Badge pictures (8x8), drawn in the badge's tier colour.
export const BADGE_ICONS = {
  star: make(["...oo...", "...oo...", "oooooooo", ".oooooo.", "..oooo..", ".oo..oo.", ".o....o.", "........"]),
  flame: make(["...o....", "...oo...", "..ooo.o.", ".oooooo.", "ooo.oooo", "oo...ooo", "oo...oo.", ".ooooo.."]),
  bolt: make(["....ooo.", "...ooo..", "..ooo...", ".oooooo.", "...ooo..", "..ooo...", ".oo.....", "o......."]),
  kerbau: make(["o......o", "oo....oo", ".oooooo.", ".o.oo.o.", ".oooooo.", "..oooo..", "..o..o..", "...oo..."]),
  crown: make(["o..oo..o", "oo.oo.oo", "oooooooo", "oooooooo", "o.o..o.o", "oooooooo", "........", "........"]),
  map: make(["oo..oo..", "oooooooo", "o.oo.oo.", "oo.oo.oo", "o.oo.oo.", "oooooooo", "..oo..oo", "........"]),
  calendar: make([".o..o...", "oooooooo", "o......o", "o.o.o.oo", "o......o", "o.o.oo.o", "oooooooo", "........"]),
  share: make(["...o....", "..ooo...", ".o.o.o..", "...o....", "o..o..o.", "o.....o.", "ooooooo.", "........"]),
  moon: make(["..oooo..", ".ooo....", "ooo.....", "ooo.....", "ooo.....", ".ooo...o", "..ooooo.", "........"]),
  clock: make(["..oooo..", ".o.o..o.", "o..o...o", "o..ooo.o", "o......o", ".o....o.", "..oooo..", "........"]),
  check: make(["oooooooo", "o......o", "o.....oo", "o....o.o", "oo..o..o", "o.oo...o", "o..o...o", "oooooooo"]),
} as const;
