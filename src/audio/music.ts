/**
 * Code made music (spec 0041, richer in spec 0042): a small medieval band in stereo with a hall reverb.
 * A plucked lute arpeggiating the chords, a bowed string pad spread wide, a breathy flute for the tune,
 * a low drone, a soft bass, frame drums and a shaker; the boss adds a brass lead and war drums. Tracks
 * loop (map, battle, boss); stings play once (victory, defeat). A file listed as `music_<id>` in
 * `public/audio/sounds.json` plays instead of the code made track.
 */
import { audio } from './engine';

export type TrackId = 'map' | 'battle' | 'boss';
export type StingId = 'victory' | 'defeat';

/**
 * Voices are eighth notes, bars split by `|`. Melodic voices: a note (`A4`, `C#5`, `Bb2`), `-` holds
 * the note before, `.` rests. `chords`: one chord per bar (`Dm`, `Bb`, `C`, `A`, `E5` = a bare fifth),
 * played by the pad, the lute arpeggio and the bass root. Drums: `K` war drum, `k` frame drum low,
 * `t` frame drum high, `s` shaker, `c` cymbal swell, `.` nothing.
 */
interface Score {
  readonly bpm: number;
  readonly loop: boolean;
  readonly chords: string;
  /** Lute: the arpeggio shape over each bar's chord, chord tone indexes per eighth (0 root, 1 third...). */
  readonly lute?: string;
  readonly flute?: string;
  readonly brass?: string;
  readonly drums?: string;
  /** Bass: `r` plays the chord root, `f` its fifth, `-` holds, `.` rests (one bar, repeated). */
  readonly bass?: string;
  /** A low drone on the key's root, held under everything. */
  readonly drone?: string;
  /** How loud the pad sits (0..1). */
  readonly pad?: number;
  /**
   * Fights (spec 0043): short driving strings in sixteenths, chord tone indexes per sixteenth (16 a
   * bar, `.` rests), panned wide; instead of a slow pad.
   */
  readonly ostinato?: string;
  /** The brass doubled an octave down: a heroic, heavier line. */
  readonly brassLow?: boolean;
  /** A big orchestral chord hit on the first beat of these bars (0 based). */
  readonly hits?: readonly number[];
  /** How much hall comes back (default 0.5); fights sit drier and punchier. */
  readonly wet?: number;
}

