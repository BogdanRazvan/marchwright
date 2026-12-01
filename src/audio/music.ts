/**
 * Code made music (spec 0041): a tiny chiptune sequencer, a square lead, a triangle bass and noise
 * drums, playing looping tracks (map, battle, boss) and one shot stings (victory, defeat). A file
 * listed as `music_<id>` in `public/audio/sounds.json` plays instead of the code made track.
 */
import { audio } from './engine';

export type TrackId = 'map' | 'battle' | 'boss';
export type StingId = 'victory' | 'defeat';

/**
 * A voice is eighth notes, bars separated by `|`: a note (`A4`, `C#5`, `Bb2`), `-` holds the note
 * before, `.` is a rest. Drums: `k` kick, `s` snare, `h` hat, `.` nothing.
 */
interface Score {
  readonly bpm: number;
  readonly lead: string;
  readonly bass: string;
  readonly drums: string;
  readonly loop: boolean;
}

const SCORES: Readonly<Record<TrackId | StingId, Score>> = {
  // The march between fights: D minor, unhurried.
  map: {
    bpm: 88,
    loop: true,
    lead:
      'D5 - F5 A5 G5 - F5 E5 | D5 - - - A4 - - - | C5 - E5 G5 F5 - E5 D5 | E5 - - - . . . . |' +
      'F5 - A5 C6 Bb5 - A5 G5 | F5 - - - D5 - - - | E5 - G5 Bb5 A5 - G5 F5 | E5 - D5 - C#5 - - -',
    bass:
      'D3 . A2 . D3 . A2 . | Bb2 . F2 . Bb2 . F2 . | C3 . G2 . C3 . G2 . | A2 . E2 . A2 . C#3 . |' +
      'Bb2 . F2 . Bb2 . F2 . | D3 . A2 . D3 . A2 . | C3 . G2 . C3 . G2 . | A2 . E2 . A2 . A2 .',
    drums: 'k . . . h . . . | k . . . h . . h | k . . . h . . . | k . . . h . h .',
  },
  // A fight: A minor, driving eighths.
  battle: {
    bpm: 132,
    loop: true,
    lead:
      'A4 - C5 - E5 - D5 C5 | F5 - - E5 D5 - C5 - | D5 - B4 - G4 - B4 D5 | E5 - - - G#4 - - - |' +
      'A4 - C5 E5 A5 - G5 F5 | F5 - E5 D5 C5 - D5 - | B4 - D5 G5 F5 - E5 D5 | E5 - - - - - . .',
    bass:
      'A2 A2 A3 A2 A2 A2 A3 A2 | F2 F2 F3 F2 F2 F2 F3 F2 | G2 G2 G3 G2 G2 G2 G3 G2 | E2 E2 E3 E2 E2 E2 G#2 G#2 |' +
      'A2 A2 A3 A2 A2 A2 A3 A2 | F2 F2 F3 F2 F2 F2 F3 F2 | G2 G2 G3 G2 G2 G2 G3 G2 | E2 E2 E3 E2 E2 E2 E3 E2',
    drums: 'k . h . s . h h | k . h k s . h . | k . h . s . h h | k k h . s . s s',
  },
  // The boss: E phrygian, heavy and close.
  boss: {
    bpm: 140,
    loop: true,
    lead:
      'E5 - - F5 E5 - D5 - | C5 - - B4 C5 - D5 - | E5 - G5 - F5 - E5 F5 | E5 - - - - - . . |' +
      'G5 - - F5 E5 - F5 - | A5 - G5 - F5 - E5 - | D5 - E5 - F5 - D5 - | E5 - - - B4 - - -',
    bass:
      'E2 E2 E2 F2 E2 E2 E2 F2 | C2 C2 C2 D2 C2 C2 C2 D2 | E2 E2 G2 F2 E2 E2 D2 F2 | E2 E2 E2 F2 E2 E2 B1 B1 |' +
      'E2 E2 E2 F2 E2 E2 E2 F2 | F2 F2 F2 G2 F2 F2 F2 G2 | D2 D2 D2 E2 D2 D2 F2 F2 | E2 E2 E2 F2 E2 F2 E2 B1',
    drums: 'k k s . k . s h | k . s k k . s s | k k s . k . s h | k . s . k k s s',
  },
  victory: {
    bpm: 150,
    loop: false,
    lead: 'C5 E5 G5 C6 - - E6 - | - - - - . . . .',
    bass: 'C3 . . . G2 . C3 - | - - - - . . . .',
    drums: 'k . . . s . k . | . . . . . . . .',
  },
  defeat: {
    bpm: 84,
    loop: false,
    lead: 'A4 - G4 - F4 - E4 - | - - - - . . . .',
    bass: 'A2 - - - F2 - - - | E2 - - - . . . .',
    drums: 'k . . . . . . . | k . . . . . . .',
  },
};

const NOTE: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function midi(tok: string): number | null {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(tok);
  if (!m) return null;
  const [, n, acc, oct] = m;
  return 12 * (Number(oct) + 1) + (NOTE[n ?? 'C'] ?? 0) + (acc === '#' ? 1 : acc === 'b' ? -1 : 0);
}

const freq = (m: number): number => 440 * 2 ** ((m - 69) / 12);

