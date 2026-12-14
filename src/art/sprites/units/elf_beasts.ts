/**
 * What grows and runs with the 2 and 3 star elves: the older oaks, the World Tree's sapling, the
 * Beastcaller's and the Lord of the Hunt's boars, and the great stag. All are made from the Oakheart's
 * and the wild boar's drawings, so each line moves alike.
 */
import { tones } from '../build';
import type { SpriteAnim, SpriteDef, SpriteFrame, SpriteKey, SpritePart, SpriteRole } from '../types';
import { oakheart } from './oakheart';
import { wildBoar } from './wild_boar';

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

/** Every so many leaf pixels, one opens into a blossom. */
function blossoms(p: SpritePart, every: number): SpritePart {
  return {
    ...p,
    rows: p.rows.map((row, y) =>
      [...row]
        .map((ch, x) => {
          if (!'ghij'.includes(ch)) return ch;
          const spot = (x * 7 + y * 13) % every;
          return spot === 0 ? 'B' : spot === 7 ? 'P' : ch;
        })
        .join(''),
    ),
  };
}

const oak = (unit: string, keys: Keys, parts: readonly SpritePart[] = oakheart.parts): SpriteDef => ({
  ...oakheart,
  unit,
  keys: { ...oakheart.keys, ...keys },
  parts,
});

/** The oak in autumn: dark bark under gold and russet leaves. */
export const elderOak = oak('elder_oak', {
  ...tones('hairBrown', 'abc'),
  ...tones('saffron', 'ghij'),
});

/** The World Tree: pale bark, spring leaves and gold blossom. */
export const worldTree = oak(
  'world_tree',
  {
    ...tones('linen', 'abcd'),
    ...tones('sylvan', 'ghij'),
    g: { ramp: 'white', tone: 0 },
    h: { ramp: 'sylvan', tone: 0 },
    i: { ramp: 'sylvan', tone: 0 },
    j: { ramp: 'sylvan', tone: 1 },
    B: { ramp: 'gold', tone: 0 },
    P: { ramp: 'gold', tone: 1 },
  },
  oakheart.parts.map((p) => blossoms(p, 17)),
);

/** A drawing at half its size: each 2×2 block becomes its most common colour, the eyes kept. */
function half(p: SpritePart): SpritePart {
  const at = (x: number, y: number): string => p.rows[y]?.[x] ?? '.';
  const w = Math.ceil((p.rows[0]?.length ?? 0) / 2);
  const h = Math.ceil(p.rows.length / 2);
  const pick = (x: number, y: number): string => {
    const four = [at(x, y), at(x + 1, y), at(x, y + 1), at(x + 1, y + 1)];
    if (four.includes('w')) return 'w';
    const solid = four.filter((c) => c !== '.');
    if (solid.length < 2) return '.';
    return [...solid].sort(
      (a, b) => solid.filter((c) => c === b).length - solid.filter((c) => c === a).length,
    )[0] as string;
  };
  return {
    id: p.id,
    rows: Array.from({ length: h }, (_, y) =>
      Array.from({ length: w }, (_, x) => pick(x * 2, y * 2)).join(''),
    ),
  };
}

/** The World Tree's sapling: the same tree, half as tall. */
export const oakSapling: SpriteDef = {
  ...worldTree,
  unit: 'oak_sapling',
  keys: { ...worldTree.keys, ...tones('umber', 'abc'), d: { ramp: 'hairDark', tone: 2 } },
  parts: worldTree.parts.map(half),
  size: { w: 60, h: 50 },
  anchor: { x: 28, y: 43 },
  anims: mapFrames(worldTree, (f) => ({
    ...f,
    parts: f.parts.map((q) => ({ ...q, x: Math.round(q.x / 2) + 4, y: Math.round(q.y / 2) + 5 })),
  })),
};

/** Room above and around a boar for the taller ones. */
const ROOM = 8;

/**
 * A boar grown heavier: `grow` more rows of flank, and a ridge of spines `spines` high on its back.
 * The added height lifts everything but the legs.
 */