const SCORES: Readonly<Record<TrackId | StingId, Score>> = {
  // The march between fights: D dorian, a lute and flute by the fire.
  map: {
    bpm: 84,
    loop: true,
    chords: 'Dm | C | Bb | C | Dm | F | G | A',
    lute: '0 1 2 3 2 1 2 1',
    bass: 'r - - - f - - -',
    drone: 'D2',
    pad: 0.5,
    flute:
      'D5 - - E5 F5 - A5 - | G5 - - F5 E5 - C5 - | D5 - - - F5 - E5 D5 | E5 - - - - - . . |' +
      'F5 - - G5 A5 - D6 - | C6 - - A5 F5 - A5 - | B5 - - A5 G5 - E5 - | A5 - - - - - . .',
    drums: 'k . . s t . s . | k . . s t . s s',
  },
  // A fight (spec 0043): A minor, fast and driving. No pad or drone (nothing slow under it): pulsing
  // strings, heroic brass doubled low, war drums, chord hits and crashes.
  battle: {
    bpm: 144,
    loop: true,
    chords: 'Am | F | C | G | Am | F | G | E',
    ostinato: '0 0 0 0 0 0 0 0 0 0 0 0 1 1 2 2',
    bass: 'r . r r f . r r',
    brassLow: true,
    hits: [0, 4],
    wet: 0.25,
    brass:
      'A4 - - - E5 - - - | F5 - E5 - C5 - - - | G4 - C5 - E5 - G5 - | D5 - - - - - B4 - |' +
      'A4 - C5 - E5 - A5 - | F5 - - - E5 - C5 - | D5 - - - G5 - F5 - | E5 - - - G#4 - B4 -',
    drums:
      'KC . t K K . t t | K . t K K t t . | K . t K K . t t | K K t K KC t t t |' +
      'KC . t K K . t t | K . t K K t t . | K . t K K . t t | K K K K KC . C .',
  },
  // The boss (spec 0043): E phrygian, faster still, the strings never let up, brass in the low register.
  boss: {
    bpm: 150,
    loop: true,
    chords: 'E5 | F | E5 | G | E5 | F | Dm | E5',
    ostinato: '0 0 0 1 0 0 0 1 0 0 2 0 0 1 0 0',
    bass: 'r r r r r r f r',
    brassLow: true,
    hits: [0, 2, 4, 6],
    wet: 0.3,
    brass:
      'E4 - - - F4 - E4 - | D4 - - - E4 - - - | G4 - - - F4 - E4 - | F4 - - - - - . . |' +
      'B4 - - - C5 - B4 - | A4 - - - G4 - F4 - | G4 - A4 - B4 - D5 - | E5 - - - - - - -',
    drums:
      'KC . K t K . K t | K t K t K K C . | K . K t K . K t | K K K K KC t C C |' +
      'KC . K t K . K t | K t K t K K C . | K . K t K . K t | K K K K KC K KC C',
  },
  victory: {
    bpm: 112,
    loop: false,
    chords: 'D | G | A | D',
    lute: '0 1 2 3 2 3 2 1',
    bass: 'r - - - f - - -',
    pad: 0.6,
    brass: 'D4 - F#4 - A4 - D5 - | B4 - - - D5 - G5 - | A4 - - - C#5 - E5 - | F#5 - - - - - - -',
    flute: '. . . . . . . . | . . . . . . . . | . . . . . . . . | D6 - - - - - - -',
    drums: 'K . t . K . t . | K . t . K t t t | K . t . K . c . | K . . . c . . .',
  },
  defeat: {
    bpm: 66,
    loop: false,
    chords: 'Dm | Bb | Gm | A',
    pad: 0.7,
    flute: 'A5 - - G5 F5 - - - | F5 - - E5 D5 - - - | D5 - - C5 Bb4 - - - | A4 - - - - - - -',
    bass: 'r - - - - - - -',
    drums: 'k . . . . . . . | . . . . . . . . | k . . . . . . . | k . . . c . . .',
  },
};

const NOTE: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function midiOf(tok: string): number | null {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(tok);
  if (!m) return null;
  const [, n, acc, oct] = m;
  return 12 * (Number(oct) + 1) + (NOTE[n ?? 'C'] ?? 0) + (acc === '#' ? 1 : acc === 'b' ? -1 : 0);
}

/** A chord symbol to its notes (from the root in octave 3). `X5` is a bare fifth. */
function chordOf(sym: string): number[] {
  const m = /^([A-G])(#|b)?(m|5)?$/.exec(sym.trim());
  if (!m) return [50, 53, 57];
  const [, n, acc, kind] = m;
  const root = 48 + (NOTE[n ?? 'C'] ?? 0) + (acc === '#' ? 1 : acc === 'b' ? -1 : 0);
  if (kind === '5') return [root, root + 7, root + 12];
  return [root, root + (kind === 'm' ? 3 : 4), root + 7];
}

const hz = (m: number): number => 440 * 2 ** ((m - 69) / 12);

interface Note {
  readonly step: number;
  readonly len: number;
  readonly midi: number;
}

function parseVoice(src: string | undefined): { notes: Note[]; steps: number } {
  if (!src) return { notes: [], steps: 0 };
  const toks = src.replace(/\|/g, ' ').trim().split(/\s+/);
  const notes: { step: number; len: number; midi: number }[] = [];
  toks.forEach((t, i) => {
    if (t === '-') {
      const last = notes[notes.length - 1];
      if (last && last.step + last.len === i) last.len += 1;
      return;
    }
    const m = midiOf(t);
    if (m !== null) notes.push({ step: i, len: 1, midi: m });
  });
  return { notes, steps: toks.length };
}

function tokens(src: string | undefined): string[] {
  return src ? src.replace(/\|/g, ' ').trim().split(/\s+/) : [];
}

// ---------------------------------------------------------------------------------- the band

let noiseBuf: AudioBuffer | null = null;
function noise(ctx: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

/** A stone hall: two seconds of decaying stereo noise as the reverb's impulse. */
function hallImpulse(ctx: AudioContext): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * 2.4);
  const b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6;
  }
  return b;
}

