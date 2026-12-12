/**
 * The Sphinx's line (spec 0114): a lion's body on the boar's gait with longer legs, and a woman's face
 * under a striped headdress. The Great Sphinx folds wings over her back; the Eternal Sphinx is white
 * stone and gold, wings raised.
 */
import { tones } from '../build';
import type { SpriteAnim, SpriteDef, SpriteFrame, SpriteKey, SpritePart, SpriteRole } from '../types';
import { wildBoar } from './wild_boar';

type Pt = readonly [number, number];
type Keys = Readonly<Record<string, SpriteKey>>;

const mapFrames = (
  def: SpriteDef,
  f: (x: SpriteFrame, role: SpriteRole) => SpriteFrame,
): SpriteDef['anims'] =>
  Object.fromEntries(
    (Object.entries(def.anims) as [SpriteRole, SpriteAnim][]).map(([role, a]) => [
      role,
      { ...a, frames: a.frames.map((x) => f(x, role)) },
    ]),
  ) as unknown as SpriteDef['anims'];

function raster(id: string, w: number, h: number, ink: (x: number, y: number) => string): SpritePart {
  return {
    id,
    rows: Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => ink(x, y)).join('')),
  };
}

/** Rows to move the boar frame down by (negative moves it up) to fit the head and wings. */
const ROOM = -2;
/** How much longer a lion's legs are than a boar's. */
const TALL = 8;

/** A lion's trunk in the boar body's 37 by 24 box, a team saddle cloth on the back, a tufted tail. */
const trunk = (id: string): SpritePart =>
  raster(id, 37, 24, (x, y) => {
    const r = 7 - Math.max(0, 14 - x) * 0.04 + Math.max(0, x - 24) * 0.08;
    const mid = 12 - x * 0.04;
    const d = (y - mid) / r;
    const ends = Math.max(0, 4 - x) / 4.5 + Math.max(0, x - 32) / 5;
    // The tail, curling up from the rump.
    if (x < 5 && Math.hypot(x - 2.5, y - (9 - x * 0.6)) < 1.2) return 'd';
    if (x < 3 && Math.hypot(x - 1.5, y - 4) < 1.8) return 'e';
    if (d * d + ends * ends > 1) return '.';
    if (x > 11 && x < 24 && d < 0.25) return d < -0.55 ? 'x' : x === 12 || x === 23 ? 'z' : 'y';
    if (d > 0.7) return 'c';
    return d < -0.35 ? 'a' : d > 0.3 ? 'c' : 'b';
  });

const HEAD_W = 26;
const HEAD_H = 34;

/** Neck and head: a woman's face looking ahead, a striped headdress falling to the shoulders. */
function sphinxHead(id: string, face: Pt, crown: boolean): SpritePart {
  const [fx, fy] = face;
  return raster(id, HEAD_W, HEAD_H, (x, y) => {
    // The crown of three gold points.
    if (crown && y >= fy - 10 && y <= fy - 7 && Math.abs(x - fx + 1) <= 4) {
      const k = Math.abs(x - fx + 1);
      if (y === fy - 10 && k % 2 === 1) return '.';
      return y === fy - 7 ? 'Z' : 'Y';
    }
    // The headdress: a domed hood with stripes, flaring past the face to the shoulders.
    const hd = Math.hypot((x - fx + 1) / 6.2, (y - fy + 1) / 6.6);
    const flap = x >= fx - 8 && x <= fx - 1 && y >= fy && y <= fy + 8 && x - (fx - 7) > (y - fy) * 0.15;
    if ((hd < 1 && y <= fy + 1) || flap) {
      // The face, under the headdress's brow.
      if (x >= fx && x <= fx + 4 && y >= fy - 1 && y <= fy + 5) {
        if (y === fy + 1 && x === fx + 2) return 'o';
        if (y === fy + 4 && x >= fx + 1 && x <= fx + 3) return 'm';
        return x === fx + 4 ? 'l' : 'k';
      }
      if (y === fy - 2) return 'Y';
      return Math.floor(y / 2) % 2 === 0 ? 'f' : 'g';
    }
    // Chin and neck into the shoulders.
    if (x >= fx && x <= fx + 3 && y >= fy + 5 && y <= fy + 6) return 'l';
    const neck = Math.hypot((x - fx + 2) / 5.5, (y - fy - 9) / 4.5);
    if (neck < 1 && y > fy + 5) return y > fy + 11 ? 'b' : x > fx ? 'k' : 'a';
    // The gold collar where the neck meets the body.
    if (Math.abs(y - (fy + 9)) <= 1 && Math.abs(x - fx + 1) <= 6) return 'Y';
    return '.';
  });
}

