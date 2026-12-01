/** The Archmage pilot drawing (spec 0026). The unit is gone (mages removed); the kit derives its robes, book and wand from these parts. */
import { anim, at, frame, part, tones } from './build';
import type { SpriteDef, SpritePlacement } from './types';

const keys = {
  o: { ramp: 'outline', tone: 0 },
  W: { ramp: 'white', tone: 0 },
  ...tones('skinLight', 'klm'),
  ...tones('hairGrey', 'hij'),
  ...tones('team', 'TUVX'),
  ...tones('trimMages', 'PQRS'),
  ...tones('leather', 'LMN'),
  ...tones('gold', 'GH'),
  ...tones('wood', 'wx'),
  ...tones('cloth', 'cd'),
  ...tones('magic', 'aEF'),
};

const parts = [
  part(
    'hat',
    `
    .TU..............
    .TUV.............
    ..UUV............
    ...UUV...........
    ...TUUV..........
    ...TUUUV.........
    ..TTUUUVV........
    ..TUUUUUVV.......
    .TUUUUUUUVV......
    .PPPPQQQQQRR.....
    TUUUUUUUUUUVVX...
    TTUUUUUUUUUUUVVXX
    .UUVVVVVVVVVVXXX.
  `,
  ),
  part(
    'head',
    `
    hhkkkkkkk..
    hhkkllllll.
    hhklllmmmm.
    hhkllmolmol
    iilllllllll
    iiklllllllm
    iihhhlmhhh.
    iihhhhhhhhh
    jiihhhhhhh.
    .jiihhhhhh.
    ..jiihhhh..
    ...jiihhh..
    ....jiih...
    .....ji....
  `,
  ),
  part(
    'torso',
    `
    ....TUUUUUUV....
    ..TTUUUUUUUUVV..
    .TUUUUPQUUUUUVV.
    TUUUUUPQUUUUUVVX
    TUUUUUPQUUUUUVVX
    UUUUUUPQUUUUVVVX
    UUUUUUPQUUUUVVX.
    .UUUUUPQUUUUVVX.
    .UUUUUPQUUUVVVX.
    .LLLLMMGHMMMMNN.
    .UUUUUPQUUUVVVX.
    .UUUUUPQUUUUVVX.
    ..UUUUPQUUUVVX..
    ..UUUUPQUUUVVX..
  `,
  ),
  part(
    'skirt',
    `
    ...UUUUUPQUUUVVX..
    ...UUUUUPQUUUVVX..
    ..TUUUUUPQUUUUVVX.
    ..UUUUUUPQUUUUVVX.
    ..UUUUUUPQUUUUVVX.
    .TUUUUUUPQUUUUUVVX
    .UUUUUUUPQUUUUUVVX
    .UUUUUUUPQUUUUUVVX
    TUUUUUUUPQUUUUUVVX
    PPPPPPPPQQQQQQQRRR
    ..LMMN.....LMMMN..
    .LMMMN.....LMMMMN.
  `,
  ),
  part(
    'skirt_stride',
    `
    ...UUUUUPQUUUVVX....
    ...UUUUUPQUUUVVX....
    ..TUUUUUPQUUUUVVX...
    ..UUUUUUPQUUUUVVVX..
    .TUUUUUUPQUUUUUVVX..
    .UUUUUUUPQUUUUUUVVX.
    TUUUUUUUPQUUUUUUVVX.
    UUUUUUUUPQUUUUUUUVVX
    PPPPPPPPQQQQQQQQRRRR
    LMN.............LMMN
    MMN.............LMMMN
  `,
  ),
  part(
    'skirt_kneel',
    `
    ...UUUUUPQUUUVVX.....
    ..TUUUUUPQUUUUVVX....
    .TUUUUUUPQUUUUUVVX...
    TUUUUUUUPQUUUUUUVVX..
    UUUUUUUUPQUUUUUUUVVX.
    PPPPPPPPQQQQQQQQRRRLM
    ...................MN
  `,
  ),
  part(
    'wand_rest',
    `
    UUV.......
    UUVV......
    UVVVX.....
    .UVVX.....
    .UVVX...aE
    .UVVX..wEF
    .PQQRxw.F.
    ..kllw....
    ..lmx.....
  `,
  ),
  part(
    'wand_point',
    `
    UUUUUV..........
    UUUUUVVPQkl.....
    UVVVVVXPQlmwwxaE
    .XXXXX.......EF.
  `,
  ),
  part(
    'wand_up',
    `
    ..aE..
    ..EF..
    ...w..
    ...w..
    ...x..
    ..kl..
    ..lm..
    .PQQ..
    .UUV..
    .UUV..
    UUVV..
    UUVX..
    UVVX..
    UVX...
  `,
  ),
  part(
    'book',
    `
    .PPPPPP..
    PQQQQQQR.
    PQGGQQQR.
    PQGQQQQR.
    PQQQQQQRc
    PQQQQQQRc
    .RRRRRRcc
  `,
  ),
  part(
    'book_open',
    `
    .cccc.cccc.
    cccdcPcddcc
    cdddcPcdddc
    cddccPccddc
    .RRRRSRRRR.
  `,
  ),
  part(
    'bolt',
    `
    ..E..
    .EaE.
    EaWaE
    .EaE.
    ..E..
  `,
  ),
  part(
    'glow',
    `
    ....a.....a....
    .a...E...E...a.
    ..E.........E..
    .......a.......
    a.E.........E.a
    ...............
    .E...........E.
  `,
  ),
  part(
    'heap',
    `
    ..........................hhkkk..
    ...............UUUUUUUUUUhhkkllll.
    .....LMN..TUUUUUUUUUUPQUUhhhhlllm
    ...LMMMNUUUUUUUUUUUUUPQUUhhhhhhh.
    ..PPPPPPPPPPPQQQQQQQQQRRRjihhhh..
    ...........................jji...
  `,
  ),
  part(
    'hat_fallen',
    `
    ......TUV
    ...TUUUVV
    PPPPQQQRR
    UUUUVVVVX
  `,
  ),
];

