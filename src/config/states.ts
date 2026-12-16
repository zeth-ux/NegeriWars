// The 16 teams. Every list of states in the app reads from here (CLAUDE.md rule 12).
// Colours and text colours come from docs/DESIGN.md. Populations are the 2020 census
// (DOSM), rounded; only used by the later per-capita board.

export const STATE_CODES = [
  "JHR",
  "KDH",
  "KTN",
  "MLK",
  "NSN",
  "PHG",
  "PRK",
  "PLS",
  "PNG",
  "SBH",
  "SWK",
  "SGR",
  "TRG",
  "KUL",
  "LBN",
  "PJY",
] as const;

export type StateCode = (typeof STATE_CODES)[number];

export type StateInfo = {
  code: StateCode;
  name: string;
  short: string;
  colour: string;
  text: string;
  population: number;
};

const INK = "#111827";
const WHITE = "#FFFFFF";

export const STATES: Record<StateCode, StateInfo> = {
  JHR: { code: "JHR", name: "Johor", short: "Johor", colour: "#1E3A8A", text: WHITE, population: 4_010_000 },
  KDH: { code: "KDH", name: "Kedah", short: "Kedah", colour: "#84CC16", text: INK, population: 2_131_000 },
  KTN: { code: "KTN", name: "Kelantan", short: "Kelantan", colour: "#E11D48", text: WHITE, population: 1_793_000 },
  MLK: { code: "MLK", name: "Melaka", short: "Melaka", colour: "#B45309", text: WHITE, population: 998_000 },
  NSN: { code: "NSN", name: "Negeri Sembilan", short: "N. Sembilan", colour: "#FACC15", text: INK, population: 1_200_000 },
  PHG: { code: "PHG", name: "Pahang", short: "Pahang", colour: "#15803D", text: WHITE, population: 1_591_000 },
  PRK: { code: "PRK", name: "Perak", short: "Perak", colour: "#94A3B8", text: INK, population: 2_496_000 },
  PLS: { code: "PLS", name: "Perlis", short: "Perlis", colour: "#F59E0B", text: INK, population: 285_000 },
  PNG: { code: "PNG", name: "Pulau Pinang", short: "Penang", colour: "#38BDF8", text: INK, population: 1_740_000 },
  SBH: { code: "SBH", name: "Sabah", short: "Sabah", colour: "#0D9488", text: WHITE, population: 3_419_000 },
  SWK: { code: "SWK", name: "Sarawak", short: "Sarawak", colour: "#EA580C", text: WHITE, population: 2_454_000 },
  SGR: { code: "SGR", name: "Selangor", short: "Selangor", colour: "#7F1D1D", text: WHITE, population: 6_994_000 },
  TRG: { code: "TRG", name: "Terengganu", short: "Terengganu", colour: "#0F172A", text: WHITE, population: 1_149_000 },
  KUL: { code: "KUL", name: "WP Kuala Lumpur", short: "KL", colour: "#8B5CF6", text: WHITE, population: 1_982_000 },
  LBN: { code: "LBN", name: "WP Labuan", short: "Labuan", colour: "#2563EB", text: WHITE, population: 95_000 },
  PJY: { code: "PJY", name: "WP Putrajaya", short: "Putrajaya", colour: "#EC4899", text: WHITE, population: 109_000 },
};

export const STATE_LIST: StateInfo[] = STATE_CODES.map((c) => STATES[c]);

export function isStateCode(v: unknown): v is StateCode {
  return typeof v === "string" && (STATE_CODES as readonly string[]).includes(v);
}

/**
 * Clockwise order around the tug-of-war ring, starting at the top: roughly the map,
 * north-west down the peninsula, then Borneo, so neighbours pull next to each other.
 */
export const RING_ORDER: StateCode[] = [
  "PLS", "KDH", "PNG", "PRK", "SGR", "KUL", "PJY", "NSN", "MLK", "JHR", "PHG", "TRG", "KTN", "SWK", "SBH", "LBN",
];
