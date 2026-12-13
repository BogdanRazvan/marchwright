/**
 * The black cat (the Coven, the Hearth Witch's familiar, spec 0115): a lean cat with its tail up, facing
 * right, violet eyes, a team coloured collar with a bone charm. Built like the wild boar (a body, a head
 * and four legs posed into frames), at a cat's size.
 *
 * Fur in a b c (light to dark, r for the far legs), the eye in g h, the collar in x y, the charm in w.
 */
import { anim, at, frame, part, tones } from '../build';
import type { SpriteDef, SpriteFrame, SpritePart } from '../types';

const LEGS: Record<string, string> = {
  stand: `
    ..ab..
    ..ab..
    ..ab..
    ..ab..
    ..ab..
    ..ab..
    ..abb.
  `,
  fwd: `
    ..ab..
    ..ab..
    ...ab.
    ...ab.
    ....ab
    ....ab
    ....ab
  `,
  back: `
    ..ab..
    ..ab..
    .ab...
    .ab...
    ab....
    ab....
    ab....
  `,
  tuck: `
    ..ab..
    ..ab..
    ...ab.
    ..ab..
    .abb..
  `,
  up: `
    ..ab..
    ...abb
    ....ab
  `,
};

const HEAD = `
  ..a...a....
  .aba.aba...
  .abbbbbba..
  abbbbbbbba.
  abbbbbhgba.
  abbbbbbbbbb
  xxxxxbbbcc.
  yyyyywbcc..
  .yyyw......
`;

const leg = (id: string, rows: string, far: boolean): SpritePart =>
  part(id, far ? rows.replace(/a/g, 'r').replace(/b/g, 'c') : rows);

const PARTS: SpritePart[] = [
  part(
    'cat_body',
    `
    ..c...................
    .cb...................
    .cb...................
    ..cb..................
    ..cb.....aaaaaaaa.....
    ...cbaaaaabbbbbbbaa...
    ....abbbbbbbbbbbbbxxx.
    ...abbbbbbbbbbbbbxxxxw
    ...bbbbbbbbbbbbbbyyyyw
    ...bbbbbbbbbbbbbbbyyy.
    ....cbbbbbbbbbbbbbyy..
    .....ccccbbbbbbccc....
    `,
  ),
  part('cat_head', HEAD),
  part('cat_head_low', HEAD),
  part('cat_head_up', HEAD),
  part('cat_head_dead', HEAD.replace('hg', 'cc')),
  ...Object.entries(LEGS).flatMap(([k, rows]) => [
    leg(`cat_n_${k}`, rows, false),
    leg(`cat_f_${k}`, rows, true),
  ]),
];

type Leg = 'stand' | 'fwd' | 'back' | 'tuck' | 'up';
type Head = '' | '_low' | '_up' | '_dead';

interface Pose {
  /** Whole figure moved right. */
  readonly x?: number;
  /** Body and head lowered (the legs stay). */
  readonly drop?: number;
  /** Body, head and legs raised off the ground. */
  readonly lift?: number;
  readonly head?: Head;
  /** Head moved on the neck. */
  readonly hx?: number;
  readonly hy?: number;
  /** Far fore, near fore, far hind, near hind. */
  readonly legs?: readonly [Leg, Leg, Leg, Leg];
  readonly hold?: number;
  readonly flash?: boolean;
}

/** One frame: far legs, body, near legs, then the head over the shoulder. */
function pose(p: Pose): SpriteFrame {
  const x = 8 + (p.x ?? 0);
  const ly = 20 - (p.lift ?? 0);
  const y = ly - 9 + (p.drop ?? 0);
  const [ff, nf, fh, nh] = p.legs ?? ['stand', 'stand', 'stand', 'stand'];
  const headY = p.head === '_low' ? 2 : p.head === '_up' ? -2 : 0;
  return frame(
    [
      at(`cat_f_${fh}`, x + 3, ly),
      at(`cat_f_${ff}`, x + 14, ly),
      at(`cat_n_${nh}`, x + 5, ly),
      at('cat_body', x, y),
      at(`cat_n_${nf}`, x + 16, ly),
      at(`cat_head${p.head ?? ''}`, x + 18 + (p.hx ?? 0), y - 4 + headY + (p.hy ?? 0)),
    ],
    p.hold,
    p.flash,
  );
}