type Wand = 'wand_rest' | 'wand_point' | 'wand_up';
const WAND_AT: Record<Wand, [number, number]> = {
  wand_rest: [31, 34],
  wand_point: [29, 34],
  wand_up: [31, 18],
};
type Skirt = 'skirt' | 'skirt_stride' | 'skirt_kneel';
const SKIRT_AT: Record<Skirt, [number, number, number]> = {
  skirt: [16, 45, 0],
  skirt_stride: [15, 46, 0],
  skirt_kneel: [15, 50, 5],
};

interface Pose {
  skirt?: Skirt;
  flip?: boolean;
  dx?: number;
  dy?: number;
  hx?: number;
  hy?: number;
  wand?: Wand;
  book?: 'book' | 'book_open';
  bx?: number;
  by?: number;
  front?: SpritePlacement[];
}

function pose(o: Pose = {}): SpritePlacement[] {
  const sk = o.skirt ?? 'skirt';
  const [sx, sy, sink] = SKIRT_AT[sk];
  const dx = o.dx ?? 0;
  const dy = (o.dy ?? 0) + sink;
  const wand = o.wand ?? 'wand_rest';
  const [wx, wy] = WAND_AT[wand];
  const hx = 22 + dx + (o.hx ?? 0);
  const hy = 21 + dy + (o.hy ?? 0);
  return [
    at(wand, wx + dx, wy + dy),
    at(sk, sx, sy, o.flip ?? false),
    at('torso', 17 + dx, 32 + dy),
    at('head', hx, hy),
    at('hat', hx - 5, hy - 10),
    at(o.book ?? 'book', 18 + dx + (o.bx ?? 0), 37 + dy + (o.by ?? 0)),
    ...(o.front ?? []),
  ];
}

const rest = pose();
const breathe = pose({ dy: 1 });
const heap = [at('heap', 12, 50), at('hat_fallen', 46, 52)];

