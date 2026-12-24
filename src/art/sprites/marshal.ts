/** The first Marshal sprite. The Marshal himself is drawn by `units/marshal.ts` now; `kit/parts.ts` still cuts the shared plate parts from this one. */
import { anim, at, frame, part, tones } from './build';
import type { SpriteDef, SpritePlacement } from './types';

const keys = {
  o: { ramp: 'outline', tone: 0 },
  W: { ramp: 'white', tone: 0 },
  ...tones('skinTan', 'klm'),
  ...tones('hairDark', 'hij'),
  ...tones('steel', 'ABCD'),
  ...tones('team', 'TUVX'),
  ...tones('leather', 'LMN'),
  ...tones('trimTemplars', 'GHI'),
  ...tones('wood', 'wxy'),
};

const parts = [
  part(
    'head',
    `
    ....kkkkk....
    ..kkkkkkkkl..
    .kkkkkkkkkll.
    .kkklllllllll
    kkllllllllllm
    klllllmmmmmmm
    lmmmllloolloo
    lmlmlllollllll
    lmmmllllllllm
    .mlhhhhhhhhhl
    .mhhhihhhhhhh
    .jhihhhhhhhh.
    ..jiihhhhhhh.
    ..jjiiihhhi..
    ....jjjiii...
  `,
  ),
  part(
    'torso',
    `
    ..A..............A....
    .ABA............ABA...
    .ABBBA..LLLL..ABBBC...
    ABBBBBALLLLLLABBBBCC..
    BBBBBBBMMMMMMBBBBCCCD.
    CBBBBCCBATTTUCCBBCCDD.
    DCCCCDDBATTTUUDCCCDD..
    .DDDD..BATTTUUBC.DDD..
    .......BATTUUVBC......
    .......BBTUUUVCC......
    .......BCTUUVVCD......
    .......NMMGGMMMN......
    ......CBBTUUVVCCD.....
    ......BBCTUUVVCDD.....
    .....ABCDTUUVVDCDD....
    .....BCDDTUUVVXDDD....
    .........TUUVVX.......
    .........UVVVX........
  `,
  ),
  part(
    'shield',
    `
    ABBBBBBBBC
    BTTTGGTTUD
    BTTTGHTUUD
    BTGGGHHHUD
    BTHHGHIIUD
    BTTUGHUUVD
    BTTUGHUUVD
    BTUUGIUVVD
    BTUUHIVVVD
    BUUVHIVVXD
    CUVVVVVVXD
    .CVVVVVXD.
    ..CDDDDD..
  `,
  ),
  part(
    'legs',
    `
    ...CBBBB..BBBBC...
    ...BBBCD..BBBCD...
    ..ABBCDD..ABCCD...
    ..ABBCD...ABBCD...
    ..AABCD...AABCDD..
    ..BBBCD....BBCDD..
    ..BBCDD....BBCCD..
    ..BBCD.....BBBCD..
    ..BCCD.....BBCCD..
    .BBCCDD....BBCCDD.
    .ABBBCCD...ABBBCCD
    BBBBCCDD...BBBBCCD
    CCCDDDD....CCCDDDD
  `,
  ),
  part(
    'cape',
    `
    ..UUUUUUUUUU..
    .TUUUUUUUUUUV.
    TUUUUUUUUUUVV.
    TUUUUUUUUUVVV.
    TUUUUUUUUVVVX.
    UUUUUUUUVVVXX.
    UUUUUUUVVVVX..
    UUUUUUVVVVXX..
    UUUUUVVVVXX...
    UVVVVVVVXX....
    VVVVVVXXX.....
    .VVXXXX.......
  `,
  ),
  part(
    'mace_rest',
    `
    CBBB........
    CBBBB.......
    DCBBB.......
    DCBBA.......
    .DCBA.......
    .DCBB.......
    .DCBB.......
    .CBBBA......
    .CABBBx.....
    ..CCCDwx....
    ......wx....
    ......BBA...
    .....BAAAB..
    ....CBAWABD.
    ....CBAAABD.
    ....DCBBBCD.
    .....DCCCD..
    ......D.D...
  `,
  ),
  part(
    'mace_up',
    `
    ...D.D...
    ..DBBBD..
    .CBAWABD.
    .CBAAABD.
    .CBAAABD.
    ..CBBBC..
    ...xwD...
    ...xw....
    ...xw....
    ..ABBA...
    .ABBBBC..
    .BBBCCD..
    .BBBCD...
    .BBBCD...
    .BBCDD...
    .BBCD....
    .BCCD....
    .BCDD....
    .CCD.....
  `,
  ),
  part(
    'mace_fwd',
    `
    ..............D.D.
    BBBBBA.......DBBBD
    BBBBBBABxwwwCBAWAB
    CCBBBBBBxwwwCBAAAB
    DDCCCCCD....DCBBBC
    .............DCCD.
  `,
  ),
  part(
    'mace_strike',
    `
    CBBB...........
    CBBBB..........
    DCBBBB.........
    .DCBBBA........
    ..DCBBBA.......
    ...DCBBBA......
    ....DCABBA.....
    .....DCCDxw....
    ..........xw...
    ..........xw...
    .........DBBBD.
    ........CBAWABD
    ........CBAAABD
    ........DCBBBCD
    .........DCCCD.
    ..........D.D..
  `,
  ),
  part(
    'legs_crouch',
    `
    ..CBBBBB..BBBBBC....
    .ABBBCDD..ABBCCDD...
    .ABBCDD....ABBCDD...
    ABBCDD......ABBCDD..
    AABCD........AABCD..
    BBBCD........BBBCD..
    BBCDD.........BBCD..
    BBCD..........BBCD..
    .ABBBCCD.....ABBBCCD
    BBBBCCDD.....BBBBCCD
    CCCDDDD......CCCDDDD
  `,
  ),
  part(
    'legs_stride',
    `
    ....CBBBBBBBC......
    ...ABBBCD.ABBCD....
    ..ABBCDD...ABBCD...
    .ABBCD......ABBCD..
    .ABCD........AABCD.
    ABCD..........BBCD.
    BCD...........BBCD.
    CBD...........BBCD.
    CDD..........ABBBCD
    .DD..........BBBBCCD
    ..............CCDDDD
  `,
  ),
  part(
    'legs_pass',
    `
    ...CBBBBBBC...
    ...BBBCDBBCD..
    ...ABBCDABCD..
    ...ABBCDABCD..
    ...AABCDBBCD..
    ...BBBCDABBCD.
    ...BBCD.BBBCDD
    ...BBCD.CCDD..
    ..ABBBCCD.....
    ..BBBBCCD.....
    ..CCCDDDD.....
  `,
  ),
  part(
    'legs_kneel',
    `
    ..CBBBBBBBC......
    .ABBBCDDABBCD....
    .ABBCDD..ABBCD...
    ABBCDD....ABBCD..
    ABBCD.....AABCD..
    ABCCDBBBCD.BBCD..
    .BCCCCCCDD.BBCD..
    ..DDDDDDD.ABBBCCD
    ..........BBBBCCD
    ..........CCCDDDD
  `,
  ),
  part(
    'cape_flow',
    `
    .....UUUUUUUU..
    ...TUUUUUUUUUV.
    .TUUUUUUUUUUVV.
    TUUUUUUUUUVVVX.
    UUUUUUUUUVVVXX.
    UUUUUUUVVVVXX..
    UUUUUVVVVXXX...
    VVVVVVVXXX.....
    XXXXXX.........
  `,
  ),
  part(
    'ward',
    `
    .....GGGGGG.....
    ...GGW....WGG...
    ..GW........WG..
    .GW..........WG.
    .G............G.
    G..............G
    G..............G
    G..............G
    G..............G
    G..............G
    G..............G
    .G............G.
    .GH..........HG.
    ..GH........HG..
    ...GGH....HGG...
    .....GGGGGG.....
  `,
  ),
  part(
    'spark',
    `
    ..W..
    .WGW.
    WGWGW
    .WGW.
    ..W..
  `,
  ),
  part(
    'heap',
    `
    .........................kkkkk....
    ..................BBBA..kkkkkkll..
    .........ABBBBBBBBTTTUBBkkkllllll.
    ....BBBBABBBCCCCCTTUUUVBhhhhhllmll
    ..ABBBCCBBCCCDDDDTUUVVVChhhhhhhhll
    .ABBCCDDCCDDDDDDUUVVVXXDjhhhhhhhh.
    ABBCCDD..UUUUVVVVVVXXXXX.jiiihhh..
    CCDDD..TUUUVVVVVVXXXXX....jjjii...
    .......VVVXXXXXXX.................
  `,
  ),
  part(
    'heap_shield',
    `
    ..ABBBBBBBC..
    .BTTTGGTTUUD.
    CDDDDDDDDDDDC
  `,
  ),
];

