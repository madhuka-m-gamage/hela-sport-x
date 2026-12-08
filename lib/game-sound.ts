/*
 * Update 44: small game sounds made in the browser (no sound files to load).
 * Nothing plays until the player taps, and there is a mute switch that is
 * remembered on the device.
 */

const MUTE_KEY = "helasportx-sound-off-v1";
let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

export function isMuted() {
  try {
    return window.localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setMuted(off: boolean) {
  try {
    window.localStorage.setItem(MUTE_KEY, off ? "1" : "0");
  } catch {
    /* storage blocked */
  }
}

function audio(): AudioContext | null {
  if (typeof window === "undefined" || isMuted()) return null;
  try {
    if (!ctx) {
      const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function noiseBuffer(a: AudioContext) {
  if (noise) return noise;
  const len = a.sampleRate * 2;
  noise = a.createBuffer(1, len, a.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < len; i += 1) d[i] = Math.random() * 2 - 1;
  return noise;
}

function noiseBurst(a: AudioContext, opts: { dur: number; freq: number; q: number; gain: number; attack?: number; type?: BiquadFilterType }) {
  const src = a.createBufferSource();
  src.buffer = noiseBuffer(a);
  const f = a.createBiquadFilter();
  f.type = opts.type ?? "bandpass";
  f.frequency.value = opts.freq;
  f.Q.value = opts.q;
  const g = a.createGain();
  const now = a.currentTime;
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(opts.gain, now + (opts.attack ?? 0.01));
  g.gain.exponentialRampToValueAtTime(0.0001, now + opts.dur);
  src.connect(f).connect(g).connect(a.destination);
  src.start(now);
  src.stop(now + opts.dur + 0.05);
  return f;
}

function tone(a: AudioContext, freq: number, dur: number, gain: number, type: OscillatorType = "sine", delay = 0) {
  const o = a.createOscillator();
  const g = a.createGain();
  const now = a.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(freq, now);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(gain, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  o.connect(g).connect(a.destination);
  o.start(now);
  o.stop(now + dur + 0.05);
}

/** A footstep on the runway. */
export function soundStep() {
  const a = audio();
  if (!a) return;
  noiseBurst(a, { dur: 0.07, freq: 900, q: 1.2, gain: 0.12, type: "lowpass" });
}

/** The javelin leaving the hand. */
export function soundWhoosh() {
  const a = audio();
  if (!a) return;
  const f = noiseBurst(a, { dur: 0.6, freq: 600, q: 3, gain: 0.35, attack: 0.05 });
  f.frequency.exponentialRampToValueAtTime(2400, a.currentTime + 0.5);
}

/** The crowd. strength 0..1 (bigger throw = louder and longer). */
export function soundCrowd(strength: number) {
  const a = audio();
  if (!a) return;
  const s = Math.min(1, Math.max(0.15, strength));
  noiseBurst(a, { dur: 1 + 2.2 * s, freq: 1100, q: 0.6, gain: 0.08 + 0.25 * s, attack: 0.25 });
}

/** Foul or no-throw buzzer. */
export function soundFoul() {
  const a = audio();
  if (!a) return;
  tone(a, 140, 0.5, 0.25, "square");
  tone(a, 110, 0.5, 0.2, "square", 0.12);
}

/** Short happy chime (personal best, rank up). */
export function soundChime() {
  const a = audio();
  if (!a) return;
  [660, 880, 1320].forEach((f, i) => tone(a, f, 0.35, 0.18, "triangle", i * 0.09));
}

export function buzz(pattern: number | number[]) {
  try {
    if (!isMuted()) navigator.vibrate?.(pattern);
  } catch {
    /* not supported */
  }
}
