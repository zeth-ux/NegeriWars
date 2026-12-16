// Tap feedback: a short "tok" (off by default) and a tiny vibration where supported (Android).

const SOUND_KEY = "nw.sound";
let ctx: AudioContext | null = null;
let lastTok = 0;

export function loadSoundOn(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) === "1";
  } catch {
    return false;
  }
}
export function saveSoundOn(on: boolean) {
  try {
    localStorage.setItem(SOUND_KEY, on ? "1" : "0");
  } catch {
    // ignore
  }
}

/** At most one tok per 50 ms. */
export function tok() {
  const now = performance.now();
  if (now - lastTok < 50) return;
  lastTok = now;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(720, t);
    osc.frequency.exponentialRampToValueAtTime(240, t + 0.06);
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.09);
  } catch {
    // no audio: fine
  }
}

export function buzz() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(8);
}
