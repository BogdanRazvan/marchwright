/**
 * Builds one sprite frame from its parts (spec 0026). Pure, no three.js: the game's atlas builder
 * and the preview tool both use it. The one pixel outline is traced around the whole composed
 * silhouette in the `outline` ramp, so inside the figure forms are separated by tones, not lines.
 */
import { SPRITE_RAMPS, TEAM_RAMPS, type SpriteTeam } from './ramps';
import { FX_KEYS, type SpriteDef, type SpritePart, type SpritePlacement, type SpriteRole } from './types';

export interface ComposedFrame {
  readonly w: number;
  readonly h: number;
  /** RGBA, `w * h * 4`, alpha 0 or 255. */
  readonly rgba: Uint8Array;
  /** Per pixel: the `team` ramp tone it uses, or -1. */
  readonly team: Int8Array;
  /** Per pixel: above 0 where it is bare light, which has no outline. */
  readonly bare: Uint8Array;
}

function hexRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rampColor(ramp: string, tone: number, team?: SpriteTeam): string {
  const tones = ramp === 'team' && team ? TEAM_RAMPS[team] : SPRITE_RAMPS[ramp];
  const c = tones?.[tone];
  if (!c) throw new Error(`no ramp tone ${ramp}[${tone}]`);
  return c;
}

/** Frame count at 16 fps including holds. */
export function animLength(def: SpriteDef, role: SpriteRole): number {
  return def.anims[role].frames.reduce((n, f) => n + (f.hold ?? 1), 0);
}

/** A def's parts by id, listed once: a unit composes a hundred frames from them. */
const partMaps = new WeakMap<readonly SpritePart[], Map<string, SpritePart>>();
function partsOf(def: SpriteDef): Map<string, SpritePart> {
  let m = partMaps.get(def.parts);
  if (!m) partMaps.set(def.parts, (m = new Map(def.parts.map((p) => [p.id, p]))));
  return m;
}

/**
 * The figure turned `deg` forward about its feet, still in whole pixels, and set down so its lowest pixel
 * is on the ground line. What passes the edge of the canvas is cut: a one pixel border stays for the outline.
 */
function toppled(
  keys: readonly string[],
  w: number,
  h: number,
  anchor: { readonly x: number; readonly y: number },
  deg: number,
): string[] {
  const a = (deg * Math.PI) / 180;
  const [cos, sin] = [Math.cos(a), Math.sin(a)];
  const floor = anchor.y - 1;
  // How far below the ground line the turned figure reaches, and so how far it is lifted.
  let deep = -h;
  keys.forEach((k, i) => {
    if (k) deep = Math.max(deep, ((i % w) - anchor.x) * sin + (Math.floor(i / w) - floor) * cos);
  });
  const lift = Math.round(deep);
  // It goes down where it stood, not a body's length ahead: the feet slide back under it.
  const back = Math.round(12 * sin);
  return keys.map((_, i) => {
    const x = i % w;
    const y = Math.floor(i / w);
    if (x < 2 || y < 2 || x > w - 3 || y > floor) return '';
    const dx = x - anchor.x + back;
    const dy = y - floor + lift;
    const sx = Math.round(anchor.x + dx * cos + dy * sin);
    const sy = Math.round(floor - dx * sin + dy * cos);
    return sx < 0 || sy < 0 || sx >= w || sy >= h ? '' : (keys[sy * w + sx] ?? '');
  });
}

/** Which pixels a frame's placements draw, for finding a weapon's tip. */
export function maskOf(
  parts: ReadonlyMap<string, SpritePart>,
  placed: readonly SpritePlacement[],
  w: number,
  h: number,
): Uint8Array {
  const out = new Uint8Array(w * h);
  for (const pl of placed) {
    const rows = parts.get(pl.part)?.rows ?? [];
    const pw = rows[0]?.length ?? 0;
    rows.forEach((row, ry) => {
      for (let rx = 0; rx < pw; rx++) {
        const ch = row[pl.flip ? pw - 1 - rx : rx];
        const [x, y] = [pl.x + rx, pl.y + ry];
        if (ch !== '.' && ch !== ' ' && x >= 0 && y >= 0 && x < w && y < h) out[y * w + x] = 1;
      }
    });
  }
  return out;
}

export function composeFrame(
  def: SpriteDef,
  role: SpriteRole,
  index: number,
  team?: SpriteTeam,
): ComposedFrame {
  const { w, h } = def.size;
  const frame = def.anims[role].frames[index];
  if (!frame) throw new Error(`${def.unit}: no ${role} frame ${index}`);
  const parts = partsOf(def);
  // Key per pixel, '' transparent.
  let keys: string[] = new Array<string>(w * h).fill('');
  const bare = new Uint8Array(w * h);
  for (const pl of frame.parts) {
    const part = parts.get(pl.part);
    if (!part) throw new Error(`${def.unit}: no part ${pl.part}`);
    const pw = part.rows[0]?.length ?? 0;
    part.rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        const ch = row[pl.flip ? pw - 1 - rx : rx] as string;
        if (ch === '.' || ch === ' ') continue;
        const x = pl.x + rx;
        const y = pl.y + ry;
        if (x < 0 || y < 0 || x >= w || y >= h) {
          throw new Error(`${def.unit} ${role}[${index}]: ${pl.part} leaves the canvas`);
        }
        // Light over the figure (2) stays light; light beside it (1) gives way to the figure's outline.
        const i = y * w + x;
        bare[i] = part.bare ? (keys[i] && bare[i] !== 1 ? 2 : 1) : 0;
        keys[i] = ch;
      }
    });
  }
  if (frame.tilt) keys = toppled(keys, w, h, def.anchor, frame.tilt);
  const rgba = new Uint8Array(w * h * 4);
  const teamTones = new Int8Array(w * h).fill(-1);
  const paint = (i: number, hex: string): void => {
    const [r, g, b] = hexRgb(hex);
    rgba[i * 4] = r;
    rgba[i * 4 + 1] = g;
    rgba[i * 4 + 2] = b;
    rgba[i * 4 + 3] = 255;
  };
  const outline = rampColor('outline', 0);
  const lined = new Uint8Array(w * h);
  const flash = rampColor('white', 0);
  for (let i = 0; i < w * h; i++) {
    const k = keys[i] as string;
    const x = i % w;
    const y = (i - x) / w;
    const filled = (xx: number, yy: number): boolean =>
      xx >= 0 && yy >= 0 && xx < w && yy < h && keys[yy * w + xx] !== '' && bare[yy * w + xx] !== 1;
    // The outline of the figure runs over any light behind it.
    if (
      (!k || bare[i] === 1) &&
      (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))
    ) {
      paint(i, outline);
      lined[i] = 1;
    } else if (k) {
      const key = (bare[i] ? FX_KEYS[k] : undefined) ?? def.keys[k];
      if (!key) throw new Error(`${def.unit}: no key '${k}'`);
      if (frame.flash && key.ramp !== 'outline') paint(i, flash);
      else paint(i, rampColor(key.ramp, key.tone, team));
      if (key.ramp === 'team' && !frame.flash) teamTones[i] = key.tone;
    }
  }
  return { w, h, rgba, team: teamTones, bare: bare.map((b, i) => (lined[i] ? 0 : b)) };
}
