/**
 * Pixel sprite figures for the screens outside battle (spec 0027): portraits, draft and recruit
 * picks, the warband, the library. The same frames the battle draws (`composeFrame`), on a plain 2D
 * canvas, in the player's colours, all at one shared pixel size, by whole numbers where they fit so
 * every art pixel stays square. One shared ticker plays every animated figure at the sprites' 16 fps.
 */
import { animLength, composeFrame } from '../art/sprites/compose';
import { SPRITE_DEFS } from '../art/sprites';
import { idleArea, type Box } from '../art/sprites/still';
import { WOLF_FORMS } from '../art/sprites/units/moonbound';
import { SPRITE_FPS, type SpriteDef, type SpriteRole } from '../art/sprites/types';
import { nextStill, StillPool, type StillJob } from './stillPool';

export const hasSprite = (unit: string): boolean => unit in SPRITE_DEFS;

/** Keyed by the def itself: a Moonbound's wolf shares its man's `unit` id but not his frames. */
const frames = new WeakMap<SpriteDef, Map<string, HTMLCanvasElement>>();

/** One composed frame as a canvas of its own size (cached). */
function frameCanvas(def: SpriteDef, role: SpriteRole, index: number): HTMLCanvasElement {
  const key = `${role}|${index}`;
  const byKey = frames.get(def) ?? new Map<string, HTMLCanvasElement>();
  frames.set(def, byKey);
  let c = byKey.get(key);
  if (c) return c;
  c = canvasOf(composeFrame(def, role, index, 'player'));
  byKey.set(key, c);
  return c;
}

function canvasOf(f: { w: number; h: number; rgba: Uint8Array }): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = f.w;
  c.height = f.h;
  const g = c.getContext('2d');
  if (g) {
    const img = g.createImageData(f.w, f.h);
    img.data.set(f.rgba);
    g.putImageData(img, 0, 0);
  }
  return c;
}

/** Frame index at a 16 fps tick, holds counted; loops, or stops on the last frame. */
function frameAt(def: SpriteDef, role: SpriteRole, tick: number): { index: number; done: boolean } {
  const anim = def.anims[role];
  const len = animLength(def, role);
  const done = !anim.loop && tick >= len;
  let t = anim.loop ? tick % len : Math.min(tick, len - 1);
  for (let i = 0; i < anim.frames.length; i++) {
    t -= anim.frames[i]?.hold ?? 1;
    if (t < 0) return { index: i, done };
  }
  return { index: anim.frames.length - 1, done };
}

/** Keyed by the def, like the frames: a wolf is framed by its own size, not its man's. */
const boxes = new WeakMap<SpriteDef, Box>();

function idleBox(def: SpriteDef): Box {
  let b = boxes.get(def);
  if (!b) boxes.set(def, (b = idleArea(def)));
  return b;
}

export interface SpriteFigure {
  /** Play `role` once (or loop it), then go back to idle. */
  play(role: SpriteRole): void;
  dispose(): void;
}

interface Live {
  canvas: HTMLCanvasElement;
  def: SpriteDef;
  role: SpriteRole;
  start: number;
  animate: boolean;
  /** Share of the canvas height the idle figure fills. */
  fill: number;
  /** Share of a too-tall figure's top that may leave the canvas (0: the whole figure shows). */
  crop: number;
  /** Shrink a too big figure only as far as it needs, instead of a whole pixel step. */
  snug: boolean;
  drawnKey: string;
  /** Client size, kept by a ResizeObserver (reading it every frame would force layout). */
  w: number;
  h: number;
  /** On screen: off-screen figures skip their frames (spec 0070 A). */
  seen: boolean;
}

/** The idle box of a typical standing unit: the size every figure is scaled against. */
const REFERENCE = { w: 50, h: 44 } as const;
/** Share of a tall figure's top (a raised spear, a rider's lance) that may leave the canvas. */
const TOP_CROP = 0.3;
/**
 * Bodies whose top is their head, not a raised weapon: a tree's crown (spec 0145), a machine's driver
 * (spec 0146), a camel's rider (spec 0147), a general on his men's shield or a
 * swordsman under floating blades (spec 0149), and the Carnival's acts that stand on something or bring their
 * stage (spec 0151).
 */
const WHOLE: ReadonlySet<string> = new Set([
  'tree',
  'walker',
  'rider',
  'borne',
  'blade',
  'wheel',
  'ball',
  'trapeze',
  'comet',
  'fire',
  'master',
  'stage',
]);
/**
 * The Moonbound stand next to their wolves, which are shown whole: so are they, moon and crown (spec 0152).
 * A cultist's top is his horns and wings, the mark of his star (spec 0154); a Mirror Order member's is what the
 * glass has made of him (spec 0155), and a Living Library member's what he reads (spec 0156);
 * the Hourglass Monks have their clocks (spec 0157), the Chess Court their crowns and towers (spec 0158),
 * the Dreamwalkers their nightcaps and what they dream (spec 0159), and the Unlit their hats and lamps (spec 0160).
 */
