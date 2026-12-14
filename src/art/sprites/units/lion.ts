/**
 * The Grand Carnival's lions (spec 0119): a long tawny cat facing right, a full mane round the face,
 * a tufted tail, a team coloured collar under the chin and a circus blanket with gold fringe. Built like the black cat (a body, a head
 * and four legs posed into frames), at a big cat's size; the great lion is taller with a fuller mane.
 *
 * Fur in a b c (light to dark, r for the far legs), the mane in d e f, the eye and nose in g n, the
 * collar and blanket in x y, the buckle and fringe in w.
 */
import { anim, at, frame, part, tones } from '../build';
import type { SpriteDef, SpriteFrame, SpritePart } from '../types';

const LEGS: Record<string, string> = {
  stand: `
    .abb..
    .abb..
    .abb..
    .abb..
    .abb..
    .abb..
    .abb..
    .abb..
    .abb..
    .abbbc
  `,
  fwd: `
    .abb..
    .abb..
    ..abb.
    ..abb.
    ...abb
    ...abb
    ...abb
    ...abb
    ...abb
    ...abbc
  `,
  back: `
    ..abb.
    ..abb.
    .abb..
    .abb..
    abb...
    abb...
    abb...
    abb...
    abb...
    abbc..
  `,
  tuck: `
    .abb..
    .abb..
    ..abb.
    ..abb.
    .abb..
    abbc..
  `,
  up: `
    .abb..
    ..abbc
    ...abc
  `,
};

const BODY = `
  .......aaaawwwwwwwwaaaaa...
  .....aabbbxxxxxxxxxxbbbaa.
  ...ccabbbbxxxxxxxxxxbbbbba
  ..c.abbbbbxyyyyyyyyxbbbbbb
  ..c.bbbbbbyyyyyyyyyybbbbbb
  ..c.bbbbbbwywywywywwbbbbbb
  .fc.bbbbbbbbbbbbbbbbbbbbbbb
  fff.cbbbbbbbbbbbbbbbbbbbbbb
  fff..cbbbbbbbbbbbbbbbbbbbbc
  .f....ccbbbbbbbbbbbbbbbbbc.
  ........cccbbbbbbbbbbccc...
`;

const HEAD = `
  ....dddd......
  ..ddeeeedd....
  .deeefeeeeb...
  deefeeeebbbb..
  deeeeeebbbbbb.
  deefeeebbbgbb.
  deeeeeebbbbbaa
  deefeeebbbbann
  .deeeeebbbaaa.
  .deefeeecbaan.
  ..deeeeexxcc..
  ..deeexxyyw...
  ...deeyyyy....
  ....ddd.......
`;

const HEAD_GREAT = `
  .....ddddd......
  ...dddeeeeedd...
  ..deeeeffeeeedb.
  .deefeeeeeeebbb.
  deeeefeeeebbbbb.
  deefeeeeebbbbbbb
  deeeeefeebbbgbbb
  deefeeeeebbbbbaa
  deeeefeeebbbbann
  .deefeeeebbbaaa.
  .deeeeefeecbaan.
  ..deefeeeexxcc..
  ..deeeeexxyyw...
  ...deefeyyyy....
  ....deeeee......
  .....dddd.......
`;

/** Repeats row `at` of a part `n` more times: taller legs and a deeper body for the great lion. */
function grow(p: SpritePart, at: number, n: number): SpritePart {
  const row = p.rows[at] ?? '';
  return { id: p.id, rows: [...p.rows.slice(0, at), ...new Array<string>(n).fill(row), ...p.rows.slice(at)] };
}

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

/** A lion sprite; `great` grows the legs and body two rows and gives it the fuller mane. */
export function lion(unit: string, keys: SpriteDef['keys'], great: boolean): SpriteDef {
  const extra = great ? 2 : 0;
  const head = great ? HEAD_GREAT : HEAD;
  const body = grow(part('lion_body', BODY), 5, extra);
  const bodyH = body.rows.length;
  const legH = 10 + extra;
  /** How far the head top sits above the body top. */
  const headRise = great ? 9 : 8;
  const legTop = 6 + headRise + bodyH - 3;

  const leg = (id: string, rows: string, far: boolean): SpritePart => {
    const p = part(id, far ? rows.replace(/a/g, 'r').replace(/b/g, 'c') : rows);
    return p.rows.length >= 9 ? grow(p, 2, extra) : p;
  };
  const parts: SpritePart[] = [
    body,
    part('lion_head', head),
    part('lion_head_low', head),
    part('lion_head_up', head),
    part('lion_head_dead', head.replace('gb', 'cb')),
    ...Object.entries(LEGS).flatMap(([k, rows]) => [
      leg(`lion_n_${k}`, rows, false),
      leg(`lion_f_${k}`, rows, true),
    ]),
  ];

  /** One frame: far legs, body, near legs, then the maned head over the shoulder. */
  const pose = (p: Pose): SpriteFrame => {
    const x = 8 + (p.x ?? 0);
    const ly = legTop - (p.lift ?? 0);
    const y = ly - (bodyH - 3) + (p.drop ?? 0);
    const [ff, nf, fh, nh] = p.legs ?? ['stand', 'stand', 'stand', 'stand'];
    const headY = p.head === '_low' ? 2 : p.head === '_up' ? -2 : 0;
    return frame(
      [
        at(`lion_f_${fh}`, x + 5, ly),
        at(`lion_f_${ff}`, x + 19, ly),
        at(`lion_n_${nh}`, x + 7, ly),
        at('lion_body', x, y),
        at(`lion_n_${nf}`, x + 21, ly),
        at(`lion_head${p.head ?? ''}`, x + 19 + (p.hx ?? 0), y - headRise + headY + (p.hy ?? 0)),
      ],
      p.hold,
      p.flash,
    );
  };

  // The traced outline adds a row under the paws.
  const anchorY = legTop + legH + 1;
  return {
    unit,
    keys: {
      ...tones('gold', 'abc'),
      r: { ramp: 'gold', tone: 3 },
      ...keys,
      x: { ramp: 'team', tone: 1 },
      y: { ramp: 'team', tone: 2 },
      w: { ramp: 'gold', tone: 0 },
    },
    parts,
    size: { w: 52, h: anchorY + 2 },
    anchor: { x: 24, y: anchorY },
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
}