/** Folded wings along the back, or raised. */
function wing(id: string, raised: boolean): SpritePart {
  return raster(id, 30, 22, (x, y) => {
    const t = x / 29;
    const top = raised ? 20 - 19 * Math.sin(t * Math.PI * 0.55) : 16 - 7 * t;
    const bottom = raised ? 21 - 4 * t : 21 - 1 * t;
    if (y < top || y > bottom) return '.';
    if (y === Math.ceil(top)) return 'w';
    // Feather rows.
    return (x + Math.floor(y / 3) * 2) % 6 === 0 ? 'v' : y - top < 2 ? 'w' : 'u';
  });
}

const HEADS = (crown: boolean): Readonly<Record<string, SpritePart>> => ({
  boar_head: sphinxHead('sphinx_head', [12, 12], crown),
  boar_head_low: sphinxHead('sphinx_head_low', [14, 18], crown),
  boar_head_up: sphinxHead('sphinx_head_up', [11, 10], crown),
  boar_head_dead: sphinxHead('sphinx_head_dead', [14, 22], crown),
});

/** A boar's leg drawn out: the rows below the knee repeated, the hoof kept at the end. */
function longLeg(p: SpritePart): SpritePart {
  const last = p.rows.reduce((n, r, i) => (/[^.]/.test(r) ? i : n), 0);
  const knee = Math.max(1, last - 5);
  const row = p.rows[knee] as string;
  return {
    id: p.id.replace('boar', 'lion'),
    rows: [...p.rows.slice(0, knee), ...Array.from({ length: TALL }, () => row), ...p.rows.slice(knee)],
  };
}

const isLeg = (id: string): boolean => /^boar_[nf][fh]_/.test(id);

function sphinx(unit: string, keys: Keys, wings: 'none' | 'folded' | 'raised', crown: boolean): SpriteDef {
  const heads = HEADS(crown);
  const body = trunk('sphinx_body');
  const w = wings === 'none' ? null : wing('sphinx_wing', wings === 'raised');
  return {
    ...wildBoar,
    unit,
    keys: {
      ...wildBoar.keys,
      ...keys,
      x: { ramp: 'team', tone: 0 },
      y: { ramp: 'team', tone: 1 },
      z: { ramp: 'team', tone: 2 },
      Y: { ramp: 'gold', tone: 0 },
      Z: { ramp: 'gold', tone: 2 },
      o: { ramp: 'outline', tone: 0 },
    },
    parts: [
      body,
      ...Object.values(heads),
      ...(w ? [w] : []),
      ...wildBoar.parts.filter((p) => isLeg(p.id)).map(longLeg),
    ],
    size: { w: 92, h: 74 },
    anchor: { x: 43, y: 69 },
    anims: mapFrames(wildBoar, (f, role) => ({
      ...f,
      parts: f.parts.flatMap((q0) => {
        const q = { ...q0, y: q0.y + ROOM };
        const x = q.x + 2;
        const sunk = role === 'death' ? Math.max(0, q.y - 31) : 0;
        if (isLeg(q.part)) return [{ ...q, part: q.part.replace('boar', 'lion'), x, y: q.y + 14 - TALL }];
        if (q.part === 'boar_body') {
          const b = { ...q, part: 'sphinx_body', x, y: q.y + 14 - TALL + sunk };
          return w
            ? [b, { ...q, part: 'sphinx_wing', x: x + 4, y: b.y - (wings === 'raised' ? 15 : 10) }]
            : [b];
        }
        const head = heads[q.part];
        if (!head) return [{ ...q, x, y: q.y + 14 - TALL }];
        return [{ ...q, part: head.id, x: x + 6, y: q.y + 14 - TALL - 13 + sunk - Math.min(7, sunk) }];
      }),
    })),
  };
}

/** Tawny, with a turquoise and gold headdress. */
export const sphinx1 = sphinx(
  'sphinx',
  {
    ...tones('camel', 'abcd'),
    e: { ramp: 'hairBrown', tone: 2 },
    ...tones('skinTan', 'klm'),
    f: { ramp: 'turquoise', tone: 1 },
    g: { ramp: 'gold', tone: 1 },
  },
  'none',
  false,
);

/** Red gold, wings folded, a turquoise headdress. */
export const greatSphinx = sphinx(
  'great_sphinx',
  {
    ...tones('horseChestnut', 'abcd'),
    e: { ramp: 'hairBrown', tone: 2 },
    ...tones('skinTan', 'klm'),
    f: { ramp: 'turquoise', tone: 0 },
    g: { ramp: 'turquoise', tone: 2 },
    ...tones('sand', 'wuv'),
  },
  'folded',
  false,
);

/** White stone and gold, wings raised, a crown. */
export const eternalSphinx = sphinx(
  'eternal_sphinx',
  {
    ...tones('linen', 'abcd'),
    e: { ramp: 'gold', tone: 2 },
    ...tones('linen', 'klm'),
    f: { ramp: 'gold', tone: 0 },
    g: { ramp: 'turquoise', tone: 1 },
    ...tones('gold', 'wuv'),
  },
  'raised',
  true,
);
