/**
 * Code made sound effects (spec 0041): small Web Audio recipes in the spirit of the pixel art, a few
 * oscillators and filtered noise with short envelopes. Each recipe plays into `out` at `t`, pitched by
 * `p` (about 1, varied a little each play), and returns how long it rings in seconds.
 */
export type SfxId =
  | 'swing'
  | 'shoot'
  | 'hit'
  | 'hitMagic'
  | 'crit'
  | 'block'
  | 'dodge'
  | 'miss'
  | 'cast'
  | 'heal'
  | 'shield'
  | 'stun'
  | 'death'
  | 'click'
  | 'coin'
  | 'deny'
  | 'splash';

export const SFX_IDS: readonly SfxId[] = [
  'swing',
  'shoot',
  'hit',
  'hitMagic',
  'crit',
  'block',
  'dodge',
  'miss',
  'cast',
  'heal',
  'shield',
  'stun',
  'death',
  'click',
  'coin',
  'deny',
  'splash',
];

type Recipe = (ctx: AudioContext, out: AudioNode, t: number, p: number) => number;

const noiseCache = new WeakMap<AudioContext, AudioBuffer>();

/** One second of white noise, made once per context. */
function noise(ctx: AudioContext): AudioBuffer {
  const cached = noiseCache.get(ctx);
  if (cached) return cached;
  const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  noiseCache.set(ctx, b);
  return b;
}

/** A gain that rises in `a` seconds to `peak`, then falls away over `d` seconds. */
function env(ctx: AudioContext, out: AudioNode, t: number, a: number, d: number, peak: number): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + Math.max(0.002, a));
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  g.connect(out);
  return g;
}

/** An oscillator sliding from `f0` to `f1` over `dur`, through an envelope. */
function tone(
  ctx: AudioContext,
  out: AudioNode,
  t: number,
  type: OscillatorType,
  f0: number,
  f1: number,
  dur: number,
  peak: number,
  attack = 0.005,
): void {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  o.connect(env(ctx, out, t, attack, dur, peak));
  o.start(t);
  o.stop(t + attack + dur + 0.05);
}

/** Filtered noise: `kind` filter swept from `f0` to `f1` over `dur`. */
function hiss(
  ctx: AudioContext,
  out: AudioNode,
  t: number,
  kind: BiquadFilterType,
  f0: number,
  f1: number,
  dur: number,
  peak: number,
  q = 1,
  attack = 0.004,
): void {
  const src = ctx.createBufferSource();
  src.buffer = noise(ctx);
  const f = ctx.createBiquadFilter();
  f.type = kind;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  src.connect(f);
  f.connect(env(ctx, out, t, attack, dur, peak));
  src.start(t, Math.random() * 0.5);
  src.stop(t + attack + dur + 0.05);
}

