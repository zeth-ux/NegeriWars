// Tap feedback, all synthesized (no audio files): a "pop" per tap, a "moo" now and then,
// and a tiny vibration where supported (Android). Sound is on unless the player turned it off.

const SOUND_KEY = "nw.sound";
let ctx: AudioContext | null = null;
let lastPop = 0;

export function loadSoundOn(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== "0";
  } catch {
    return true;
  }
}
export function saveSoundOn(on: boolean) {
  try {
    localStorage.setItem(SOUND_KEY, on ? "1" : "0");
  } catch {
    // ignore
  }
}

export function audio(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Short bubbly pop. Pitch wanders a little so fast tapping doesn't drone. At most one per 40 ms. */
export function pop() {
  const now = performance.now();
  if (now - lastPop < 40) return;
  lastPop = now;
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  const base = 520 + Math.random() * 180;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(base, t);
  osc.frequency.exponentialRampToValueAtTime(base * 2.2, t + 0.025);
  osc.frequency.exponentialRampToValueAtTime(base * 0.6, t + 0.09);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.22, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + 0.11);
}

/** A soft cartoon "mooo": sawtooth with vibrato through a low-pass filter. */
export function moo() {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  const osc = a.createOscillator();
  const lfo = a.createOscillator();
  const lfoGain = a.createGain();
  const filter = a.createBiquadFilter();
  const gain = a.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(150, t);
  osc.frequency.linearRampToValueAtTime(185, t + 0.18);
  osc.frequency.linearRampToValueAtTime(120, t + 0.75);
  lfo.frequency.value = 6;
  lfoGain.gain.value = 5;
  lfo.connect(lfoGain).connect(osc.frequency);
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(500, t);
  filter.frequency.linearRampToValueAtTime(900, t + 0.2);
  filter.frequency.linearRampToValueAtTime(380, t + 0.75);
  filter.Q.value = 6;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.16, t + 0.06);
  gain.gain.setValueAtTime(0.16, t + 0.5);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
  osc.connect(filter).connect(gain).connect(a.destination);
  osc.start(t);
  lfo.start(t);
  osc.stop(t + 0.82);
  lfo.stop(t + 0.82);
}

export function buzz() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(8);
}

/** Little rising fanfare for badges and checkpoints. */
export function fanfare(big = false) {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + 0.02;
  const notes = big ? [587, 740, 880, 1175, 880, 1175] : [587, 740, 880, 1175];
  notes.forEach((f, i) => {
    const t = t0 + i * 0.09;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = "square";
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (i === notes.length - 1 ? 0.5 : 0.12));
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + 0.55);
  });
}
