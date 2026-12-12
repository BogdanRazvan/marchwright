/**
 * The djinn (spec 0114): a bare chested spirit that grows with its master's stars, its legs a wisp of
 * smoke that rises from the ground. Built on the wrestler's builds (sumo, sumo2, sumo3 for the bigger
 * djinn) with bare hands; every leg pose becomes a smoke tail that sways from frame to frame, and the
 * fallen djinn is a drifting cloud. A topknot in a gold ring, a gold earring and a forked beard.
 */
import { humanoid, type KitUnit } from '../kit/humanoid';
import type { SpriteAnim, SpriteDef, SpriteFrame, SpritePart, SpriteRole } from '../types';

/** Leg parts that become smoke. */
const LEG = /^(legs(_\w+)?|run\d)$/;

function raster(id: string, w: number, h: number, ink: (x: number, y: number) => string): SpritePart {
  return {
    id,
    rows: Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => ink(x, y)).join('')),
  };
}

/** A smoke tail `h` tall, narrowing from the waist to a point on the ground, swaying by `phase`. */
function tail(w: number, h: number, phase: number): SpritePart {
  return raster(`smoke_${w}_${h}_${phase}`, w + 6, h, (x, y) => {
    const t = y / Math.max(1, h - 1);
    const cx = 3 + w / 2 - 4 * t + 1.6 * Math.sin(t * 5 + phase * 1.6) * t;
    const hw = (w / 2 + 1) * (1 - t) ** 1.2 + 0.6;
    const d = x - cx;
    if (Math.abs(d) > hw) return '.';
    // Lit from the top left: a light edge, a mid body, a dark far side and swirls.
    if (d < -hw + 1.2) return '1';
    if (d > hw - 1.5) return '4';
    return Math.floor(y + x * 0.5 + phase) % 5 === 0 ? '3' : d > 0 ? '3' : '2';
  });
}

/** The fallen djinn: a low cloud. */
const PUFF = raster('smoke_puff', 26, 9, (x, y) => {
  const e = ((x - 13) / 12.5) ** 2 + ((y - 6) / 4) ** 2;
  const bump = ((x - 8) / 5) ** 2 + ((y - 3) / 3) ** 2;
  const bump2 = ((x - 16) / 6) ** 2 + ((y - 2.5) / 3) ** 2;
  if (e > 1 && bump > 1 && bump2 > 1) return '.';
  return y < 3 ? '1' : y < 6 ? '2' : x > 15 ? '4' : '3';
});

/**
 * A djinn's torso in place of the wrestler's belly, on the same canvas so arms and head still meet it:
 * broad shoulders and chest, a waist that narrows to the sash, and the first of the smoke below it.
 */
function chest(src: SpritePart): SpritePart {
  const w = src.rows[0]?.length ?? 25;
  const h = src.rows.length;
  // Rows of the sash (garb colour) in the source, kept as they are.
  const sash = src.rows.map((r) => /[PQRS]{4}/.test(r));
  const top = sash.indexOf(true);
  return raster(src.id, w, h, (x, y) => {
    if (sash[y]) {
      const mid = w * 0.42;
      const half = w * 0.3;
      const d = x - mid;
      if (Math.abs(d) > half) return '.';
      return d < -half * 0.5 ? 'P' : d < 0 ? 'Q' : d < half * 0.5 ? 'R' : 'S';
    }
    if (y > top) {
      // Below the sash: smoke begins.
      const half = w * 0.26 - (y - top) * 0.8;
      const d = x - w * 0.4;
      if (Math.abs(d) > half) return '.';
      return d < -half + 1 ? '1' : d > half - 1 ? '4' : '2';
    }
    // Shoulders and chest at full width, tapering to the waist.
    const t = y / Math.max(1, top - 1);
    const left = y < 2 ? 2 - y : t < 0.45 ? 0 : (t - 0.45) * w * 0.32;
    const right = y < 2 ? w - 4 + y : t < 0.45 ? w - 2 : w - 2 - (t - 0.45) * w * 0.5;
    if (x < left || x > right) return '.';
    const u = (x - left) / Math.max(1, right - left);
    // The pectoral line and the belly's centre line.
    if (y === Math.round(top * 0.38) && u > 0.15 && u < 0.85) return 'X';
    if (y > top * 0.45 && Math.abs(u - 0.45) < 0.03) return 'X';
    // A tone under the arms, so the arms (in the skin's lighter tones) stand off the chest.
    return u < 0.3 ? 'U' : u < 0.8 ? 'V' : 'X';
  });
}