interface Note {
  readonly step: number;
  readonly len: number;
  readonly midi: number;
}

/** A voice to notes with lengths in eighths, and its total length. */
function parseVoice(src: string): { notes: Note[]; steps: number } {
  const toks = src.replace(/\|/g, ' ').trim().split(/\s+/);
  const notes: { step: number; len: number; midi: number }[] = [];
  toks.forEach((t, i) => {
    if (t === '-') {
      const last = notes[notes.length - 1];
      if (last && last.step + last.len === i) last.len += 1;
      return;
    }
    const m = midi(t);
    if (m !== null) notes.push({ step: i, len: 1, midi: m });
  });
  return { notes, steps: toks.length };
}

function parseDrums(src: string): { hits: { step: number; kind: string }[]; steps: number } {
  const toks = src.replace(/\|/g, ' ').trim().split(/\s+/);
  return { hits: toks.flatMap((t, i) => (t === '.' ? [] : [{ step: i, kind: t }])), steps: toks.length };
}

interface Compiled {
  readonly score: Score;
  readonly lead: Note[];
  readonly bass: Note[];
  readonly drums: { step: number; kind: string }[];
  /** Length in eighths: the longest voice (shorter voices repeat within it). */
  readonly steps: number;
  readonly voiceSteps: { lead: number; bass: number; drums: number };
}

function compile(score: Score): Compiled {
  const lead = parseVoice(score.lead);
  const bass = parseVoice(score.bass);
  const drums = parseDrums(score.drums);
  return {
    score,
    lead: lead.notes,
    bass: bass.notes,
    drums: drums.hits,
    steps: Math.max(lead.steps, bass.steps, drums.steps),
    voiceSteps: { lead: lead.steps, bass: bass.steps, drums: drums.steps },
  };
}

let noiseBuf: AudioBuffer | null = null;
function noise(ctx: AudioContext): AudioBuffer {
  if (noiseBuf) return noiseBuf;
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

function voice(
  ctx: AudioContext,
  out: AudioNode,
  t: number,
  dur: number,
  f: number,
  type: OscillatorType,
  peak: number,
): void {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = f;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
  g.gain.setValueAtTime(peak * 0.8, t + Math.max(0.02, dur * 0.6));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.98);
  o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function drum(ctx: AudioContext, out: AudioNode, t: number, kind: string): void {
  if (kind === 'k') {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + 0.16);
    return;
  }
  const src = ctx.createBufferSource();
  src.buffer = noise(ctx);
  const f = ctx.createBiquadFilter();
  f.type = kind === 'h' ? 'highpass' : 'bandpass';
  f.frequency.value = kind === 'h' ? 7000 : 1800;
  const g = ctx.createGain();
  const len = kind === 'h' ? 0.04 : 0.12;
  g.gain.setValueAtTime(kind === 'h' ? 0.08 : 0.22, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(f);
  f.connect(g);
  g.connect(out);
  src.start(t, Math.random() * 0.3);
  src.stop(t + len + 0.01);
}

/** Seconds of music scheduled ahead, and how often the scheduler wakes. */
const AHEAD = 0.15;
const TICK_MS = 30;

class Music {
  private current: TrackId | null = null;
  private wanted: TrackId | null = null;
  private bus: GainNode | null = null;
  private timer = 0;
  private sample: AudioBufferSourceNode | null = null;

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

  private stopCurrent(): void {
    const ctx = audio.ctx;
    window.clearInterval(this.timer);
    this.timer = 0;
    if (ctx && this.bus) {
      const b = this.bus;
      b.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
      window.setTimeout(() => b.disconnect(), 1200);
    }
    this.sample?.stop(ctx ? ctx.currentTime + 0.8 : 0);
    this.sample = null;
    this.bus = null;
    this.current = null;
  }

  private start(id: TrackId | StingId, loop: boolean): void {
    const ctx = audio.ctx;
    const out = audio.musicBus;
    if (!ctx || !out) return;
    const bus = ctx.createGain();
    bus.gain.value = 0.0001;
    bus.gain.setTargetAtTime(1, ctx.currentTime, 0.1);
    bus.connect(out);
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
    const c = compile(SCORES[id]);
    const eighth = 30 / c.score.bpm;
    const t0 = ctx.currentTime + 0.05;
    let next = 0;
    const schedule = (): void => {
      const until = ctx.currentTime + AHEAD;
      while (t0 + next * eighth < until) {
        if (!loop && next >= c.steps) {
          window.clearInterval(this.timer);
          return;
        }
        const t = t0 + next * eighth;
        const at = (n: number): number => next % n;
        for (const n of c.lead)
          if (n.step === at(c.voiceSteps.lead))
            voice(ctx, bus, t, n.len * eighth, freq(n.midi), 'square', 0.07);
        for (const n of c.bass)
          if (n.step === at(c.voiceSteps.bass))
            voice(ctx, bus, t, n.len * eighth, freq(n.midi), 'triangle', 0.2);
        for (const d of c.drums) if (d.step === at(c.voiceSteps.drums)) drum(ctx, bus, t, d.kind);
        next += 1;
      }
    };
    schedule();
    this.timer = window.setInterval(schedule, TICK_MS);
  }
}

export const music = new Music();