/** Per track: where each instrument sits (dry), and the shared hall it sends into. */
interface Mix {
  readonly ctx: AudioContext;
  readonly dry: AudioNode;
  readonly wet: AudioNode;
}

/** A sound source to the mix: panned, with this much sent to the hall. */
function out(mx: Mix, src: AudioNode, pan: number, send: number): void {
  const p = mx.ctx.createStereoPanner();
  p.pan.value = pan;
  src.connect(p);
  p.connect(mx.dry);
  if (send > 0) {
    const g = mx.ctx.createGain();
    g.gain.value = send;
    p.connect(g);
    g.connect(mx.wet);
  }
}

/** An envelope gain: attack, hold to `dur`, release. */
function envGain(ctx: AudioContext, t: number, a: number, dur: number, r: number, peak: number): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.setValueAtTime(peak, t + Math.max(a, dur));
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a, dur) + r);
  return g;
}

/** Lute: a bright pluck (saw and triangle) whose filter closes fast, a little body resonance. */
function lute(mx: Mix, t: number, f: number, pan: number, peak: number): void {
  const { ctx } = mx;
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.Q.value = 3;
  filt.frequency.setValueAtTime(f * 9, t);
  filt.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.35);
  const g = envGain(ctx, t, 0.004, 0.02, 0.9, peak);
  for (const [type, detune, lvl] of [
    ['sawtooth', -4, 0.6],
    ['triangle', 3, 1],
  ] as const) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = detune;
    const og = ctx.createGain();
    og.gain.value = lvl;
    o.connect(og);
    og.connect(filt);
    o.start(t);
    o.stop(t + 1.1);
  }
  filt.connect(g);
  out(mx, g, pan, 0.3);
}

/** Strings: three detuned saws per note through a soft filter, slow bow, left and right apart. */
function pad(mx: Mix, t: number, dur: number, f: number, peak: number): void {
  const { ctx } = mx;
  for (const [pan, detune] of [
    [-0.95, -9],
    [0.95, 9],
    [0, 0],
  ] as const) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    o.detune.value = detune;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 1100;
    filt.Q.value = 0.5;
    const g = envGain(ctx, t, Math.min(0.5, dur * 0.4), dur * 0.85, 0.6, peak / 3);
    o.connect(filt);
    filt.connect(g);
    out(mx, g, pan, 0.45);
    o.start(t);
    o.stop(t + dur + 0.7);
  }
}

/** Flute: a sine with a touch of triangle, a slow vibrato that grows, and a little breath. */
function flute(mx: Mix, t: number, dur: number, f: number, peak: number): void {
  const { ctx } = mx;
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.value = f;
  const o2 = ctx.createOscillator();
  o2.type = 'triangle';
  o2.frequency.value = f;
  const vib = ctx.createOscillator();
  vib.frequency.value = 5.2;
  const vibAmt = ctx.createGain();
  vibAmt.gain.setValueAtTime(0, t);
  vibAmt.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(0.4, dur));
  vib.connect(vibAmt);
  vibAmt.connect(o.frequency);
  vibAmt.connect(o2.frequency);
  const mix = ctx.createGain();
  const tri = ctx.createGain();
  tri.gain.value = 0.25;
  o.connect(mix);
  o2.connect(tri);
  tri.connect(mix);
  const g = envGain(ctx, t, 0.06, dur * 0.92, 0.18, peak);
  mix.connect(g);
  // Breath: a little filtered noise at the start of each note.
  const n = ctx.createBufferSource();
  n.buffer = noise(ctx);
  const nf = ctx.createBiquadFilter();
  nf.type = 'bandpass';
  nf.frequency.value = f * 2;
  nf.Q.value = 2;
  const ng = envGain(ctx, t, 0.02, 0.05, 0.12, peak * 0.25);
  n.connect(nf);
  nf.connect(ng);
  out(mx, g, 0.55, 0.35);
  out(mx, ng, 0.55, 0.35);
  for (const s of [o, o2, vib]) {
    s.start(t);
    s.stop(t + dur + 0.3);
  }
  n.start(t, Math.random() * 0.5);
  n.stop(t + 0.25);
}

