"use client";

// "Lagu Kampung": an original tune written for Negeri Wars (not based on any existing song),
// played live by Web Audio synths, so there's no audio file and nothing to license.
// Feel: a light joget lilt in D major pentatonic. Seruling-style flute lead, gamelan-ish
// bells, kompang (dum / tak), a gong every 8 bars, soft bass.
// Browsers only allow sound after a tap, so it starts on the player's first touch.
import { audio, loadSoundOn } from "./feedback";

const MUSIC_KEY = "nw.music";
const BPM = 116;
const STEP = 60 / BPM / 2; // one eighth note
const LOOKAHEAD = 0.15;

// MIDI note numbers; 0 = rest, -1 = hold the previous note.
const A4 = 69, B4 = 71, D5 = 74, E5 = 76, F5 = 78, A5 = 81, B5 = 83;
const _ = -1;
// 16 bars of 2/4, 4 eighths per bar.
const MELODY: number[] = [
  // A: call
  A4, _, D5, E5,   F5, _, E5, D5,   B4, A4, B4, D5,   E5, _, _, _,
  F5, A5, F5, E5,  D5, E5, B4, A4,  B4, D5, E5, F5,   D5, _, _, _,
  // B: answer, climbs then comes home
  A5, _, B5, A5,   F5, _, E5, F5,   A5, F5, E5, D5,   B4, _, _, _,
  D5, E5, F5, A5,  B5, A5, F5, E5,  D5, B4, A4, B4,   D5, _, _, 0,
];
// Chord root per bar (MIDI, bass octave): D D G A D G A D | D D G G D G A D
const D2 = 38, G2 = 43, A2 = 45;
const ROOTS = [D2, D2, G2, A2, D2, G2, A2, D2, D2, D2, G2, G2, D2, G2, A2, D2];
// Kompang per eighth: 2 = dum (low), 1 = tak (slap), 0 = rest. Two bar pattern.
const KOMPANG = [2, 0, 1, 1, 2, 1, 0, 1];
const STEPS = MELODY.length;

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

type Engine = { a: AudioContext; master: GainNode; noise: AudioBuffer; timer: number; next: number; step: number };

let eng: Engine | null = null;
let level = 0; // wanted volume 0..1 (set by the screen that's showing)
let armed = false;
let silent = false; // muted or hidden: keep time, skip the notes (saves battery)

export function loadMusicOn(): boolean {
  try {
    return localStorage.getItem(MUSIC_KEY) !== "0";
  } catch {
    return true;
  }
}
export function saveMusicOn(on: boolean) {
  try {
    localStorage.setItem(MUSIC_KEY, on ? "1" : "0");
  } catch {}
  applyLevel();
}

