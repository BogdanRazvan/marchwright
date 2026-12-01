/** The first Genin, hand drawn (spec 0026). No unit uses it any more (the Genin is on the kit now); the kit derives its slash arc and death heap from these parts. */
import { anim, at, frame, part, tones } from './build';
import type { SpriteDef, SpritePlacement } from './types';

const keys = {
  o: { ramp: 'outline', tone: 0 },
  W: { ramp: 'white', tone: 0 },
  ...tones('skinTan', 'klm'),
  ...tones('night', 'ABC'),
  ...tones('team', 'TUVX'),
  ...tones('trimEmpire', 'RSY'),
  ...tones('leather', 'LMN'),
  ...tones('steel', 'stuv'),
};

const parts = [
  part(
    'head',
    `
    ...AAAAA....
    ..AAAAAABB..
    .AAABBBBBBB.
    .AABBBBBBBBC
    AABBkkkkkllB
    ABBklllollol
    ABBkllllllmC
    ABBBBBBBBBBC
    ABBBBBBBBBC.
    .BBBBBBBBCC.
    .CBBBBBBCC..
    ..CCCCCC....
  `,
  ),
  part(
    'torso',
    `
    ..TTTUUUUUV...
    .TUUUUUUUUVV..
    TUUUUUUUUVVX..
    .ABBBBBBBBBC..
    AABBBBBBBBBCC.
    ABBBBABBBBBCC.
    ABBBBABBBBCC..
    .ABBBABBBBCC..
    .ABBBABBBBC...
    .RRRRSSSSYY...
    .ABBBBBBBBC...
    .ABBBBBBBCC...
    ..BBBBBBBCC...
    ..BCC.BBCC....
  `,
  ),
  part(
    'scarf',
    `
    TUUUU....
    .UUUUUVV.
    ...UUVVVX
    ....VVVX.
    .....VX..
  `,
  ),
  part(
    'scarf_flow',
    `
    TUUUUUUU.........
    ..UUUUUUVVVV.....
    .....UUVVVVXXX...
    .........VVVXXXX.
    .............XXX.
  `,
  ),
  part(
    'legs',
    `
    ..ABBBBBBBC.....
    ..ABBBCABBBC....
    ..ABBBCABBBC....
    .ABBBC..ABBC....
    .ABBC....ABBC...
    .ABBC....ABBC...
    ABBC......ABBC..
    ABBC......ABBC..
    LMMN......LMMN..
    LMMN......LMMN..
    LMMN......LMMN..
    AABC......AABC..
    AABBC.....AABBC.
    BBBCCC....BBBCCC
  `,
  ),
  part(
    'legs_crouch',
    `
    ..ABBBBBBBBC......
    .ABBBCC.ABBBC.....
    ABBBC.....ABBBC...
    ABBC........ABBC..
    LMMN.........LMMN.
    LMMN.........LMMN.
    LMMN.........LMMN.
    AABC.........AABC.
    AABBC........AABBC
    BBBCCC.......BBBCCC
  `,
  ),
  part(
    'legs_stride',
    `
    ....ABBBBBBC.......
    ...ABBBC.ABBBC.....
    ..ABBC.....ABBC....
    .ABBC.......ABBC...
    .LMN.........LMMN..
    LMN...........LMMN.
    LMN...........LMMN.
    ABC...........AABC.
    BBC...........AABBC
    .CC...........BBBCCC
  `,
  ),
  part(
    'legs_kneel',
    `
    ..ABBBBBBBC.....
    .ABBBCCABBBC....
    ABBBC...ABBC....
    ABBC.....ABBC...
    LMMNBBBC.LMMN...
    .CCCCCCC.LMMN...
    .........AABC...
    .........AABBC..
    .........BBBCCC.
  `,
  ),
  part(
    'arm_near',
    `
    ABB
    ABB
    ABC
    ABC
    LMN
    kll
  `,
  ),
  part(
    'sword_rest',
    `
    ABB..........
    ABBC.........
    ABBC.........
    .ABC.........
    .ABBC........
    .LMMN........
    .kllRs.......
    ...RRts......
    ......ts.....
    .......ts....
    ........ts...
    .........tu..
    ..........u..
  `,
  ),
  part(
    'sword_up',
    `
    s.........
    ts........
    .ts.......
    ..ts......
    ...ts.....
    ....tu....
    .....RR...
    .....kl...
    ....ABB...
    ....ABBC..
    ...ABBC...
    ...ABC....
    ..ABBC....
    ..ABC.....
  `,
  ),
  part(
    'sword_slash',
    `
    ABBBBBC.................
    ABBBBBBCLklRRssssssssst.
    .CCCCCC..lmRRtttttttttu.
  `,
  ),
  part(
    'arc',
    `
    .....WWs.....
    ........Ws...
    ..........Ws.
    ...........s.
    ...........W.
    ..........Ws.
    ........Ws...
  `,
  ),
  part(
    'heap',
    `
    .........................AAAAA..
    ...............TTUUUUV..AABBBBB.
    ....LMN..ABBBBBBBBBBBBRRSBBkkolC
    ..AABBNNBBBBBBBBBBBBBBRSSBBBBBBC
    .AABBBCCCCCCCCCCCCCCCCCCCBBBBBC.
  `,
  ),
  part(
    'sword_dropped',
    `
    RRssssssssttu
    RRtttttttttu.
  `,
  ),
];