export function boar(unit: string, keys: Keys, grow: number, spines: number): SpriteDef {
  const body = (p: SpritePart): SpritePart => {
    const w = p.rows[0]?.length ?? 0;
    const belly = 12;
    const rows = [
      ...p.rows.slice(0, belly),
      ...new Array<string>(grow).fill(p.rows[belly] ?? ''),
      ...p.rows.slice(belly),
    ];
    const ridge = Array.from({ length: spines }, (_, i) =>
      Array.from({ length: w }, (_, x) => {
        if (x < 12 || x > 30) return '.';
        // Spines raked back, narrowing to a point.
        const k = (x - i + 40) % 4;
        return k === 0 ? 'd' : k === 1 && i > 1 ? 'e' : '.';
      }).join(''),
    );
    // The spines overlap the bristles: `spines` rows of them, the last two over the first body rows.
    const over = rows.map((r, y) =>
      y < 2 ? [...r].map((c, x) => (c === '.' ? (ridge[spines - 2 + y]?.[x] ?? '.') : c)).join('') : r,
    );
    return { id: p.id, rows: [...ridge.slice(0, Math.max(0, spines - 2)), ...over] };
  };
  const rise = Math.max(0, spines - 2);
  return {
    ...wildBoar,
    unit,
    keys: { ...wildBoar.keys, ...keys },
    parts: wildBoar.parts.map((p) => (p.id === 'boar_body' ? body(p) : p)),
    size: { w: wildBoar.size.w, h: wildBoar.size.h + ROOM },
    anchor: { x: wildBoar.anchor.x, y: wildBoar.anchor.y + ROOM },
    anims: mapFrames(wildBoar, (f) => ({
      ...f,
      parts: f.parts.map((q) => {
        if (q.part === 'boar_body') return { ...q, y: q.y + ROOM - grow - rise };
        return q.part.startsWith('boar_head') ? { ...q, y: q.y + ROOM - grow } : { ...q, y: q.y + ROOM };
      }),
    })),
  };
}

/** Red haired, with a pale ridge down its back. */
export const tuskedBoar = boar(
  'tusked_boar',
  { ...tones('horseChestnut', 'abcr'), ...tones('cloth', 'def') },
  2,
  4,
);

/** Black, spined, with gold on its tusks and fire in its eyes. */
export const direBoar = boar(
  'dire_boar',
  { ...tones('darkSteel', 'abcr'), ...tones('rust', 'def'), ...tones('gold', 'wv') },
  4,
  6,
);

// ---------- the great stag: the boar's gait on long legs, with a deer's body, neck and antlers ----------

function raster(id: string, w: number, h: number, ink: (x: number, y: number) => string): SpritePart {
  return {
    id,
    rows: Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => ink(x, y)).join('')),
  };
}

/** How much longer its legs are than a boar's. */
const TALL = 7;

/** Its trunk, in the boar body's 37 by 24 box: a deep chest, a tucked belly and a pale rump. */
const trunk = raster('stag_body', 37, 24, (x, y) => {
  const r = 7.2 - Math.max(0, 16 - x) * 0.06 + Math.max(0, x - 22) * 0.06;
  const mid = 11 - x * 0.05;
  const d = (y - mid) / r;
  const ends = Math.max(0, 5 - x) / 5.5 + Math.max(0, x - 31) / 5.5;
  if (d * d + ends * ends > 1) return '.';
  if (x > 11 && x < 20) return d < -0.45 ? 'x' : x === 12 || x === 19 || d > 0.75 ? 'z' : 'y';
  if (x < 5 && d > -0.5) return 'P';
  if (d > 0.7) return 'P';
  return d < -0.35 ? 'a' : d > 0.35 ? 'c' : 'b';
});

type Pt = readonly [number, number];
const toSeg = (x: number, y: number, [ax, ay]: Pt, [bx, by]: Pt): number => {
  const l = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l));
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
};

const HEAD_W = 34;
const HEAD_H = 44;
/** Neck root, in the head's box. */
const ROOT: Pt = [7, 34];