type Mace = 'mace_rest' | 'mace_up' | 'mace_fwd' | 'mace_strike';
const MACE_AT: Record<Mace, [number, number]> = {
  mace_rest: [33, 34],
  mace_up: [31, 9],
  mace_fwd: [33, 30],
  mace_strike: [33, 30],
};
type Legs = 'legs' | 'legs_crouch' | 'legs_stride' | 'legs_pass' | 'legs_kneel';
/** Legs part, its x, y, and how far the body above it sinks. */
const LEGS_AT: Record<Legs, [number, number, number]> = {
  legs: [17, 44, 0],
  legs_crouch: [16, 46, 2],
  legs_stride: [16, 46, 1],
  legs_pass: [19, 46, 1],
  legs_kneel: [16, 47, 3],
};

interface Pose {
  legs?: Legs;
  legsFlip?: boolean;
  /** Body shift (torso, head, arms, shield, cape). */
  dx?: number;
  dy?: number;
  /** Head shift on top of the body's. */
  hx?: number;
  hy?: number;
  mace?: Mace;
  maceFront?: boolean;
  /** Shield shift on top of the body's. */
  sx?: number;
  sy?: number;
  cape?: 'cape' | 'cape_flow';
  front?: SpritePlacement[];
}

function pose(o: Pose = {}): SpritePlacement[] {
  const [lp, lx, ly, sink] = [o.legs ?? 'legs', ...LEGS_AT[o.legs ?? 'legs']] as const;
  const dx = o.dx ?? 0;
  const dy = (o.dy ?? 0) + sink;
  const mace = o.mace ?? 'mace_rest';
  const [mx, my] = MACE_AT[mace];
  const capeAt = o.cape === 'cape_flow' ? at('cape_flow', 10 + dx, 31 + dy) : at('cape', 13 + dx, 31 + dy);
  const maceAt = at(mace, mx + dx, my + dy);
  return [
    capeAt,
    ...(o.maceFront ? [] : [maceAt]),
    at(lp, lx, ly, o.legsFlip ?? false),
    at('torso', 14 + dx, 28 + dy),
    at('head', 21 + dx + (o.hx ?? 0), 15 + dy + (o.hy ?? 0)),
    at('shield', 13 + dx + (o.sx ?? 0), 32 + dy + (o.sy ?? 0)),
    ...(o.maceFront ? [maceAt] : []),
    ...(o.front ?? []),
  ];
}