type Sword = 'sword_rest' | 'sword_up' | 'sword_slash';
const SWORD_AT: Record<Sword, [number, number]> = {
  sword_rest: [31, 31],
  sword_up: [27, 14],
  sword_slash: [24, 31],
};
type Legs = 'legs' | 'legs_crouch' | 'legs_stride' | 'legs_kneel';
const LEGS_AT: Record<Legs, [number, number, number]> = {
  legs: [18, 43, 0],
  legs_crouch: [17, 47, 4],
  legs_stride: [16, 47, 4],
  legs_kneel: [18, 48, 5],
};

interface Pose {
  legs?: Legs;
  flip?: boolean;
  dx?: number;
  dy?: number;
  hx?: number;
  hy?: number;
  sword?: Sword;
  swordFront?: boolean;
  scarf?: 'scarf' | 'scarf_flow';
  /** Lifts the whole figure, legs too (a hop). */
  lift?: number;
  front?: SpritePlacement[];
}

function pose(o: Pose = {}): SpritePlacement[] {
  const lp = o.legs ?? 'legs';
  const [lx, ly, sink] = LEGS_AT[lp];
  const dx = o.dx ?? 0;
  const lift = o.lift ?? 0;
  const dy = (o.dy ?? 0) + sink - lift;
  const sword = o.sword ?? 'sword_rest';
  const [wx, wy] = SWORD_AT[sword];
  const swordAt = at(sword, wx + dx, wy + dy);
  const scarf = o.scarf === 'scarf_flow' ? at('scarf_flow', 6 + dx, 30 + dy) : at('scarf', 13 + dx, 31 + dy);
  return [
    scarf,
    ...(o.swordFront ? [] : [swordAt]),
    at(lp, lx, ly - lift, o.flip ?? false),
    at('torso', 19 + dx, 30 + dy),
    at('head', 21 + dx + (o.hx ?? 0), 19 + dy + (o.hy ?? 0)),
    at('arm_near', 21 + dx, 34 + dy),
    ...(o.swordFront ? [swordAt] : []),
    ...(o.front ?? []),
  ];
}

const rest = pose();
const breathe = pose({ dy: 1 });
const ready = pose({ legs: 'legs_crouch' });
const heap = [at('heap', 12, 51), at('sword_dropped', 44, 54)];

