/**
 * Sound and music (spec 0041): one AudioContext, three volumes (master, music, effects) and a mute,
 * kept per browser. Effects are made in code (`sfx.ts`); a file listed in `public/audio/sounds.json`
 * replaces the code made sound for its id. UI layer only: `src/core` never imports this.
 */
import { SYNTH, type SfxId } from './sfx';

export interface AudioSettings {
  readonly master: number;
  readonly music: number;
  readonly sfx: number;
  readonly muted: boolean;
  /** Which music plays: all of it, only in fights, or only the calm music outside fights. */
  readonly musicMode: MusicMode;
}

const KEY = 'marchwright:audio';
export type MusicMode = 'both' | 'fight' | 'calm';

const DEFAULTS: AudioSettings = { master: 0.8, music: 0.5, sfx: 0.8, muted: false, musicMode: 'both' };
/** At most this many of one effect sound at once, and never two closer than this (seconds). */
const MAX_VOICES = 4;
const MIN_GAP = 0.03;

function readSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const v = JSON.parse(raw) as Partial<AudioSettings>;
    const num = (x: unknown, d: number): number =>
      typeof x === 'number' && Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : d;
    return {
      master: num(v.master, DEFAULTS.master),
      music: num(v.music, DEFAULTS.music),
      sfx: num(v.sfx, DEFAULTS.sfx),
      muted: v.muted === true,
      musicMode: v.musicMode === 'fight' || v.musicMode === 'calm' ? v.musicMode : 'both',
    };
  } catch {
    return DEFAULTS;
  }
}

/** Where the drop in files live (Vite's base, so it works from a sub path too). */
const AUDIO_DIR = `${import.meta.env.BASE_URL}audio/`;

export interface PlayOpts {
  /** -1 left .. 1 right. */
  readonly pan?: number;
  /** Loudness multiplier. */
  readonly gain?: number;
}

class AudioEngine {
  ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  settings: AudioSettings = readSettings();
  private readonly listeners = new Set<(s: AudioSettings) => void>();
  /** Decoded drop in files by id (effects, and `music_<track>`). */
  readonly samples = new Map<string, AudioBuffer[]>();
  private readonly voices = new Map<string, { count: number; last: number }>();
  private readyFns: (() => void)[] = [];

  /** Start audio on the first click or key (browsers block sound before a gesture). */
  installUnlock(): void {
    const go = (): void => {
      this.ensure();
      window.removeEventListener('pointerdown', go);
      window.removeEventListener('keydown', go);
    };
    window.addEventListener('pointerdown', go);
    window.addEventListener('keydown', go);
  }

  /** Run `fn` once audio is running (now, if it already is). */
  whenReady(fn: () => void): void {
    if (this.ctx) fn();
    else this.readyFns.push(fn);
  }

  ensure(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    }
    if (typeof AudioContext === 'undefined') return null;
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);
    this.musicBus = ctx.createGain();
    this.musicBus.connect(this.master);
    this.sfxBus = ctx.createGain();
    this.sfxBus.connect(this.master);
    this.applyVolumes();
    void this.loadSamples();
    const fns = this.readyFns;
    this.readyFns = [];
    for (const fn of fns) fn();
    return ctx;
  }

  private applyVolumes(): void {
    const s = this.settings;
    if (!this.ctx || !this.master || !this.musicBus || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.muted ? 0 : s.master, t, 0.02);
    this.musicBus.gain.setTargetAtTime(s.music * 0.9, t, 0.02);
    this.sfxBus.gain.setTargetAtTime(s.sfx, t, 0.02);
  }

  set(patch: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...patch };
    try {
      localStorage.setItem(KEY, JSON.stringify(this.settings));
    } catch {
      // Private mode or blocked storage: the setting holds for this visit only.
    }
    this.applyVolumes();
    for (const fn of this.listeners) fn(this.settings);
  }

  subscribe(fn: (s: AudioSettings) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** `public/audio/sounds.json`: { "<id>": "file.ogg" | ["a.ogg", "b.ogg"] }. Missing or empty is fine. */
  private async loadSamples(): Promise<void> {
    const ctx = this.ctx;
    if (!ctx) return;
    let manifest: Record<string, string | string[]> = {};
    try {
      const r = await fetch(`${AUDIO_DIR}sounds.json`);
      if (r.ok) manifest = (await r.json()) as Record<string, string | string[]>;
    } catch {
      return;
    }
    await Promise.all(
      Object.entries(manifest).map(async ([id, files]) => {
        const list = Array.isArray(files) ? files : [files];
        const buffers: AudioBuffer[] = [];
        for (const f of list) {
          try {
            const r = await fetch(`${AUDIO_DIR}${f}`);
            if (r.ok) buffers.push(await ctx.decodeAudioData(await r.arrayBuffer()));
          } catch {
            // A broken file falls back to the code made sound.
          }
        }
        if (buffers.length) this.samples.set(id, buffers);
      }),
    );
  }

  /** Play an effect: its file when one is loaded, else the code made sound. */
  play(id: SfxId, o: PlayOpts = {}): void {
    const ctx = this.ctx;
    const bus = this.sfxBus;
    if (!ctx || !bus || this.settings.muted || this.settings.sfx <= 0) return;
    const now = ctx.currentTime;
    const v = this.voices.get(id) ?? { count: 0, last: -1 };
    if (v.count >= MAX_VOICES || now - v.last < MIN_GAP) return;
    v.count += 1;
    v.last = now;
    this.voices.set(id, v);
    const out = ctx.createGain();
    out.gain.value = o.gain ?? 1;
    let node: AudioNode = out;
    if (o.pan) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, o.pan));
      out.connect(p);
      node = p;
    }
    node.connect(bus);
    const done = (sec: number): void => {
      window.setTimeout(
        () => {
          v.count = Math.max(0, v.count - 1);
          out.disconnect();
          node.disconnect();
        },
        sec * 1000 + 100,
      );
    };
    const files = this.samples.get(id);
    if (files?.length) {
      const src = ctx.createBufferSource();
      src.buffer = files[Math.floor(Math.random() * files.length)] ?? null;
      src.playbackRate.value = 0.94 + Math.random() * 0.12;
      src.connect(out);
      src.start(now);
      done((src.buffer?.duration ?? 1) / src.playbackRate.value);
      return;
    }
    done(SYNTH[id](ctx, out, now, 0.94 + Math.random() * 0.12));
  }
}

export const audio = new AudioEngine();

// A code reload in development makes a new engine: close the old one, or its music plays on under the
// new one (two tracks at once).
import.meta.hot?.dispose(() => {
  void audio.ctx?.close();
});