/** Brass: filtered saws whose filter opens with the attack, like a horn swelling. */
function brass(mx: Mix, t: number, dur: number, f: number, peak: number): void {
  const { ctx } = mx;
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.Q.value = 1.5;
  filt.frequency.setValueAtTime(f * 1.2, t);
  filt.frequency.linearRampToValueAtTime(f * 5, t + 0.12);
  filt.frequency.setValueAtTime(f * 4, t + dur * 0.8);
  const g = envGain(ctx, t, 0.05, dur * 0.9, 0.2, peak);
  for (const d of [-6, 6]) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    o.detune.value = d;
    o.connect(filt);
    o.start(t);
    o.stop(t + dur + 0.3);
  }
  filt.connect(g);
  out(mx, g, 0.45, 0.4);
}

/** Fight strings (spec 0043): a short bowed stab, two bright saws and a square an octave down. */
function spiccato(mx: Mix, t: number, f: number, pan: number, peak: number): void {
  const { ctx } = mx;
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = 2600;
  filt.Q.value = 1.2;
  const g = envGain(ctx, t, 0.006, 0.05, 0.11, peak);
  for (const [type, mult, detune] of [
    ['sawtooth', 1, -7],
    ['sawtooth', 1, 7],
    ['square', 0.5, 0],
  ] as const) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f * mult;
    o.detune.value = detune;
    o.connect(filt);
    o.start(t);
    o.stop(t + 0.25);
  }
  filt.connect(g);
  out(mx, g, pan, 0.25);
}

/** A big chord hit: brass and strings together on every chord note, spread across. */
function chordHit(mx: Mix, t: number, chord: readonly number[], peak: number): void {
  const { ctx } = mx;
  chord.forEach((n, i) => {
    for (const oct of [0, 12]) {
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(hz(n + oct) * 6, t);
      filt.frequency.exponentialRampToValueAtTime(hz(n + oct) * 1.5, t + 0.7);
      const g = envGain(ctx, t, 0.008, 0.08, 0.9, peak / 3);
      for (const d of [-8, 8]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = hz(n + oct);
        o.detune.value = d;
        o.connect(filt);
        o.start(t);
        o.stop(t + 1.1);
      }
      filt.connect(g);
      out(mx, g, (i - 1) * 0.6, 0.45);
    }
  });
}

/** Bass: a round triangle with a sine an octave down. */
function bass(mx: Mix, t: number, dur: number, f: number, peak: number): void {
  const { ctx } = mx;
  const g = envGain(ctx, t, 0.01, dur * 0.85, 0.12, peak);
  for (const [type, mult] of [
    ['triangle', 1],
    ['sine', 0.5],
  ] as const) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f * mult;
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.2);
  }
  out(mx, g, 0, 0.1);
}

/** A held drone: two saws a fifth apart, deep in a closed filter, breathing slowly. */
function drone(mx: Mix, t: number, dur: number, f: number, peak: number): void {
  const { ctx } = mx;
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = 380;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.15;
  const lfoAmt = ctx.createGain();
  lfoAmt.gain.value = 140;
  lfo.connect(lfoAmt);
  lfoAmt.connect(filt.frequency);
  const g = envGain(ctx, t, 0.8, dur, 0.8, peak);
  for (const [m, pan] of [
    [1, -0.7],
    [1.5, 0.7],
  ] as const) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f * m;
    const pg = ctx.createStereoPanner();
    pg.pan.value = pan;
    o.connect(pg);
    pg.connect(filt);
    o.start(t);
    o.stop(t + dur + 1);
  }
  filt.connect(g);
  out(mx, g, 0, 0.3);
  lfo.start(t);
  lfo.stop(t + dur + 1);
}

