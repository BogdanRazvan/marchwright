/**
 * Sprite preview sheets (spec 0026): npm run sprites [-- --scale 4] [-- --out dir]
 * Writes docs/sprites/<id>.png for every sprite def: each animation a row, its frames left to
 * right, your side's colours on the left half and the enemy's on the right, scaled up with a one
 * pixel grid gap. The darker band marks the ground line.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { composeFrame } from '../art/sprites/compose';
import { SPRITE_DEFS } from '../art/sprites';
import { WOLF_FORMS } from '../art/sprites/units/moonbound';
import type { SpriteTeam } from '../art/sprites/ramps';
import { SPRITE_ROLES, type SpriteDef } from '../art/sprites/types';
import { encodePng } from './png';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const scale = Number(arg('scale') ?? 4);
const outDir = arg('out') ?? fileURLToPath(new URL('../../docs/sprites/', import.meta.url));
const BG = [0x6e, 0x7c, 0x70];
const GROUND = [0x5e, 0x6a, 0x60];
const GAP = [0x2a, 0x2e, 0x2c];
const TEAMS: readonly SpriteTeam[] = ['player', 'enemy'];

function sheet(def: SpriteDef): { w: number; h: number; rgba: Uint8Array } {
  const cols = Math.max(...SPRITE_ROLES.map((r) => def.anims[r].frames.length));
  const cw = def.size.w * scale;
  const ch = def.size.h * scale;
  const half = cols * (cw + 1) + 1;
  const w = half * TEAMS.length + 2;
  const h = SPRITE_ROLES.length * (ch + 1) + 1;
  const rgba = new Uint8Array(w * h * 4);
  const put = (x: number, y: number, c: ArrayLike<number>): void => {
    const i = (y * w + x) * 4;
    rgba[i] = c[0] as number;
    rgba[i + 1] = c[1] as number;
    rgba[i + 2] = c[2] as number;
    rgba[i + 3] = 255;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x, y, GAP);
  TEAMS.forEach((team, t) => {
    SPRITE_ROLES.forEach((role, r) => {
      def.anims[role].frames.forEach((_, f) => {
        const ox = t * (half + 2) + 1 + f * (cw + 1);
        const oy = 1 + r * (ch + 1);
        const fr = composeFrame(def, role, f, team);
        for (let py = 0; py < def.size.h; py++) {
          for (let px = 0; px < def.size.w; px++) {
            const i = (py * def.size.w + px) * 4;
            const c = fr.rgba[i + 3] === 255 ? fr.rgba.subarray(i, i + 3) : py >= def.anchor.y ? GROUND : BG;
            for (let sy = 0; sy < scale; sy++) {
              for (let sx = 0; sx < scale; sx++) put(ox + px * scale + sx, oy + py * scale + sy, c);
            }
          }
        }
      });
    });
  });
  return { w, h, rgba };
}

const only = arg('unit');
mkdirSync(outDir, { recursive: true });
// A Moonbound's werewolf (spec 0120) gets its own sheet, `<unit>_wolf.png`, next to the man's.
const sheets = [
  ...Object.values(SPRITE_DEFS).map((def) => ({ def, name: def.unit })),
  ...Object.values(WOLF_FORMS).map((def) => ({ def, name: `${def.unit}_wolf` })),
];
for (const { def, name } of sheets) {
  if (only && def.unit !== only) continue;
  const s = sheet(def);
  const file = join(outDir, `${name}.png`);
  writeFileSync(file, encodePng(s.w, s.h, s.rgba));
  console.log(`wrote ${file} (${s.w}x${s.h})`);
}
