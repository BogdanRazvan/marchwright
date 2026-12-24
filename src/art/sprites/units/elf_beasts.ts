/**
 * What grows and runs with the 2 and 3 star elves: the older oaks, the World Tree's sapling, the
 * Beastcaller's and the Lord of the Hunt's boars. All are made from the Oakheart's and the wild boar's
 * drawings, so each line moves alike.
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
