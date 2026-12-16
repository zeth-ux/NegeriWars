// Painted meadow-sky background. Pure decoration: fixed behind everything, hidden from screen readers.
export default function Scene() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{
        background:
          "linear-gradient(180deg, #0B3F6B 0%, #1C6FA6 28%, #3FA3CC 52%, #8FD6E2 68%, #D3F1EA 78%, #D3F1EA 100%)",
      }}
    >
      {/* giant pale planet + ring */}
      <div
        className="absolute rounded-full"
        style={{
          left: -210,
          top: 30,
          width: 560,
          height: 560,
          background:
            "radial-gradient(circle at 62% 38%, rgba(236,248,250,.55) 0%, rgba(196,230,240,.32) 45%, rgba(160,210,230,.12) 70%, rgba(160,210,230,0) 72%)",
        }}
      />
      <div
        className="absolute rounded-full"
        style={{ left: -250, top: -10, width: 640, height: 640, border: "2px solid rgba(255,255,255,.28)", transform: "rotate(-18deg) scaleY(.32)" }}
      />
      {/* warm glow */}
      <div
        className="absolute rounded-full"
        style={{ right: -80, top: 250, width: 360, height: 360, background: "radial-gradient(circle, rgba(255,247,214,.55) 0%, rgba(255,247,214,0) 65%)" }}
      />

      <svg width="390" height="300" viewBox="0 0 390 300" className="absolute top-0 right-0">
        <circle className="anim-twinkle" cx="300" cy="40" r="1.6" fill="#fff" />
        <circle className="anim-twinkle" cx="352" cy="92" r="1.2" fill="#fff" style={{ animationDelay: "1s" }} />
        <circle className="anim-twinkle" cx="230" cy="70" r="1" fill="#fff" style={{ animationDelay: "2s" }} />
        <circle className="anim-twinkle" cx="372" cy="20" r="1.4" fill="#fff" style={{ animationDelay: ".5s" }} />
        <g className="anim-fly" fill="none" stroke="#0B3F6B" strokeWidth="1.6" strokeLinecap="round" opacity=".6">
          <path d="M240 150q5-5 10 0q5-5 10 0" />
          <path d="M262 138q4-4 8 0q4-4 8 0" />
          <path d="M226 164q3-3 6 0q3-3 6 0" />
        </g>
      </svg>

      {/* clouds */}
      <div className="anim-drift absolute" style={{ left: "3%", top: "50%", width: 220, height: 60, filter: "blur(6px)" }}>
        <div className="absolute rounded-full" style={{ left: 0, top: 22, width: 200, height: 38, background: "rgba(255,255,255,.85)" }} />
        <div className="absolute rounded-full" style={{ left: 40, top: 4, width: 90, height: 50, background: "rgba(255,255,255,.9)" }} />
        <div className="absolute rounded-full" style={{ left: 110, top: 12, width: 70, height: 40, background: "rgba(255,255,255,.8)" }} />
      </div>
      <div className="anim-drift absolute" style={{ right: "-6%", top: "56%", width: 200, height: 50, filter: "blur(7px)", animationDuration: "19s", animationDelay: "-6s" }}>
        <div className="absolute rounded-full" style={{ left: 0, top: 18, width: 180, height: 30, background: "rgba(255,255,255,.75)" }} />
        <div className="absolute rounded-full" style={{ left: 50, top: 0, width: 80, height: 42, background: "rgba(255,255,255,.8)" }} />
      </div>
      <div className="anim-drift absolute" style={{ left: "36%", top: "24%", width: 140, height: 34, filter: "blur(8px)", opacity: 0.55, animationDuration: "24s" }}>
        <div className="absolute rounded-full bg-white" style={{ left: 0, top: 10, width: 140, height: 22 }} />
      </div>

      {/* wau bulan kite */}
      <svg className="anim-kite absolute" width="120" height="190" viewBox="0 0 120 190" style={{ right: 22, top: 120 }}>
        <path d="M60 20 C 40 60, 52 120, 20 188" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="1.2" />
        <path d="M60 6 L84 34 L60 60 L36 34 Z" fill="#E8173F" stroke="#0E2233" strokeWidth="2" />
        <path d="M30 30 Q60 18 90 30 Q60 40 30 30 Z" fill="#FFD100" stroke="#0E2233" strokeWidth="2" />
        <path d="M38 62 Q60 92 82 62 Q60 76 38 62 Z" fill="#FFD100" stroke="#0E2233" strokeWidth="2" />
        <path d="M60 60 L60 70" stroke="#0E2233" strokeWidth="2" />
        <path d="M60 70 q-6 10 0 18 q6 8 0 16" fill="none" stroke="#E8173F" strokeWidth="2.5" strokeLinecap="round" />
      </svg>

      {/* mountain + meadow, pinned to the bottom */}
      <svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
        <path d="M0 610 L40 590 L78 600 L120 548 L140 560 L158 520 L172 536 L186 512 L204 545 L230 560 L270 580 L320 570 L390 596 L390 700 L0 700 Z" fill="#5C93A8" opacity=".75" />
        <path d="M150 528 L158 520 L172 536 L186 512 L196 528 L184 526 L172 542 L160 530 Z" fill="#EAF6F4" opacity=".7" />
        <path d="M0 650 C 70 615, 140 640, 200 628 C 270 612, 330 630, 390 618 L390 844 L0 844 Z" fill="#6FB24A" />
        <path d="M0 700 C 90 668, 170 700, 250 682 C 310 670, 350 684, 390 676 L390 844 L0 844 Z" fill="#4E9A36" />
        <path d="M0 760 C 100 738, 220 770, 390 742 L390 844 L0 844 Z" fill="#3A7F2A" />
        <g fill="#2F6F24">
          {GRASS_DARK.map(([d, delay]) => (
            <path key={d} className="anim-sway" d={d} style={{ animationDelay: delay }} />
          ))}
        </g>
        <g fill="#8BCB57">
          {GRASS_LIGHT.map(([d, delay]) => (
            <path key={d} className="anim-sway" d={d} style={{ animationDelay: delay }} />
          ))}
        </g>
      </svg>
    </div>
  );
}

const GRASS_DARK: [string, string][] = [
  ["M12 844 Q16 800 10 770 Q22 805 20 844 Z", "0s"],
  ["M48 844 Q50 806 60 780 Q56 812 58 844 Z", "-.8s"],
  ["M96 844 Q92 796 100 764 Q106 806 106 844 Z", "-1.6s"],
  ["M150 844 Q154 810 146 786 Q162 812 160 844 Z", "-.4s"],
  ["M214 844 Q212 800 222 772 Q222 810 224 844 Z", "-2s"],
  ["M268 844 Q272 806 264 778 Q282 808 278 844 Z", "-1.2s"],
  ["M318 844 Q316 798 326 768 Q328 808 328 844 Z", "-.6s"],
  ["M368 844 Q372 808 362 782 Q380 812 378 844 Z", "-1.8s"],
];
const GRASS_LIGHT: [string, string][] = [
  ["M30 844 Q34 816 28 798 Q40 820 38 844 Z", "-1s"],
  ["M122 844 Q126 814 120 794 Q134 818 130 844 Z", "-.3s"],
  ["M240 844 Q242 812 236 790 Q252 816 248 844 Z", "-1.4s"],
  ["M342 844 Q346 816 338 796 Q354 818 350 844 Z", "-2.2s"],
];
