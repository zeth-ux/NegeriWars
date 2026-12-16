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
