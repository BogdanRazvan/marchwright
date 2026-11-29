/**
 * Builds one sprite frame from its parts (spec 0026). Pure, no three.js: the game's atlas builder
 * and the preview tool both use it. The one pixel outline is traced around the whole composed
 * silhouette in the `outline` ramp, so inside the figure forms are separated by tones, not lines.
 */
import { SPRITE_RAMPS, TEAM_RAMPS, type SpriteTeam } from './ramps';
import type { SpriteDef, SpritePart, SpriteRole } from './types';

export interface ComposedFrame {
  readonly w: number;
  readonly h: number;
  /** RGBA, `w * h * 4`, alpha 0 or 255. */
  readonly rgba: Uint8Array;
  /** Per pixel: the `team` ramp tone it uses, or -1. */
  readonly team: Int8Array;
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

export function composeFrame(
  def: SpriteDef,
  role: SpriteRole,
  index: number,
  team?: SpriteTeam,
): ComposedFrame {
  const { w, h } = def.size;
  const frame = def.anims[role].frames[index];
  if (!frame) throw new Error(`${def.unit}: no ${role} frame ${index}`);
  const parts = new Map<string, SpritePart>(def.parts.map((p) => [p.id, p]));
  // Key per pixel, '' transparent.
  const keys: string[] = new Array<string>(w * h).fill('');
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
        keys[y * w + x] = ch;
      }
    });
  }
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
  const flash = rampColor('white', 0);
  for (let i = 0; i < w * h; i++) {
    const k = keys[i] as string;
    if (k) {
      const key = def.keys[k];
      if (!key) throw new Error(`${def.unit}: no key '${k}'`);
      if (frame.flash && key.ramp !== 'outline') paint(i, flash);
      else paint(i, rampColor(key.ramp, key.tone, team));
      if (key.ramp === 'team' && !frame.flash) teamTones[i] = key.tone;
      continue;
    }
    const x = i % w;
    const y = (i - x) / w;
    const filled = (xx: number, yy: number): boolean =>
      xx >= 0 && yy >= 0 && xx < w && yy < h && keys[yy * w + xx] !== '';
    if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) {
      paint(i, outline);
    }
  }
  return { w, h, rgba, team: teamTones };
}