export const mageArchmage: SpriteDef = {
  unit: 'mage_archmage',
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
        frame(pose({ skirt: 'skirt_stride', dx: 1 })),
        frame(pose({ skirt: 'skirt_stride', dx: 1, dy: -1 })),
        frame(pose({ dx: 1, dy: -2 })),
        frame(pose({ dx: 1, dy: -1 })),
        frame(pose({ skirt: 'skirt_stride', flip: true, dx: 1 })),
        frame(pose({ skirt: 'skirt_stride', flip: true, dx: 1, dy: -1 })),
        frame(pose({ dx: 1, dy: -2 })),
        frame(pose({ dx: 1, dy: -1 })),
      ],
      true,
    ),
    attack: anim(
      [
        frame(rest),
        frame(pose({ dx: -1, hx: -1, wand: 'wand_up' })),
        frame(pose({ dx: -1, wand: 'wand_up', front: [at('bolt', 32, 13)] }), 2),
        frame(pose({ dx: 1, wand: 'wand_point' })),
        frame(pose({ dx: 2, hx: 1, wand: 'wand_point', front: [at('bolt', 45, 32)] }), 2),
        frame(pose({ dx: 2, hx: 1, wand: 'wand_point' })),
        frame(pose({ dx: 1 })),
        frame(rest, 2),
      ],
      false,
      4,
    ),
    cast: anim(
      [
        frame(rest),
        frame(pose({ book: 'book_open', by: -1 })),
        frame(pose({ book: 'book_open', by: -2, wand: 'wand_up', dy: -1 })),
        frame(pose({ book: 'book_open', by: -2, wand: 'wand_up', dy: -1, front: [at('bolt', 32, 12)] })),
        frame(
          pose({
            book: 'book_open',
            by: -3,
            wand: 'wand_up',
            dy: -2,
            front: [at('glow', 14, 22), at('bolt', 32, 11)],
          }),
          2,
        ),
        frame(pose({ book: 'book_open', by: -3, wand: 'wand_up', dy: -2, front: [at('glow', 14, 21)] }), 2),
        frame(pose({ book: 'book_open', by: -1, dy: -1, front: [at('bolt', 18, 30)] })),
        frame(rest, 2),
      ],
      false,
      4,
    ),
    hit: anim(
      [
        frame(pose({ dx: -2, hx: -2, hy: 1 }), 1, true),
        frame(pose({ dx: -2, hx: -2, hy: 1 })),
        frame(pose({ dx: -2, hx: -1, dy: 1 }), 2),
        frame(pose({ dx: -1, dy: 1 })),
        frame(pose({ dx: -1 })),
        frame(rest),
      ],
      false,
    ),
    guard: anim(
      [
        frame(pose({ dy: 1 })),
        frame(pose({ dy: 1, bx: 3, by: -3 })),
        frame(pose({ dy: 2, dx: -1, bx: 4, by: -7, hx: -1 }), 2),
        frame(pose({ dy: 2, dx: -2, bx: 4, by: -7, hx: -1 }), 2),
        frame(pose({ dy: 2, dx: -1, bx: 4, by: -7, hx: -1 }), 2),
        frame(pose({ dy: 1, bx: 2, by: -3 })),
      ],
      false,
    ),
    death: anim(
      [
        frame(pose({ dx: -2, hx: -2, hy: 1 })),
        frame(pose({ dx: -3, hx: -2, hy: 2, dy: 1 })),
        frame(pose({ skirt: 'skirt_kneel', dx: -2, hx: 1, hy: 2 }), 2),
        frame(pose({ skirt: 'skirt_kneel', dx: -1, dy: 1, hx: 2, hy: 3, by: 3 }), 2),
        frame(heap.map((p) => ({ ...p, y: p.y - 2 }))),
        frame(heap, 6),
      ],
      false,
    ),
    dodge: anim(
      [
        frame(pose({ dy: 1 })),
        frame(pose({ dx: -2, dy: 1, hx: -1 })),
        frame(pose({ skirt: 'skirt_stride', dx: -3, dy: -2, hx: -1 })),
        frame(pose({ dx: -2, dy: 1 })),
        frame(pose({ dx: -1 })),
        frame(rest),
      ],
      false,
    ),
    victory: anim(
      [
        frame(rest),
        frame(pose({ dy: 1 })),
        frame(pose({ wand: 'wand_up', dy: -1, front: [at('bolt', 32, 12)] }), 2),
        frame(pose({ wand: 'wand_up', dy: -2, hy: -1, front: [at('glow', 14, 20)] }), 2),
        frame(pose({ wand: 'wand_up', dy: -1, front: [at('bolt', 32, 12)] }), 2),
        frame(pose({ wand: 'wand_up', dy: -2, hy: -1 }), 3),
      ],
      false,
    ),
  },
};