export const blackCat: SpriteDef = {
  unit: 'black_cat',
  keys: {
    ...tones('night', 'abc'),
    r: { ramp: 'night', tone: 1 },
    ...tones('magic', 'hg'),
    x: { ramp: 'team', tone: 1 },
    y: { ramp: 'team', tone: 2 },
    w: { ramp: 'linen', tone: 1 },
  },
  parts: PARTS,
  size: { w: 44, h: 32 },
  anchor: { x: 20, y: 28 },
  anims: {
    idle: anim(
      [
        pose({ hold: 4 }),
        pose({ hy: 1, hold: 3 }),
        pose({ drop: 1, hold: 4 }),
        pose({ drop: 1, hy: 1, hold: 3 }),
        pose({ drop: 1, hold: 2 }),
        pose({ hold: 2 }),
      ],
      true,
    ),
    run: anim(
      [
        pose({ legs: ['fwd', 'fwd', 'back', 'back'], lift: 2, head: '_low', hy: -1 }),
        pose({ legs: ['stand', 'fwd', 'back', 'back'], lift: 1, head: '_low' }),
        pose({ legs: ['back', 'stand', 'tuck', 'back'], drop: 1, head: '_low' }),
        pose({ legs: ['back', 'back', 'fwd', 'tuck'], lift: 1, head: '_low' }),
        pose({ legs: ['tuck', 'back', 'fwd', 'fwd'], lift: 2, head: '_low', hy: -1 }),
        pose({ legs: ['tuck', 'tuck', 'fwd', 'fwd'], lift: 1, head: '_low' }),
        pose({ legs: ['fwd', 'tuck', 'stand', 'fwd'], drop: 1, head: '_low' }),
        pose({ legs: ['fwd', 'fwd', 'back', 'stand'], lift: 1, head: '_low' }),
      ],
      true,
    ),
    attack: anim(
      [
        pose({ x: -2, head: '_low', drop: 1 }),
        pose({ x: -3, head: '_low', drop: 2, hold: 2 }),
        pose({ x: 2, legs: ['fwd', 'up', 'back', 'back'], lift: 2 }),
        pose({ x: 4, hx: 1, legs: ['fwd', 'up', 'back', 'back'], lift: 1 }),
        pose({ x: 4, head: '_up', legs: ['fwd', 'fwd', 'back', 'back'], hold: 2 }),
        pose({ x: 3 }),
        pose({ x: 1 }),
        pose({}),
      ],
      false,
      3,
    ),
    cast: anim(
      [
        pose({ head: '_low' }),
        pose({ head: '_low', drop: 1, hold: 2 }),
        pose({ head: '_low', drop: 2, legs: ['stand', 'tuck', 'stand', 'stand'] }),
        pose({ x: 2, lift: 2, legs: ['fwd', 'fwd', 'back', 'back'] }),
        pose({ x: 3, head: '_up', legs: ['fwd', 'up', 'stand', 'stand'], hold: 3 }),
        pose({ x: 1, head: '_up' }),
        pose({}),
      ],
      false,
      3,
    ),
    hit: anim(
      [
        pose({ x: -2, head: '_up', flash: true }),
        pose({ x: -3, head: '_up', hold: 2 }),
        pose({ x: -2, head: '_up' }),
        pose({ x: -1 }),
        pose({ x: -1 }),
        pose({}),
      ],
      false,
    ),
    guard: anim(
      [
        pose({ head: '_low' }),
        pose({ head: '_low', drop: 1, x: -1 }),
        pose({ head: '_low', drop: 2, x: -2, hold: 3 }),
        pose({ head: '_low', drop: 1, x: -1 }),
        pose({ head: '_low' }),
        pose({}),
      ],
      false,
    ),
    death: anim(
      [
        pose({ x: -1, head: '_up' }),
        pose({ x: -1, head: '_up', hold: 2 }),
        pose({ drop: 2, legs: ['fwd', 'tuck', 'stand', 'stand'], head: '_low' }),
        pose({ drop: 4, legs: ['fwd', 'fwd', 'back', 'fwd'], head: '_dead', hy: 1 }),
        pose({ drop: 5, legs: ['fwd', 'fwd', 'back', 'fwd'], head: '_dead', hy: 2, hold: 2 }),
        pose({ drop: 5, legs: ['fwd', 'fwd', 'back', 'fwd'], head: '_dead', hy: 2, hold: 4 }),
      ],
      false,
    ),
    dodge: anim(
      [
        pose({ drop: 1, head: '_low' }),
        pose({ x: -3, lift: 2, legs: ['tuck', 'tuck', 'tuck', 'tuck'] }),
        pose({ x: -6, lift: 3, legs: ['fwd', 'fwd', 'fwd', 'fwd'] }),
        pose({ x: -6, drop: 1 }),
        pose({ x: -3, legs: ['fwd', 'stand', 'back', 'stand'] }),
        pose({}),
      ],
      false,
    ),
    victory: anim(
      [
        pose({}),
        pose({ drop: 1, head: '_low' }),
        pose({ head: '_up', hy: -1, legs: ['stand', 'up', 'stand', 'stand'], hold: 3 }),
        pose({ head: '_up', hold: 2 }),
        pose({ head: '_up', hy: -1, legs: ['up', 'stand', 'stand', 'stand'], hold: 3 }),
        pose({ head: '_up', hold: 2 }),
        pose({ head: '_up', hy: -1, hold: 2 }),
      ],
      false,
    ),
    stunned: anim(
      [
        pose({ drop: 1, head: '_low', hold: 3 }),
        pose({ drop: 1, head: '_low', hx: -1, hold: 3 }),
        pose({ drop: 2, head: '_low', hx: -1, hold: 3 }),
        pose({ drop: 2, head: '_low', hold: 3 }),
        pose({ drop: 2, head: '_low', hx: 1, hold: 3 }),
        pose({ drop: 1, head: '_low', hx: 1, hold: 3 }),
      ],
      true,
    ),
  },
};