const WHOLE_FACTIONS: ReadonlySet<string> = new Set([
  'moonbound',
  'cult',
  'mirror',
  'library',
  'hourglass',
  'chess',
  'dream',
  'unlit',
]);
const cropOf = (def: SpriteDef): number =>
  WHOLE.has(def.kit?.build ?? '') || WHOLE_FACTIONS.has(def.kit?.faction ?? '') ? 0 : TOP_CROP;
/** Share of the canvas height a standing figure fills, unless a caller asks for another. */
const DEFAULT_FILL = 0.84;

const live = new Set<Live>();
let raf = 0;

function draw(l: Live, now: number): void {
  const tick = Math.floor(((now - l.start) / 1000) * SPRITE_FPS);
  // A still never asks its def for the frames: that would build the whole sprite.
  const at = l.animate ? frameAt(l.def, l.role, tick) : { index: 0, done: false };
  let index = at.index;
  if (at.done && l.role !== 'death') {
    l.role = 'idle';
    l.start = now;
    index = 0;
  }
  const dpr = window.devicePixelRatio || 1;
  if (l.w < 0) {
    l.w = l.canvas.clientWidth;
    l.h = l.canvas.clientHeight;
  }
  const cw = Math.max(1, Math.round(l.w * dpr));
  const ch = Math.max(1, Math.round(l.h * dpr));
  const key = `${l.role}|${index}|${cw}x${ch}`;
  if (key === l.drawnKey) return;
  l.drawnKey = key;
  if (l.canvas.width !== cw || l.canvas.height !== ch) {
    l.canvas.width = cw;
    l.canvas.height = ch;
  }
  const g = l.canvas.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, cw, ch);
  g.imageSmoothingEnabled = false;
  const box = idleBox(l.def);
  const s = pixelSize(box, cw, ch, l.fill, l.crop, l.snug);
  const img = frameCanvas(l.def, l.role, index);
  // The idle figure's middle on the canvas's middle, its feet a little above the bottom.
  const ox = Math.round(cw / 2 - ((box.x0 + box.x1) / 2) * s);
  const oy = Math.round(ch * (0.5 + l.fill / 2) - box.y1 * s);
  g.drawImage(img, ox, oy, img.width * s, img.height * s);
}

/**
 * The art pixel size a figure is drawn at on a `cw`×`ch` canvas. `snug`: a figure too big for the shared size
 * shrinks just enough to show whole; else it drops a whole step, which at 2 pixels means half its size.
 */
export function pixelSize(
  box: Box,
  cw: number,
  ch: number,
  fill: number,
  crop: number,
  snug = false,
): number {
  const bw = box.x1 - box.x0;
  const bh = box.y1 - box.y0;
  // Every unit at one pixel size, the one a standing figure fills the canvas at, so a rider or a
  // spear does not shrink its unit. A figure too big for that loses some top (a raised weapon) or
  // drops a step; whole numbers when they fit (square pixels), tiny portraits fall back to a fraction.
  const whole = (v: number): number => (v >= 1 ? Math.floor(v) : v);
  const shared = whole(Math.min((ch * fill) / REFERENCE.h, (cw * 0.92) / REFERENCE.w));
  // Nothing may be lost: the room is what stands above the feet.
  const full = (ch * (0.5 + fill / 2)) / bh;
  const wide = (cw * 0.98) / bw;
  const room = Math.min(crop > 0 ? (ch * 0.98) / (bh * (1 - crop)) : full, wide);
  if (!snug) return Math.min(shared, whole(room));
  // One that has to shrink anyway shows all of itself: no top is cut off a trebuchet.
  return room >= shared ? shared : Math.min(full, wide);
}

/**
 * Where `unit`'s idle figure starts and ends (head top and feet) on a square canvas of `size` client
 * pixels at the default fill, in those pixels; null for a unit without a sprite. A carried unit is held
 * by its middle (spec 0066). `wide`: on a canvas that many times as wide.
 */
export function spriteSpan(unit: string, size: number, wide = 1): { top: number; bottom: number } | null {
  const def = SPRITE_DEFS[unit];
  if (!def) return null;
  const dpr = window.devicePixelRatio || 1;
  const c = Math.max(1, Math.round(size * dpr));
  const box = idleBox(def);
  const s = pixelSize(box, Math.round(size * wide * dpr), c, DEFAULT_FILL, cropOf(def));
  const oy = Math.round(c * (0.5 + DEFAULT_FILL / 2) - box.y1 * s);
  return { top: Math.max(0, (oy + box.y0 * s) / dpr), bottom: Math.min(c, oy + box.y1 * s) / dpr };
}

/**
 * How long one frame may spend on stills, in ms. A unit's first picture builds its whole sprite (about 45 ms), so
 * without workers a list of portraits comes in over many frames instead of freezing the page.
 */
const STILL_BUDGET = 12;

/** Draws the figures that `can` be drawn now until `budget` ms are spent; always at least one. */
export function drawStills<T>(
  figures: Iterable<T>,
  can: (l: T) => boolean,
  drawOne: (l: T) => void,
  clock: () => number,
  budget = STILL_BUDGET,
): void {
  const from = clock();
  for (const l of figures) {
    if (!can(l)) continue;
    drawOne(l);
    if (clock() - from >= budget) return;
  }
}