function drum(mx: Mix, t: number, kind: string, peak: number): void {
  const { ctx } = mx;
  if (kind === 'K' || kind === 'k' || kind === 't') {
    // War drum and frame drums: a pitched skin thump plus a short slap of noise.
    const [f0, f1, dur, lvl, pan] =
      kind === 'K'
        ? [95, 42, 0.5, 1, 0]
        : kind === 'k'
          ? [140, 70, 0.3, 0.6, -0.5]
          : [260, 170, 0.18, 0.4, 0.55];
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = envGain(ctx, t, 0.003, 0.01, dur, peak * lvl);
    o.connect(g);
    out(mx, g, pan, kind === 'K' ? 0.35 : 0.2);
    o.start(t);
    o.stop(t + dur + 0.05);
    const n = ctx.createBufferSource();
    n.buffer = noise(ctx);
    const nf = ctx.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.value = kind === 'K' ? 900 : 2200;
    const ng = envGain(ctx, t, 0.002, 0.005, 0.06, peak * lvl * 0.35);
    n.connect(nf);
    nf.connect(ng);
    out(mx, ng, pan, 0.15);
    n.start(t, Math.random() * 0.5);
    n.stop(t + 0.1);
    return;
  }
  if (kind === 'C') {
    // A crash (fights): sharp attack, a long bright ring.
    const n = ctx.createBufferSource();
    n.buffer = noise(ctx);
    const nf = ctx.createBiquadFilter();
    nf.type = 'highpass';
    nf.frequency.value = 3200;
    const g = envGain(ctx, t, 0.003, 0.02, 1.3, peak * 0.32);
    n.connect(nf);
    nf.connect(g);
    out(mx, g, 0.45, 0.5);
    n.start(t, Math.random() * 0.3);
    n.stop(t + 1.5);
    return;
  }
  // Shaker (s) and cymbal swell (c): filtered noise.
  const n = ctx.createBufferSource();
  n.buffer = noise(ctx);
  const nf = ctx.createBiquadFilter();
  nf.type = 'highpass';
  nf.frequency.value = kind === 's' ? 6500 : 4000;
  const g =
    kind === 's'
      ? envGain(ctx, t, 0.005, 0.01, 0.06, peak * 0.12)
      : envGain(ctx, t, 0.35, 0.05, 0.9, peak * 0.18);
  n.connect(nf);
  nf.connect(g);
  out(mx, g, kind === 's' ? 0.8 : -0.6, 0.4);
  n.start(t, Math.random() * 0.3);
  n.stop(t + 1.4);
}

// ---------------------------------------------------------------------------------- the player

/** Seconds of music scheduled ahead, and how often the scheduler wakes. */
const AHEAD = 0.2;
const TICK_MS = 40;

class Music {
  private current: TrackId | null = null;
  private wanted: TrackId | null = null;
  private bus: GainNode | null = null;
  private timer = 0;
  private sample: AudioBufferSourceNode | null = null;
  private impulse: AudioBuffer | null = null;

  /** Play `track` (looping) from now on; null stops the music. Changing tracks fades across. */
  play(track: TrackId | null): void {
    this.wanted = track;
    audio.whenReady(() => this.sync());
  }

  /** A one shot over silence: the current track fades out, the sting plays, nothing loops after. */
  sting(id: StingId): void {
    this.wanted = null;
    audio.whenReady(() => {
      this.stopCurrent();
      this.start(id, false);
    });
  }

  private sync(): void {
    if (this.wanted === this.current) return;
    this.stopCurrent();
    if (this.wanted) this.start(this.wanted, true);
    this.current = this.wanted;
  }

  /** Stop everything at once (a code reload). */
  stopAll(): void {
    this.wanted = null;
    this.stopCurrent();
  }

  private stopCurrent(): void {
    const ctx = audio.ctx;
    window.clearInterval(this.timer);
    this.timer = 0;
    if (ctx && this.bus) {
      const b = this.bus;
      // A quick fade: the next track (a fight's) takes over at once, with nothing of the old under it.
      b.gain.cancelScheduledValues(ctx.currentTime);
      b.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      window.setTimeout(() => b.disconnect(), 2500);
    }
    this.sample?.stop(ctx ? ctx.currentTime + 1 : 0);
    this.sample = null;
    this.bus = null;
    this.current = null;
  }

  private start(id: TrackId | StingId, loop: boolean): void {
    const ctx = audio.ctx;
    const master = audio.musicBus;
    if (!ctx || !master) return;
    const bus = ctx.createGain();
    bus.gain.value = 0.0001;
    bus.gain.setTargetAtTime(1, ctx.currentTime, 0.15);
    bus.connect(master);
    this.bus = bus;
    const file = audio.samples.get(`music_${id}`)?.[0];
    if (file) {
      const src = ctx.createBufferSource();
      src.buffer = file;
      src.loop = loop;
      src.connect(bus);
      src.start();
      this.sample = src;
      return;
    }
    // The hall reverb: its own per track, so a track's tail fades out with it.
    this.impulse ??= hallImpulse(ctx);
    const hall = ctx.createConvolver();
    hall.buffer = this.impulse;
    const wet = ctx.createGain();
    wet.gain.value = SCORES[id].wet ?? 0.5;
    hall.connect(wet);
    wet.connect(bus);
    const send = ctx.createGain();
    send.connect(hall);
    const mx: Mix = { ctx, dry: bus, wet: send };
    this.schedule(mx, SCORES[id], loop);
  }