/** Gold cuffs: two rows of the bare arm (drawn in the armour letters), just above the hand, turn gold. */
function cuffed(src: SpritePart): SpritePart {
  const skin = /[ABCD]/;
  const rows = src.rows.map((r, y) => ({ r, y })).filter(({ r }) => skin.test(r));
  const last = rows.at(-1)?.y;
  if (last === undefined || rows.length < 6) return src;
  const cuff = new Set([last - 3, last - 2]);
  return {
    id: src.id,
    rows: src.rows.map((r, y) =>
      cuff.has(y) ? r.replace(/[ABCD]/g, (c) => (c === 'A' || c === 'B' ? 'Y' : 'Z')) : r,
    ),
  };
}

function genie(k: KitUnit): SpriteDef {
  const base = humanoid({ ...k, spirit: true });
  const def = {
    ...base,
    parts: base.parts.map((p) =>
      p.id.startsWith('torso_sumo') ? chest(p) : p.id.startsWith('arm_') ? cuffed(p) : p,
    ),
  };
  const parts = new Map(def.parts.map((p) => [p.id, p]));
  const extra = new Map<string, SpritePart>([[PUFF.id, PUFF]]);
  const anims = Object.fromEntries(
    (Object.entries(def.anims) as [SpriteRole, SpriteAnim][]).map(([role, a]) => [
      role,
      {
        ...a,
        frames: a.frames.map((f, i): SpriteFrame => ({
          ...f,
          parts: f.parts.flatMap((q) => {
            if (q.part.startsWith('heap_')) {
              const heap = parts.get(q.part);
              const h = heap?.rows.length ?? 0;
              return [{ ...q, part: PUFF.id, y: q.y + h - PUFF.rows.length }];
            }
            if (!LEG.test(q.part)) return [q];
            const legs = parts.get(q.part);
            const w = legs?.rows[0]?.length ?? 18;
            // Down to the legs' lowest drawn row (the run frames leave rows empty under the feet).
            const rows = legs?.rows ?? [];
            let h = rows.length || 13;
            while (h > 1 && !/[^.]/.test(rows[h - 1] ?? '')) h--;
            const smoke = tail(Math.min(w, 18), h, i % 4);
            extra.set(smoke.id, smoke);
            return [{ ...q, part: smoke.id, x: q.x + Math.floor((w - Math.min(w, 18)) / 2) - 3 }];
          }),
        })),
      },
    ]),
  ) as unknown as SpriteDef['anims'];
  return { ...def, parts: [...def.parts, ...extra.values()], anims };
}

/** The djinn's head: a topknot in a gold ring, a heavy brow, a gold earring and a forked beard. */
const HEAD = `
    ......hh.....
    .....hhhh....
    ......YY.....
    ......hh.....
    ...kkkkkkk...
    ..kllllllll..
    .kllKllKlll..
    .klllllllll..
    Ykllmmmmlll..
    Y.kliiiiil...
    ....ii.ii....
    ....i...i....
  `;

const COLOURS = {
  armour: 'turquoise',
  legs: 'turquoise',
  feet: 'turquoise',
  garb: 'gold',
  trim: 'gold',
  skin: 'turquoise',
  hair: 'night',
  heapHead: 'turquoise',
  eyes: 'gold',
  tabard: 'turquoise',
} as const;

export const djinn = genie({
  unit: 'djinn',
  build: 'sumo',
  weapon: 'hand',
  style: 'melee',
  head: HEAD,
  colours: COLOURS,
});

export const lampDjinn = genie({
  unit: 'lamp_djinn',
  build: 'sumo2',
  weapon: 'hand',
  style: 'melee',
  head: HEAD,
  colours: { ...COLOURS, garb: 'sand' },
});

export const grandDjinn = genie({
  unit: 'grand_djinn',
  build: 'sumo3',
  weapon: 'hand',
  style: 'melee',
  head: HEAD.replace('......hh.....\n    .....hhhh....', '....Y.Y.Y....\n    ....YYYYY....'),
  colours: { ...COLOURS, garb: 'umber', heapHead: 'gold' },
});