/** Fewer unbuilt stills than this are built on the page: starting workers would take longer. */
const WORTH_WORKERS = 12;

const pool = new StillPool<SpriteDef>((def, still) => {
  boxes.set(def, still.box);
  const byKey = frames.get(def) ?? new Map<string, HTMLCanvasElement>();
  frames.set(def, byKey);
  if (!byKey.has('idle|0')) byKey.set('idle|0', canvasOf(still));
});

const isBuilt = (def: SpriteDef, role: SpriteRole): boolean =>
  boxes.has(def) && frames.get(def)?.has(`${role}|0`) === true;

/** What a worker is told to build `def`; null for a def it could not find by name. */
function jobOf(def: SpriteDef): StillJob | null {
  if (SPRITE_DEFS[def.unit] === def) return { unit: def.unit, wolf: false };
  return WOLF_FORMS[def.unit] === def ? { unit: def.unit, wolf: true } : null;
}
const waits = (l: Live): boolean => !l.animate && l.drawnKey === '' && !isBuilt(l.def, l.role);
const forWorker = (l: Live): boolean =>
  waits(l) && l.role === 'idle' && !pool.isBuilding(l.def) && jobOf(l.def) !== null;

/** Stills nobody shows yet but soon may, in the order to build them. */
let ahead: SpriteDef[] = [];

/** Builds these units' stills (and their wolves') in the background, after any on screen; replaces the last list. */
export function buildAhead(units: readonly string[]): void {
  ahead = units.flatMap((u) => [SPRITE_DEFS[u], WOLF_FORMS[u]]).filter((d) => d !== undefined);
}

function stills(now: number): void {
  if (ahead.length) ahead = ahead.filter((d) => !isBuilt(d, 'idle'));
  let waiting = ahead.length;
  for (const l of live) if (waits(l)) waiting++;
  if (waiting >= WORTH_WORKERS) pool.start();
  pool.feed(() => {
    const def = nextStill(live, forWorker)?.def ?? ahead.find((d) => !pool.isBuilding(d));
    const job = def && jobOf(def);
    return def && job ? { key: def, job } : undefined;
  });
  // What is built is painted even off screen, so it is there when scrolled to. The page builds what is on
  // screen itself while the workers load, and whatever they cannot.
  drawStills(
    live,
    (l) =>
      !l.animate &&
      l.drawnKey === '' &&
      (isBuilt(l.def, l.role) || (l.seen && !(pool.running && l.role === 'idle' && jobOf(l.def) !== null))),
    (l) => draw(l, now),
    () => performance.now(),
  );
}

function loop(now: number): void {
  for (const l of live) if (l.seen && l.animate) draw(l, now);
  stills(now);
  raf = live.size ? requestAnimationFrame(loop) : 0;
}

/**
 * Shows `unit`'s sprite on `canvas`, idling (or a still with `animate: false`); `role` loops another of its
 * animations instead (a carried unit kicks with its run loop, spec 0066).
 */
export function attachSprite(
  canvas: HTMLCanvasElement,
  unit: string,
  opts: {
    animate?: boolean;
    fill?: number;
    role?: SpriteRole;
    def?: SpriteDef;
    whole?: boolean;
    snug?: boolean;
    /** Build a still here and now, not in its turn: for a short list whose pictures should show together. */
    atOnce?: boolean;
  } = {},
): SpriteFigure {
  const def = opts.def ?? SPRITE_DEFS[unit];
  if (!def) throw new Error(`no sprite for ${unit}`);
  const watched = typeof IntersectionObserver === 'function';
  const animate = opts.animate ?? true;
  // A still whose picture is ready shows at once; one that must be built waits for its turn on screen.
  const ready = animate || opts.atOnce === true || isBuilt(def, opts.role ?? 'idle');
  const l: Live = {
    canvas,
    def,
    role: opts.role ?? 'idle',
    start: performance.now(),
    animate,
    fill: opts.fill ?? DEFAULT_FILL,
    crop: opts.whole ? 0 : cropOf(def),
    snug: opts.snug ?? false,
    drawnKey: '',
    w: -1,
    h: -1,
    seen: ready || !watched,
  };
  live.add(l);
  const ro = new ResizeObserver((entries) => {
    const box = entries[entries.length - 1]?.contentRect;
    l.w = box ? box.width : -1;
    l.h = box ? box.height : -1;
    l.drawnKey = '';
  });
  ro.observe(canvas);
  const io = watched
    ? new IntersectionObserver((entries) => {
        const e = entries[entries.length - 1];
        if (e) l.seen = e.isIntersecting;
      })
    : null;
  io?.observe(canvas);
  if (ready) draw(l, performance.now());
  if (!raf) raf = requestAnimationFrame(loop);
  return {
    play(role) {
      l.role = role;
      l.start = performance.now();
      l.animate = true;
      l.drawnKey = '';
      if (!raf) raf = requestAnimationFrame(loop);
    },
    dispose() {
      ro.disconnect();
      io?.disconnect();
      live.delete(l);
    },
  };
}