  private schedule(mx: Mix, sc: Score, loop: boolean): void {
    const { ctx } = mx;
    const chords = tokens(sc.chords).map(chordOf);
    const bars = chords.length;
    const steps = bars * 8;
    const lutePat = tokens(sc.lute).map(Number);
    const bassPat = tokens(sc.bass);
    const flute_ = parseVoice(sc.flute);
    const brass_ = parseVoice(sc.brass);
    const drumToks = tokens(sc.drums);
    const osti = tokens(sc.ostinato);
    const droneMidi = sc.drone ? midiOf(sc.drone) : null;
    const eighth = 30 / sc.bpm;
    const t0 = ctx.currentTime + 0.08;
    let next = 0;
    const run = (): void => {
      const until = ctx.currentTime + AHEAD;
      while (t0 + next * eighth < until) {
        if (!loop && next >= steps) {
          window.clearInterval(this.timer);
          return;
        }
        const t = t0 + next * eighth;
        const s = next % steps;
        const bar = Math.floor(s / 8);
        const inBar = s % 8;
        const chord = chords[bar] ?? [50, 53, 57];
        // Pad: the whole chord, bowed for the bar.
        if (inBar === 0 && sc.pad) for (const n of chord) pad(mx, t, eighth * 8, hz(n + 12), 0.05 * sc.pad);
        // Drone: once per pass, held through it.
        if (s === 0 && droneMidi !== null) drone(mx, t, eighth * steps, hz(droneMidi), 0.05);
        // Lute: the arpeggio over the chord, alternating a little left and right.
        const li = lutePat[inBar % Math.max(1, lutePat.length)];
        if (lutePat.length && li !== undefined) {
          const n = (chord[li % 3] ?? chord[0] ?? 50) + 12 * Math.floor(li / 3) + 12;
          lute(mx, t, hz(n), inBar % 2 ? -0.75 : -0.4, 0.09);
        }
        // Bass: root or fifth, held through the dashes.
        const bt = bassPat[inBar % Math.max(1, bassPat.length)];
        if (bt === 'r' || bt === 'f') {
          let len = 1;
          while (bassPat[(inBar + len) % bassPat.length] === '-' && inBar + len < 8) len += 1;
          const root = (chord[0] ?? 50) - 12;
          bass(mx, t, len * eighth, hz(bt === 'r' ? root : root + 7), 0.16);
        }
        for (const n of flute_.notes)
          if (n.step === s % Math.max(1, flute_.steps)) flute(mx, t, n.len * eighth, hz(n.midi), 0.09);
        for (const n of brass_.notes)
          if (n.step === s % Math.max(1, brass_.steps)) {
            brass(mx, t, n.len * eighth, hz(n.midi), 0.08);
            if (sc.brassLow) brass(mx, t, n.len * eighth, hz(n.midi - 12), 0.07);
          }
        const d = drumToks[s % Math.max(1, drumToks.length)];
        if (d && d !== '.') for (const k of d) drum(mx, t, k, 0.5);
        // Fights: the driving strings, two per eighth, alternating left and right.
        if (osti.length) {
          for (const half of [0, 1]) {
            const oi = osti[(inBar * 2 + half) % osti.length];
            if (oi === undefined || oi === '.') continue;
            const idx = Number(oi);
            const n = (chord[idx % 3] ?? chord[0] ?? 50) + 12 * Math.floor(idx / 3);
            spiccato(mx, t + half * (eighth / 2), hz(n), half ? 0.65 : -0.65, 0.1);
          }
        }
        if (inBar === 0 && sc.hits?.includes(bar)) chordHit(mx, t, chord, 0.14);
        next += 1;
      }
    };
    run();
    this.timer = window.setInterval(run, TICK_MS);
  }
}

export const music = new Music();

import.meta.hot?.dispose(() => music.stopAll());
