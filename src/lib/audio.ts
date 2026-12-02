// Tiny procedural Web Audio toolkit — no audio files, nothing to download.
// Every function is a no-op unless the visitor has sound switched on, and the
// AudioContext is only created after a real user gesture (so browsers never block it).

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

interface ToneOptions {
  freq: number;
  endFreq?: number;
  type?: OscillatorType;
  start?: number;
  attack?: number;
  decay?: number;
  gain?: number;
}

function tone(ctx: AudioContext, o: ToneOptions): void {
  const t0 = ctx.currentTime + (o.start ?? 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(o.freq, t0);
  if (o.endFreq) {
    osc.frequency.exponentialRampToValueAtTime(o.endFreq, t0 + (o.decay ?? 0.2));
  }
  const peak = o.gain ?? 0.12;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + (o.attack ?? 0.008));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + (o.decay ?? 0.2));
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + (o.decay ?? 0.2) + 0.03);
}

/** Soft wooden tap (drag start, UI taps). */
export function playWoodTapSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, { freq: 340, endFreq: 150, type: "triangle", decay: 0.09, gain: 0.14 });
}

/** Hollow wooden knock with adjustable pitch (letter blocks). */
export function playKnock(enabled: boolean, pitch = 1): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, {
    freq: 260 * pitch,
    endFreq: 120 * pitch,
    type: "triangle",
    decay: 0.14,
    gain: 0.18,
  });
  tone(ctx, {
    freq: 640 * pitch,
    endFreq: 300 * pitch,
    type: "sine",
    decay: 0.06,
    gain: 0.06,
  });
}

/** Three-note "into the box" arpeggio. */
export function playToyBoxDropSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  [523.25, 659.25, 783.99].forEach((freq, i) =>
    tone(ctx, {
      freq,
      endFreq: freq * 1.03,
      start: i * 0.055,
      attack: 0.015,
      decay: 0.22,
      gain: 0.12,
    })
  );
}

const XYLOPHONE_FREQS = [523.25, 587.33, 659.25, 783.99, 880.0];

export function playXylophoneNote(index: number, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const freq = XYLOPHONE_FREQS[index % XYLOPHONE_FREQS.length];
  tone(ctx, { freq, attack: 0.01, decay: 0.45, gain: 0.18 });
  tone(ctx, { freq: freq * 2, attack: 0.005, decay: 0.18, gain: 0.04 });
}

export function playSwitchClick(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, { freq: 620, endFreq: 920, type: "square", decay: 0.07, gain: 0.07 });
}

/** Countdown tick; `final` is a higher chirp for the last beat. */
export function playTick(enabled: boolean, final = false): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, {
    freq: final ? 880 : 520,
    type: "square",
    attack: 0.004,
    decay: final ? 0.28 : 0.09,
    gain: final ? 0.08 : 0.06,
  });
}

function getNoise(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const length = Math.floor(ctx.sampleRate * 1.6);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  noiseBuffer = buffer;
  return buffer;
}

/** Rocket launch rumble + rising whoosh. */
export function playLaunch(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const t0 = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = getNoise(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(180, t0);
  filter.frequency.exponentialRampToValueAtTime(2400, t0 + 1.4);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(0.22, t0 + 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.5);
  src.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  src.start(t0);
  src.stop(t0 + 1.55);
  tone(ctx, { freq: 90, endFreq: 420, type: "sawtooth", decay: 1.3, gain: 0.05 });
}

/** Little success flourish. */
export function playSuccess(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) =>
    tone(ctx, { freq, start: i * 0.07, attack: 0.01, decay: 0.3, gain: 0.11 })
  );
}

export function playPop(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, { freq: 420, endFreq: 760, decay: 0.08, gain: 0.1 });
}

export function playDiceRoll(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  for (let i = 0; i < 5; i++) {
    tone(ctx, {
      freq: 200 + Math.random() * 160,
      endFreq: 120,
      type: "triangle",
      start: i * 0.07,
      decay: 0.08,
      gain: 0.1,
    });
  }
}