/** Neck, head and antlers, with the skull at `skull` and the muzzle pointing to `nose`. */
function stagHead(id: string, skull: Pt, nose: Pt, up: Pt): SpritePart {
  const along = (p: Pt, d: Pt, t: number): Pt => [p[0] + d[0] * t, p[1] + d[1] * t];
  const side: Pt = [-up[1], up[0]];
  const beams: (readonly [Pt, Pt])[] = [];
  for (const s of [-1, 1]) {
    const out = (f: number, u: number): Pt => along(along(skull, up, 4 + u), side, -s * f - 1);
    const pts = [out(1, 0), out(5, 4), out(7, 9), out(6, 15)] as const;
    beams.push([pts[0], pts[1]], [pts[1], pts[2]], [pts[2], pts[3]]);
    beams.push([pts[1], out(2.5, 8)], [pts[2], out(3.5, 13)], [pts[1], out(8.5, 4.5)]);
  }
  return raster(id, HEAD_W, HEAD_H, (x, y) => {
    if (toSeg(x, y, skull, nose) < (Math.hypot(x - nose[0], y - nose[1]) < 4 ? 1.9 : 3.1)) {
      if (Math.hypot(x - nose[0], y - nose[1]) < 2) return 'n';
      const ex = skull[0] + (nose[0] - skull[0]) * 0.28;
      const ey = skull[1] + (nose[1] - skull[1]) * 0.28 - 1;
      if (Math.abs(x - ex) < 0.8 && Math.abs(y - ey) < 0.8) return 'm';
      return y < skull[1] ? 'a' : 'b';
    }
    const ear: Pt = along(along(skull, side, 5), up, 2);
    if (toSeg(x, y, skull, ear) < 1.2) return 'c';
    if (beams.some(([a, b]) => toSeg(x, y, a, b) < 0.75)) return x % 3 === 0 ? 'v' : 'w';
    const t = toSeg(x, y, ROOT, skull);
    const near = Math.hypot(x - ROOT[0], y - ROOT[1]);
    if (t < (near < 8 ? 5 : 3.6)) return x - ROOT[0] > (ROOT[1] - y) * 0.35 + 2 ? 'P' : t > 2.6 ? 'c' : 'b';
    return '.';
  });
}

const HEADS: Readonly<Record<string, SpritePart>> = {
  boar_head: stagHead('stag_head', [14, 22], [23, 25], [-0.25, -0.97]),
  boar_head_low: stagHead('stag_head_low', [18, 29], [23, 37], [0.75, -0.66]),
  boar_head_up: stagHead('stag_head_up', [12, 20], [21, 19], [-0.45, -0.89]),
  boar_head_dead: stagHead('stag_head_dead', [17, 35], [25, 39], [0.2, -0.98]),
};

/** A boar's leg drawn out: the rows below the knee repeated, the hoof kept at the end. */
function longLeg(p: SpritePart): SpritePart {
  const last = p.rows.reduce((n, r, i) => (/[^.]/.test(r) ? i : n), 0);
  const knee = Math.max(1, last - 5);
  const row = p.rows[knee] as string;
  return {
    id: p.id.replace('boar', 'stag'),
    rows: [...p.rows.slice(0, knee), ...Array.from({ length: TALL }, () => row), ...p.rows.slice(knee)],
  };
}

const isLeg = (id: string): boolean => /^boar_[nf][fh]_/.test(id);

export const greatStag: SpriteDef = {
  ...wildBoar,
  unit: 'great_stag',
  keys: {
    ...wildBoar.keys,
    ...tones('wood', 'abc'),
    r: { ramp: 'umber', tone: 2 },
    ...tones('linen', 'wv'),
    P: { ramp: 'linen', tone: 1 },
  },
  parts: [trunk, ...Object.values(HEADS), ...wildBoar.parts.filter((p) => isLeg(p.id)).map(longLeg)],
  size: { w: 96, h: 86 },
  anchor: { x: 44, y: 81 },
  anims: mapFrames(wildBoar, (f, role) => ({
    ...f,
    parts: f.parts.map((q) => {
      const x = q.x + 2;
      const sunk = role === 'death' ? Math.max(0, q.y - 31) : 0;
      if (isLeg(q.part)) return { ...q, part: q.part.replace('boar', 'stag'), x, y: q.y + 24 - TALL };
      if (q.part === 'boar_body') return { ...q, part: 'stag_body', x, y: q.y + 24 - TALL + sunk };
      const head = HEADS[q.part] as SpritePart;
      return { ...q, part: head.id, x: x + 1, y: q.y + 24 - TALL - 25 + sunk };
    }),
  })),
};