export const SYNTH: Readonly<Record<SfxId, Recipe>> = {
  // A blade cutting air.
  swing: (c, o, t, p) => {
    hiss(c, o, t, 'bandpass', 900 * p, 3200 * p, 0.13, 0.35, 1.2, 0.03);
    return 0.2;
  },
  // A bowstring: a plucked twang and the shaft leaving.
  shoot: (c, o, t, p) => {
    tone(c, o, t, 'triangle', 520 * p, 180 * p, 0.12, 0.3);
    hiss(c, o, t + 0.01, 'highpass', 3000, 5000, 0.1, 0.12);
    return 0.2;
  },
  // A body blow: a low thump and a short slap.
  hit: (c, o, t, p) => {
    tone(c, o, t, 'sine', 150 * p, 55 * p, 0.14, 0.55);
    hiss(c, o, t, 'lowpass', 2200 * p, 400, 0.07, 0.35);
    return 0.2;
  },
  // A spell landing: a crackle that falls.
  hitMagic: (c, o, t, p) => {
    tone(c, o, t, 'square', 900 * p, 260 * p, 0.14, 0.14);
    hiss(c, o, t, 'bandpass', 4000 * p, 1500 * p, 0.12, 0.25, 3);
    return 0.2;
  },
  // A critical hit: a heavy blow with a bright ring over it.
  crit: (c, o, t, p) => {
    tone(c, o, t, 'sine', 170 * p, 45 * p, 0.2, 0.7);
    hiss(c, o, t, 'lowpass', 3200 * p, 500, 0.1, 0.45);
    tone(c, o, t + 0.02, 'triangle', 1320 * p, 1250 * p, 0.3, 0.18);
    tone(c, o, t + 0.02, 'sine', 1980 * p, 1900 * p, 0.25, 0.1);
    return 0.4;
  },
  // Steel on steel.
  block: (c, o, t, p) => {
    tone(c, o, t, 'square', 1750 * p, 1650 * p, 0.09, 0.12);
    tone(c, o, t, 'square', 2430 * p, 2300 * p, 0.07, 0.08);
    hiss(c, o, t, 'highpass', 2500, 4000, 0.05, 0.2);
    return 0.15;
  },
  // A quick sidestep.
  dodge: (c, o, t, p) => {
    hiss(c, o, t, 'bandpass', 2400 * p, 700 * p, 0.18, 0.22, 1.5, 0.04);
    return 0.25;
  },
  // A swing that finds nothing.
  miss: (c, o, t, p) => {
    hiss(c, o, t, 'bandpass', 1800 * p, 900 * p, 0.12, 0.14, 2, 0.02);
    return 0.2;
  },
  // A spell gathering: a rising run with a shimmer.
  cast: (c, o, t, p) => {
    [0, 4, 7, 12].forEach((s, i) =>
      tone(c, o, t + i * 0.045, 'triangle', 440 * p * 2 ** (s / 12), 440 * p * 2 ** (s / 12), 0.12, 0.13),
    );
    hiss(c, o, t, 'bandpass', 2500 * p, 6000 * p, 0.3, 0.07, 4, 0.05);
    return 0.4;
  },
  // A heal: a soft chime up a major chord.
  heal: (c, o, t, p) => {
    [0, 4, 7].forEach((s, i) =>
      tone(c, o, t + i * 0.06, 'sine', 1047 * p * 2 ** (s / 12), 1047 * p * 2 ** (s / 12), 0.3, 0.12, 0.01),
    );
    return 0.5;
  },
  // A ward going up: a bright, wavering hum.
  shield: (c, o, t, p) => {
    tone(c, o, t, 'triangle', 620 * p, 880 * p, 0.25, 0.14, 0.03);
    tone(c, o, t, 'sine', 1240 * p, 1760 * p, 0.25, 0.07, 0.03);
    return 0.35;
  },
  // Seeing stars: three little twinkles, falling.
  stun: (c, o, t, p) => {
    [0, 1, 2].forEach((i) =>
      tone(c, o, t + i * 0.07, 'sine', (2093 * p) / 2 ** (i / 6), 1900 * p, 0.09, 0.12),
    );
    return 0.35;
  },
  // A fall: a sinking tone and a thud.
  death: (c, o, t, p) => {
    tone(c, o, t, 'square', 320 * p, 70 * p, 0.38, 0.12);
    tone(c, o, t + 0.25, 'sine', 120 * p, 40 * p, 0.2, 0.5);
    hiss(c, o, t + 0.25, 'lowpass', 900, 200, 0.15, 0.3);
    return 0.6;
  },
  // A button.
  click: (c, o, t, p) => {
    tone(c, o, t, 'square', 1400 * p, 1100 * p, 0.025, 0.06, 0.001);
    return 0.06;
  },
  // Gold spent: two bright notes.
  coin: (c, o, t, p) => {
    tone(c, o, t, 'square', 1319 * p, 1319 * p, 0.06, 0.08, 0.002);
    tone(c, o, t + 0.07, 'square', 1760 * p, 1760 * p, 0.16, 0.08, 0.002);
    return 0.3;
  },
  // Not allowed: a low buzz.
  deny: (c, o, t, p) => {
    tone(c, o, t, 'square', 196 * p, 150 * p, 0.16, 0.1);
    return 0.2;
  },
  // A unit dropped in the sell barrel (spec 0094): the plunge, water thrown up, then bubbles.
  splash: (c, o, t, p) => {
    tone(c, o, t, 'sine', 240 * p, 70 * p, 0.12, 0.5);
    hiss(c, o, t, 'lowpass', 3600 * p, 500, 0.32, 0.45, 0.7, 0.006);
    hiss(c, o, t + 0.03, 'bandpass', 2400 * p, 900, 0.28, 0.22, 2.5);
    tone(c, o, t + 0.1, 'sine', 620 * p, 1100 * p, 0.05, 0.12);
    tone(c, o, t + 0.17, 'sine', 780 * p, 1400 * p, 0.04, 0.09);
    tone(c, o, t + 0.25, 'sine', 950 * p, 1600 * p, 0.035, 0.06);
    return 0.5;
  },
};