const rest = pose();
const breathe = pose({ dy: 1, hy: 0 });
const crouch = pose({ legs: 'legs_crouch' });
const heap = [at('heap', 10, 48), at('heap_shield', 6, 53)];

export const marshal: SpriteDef = {
  unit: 'marshal',
  keys,
  parts,
  size: { w: 64, h: 60 },
  anchor: { x: 26, y: 58 },
  anims: {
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
        frame(pose({ legs: 'legs_stride', dx: 1, cape: 'cape_flow' })),
        frame(pose({ legs: 'legs_stride', dx: 1, dy: -1, cape: 'cape_flow' })),
        frame(pose({ legs: 'legs_pass', dx: 1, dy: -2, cape: 'cape_flow' })),
        frame(pose({ legs: 'legs_pass', dx: 1, dy: -1, cape: 'cape_flow' })),
        frame(pose({ legs: 'legs_stride', legsFlip: true, dx: 1, cape: 'cape_flow' })),
        frame(pose({ legs: 'legs_stride', legsFlip: true, dx: 1, dy: -1, cape: 'cape_flow' })),
        frame(pose({ legs: 'legs_pass', legsFlip: true, dx: 1, dy: -2, cape: 'cape_flow' })),
        frame(pose({ legs: 'legs_pass', legsFlip: true, dx: 1, dy: -1, cape: 'cape_flow' })),
      ],
      true,
    ),
    attack: anim(
      [
        frame(rest),
        frame(pose({ legs: 'legs_crouch', mace: 'mace_fwd', dx: -1, sx: 1 })),
        frame(pose({ mace: 'mace_up', dx: -2, hx: -1, sx: 2 }), 2),
        frame(pose({ mace: 'mace_fwd', dx: 1, maceFront: true })),
        frame(pose({ legs: 'legs_crouch', mace: 'mace_strike', dx: 3, hx: 1, maceFront: true }), 2),
        frame(pose({ legs: 'legs_crouch', mace: 'mace_strike', dx: 2, hx: 1, maceFront: true }), 2),
        frame(pose({ legs: 'legs_crouch', dx: 1 })),
        frame(rest, 2),
      ],
      false,
      4,
    ),
    cast: anim(
      [
        frame(rest),
        frame(pose({ legs: 'legs_crouch', sx: 2 })),
        frame(pose({ sx: 4, sy: -4, hx: -1 })),
        frame(pose({ sx: 4, sy: -5, hx: -1, front: [at('spark', 23, 28)] })),
        frame(pose({ sx: 4, sy: -5, hx: -1, front: [at('ward', 15, 22)] }), 2),
        frame(pose({ sx: 4, sy: -5, hx: -1, front: [at('ward', 15, 22)] }), 2),
        frame(pose({ sx: 3, sy: -3, front: [at('spark', 19, 24), at('spark', 30, 34)] })),
        frame(rest, 2),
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
        frame(crouch),
        frame(pose({ legs: 'legs_crouch', sx: 3, sy: -3 })),
        frame(pose({ legs: 'legs_crouch', sx: 4, sy: -6, hx: -1 }), 2),
        frame(pose({ legs: 'legs_crouch', dx: -1, sx: 4, sy: -6, hx: -1 }), 2),
        frame(pose({ legs: 'legs_crouch', sx: 4, sy: -6, hx: -1 }), 2),
        frame(pose({ legs: 'legs_crouch', sx: 2, sy: -3 })),
      ],
      false,
    ),
    death: anim(
      [
        frame(pose({ dx: -2, hx: -2, hy: 1 })),
        frame(pose({ legs: 'legs_crouch', dx: -3, hx: -2, hy: 1 })),
        frame(pose({ legs: 'legs_kneel', dx: -2, hx: 1, hy: 2, mace: 'mace_strike' }), 2),
        frame(pose({ legs: 'legs_kneel', dx: -1, dy: 1, hx: 2, hy: 3, mace: 'mace_strike' }), 2),
        frame(heap.map((p) => ({ ...p, y: p.y - 2 }))),
        frame(heap, 6),
      ],
      false,
    ),
    dodge: anim(
      [
        frame(crouch),
        frame(pose({ legs: 'legs_crouch', dx: -2, hx: -1 })),
        frame(pose({ legs: 'legs_pass', dx: -3, dy: -2, hx: -1, cape: 'cape_flow' })),
        frame(pose({ legs: 'legs_crouch', dx: -2 })),
        frame(pose({ legs: 'legs_crouch', dx: -1 })),
        frame(rest),
      ],
      false,
    ),
    // Stunned: slumped on bent knees, swaying, the head lolling (a loop).
    stunned: anim(
      [
        frame(pose({ legs: 'legs_crouch', dy: 1, hx: 1, hy: 1 }), 3),
        frame(pose({ legs: 'legs_crouch', dx: -1, dy: 1, hy: 2 }), 3),
        frame(pose({ legs: 'legs_crouch', dx: -1, dy: 1, hx: -1, hy: 1 }), 3),
        frame(pose({ legs: 'legs_crouch', dy: 1, hy: 2 }), 3),
        frame(pose({ legs: 'legs_crouch', dx: 1, dy: 1, hx: 1, hy: 1 }), 3),
        frame(pose({ legs: 'legs_crouch', dx: 1, dy: 1, hy: 2 }), 3),
      ],
      true,
    ),
    victory: anim(
      [
        frame(rest),
        frame(crouch),
        frame(pose({ mace: 'mace_up', dy: -1, maceFront: false }), 2),
        frame(pose({ mace: 'mace_up', dy: -2, hy: -1 }), 2),
        frame(pose({ mace: 'mace_up', dy: -1 }), 2),
        frame(pose({ mace: 'mace_up', dy: -2, hy: -1 }), 3),
      ],
      false,
    ),
  },
};