function noiseBuffer(a: AudioContext): AudioBuffer {
  const b = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

function env(a: AudioContext, t: number, peak: number, attack: number, hold: number, release: number, dest: AudioNode) {
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.setValueAtTime(peak, t + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
  g.connect(dest);
  return g;
}

/** Seruling-ish flute: soft sine body + breathy start + delayed vibrato + a little scoop up. */
function flute(e: Engine, t: number, m: number, len: number) {
  const { a, master } = e;
  const f = hz(m);
  const out = env(a, t, 0.16, 0.05, Math.max(0.02, len - 0.12), 0.1, master);
  const lp = a.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 2600;
  lp.connect(out);
  const o1 = a.createOscillator();
  o1.type = "sine";
  o1.frequency.setValueAtTime(f * 0.97, t);
  o1.frequency.exponentialRampToValueAtTime(f, t + 0.06);
  const o2 = a.createOscillator();
  o2.type = "triangle";
  o2.frequency.value = f * 2;
  const g2 = a.createGain();
  g2.gain.value = 0.12;
  o1.connect(lp);
  o2.connect(g2).connect(lp);
  if (len > STEP * 1.5) {
    const lfo = a.createOscillator();
    const depth = a.createGain();
    lfo.frequency.value = 5.5;
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(f * 0.008, t + 0.25);
    lfo.connect(depth).connect(o1.frequency);
    lfo.start(t);
    lfo.stop(t + len + 0.1);
  }
  // breath
  const n = a.createBufferSource();
  n.buffer = e.noise;
  const bp = a.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = f * 2;
  bp.Q.value = 2;
  n.connect(bp).connect(env(a, t, 0.05, 0.01, 0.02, 0.08, master));
  n.start(t);
  n.stop(t + 0.12);
  o1.start(t);
  o2.start(t);
  o1.stop(t + len + 0.15);
  o2.stop(t + len + 0.15);
}

/** Bonang-like bell: inharmonic partials, quick decay. */
function bell(e: Engine, t: number, m: number, vol = 0.05) {
  const { a, master } = e;
  const f = hz(m);
  [
    [1, 1],
    [2.76, 0.3],
    [5.4, 0.1],
  ].forEach(([r, v]) => {
    const o = a.createOscillator();
    o.type = "sine";
    o.frequency.value = f * r;
    o.connect(env(a, t, vol * v, 0.004, 0, 0.7 / r, master));
    o.start(t);
    o.stop(t + 0.8);
  });
}

function kompang(e: Engine, t: number, kind: number) {
  const { a, master } = e;
  if (kind === 2) {
    const o = a.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(70, t + 0.12);
    o.connect(env(a, t, 0.22, 0.004, 0, 0.18, master));
    o.start(t);
    o.stop(t + 0.22);
  }
  const n = a.createBufferSource();
  n.buffer = e.noise;
  const f = a.createBiquadFilter();
  f.type = kind === 2 ? "lowpass" : "bandpass";
  f.frequency.value = kind === 2 ? 500 : 2300;
  f.Q.value = 1.2;
  n.connect(f).connect(env(a, t, kind === 2 ? 0.08 : 0.07, 0.002, 0, kind === 2 ? 0.1 : 0.06, master));
  n.start(t);
  n.stop(t + 0.15);
}

function gong(e: Engine, t: number) {
  const { a, master } = e;
  [
    [65, 0.16],
    [65 * 2.01, 0.05],
    [65 * 2.98, 0.02],
  ].forEach(([f, v]) => {
    const o = a.createOscillator();
    o.type = "sine";
    o.frequency.value = f;
    o.connect(env(a, t, v, 0.02, 0, 3, master));
    o.start(t);
    o.stop(t + 3.1);
  });
}

function bass(e: Engine, t: number, m: number) {
  const { a, master } = e;
  const o = a.createOscillator();
  o.type = "triangle";
  o.frequency.value = hz(m);
  o.connect(env(a, t, 0.13, 0.01, 0.05, 0.3, master));
  o.start(t);
  o.stop(t + 0.4);
}

function playStep(e: Engine, s: number, t: number) {
  const bar = Math.floor(s / 4);
  const beat = s % 4; // eighth within the bar
  const root = ROOTS[bar];
  // melody: note length = this step plus any holds after it
  const m = MELODY[s];
  if (m > 0) {
    let len = STEP;
    for (let k = s + 1; k < STEPS && MELODY[k] === _; k++) len += STEP;
    flute(e, t, m, len * 0.95);
  }
  // bass on the beat: root, then the fifth
  if (beat === 0) bass(e, t, root);
  if (beat === 2) bass(e, t, root + 7);
  // bells on the off-beats, chord tones two octaves up
  if (beat === 1 || beat === 3) bell(e, t, root + 24 + (beat === 3 ? 7 : 4));
  kompang(e, t, KOMPANG[s % KOMPANG.length]);
  if (s % 32 === 0) gong(e, t);
}

function tick() {
  const e = eng;
  if (!e) return;
  while (e.next < e.a.currentTime + LOOKAHEAD) {
    if (!silent) playStep(e, e.step, e.next);
    e.step = (e.step + 1) % STEPS;
    e.next += STEP;
  }
}

function wanted(): number {
  return loadMusicOn() && loadSoundOn() && document.visibilityState === "visible" ? level : 0;
}

function applyLevel() {
  if (!eng) return;
  const t = eng.a.currentTime;
  const v = wanted();
  silent = v === 0;
  eng.master.gain.cancelScheduledValues(t);
  eng.master.gain.setTargetAtTime(v, t, 0.4);
}

function start() {
  if (eng || wanted() === 0) return;
  const a = audio();
  if (!a) return;
  const master = a.createGain();
  master.gain.value = 0;
  master.connect(a.destination);
  eng = { a, master, noise: noiseBuffer(a), timer: 0, next: a.currentTime + 0.1, step: 0 };
  eng.timer = window.setInterval(tick, 30);
  applyLevel();
}

/**
 * Set how loud the music should be on this screen (0 = off). Starts on the first touch,
 * since browsers block sound before one.
 */
export function setMusicLevel(v: number) {
  level = v;
  if (eng) return applyLevel();
  if (armed || typeof window === "undefined") return;
  armed = true;
  const go = () => {
    window.removeEventListener("pointerdown", go);
    window.removeEventListener("keydown", go);
    armed = false;
    start();
  };
  window.addEventListener("pointerdown", go);
  window.addEventListener("keydown", go);
}

/** Re-read the mute prefs (call after the sound/music toggles change). */
export function refreshMusic() {
  if (eng) applyLevel();
  else start();
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => applyLevel());
}