export const geninPilot: SpriteDef = {
  unit: 'genin',
  keys,
  parts,
  size: { w: 64, h: 60 },
  anchor: { x: 26, y: 58 },
  anims: {
    // A parts source, never shown in battle: the daze is its rest pose.
    stunned: anim([frame(rest, 4)], true),
    idle: anim(
      [
        frame(rest, 3),
        frame(rest, 2),
        frame(breathe, 2),
        frame(breathe, 3),
        frame(breathe, 2),
        frame(rest, 2),
      ],
      true,
    ),
    run: anim(
      [
        frame(pose({ legs: 'legs_stride', dx: 2, scarf: 'scarf_flow' })),
        frame(pose({ legs: 'legs_stride', dx: 2, dy: -1, scarf: 'scarf_flow' })),
        frame(pose({ legs: 'legs_crouch', dx: 2, dy: -3, scarf: 'scarf_flow' })),
        frame(pose({ legs: 'legs_crouch', dx: 2, dy: -2, scarf: 'scarf_flow' })),
        frame(pose({ legs: 'legs_stride', flip: true, dx: 2, scarf: 'scarf_flow' })),
        frame(pose({ legs: 'legs_stride', flip: true, dx: 2, dy: -1, scarf: 'scarf_flow' })),
        frame(pose({ legs: 'legs_crouch', flip: true, dx: 2, dy: -3, scarf: 'scarf_flow' })),
        frame(pose({ legs: 'legs_crouch', flip: true, dx: 2, dy: -2, scarf: 'scarf_flow' })),
      ],
      true,
    ),
    attack: anim(
      [
        frame(ready),
        frame(pose({ legs: 'legs_crouch', sword: 'sword_up', dx: -1 })),
        frame(pose({ legs: 'legs_crouch', sword: 'sword_up', dx: -2, hx: -1 })),
        frame(
          pose({ legs: 'legs_stride', sword: 'sword_slash', dx: 2, swordFront: true, scarf: 'scarf_flow' }),
        ),
        frame(
          pose({
            legs: 'legs_stride',
            sword: 'sword_slash',
            dx: 4,
            hx: 1,
            swordFront: true,
            scarf: 'scarf_flow',
            front: [at('arc', 46, 26)],
          }),
          2,
        ),
        frame(pose({ legs: 'legs_stride', sword: 'sword_slash', dx: 4, hx: 1, swordFront: true }), 2),
        frame(pose({ legs: 'legs_crouch', dx: 2 })),
        frame(ready, 2),
      ],
      false,
      4,
    ),
    cast: anim(
      [
        frame(ready),
        frame(pose({ legs: 'legs_crouch', sword: 'sword_up', dx: -2, hx: -1 })),
        frame(pose({ legs: 'legs_crouch', sword: 'sword_up', dx: -3, dy: -2, hx: -1 }), 2),
        frame(
          pose({ legs: 'legs_stride', sword: 'sword_slash', dx: 3, swordFront: true, scarf: 'scarf_flow' }),
        ),
        frame(
          pose({
            legs: 'legs_stride',
            sword: 'sword_slash',
            dx: 5,
            hx: 1,
            swordFront: true,
            scarf: 'scarf_flow',
            front: [at('arc', 47, 25), at('arc', 43, 30)],
          }),
          2,
        ),
        frame(
          pose({
            legs: 'legs_stride',
            sword: 'sword_slash',
            dx: 5,
            swordFront: true,
            front: [at('arc', 47, 27)],
          }),
        ),
        frame(pose({ legs: 'legs_crouch', dx: 2 })),
        frame(ready, 2),
      ],
      false,
      4,
    ),
    hit: anim(
      [
        frame(pose({ dx: -2, hx: -2, hy: 1 }), 1, true),
        frame(pose({ dx: -2, hx: -2, hy: 1 })),
        frame(pose({ legs: 'legs_crouch', dx: -2, hx: -1 }), 2),
        frame(pose({ legs: 'legs_crouch', dx: -1 })),
        frame(pose({ dx: -1 })),
        frame(rest),
      ],
      false,
    ),
    guard: anim(
      [
        frame(ready),
        frame(pose({ legs: 'legs_crouch', sword: 'sword_up', dx: -1 })),
        frame(pose({ legs: 'legs_crouch', sword: 'sword_up', dx: -2, hx: -1 }), 2),
        frame(pose({ legs: 'legs_crouch', sword: 'sword_up', dx: -3, hx: -1 }), 2),
        frame(pose({ legs: 'legs_crouch', sword: 'sword_up', dx: -2, hx: -1 }), 2),
        frame(ready),
      ],
      false,
    ),
    death: anim(
      [
        frame(pose({ dx: -2, hx: -2, hy: 1 })),
        frame(pose({ legs: 'legs_crouch', dx: -3, hx: -2, hy: 1 })),
        frame(pose({ legs: 'legs_kneel', dx: -2, hx: 1, hy: 2 }), 2),
        frame(pose({ legs: 'legs_kneel', dx: -1, dy: 1, hx: 2, hy: 3, sword: 'sword_slash' }), 2),
        frame(heap.map((p) => ({ ...p, y: p.y - 2 }))),
        frame(heap, 6),
      ],
      false,
    ),
    dodge: anim(
      [
        frame(ready),
        frame(pose({ legs: 'legs_crouch', dx: -3, hx: -1, scarf: 'scarf_flow' })),
        frame(pose({ legs: 'legs_crouch', dx: -4, dy: -1, lift: 4, hx: -1, scarf: 'scarf_flow' })),
        frame(pose({ legs: 'legs_crouch', dx: -4, lift: 2, scarf: 'scarf_flow' })),
        frame(pose({ legs: 'legs_crouch', dx: -2 })),
        frame(rest),
      ],
      false,
    ),
    victory: anim(
      [
        frame(rest),
        frame(ready),
        frame(pose({ sword: 'sword_up', dy: -1 }), 2),
        frame(pose({ sword: 'sword_up', dy: -2, hy: -1 }), 2),
        frame(pose({ sword: 'sword_up', dy: -1 }), 2),
        frame(pose({ sword: 'sword_up', dy: -2, hy: -1 }), 3),
      ],
      false,
    ),
  },
};
