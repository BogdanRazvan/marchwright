/**
 * The modeller (spec 0024): a unit's figure, colours and props become clay parts on the forge's
 * skeleton. The body is one smooth surface (torso, limbs, hands and feet melt into each other);
 * the head is modelled finer (skull, jaw, nose, brow, ears, eye sockets, hair, beard, mask,
 * headwear); the eyes finer still; weapons, shields and capes are modelled too. Each part carries
 * its colour, painted details and the bones it moves with. Pure data and maths.
 */
import type { Figure, GarbPiece, Head } from '../art/figure';
import { clampLight, type HumanLook } from '../art/human';
import type { Clay } from './mesher';
import { fieldOf } from './mesher';
import { stand, stanceOf, type Pose } from './motion';
import { PARENT, rigFor, type Bone, type Rig } from './rig';
import {
  alignY,
  capsule,
  ellipsoid,
  euler,
  frustum,
  halfSpace,
  intersect,
  place,
  roundBox,
  shell,
  sphere,
  stretch,
  subtract,
  torus,
  union,
  type Box,
  type Shape,
  type V3,
} from './sdf';

/** Which bones a point on a part follows, and how much. */
export type Follow = Bone | ((x: number, y: number, z: number) => readonly (readonly [Bone, number])[]);

/** A colour painted over part of a part's surface. */
export interface Paint {
  readonly shape: Shape;
  readonly color: string;
}

export interface Part extends Clay {
  readonly color: string;
  readonly follow: Follow;
  readonly paint?: readonly Paint[];
  /** Shiny metal (reflective) rather than cloth, skin or wood. */
  readonly metal?: boolean;
}

/** A group of parts meshed together at one grid spacing. */
export interface Group {
  readonly name: string;
  readonly h: number;
  readonly parts: readonly Part[];
}

export interface Model {
  readonly rig: Rig;
  readonly groups: readonly Group[];
}

export interface ModelInput {
  readonly figure: Figure;
  readonly human: HumanLook;
  readonly props: readonly string[];
}

/** Fixed colours. */
export const FORGE_COLORS = {
  leather: '#6a4630',
  boot: '#43302a',
  steel: '#b4bcc6',
  darkSteel: '#6c747e',
  gold: '#d2a84a',
  wood: '#7a5434',
  bone: '#e8dcc4',
  white: '#f4efe6',
  pupil: '#1c1410',
  paper: '#efe4c6',
  lip: '#b8645a',
} as const;

/** Grid spacing of each group, metres: finer where detail matters. */
export const FORGE_GRID = { body: 0.017, head: 0.0078, eyes: 0.0026, gear: 0.0105 } as const;

/** Data colours lifted into a readable band: the figures' colours were picked dark for ink. */
function readable(hex: string): string {
  return clampLight(hex, 0.28, 0.8);
}

function mix(a: string, b: string, t: number): string {
  const p = (h: string): number[] => {
    const n = parseInt(h.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [x, y] = [p(a), p(b)];
  return `#${x
    .map((v, i) =>
      Math.round(v + ((y[i] ?? 0) - v) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

const v = (a: V3, b: V3, s = 1): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const lerp = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const BIG: Box = [-5, -5, -5, 5, 5, 5];

/** Bones blended by height between two levels. */
function byHeight(low: Bone, high: Bone, y0: number, y1: number): Follow {
  return (_x, y) => {
    const t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
    return [
      [low, 1 - t],
      [high, t],
    ];
  };
}

interface Palette {
  skin: string;
  hair: string;
  shirt: string;
  sleeve: string;
  trousers: string;
  boot: string;
  belt: string;
  hand: string;
}

/** Build the clay model of a unit. */
export function modelFigure(input: ModelInput): Model {
  const { figure: f, human: hl } = input;
  const rig = rigFor(f.build, hl.sex === 'Female');
  const garb = new Map<GarbPiece, string>(f.garb.map((g) => [g.piece, readable(g.color)]));
  const head = f.head === 'own' ? null : f.head;
  const robe = garb.get('robe');
  const pal: Palette = {
    skin: head?.skin ?? hl.skin,
    hair: head?.hairColor ?? hl.hairColor,
    shirt: robe ?? readable(hl.cloth),
    sleeve: robe ?? readable(hl.cloth),
    trousers: readable(hl.cloth2),
    boot: FORGE_COLORS.boot,
    belt: garb.get('belt') ?? FORGE_COLORS.leather,
    hand:
      garb.has('plating') || garb.has('spikedPauldrons') ? FORGE_COLORS.darkSteel : (head?.skin ?? hl.skin),
  };
  const body = bodyParts(rig, pal, garb, input);
  const headParts = head ? headOf(rig, head, pal, hl) : [];
  const eyes = head ? eyesOf(rig, head, headParts) : [];
  const groups: Group[] = [
    { name: 'body', h: FORGE_GRID.body, parts: [...body, ...(head ? drapes(rig, head, hl) : [])] },
    { name: 'head', h: FORGE_GRID.head, parts: headParts },
    { name: 'eyes', h: FORGE_GRID.eyes, parts: eyes },
    ...gearOf(rig, input),
  ];
  return { rig, groups: groups.filter((g) => g.parts.length > 0) };
}

// ---- Body ----

function bodyParts(rig: Rig, pal: Palette, garb: Map<GarbPiece, string>, input: ModelInput): Part[] {
  const J = rig.joints;
  const { bulk, hips, arms, female } = rig.dims;
  const out: Part[] = [];
  const add = (shape: Shape, color: string, follow: Follow, k: number, extra: Partial<Part> = {}): void => {
    out.push({ shape, color, follow, k, ...extra });
  };
  const waistY = J.pelvis[1] + 0.085;
  const robe = garb.get('robe');
  // Torso: hips, belly and ribcage melt into one form.
  add(
    place(ellipsoid(0.15 * hips, 0.115, 0.112 * hips), v(J.pelvis, [0, 0.03, 0.005])),
    pal.trousers,
    'pelvis',
    0,
  );
  add(
    place(ellipsoid(0.132 * (bulk + hips) * 0.5, 0.13, 0.104), v(J.spine, [0, 0.04, 0.012])),
    pal.shirt,
    byHeight('pelvis', 'chest', J.pelvis[1], J.chest[1]),
    0.07,
  );
  add(
    place(ellipsoid(0.168 * bulk * (female ? 0.92 : 1), 0.155, 0.112 * bulk), v(J.chest, [0, 0.035, 0])),
    pal.shirt,
    'chest',
    0.07,
  );
  if (female)
    for (const s of [1, -1])
      add(place(sphere(0.052), v(J.chest, [0.055 * s, 0.01, 0.085])), pal.shirt, 'chest', 0.05);
  // The shoulder line and neck.
  add(
    capsule(v(J.upperarm_l, [-0.03, 0.02, 0]), v(J.upperarm_r, [0.03, 0.02, 0]), 0.058 * bulk, 0.058 * bulk),
    pal.shirt,
    'chest',
    0.06,
  );
  add(
    capsule(v(J.neck, [0, -0.03, 0]), v(J.head, [0, 0.05, 0.01]), 0.05, 0.046),
    pal.skin,
    byHeight('chest', 'head', J.neck[1], J.head[1] + 0.05),
    0.04,
  );
  // Arms and hands.
  for (const [s, sx] of [
    ['l', 1],
    ['r', -1],
  ] as const) {
    const sh = J[`upperarm_${s}`];
    const el = J[`forearm_${s}`];
    const wr = J[`hand_${s}`];
    const tip = rig.tips[`hand_${s}`];
    add(place(sphere(0.062 * Math.sqrt(bulk)), sh), pal.sleeve, `upperarm_${s}`, 0.05);
    add(capsule(sh, el, 0.053 * Math.sqrt(bulk) * arms, 0.043 * arms), pal.sleeve, `upperarm_${s}`, 0.04);
    const fore = robe ? robe : garb.has('robe') ? pal.sleeve : pal.skin;
    add(capsule(el, wr, 0.042 * arms, 0.033 * arms), robe ? pal.sleeve : fore, `forearm_${s}`, 0.035);
    if (robe)
      add(
        place(
          frustum(0.075, 0.075 * arms, 0.045 * arms, 0.008),
          v(lerp(el, wr, 0.62), [0, 0, 0]),
          alignY(unit(v(el, wr, -1))),
        ),
        robe,
        `forearm_${s}`,
        0.015,
      );
    const bracer = garb.get('bracers');
    if (bracer && !robe)
      add(
        capsule(lerp(el, wr, 0.3), lerp(el, wr, 0.92), 0.046 * arms, 0.04 * arms),
        bracer,
        `forearm_${s}`,
        0.008,
      );
    // A fist: palm, knuckles and thumb.
    const d = unit(v(tip, wr, -1));
    add(place(ellipsoid(0.034, 0.046, 0.03), v(wr, d, 0.045), alignY(d)), pal.hand, `hand_${s}`, 0.02);
    add(
      capsule(v(wr, [0, -0.01, 0.025]), v(wr, [0.012 * sx, -0.045, 0.045]), 0.014, 0.012),
      pal.hand,
      `hand_${s}`,
      0.012,
    );
    // Legs, boots and feet.
    const hp = J[`thigh_${s}`];
    const kn = J[`shin_${s}`];
    const an = J[`foot_${s}`];
    const toe = rig.tips[`foot_${s}`];
    add(capsule(v(hp, [0, 0.03, 0]), kn, 0.083 * hips, 0.058), pal.trousers, `thigh_${s}`, 0.045);
    add(place(sphere(0.055), kn), pal.trousers, `shin_${s}`, 0.04);
    add(capsule(kn, an, 0.054, 0.04), pal.trousers, `shin_${s}`, 0.03);
    const greaves = garb.get('greaves');
    const bootTop = lerp(kn, an, 0.42);
    add(
      capsule(bootTop, v(an, [0, 0.02, 0]), 0.06, 0.052),
      greaves ?? pal.boot,
      `shin_${s}`,
      0.008,
      greaves ? { metal: true } : {},
    );
    add(
      place(torus(0.058, 0.012), bootTop),
      greaves ? FORGE_COLORS.darkSteel : mix(pal.boot, '#000000', 0.25),
      `shin_${s}`,
      0.004,
    );
    add(
      place(roundBox(0.048, 0.042, 0.105, 0.035), [an[0], 0.045, (an[2] + toe[2]) / 2 + 0.005]),
      pal.boot,
      (_x, _y, z) =>
        z > toe[2] - 0.07
          ? [[`foot_${s}`, 1]]
          : [
              [`foot_${s}`, 0.6],
              [`shin_${s}`, 0.4],
            ],
      0.025,
    );
  }
  // A belt at the waist ties shirt and trousers.
  const beltRing = (w: number): Shape => place(stretch(torus(0.142 * hips, w), 1, 1, 0.8), [0, waistY, 0.01]);
  add(beltRing(0.017), pal.belt, byHeight('pelvis', 'spine', J.pelvis[1], waistY + 0.05), 0.006);
  if (garb.has('belt'))
    add(
      place(roundBox(0.028, 0.022, 0.012, 0.006), [0, waistY, 0.125 * hips]),
      FORGE_COLORS.gold,
      'pelvis',
      0.002,
      { metal: true },
    );
  // Garb pieces.
  for (const [piece, color] of garb) out.push(...garbPart(rig, piece, color, waistY));
  // A cape from the props.
  if (input.props.some((p) => /Cape|Cloak/.test(p))) {
    const top = J.neck[1] - 0.02;
    const bottom = J.shin_l[1] + 0.06;
    const h = (top - bottom) / 2;
    const cape = intersect(
      place(shell(frustum(h, 0.3 * bulk, 0.17 * bulk), 0.017), [0, (top + bottom) / 2, J.chest[2] - 0.02]),
      halfSpace([0, 0, J.chest[2] - 0.04], [0, 0, -1], BIG),
    );
    const color = mix(readable(input.human.cloth), '#000000', 0.15);
    add(
      cape,
      color,
      (_x, y) =>
        y > J.spine[1]
          ? [['chest', 1]]
          : [
              ['chest', 0.75],
              ['spine', 0.25],
            ],
      0,
      {
        paint: [
          { shape: halfSpace([0, top - 0.06, 0], [0, 1, 0], BIG), color: mix(color, FORGE_COLORS.gold, 0.4) },
        ],
      },
    );
    for (const s of [1, -1])
      add(
        place(sphere(0.022), [0.12 * bulk * s, top - 0.02, J.chest[2] + 0.06]),
        FORGE_COLORS.gold,
        'chest',
        0.004,
        { metal: true },
      );
  }
  return out;
}

function garbPart(rig: Rig, piece: GarbPiece, color: string, waistY: number): Part[] {
  const J = rig.joints;
  const { bulk, hips } = rig.dims;
  const P = (shape: Shape, follow: Follow, k: number, c = color, extra: Partial<Part> = {}): Part => ({
    shape,
    color: c,
    follow,
    k,
    ...extra,
  });
  const chestFront = J.chest[2] + 0.112 * bulk;
  switch (piece) {
    case 'robe':
    case 'skirt': {
      const bottom = piece === 'robe' ? 0.055 : J.shin_l[1] + 0.02;
      const h = (waistY + 0.02 - bottom) / 2;
      const flare = piece === 'robe' ? 0.3 : 0.24;
      const follow: Follow = (x, y) => {
        if (y > J.pelvis[1] - 0.05) return [['pelvis', 1]];
        const side: Bone = x >= 0 ? 'thigh_l' : 'thigh_r';
        const t = Math.min(1, Math.abs(x) / 0.08) * 0.28;
        return [
          ['pelvis', 1 - t],
          [side, t],
        ];
      };
      return [
        P(place(frustum(h, flare * hips, 0.15 * hips, 0.02), [0, bottom + h, 0.005]), follow, 0.05, color, {
          paint: [
            {
              shape: halfSpace([0, bottom + 0.035, 0], [0, -1, 0], BIG),
              color: mix(color, FORGE_COLORS.gold, 0.45),
            },
          ],
        }),
      ];
    }
    case 'tabard':
    case 'apron':
    case 'loincloth': {
      const top = piece === 'tabard' ? J.chest[1] + 0.12 : waistY;
      const bottom = piece === 'loincloth' ? J.pelvis[1] - 0.25 : J.pelvis[1] - 0.36;
      const w = piece === 'loincloth' ? 0.07 : 0.115 * hips;
      const parts: Part[] = [];
      for (const back of piece === 'tabard' ? [false, true] : [false]) {
        const z = back ? -0.13 * bulk : 0.0;
        if (piece === 'tabard')
          parts.push(
            P(
              place(roundBox(w, (top - waistY) / 2, 0.012, 0.006), [
                0,
                (top + waistY) / 2,
                back ? J.chest[2] - 0.115 * bulk : chestFront - 0.006,
              ]),
              'chest',
              0.012,
            ),
          );
        const zz = back ? J.pelvis[2] - 0.12 * hips : J.pelvis[2] + 0.125 * hips;
        parts.push(
          P(
            place(roundBox(w, (waistY - bottom) / 2, 0.01, 0.006), [0, (waistY + bottom) / 2, zz + z * 0]),
            (_x, y) => [
              ['pelvis', 0.7 + 0.3 * Math.min(1, (y - bottom) / 0.2)],
              ['thigh_l', 0.15],
              ['thigh_r', 0.15],
            ],
            0.004,
          ),
        );
      }
      return parts;
    }
    case 'sash':
      return [
        P(
          place(stretch(torus(0.15 * hips, 0.022), 1, 1, 0.8), [0, waistY - 0.01, 0.01], euler(0, 0, 0.2)),
          'pelvis',
          0.006,
        ),
      ];
    case 'bandolier':
    case 'chains':
      return [
        P(
          place(
            stretch(torus(0.16 * bulk, piece === 'chains' ? 0.011 : 0.016), 1, 1, 0.75),
            J.chest,
            euler(0, 0, 0.75),
          ),
          'chest',
          0.004,
          piece === 'chains' ? FORGE_COLORS.steel : color,
          { metal: piece === 'chains' },
        ),
      ];
    case 'mantle':
    case 'shoulderCape': {
      const m = intersect(
        place(ellipsoid(0.25 * bulk, 0.12, 0.17 * bulk), v(J.neck, [0, -0.045, 0])),
        halfSpace(v(J.neck, [0, -0.085, 0]), [0, 1, 0], BIG),
      );
      const parts = [
        P(m, 'chest', 0.02),
        P(place(torus(0.075, 0.03), v(J.neck, [0, -0.02, 0])), 'chest', 0.02, mix(color, '#e8dcc0', 0.4)),
      ];
      if (piece === 'shoulderCape')
        parts.push(
          P(
            intersect(
              place(shell(frustum(0.16, 0.24 * bulk, 0.18 * bulk), 0.012), v(J.chest, [0, -0.05, -0.02])),
              halfSpace([0, 0, J.chest[2] - 0.03], [0, 0, -1], BIG),
            ),
            'chest',
            0,
          ),
        );
      return parts;
    }
    case 'pauldrons':
    case 'spikedPauldrons': {
      const parts: Part[] = [];
      for (const [s, sx] of [
        ['l', 1],
        ['r', -1],
      ] as const) {
        const sh = J[`upperarm_${s}`];
        const dome = intersect(
          place(ellipsoid(0.095 * bulk, 0.08, 0.09 * bulk), v(sh, [0.01 * sx, 0.012, 0])),
          halfSpace(v(sh, [0, -0.03, 0]), [-0.35 * sx, 1, 0], BIG),
        );
        parts.push(
          P(dome, `upperarm_${s}`, 0.01, color, {
            metal: true,
            paint: [
              { shape: halfSpace(v(sh, [0, -0.012, 0]), [-0.35 * sx, -1, 0], BIG), color: FORGE_COLORS.gold },
            ],
          }),
        );
        if (piece === 'spikedPauldrons')
          for (const dz of [-0.035, 0.035])
            parts.push(
              P(
                place(frustum(0.035, 0.018, 0.002), v(sh, [0.05 * sx, 0.1, dz]), euler(0, 0, -0.5 * sx)),
                `upperarm_${s}`,
                0.006,
                FORGE_COLORS.steel,
                { metal: true },
              ),
            );
      }
      return parts;
    }
    case 'plating':
      return [
        P(
          intersect(
            place(ellipsoid(0.178 * bulk, 0.165, 0.122 * bulk), v(J.chest, [0, 0.03, 0.006])),
            halfSpace([0, 0, J.chest[2] - 0.01], [0, 0, 1], BIG),
          ),
          'chest',
          0.006,
          color,
          { metal: true },
        ),
      ];
    case 'tassets': {
      const parts: Part[] = [];
      for (const s of ['l', 'r'] as const) {
        const hp = J[`thigh_${s}`];
        parts.push(
          P(
            place(
              roundBox(0.06, 0.08, 0.012, 0.01),
              v(hp, [0.01 * (s === 'l' ? 1 : -1), -0.085, 0.095 * hips]),
              euler(-0.15, 0, 0),
            ),
            `thigh_${s}`,
            0.006,
            color,
            { metal: true },
          ),
        );
      }
      return parts;
    }
    case 'gorget':
    case 'collar':
      return [
        P(place(frustum(0.04, 0.12, 0.075, 0.01), v(J.neck, [0, -0.04, 0])), 'chest', 0.012, color, {
          metal: piece === 'gorget',
        }),
      ];
    case 'scarf':
      return [
        P(place(torus(0.07, 0.03), v(J.neck, [0, -0.025, 0.008])), 'chest', 0.015),
        P(
          place(
            roundBox(0.03, 0.12, 0.01, 0.008),
            [0.06, J.neck[1] - 0.16, chestFront + 0.01],
            euler(0, 0, 0.12),
          ),
          'chest',
          0.01,
        ),
      ];
    case 'quiver':
      return [
        P(
          place(
            frustum(0.22, 0.045, 0.05, 0.01),
            [0.06, J.chest[1] - 0.02, J.chest[2] - 0.15 * bulk],
            euler(0, 0, -0.35),
          ),
          'chest',
          0.006,
        ),
        P(
          place(
            capsule([0, 0, 0], [0, 0.12, 0], 0.03, 0.03),
            [0.15, J.chest[1] + 0.18, J.chest[2] - 0.15 * bulk],
            euler(0, 0, -0.35),
          ),
          'chest',
          0,
          FORGE_COLORS.paper,
        ),
      ];
    case 'banner':
      return [
        P(
          capsule(
            [0, J.chest[1] - 0.1, J.chest[2] - 0.15],
            [0, J.chest[1] + 0.75, J.chest[2] - 0.15],
            0.012,
            0.012,
          ),
          'chest',
          0,
          FORGE_COLORS.wood,
        ),
        P(
          place(roundBox(0.11, 0.16, 0.008, 0.004), [0.11, J.chest[1] + 0.55, J.chest[2] - 0.15]),
          'chest',
          0,
        ),
      ];
    case 'pipes':
      return [-0.05, 0.05].map((dx) =>
        P(
          capsule(
            [dx, J.chest[1] - 0.15, J.chest[2] - 0.15],
            [dx, J.chest[1] + 0.2, J.chest[2] - 0.15],
            0.028,
            0.028,
          ),
          'chest',
          0.01,
          color,
          { metal: true },
        ),
      );
    case 'satchel':
    case 'tome':
    case 'lantern':
    case 'horn':
    case 'vials': {
      const at: V3 = [-0.15 * hips, waistY - 0.07, 0.03];
      if (piece === 'horn')
        return [
          P(place(frustum(0.08, 0.035, 0.012), at, euler(0, 0, 1.2)), 'pelvis', 0.004, FORGE_COLORS.bone),
        ];
      if (piece === 'vials')
        return [-0.03, 0, 0.03].map((dx) =>
          P(
            place(frustum(0.028, 0.014, 0.01, 0.004), [0.08 + dx, waistY - 0.045, 0.12 * hips]),
            'pelvis',
            0.002,
          ),
        );
      const lantern = piece === 'lantern';
      return [
        P(
          place(roundBox(lantern ? 0.03 : 0.055, lantern ? 0.045 : 0.065, 0.03, 0.01), at),
          'pelvis',
          0.004,
          lantern ? mix(color, '#ffd060', 0.55) : color,
        ),
      ];
    }
    case 'beads':
      return Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * 0.2 + (i / 8) * Math.PI * 0.6;
        return P(
          place(sphere(0.014), [
            Math.cos(a) * 0.09,
            J.neck[1] - 0.07 - Math.sin(a) * 0.07,
            J.neck[2] + Math.sin(a) * 0.09,
          ]),
          'chest',
          0.003,
        );
      });
    case 'rivets':
      return Array.from({ length: 6 }, (_, i) =>
        P(
          place(sphere(0.012), [
            ((i % 3) - 1) * 0.07,
            J.chest[1] + (i < 3 ? 0.06 : -0.02),
            chestFront + 0.002,
          ]),
          'chest',
          0.002,
          color,
          { metal: true },
        ),
      );
    case 'bracers':
    case 'greaves':
      return [];
    default:
      return [];
  }
}

/** Cloth from the headwear that falls over the shoulders (hoods, cowls), on the body. */
function drapes(rig: Rig, head: Head, hl: HumanLook): Part[] {
  const hw = head.headwear ?? 'none';
  if (hw !== 'hood' && hw !== 'cowl') return [];
  const color = readable(head.headwearColor ?? hl.cloth);
  const J = rig.joints;
  return [
    {
      shape: place(frustum(0.07, 0.24 * rig.dims.bulk, 0.11, 0.02), v(J.neck, [0, -0.06, -0.01])),
      color,
      follow: 'chest',
      k: 0.02,
    },
  ];
}

// ---- Head ----

function headOf(rig: Rig, head: Head, pal: Palette, hl: HumanLook): Part[] {
  const H = rig.dims.head;
  const c = rig.headCentre;
  const at = (x: number, y: number, z: number): V3 => [c[0] + x * H, c[1] + y * H, c[2] + z * H];
  const R: V3 = (
    {
      round: [0.1, 0.116, 0.108],
      long: [0.09, 0.13, 0.104],
      gaunt: [0.086, 0.124, 0.1],
      broad: [0.112, 0.11, 0.11],
      square: [0.1, 0.11, 0.104],
    } as Partial<Record<string, V3>>
  )[head.shape] ?? [0.1, 0.116, 0.108];
  const [rx, ry, rz] = R;
  const out: Part[] = [];
  const add = (shape: Shape, color: string, k: number, extra: Partial<Part> = {}): void => {
    out.push({ shape, color, follow: 'head', k, ...extra });
  };
  const skin = pal.skin;
  // Skull and face.
  const skull =
    head.shape === 'square'
      ? place(roundBox(rx * H, ry * H, rz * H, 0.045 * H), c)
      : place(ellipsoid(rx * H, ry * H, rz * H), c);
  const facePaint: Paint[] = [];
  const bearded = head.beard !== undefined && head.beard !== 'none' && head.beard !== 'stubble';
  const masked = head.mask !== undefined && head.mask !== 'none';
  if (!bearded && !masked) {
    facePaint.push({
      shape: place(ellipsoid(0.026 * H, 0.008 * H, 0.03 * H), at(0, -0.052, rz - 0.01)),
      color: FORGE_COLORS.lip,
    });
    facePaint.push({
      shape: place(ellipsoid(0.022 * H, 0.0028 * H, 0.04 * H), at(0, -0.05, rz - 0.01)),
      color: mix(FORGE_COLORS.lip, '#2a1410', 0.6),
    });
  }
  if (head.beard === 'stubble')
    facePaint.push({
      shape: intersect(
        place(ellipsoid(rx * 1.2 * H, 0.06 * H, rz * 1.2 * H), at(0, -0.08, 0.02)),
        halfSpace(at(0, -0.02, 0), [0, -1, 0], BIG),
      ),
      color: mix(skin, pal.hair, 0.4),
    });
  if (head.scar)
    facePaint.push({
      shape: place(roundBox(0.004 * H, 0.04 * H, 0.03 * H), at(0.04, 0.0, rz - 0.01), euler(0, 0, 0.35)),
      color: mix(skin, '#8a2a2a', 0.55),
    });
  // Blush on the cheeks gives the face life.
  for (const s of [1, -1])
    facePaint.push({
      shape: place(sphere(0.026 * H), at(0.05 * s, -0.022, rz - 0.022)),
      color: mix(skin, '#d0605a', 0.18),
    });
  add(skull, skin, 0, { paint: facePaint });
  add(place(ellipsoid(0.09 * H, 0.095 * H, 0.09 * H), at(0, 0.022, -0.025)), skin, 0.04);
  const jaw: V3 =
    head.jaw === 'heavy'
      ? [0.09, 0.06, 0.078]
      : head.jaw === 'strong'
        ? [0.08, 0.055, 0.075]
        : [0.066, 0.05, 0.07];
  if (head.jaw === 'pointed')
    add(capsule(at(0, -0.05, 0.03), at(0, -0.115, 0.055), 0.04 * H, 0.016 * H), skin, 0.04);
  else
    add(place(ellipsoid(jaw[0] * H, jaw[1] * H, jaw[2] * H), at(0, -0.072, 0.03)), skin, 0.045, {
      paint: facePaint,
    });
  if (head.shape === 'gaunt')
    for (const s of [1, -1])
      out.push({
        shape: place(sphere(0.03 * H), at(0.072 * s, -0.035, 0.05)),
        color: skin,
        follow: 'head',
        k: 0.02,
        carve: true,
      });
  // Nose.
  const nose = head.nose ?? 'small';
  const nz = rz - 0.012;
  if (nose === 'small')
    add(capsule(at(0, 0.002, nz), at(0, -0.028, nz + 0.018), 0.012 * H, 0.015 * H), skin, 0.014);
  if (nose === 'broad')
    add(capsule(at(0, 0.0, nz), at(0, -0.03, nz + 0.016), 0.014 * H, 0.024 * H), skin, 0.014);
  if (nose === 'long')
    add(capsule(at(0, 0.004, nz), at(0, -0.035, nz + 0.034), 0.012 * H, 0.013 * H), skin, 0.012);
  if (nose === 'hook') {
    add(capsule(at(0, 0.006, nz), at(0, -0.014, nz + 0.034), 0.012 * H, 0.014 * H), skin, 0.012);
    add(capsule(at(0, -0.014, nz + 0.034), at(0, -0.038, nz + 0.026), 0.014 * H, 0.01 * H), skin, 0.01);
  }
  if (nose === 'snout')
    add(place(ellipsoid(0.04 * H, 0.032 * H, 0.04 * H), at(0, -0.03, nz + 0.01)), skin, 0.02);
  // Brow ridge and eye sockets.
  const brow = head.brow ?? 0.4;
  add(
    capsule(
      at(0.045, 0.028, rz - 0.02),
      at(-0.045, 0.028, rz - 0.02),
      (0.011 + 0.012 * brow) * H,
      (0.011 + 0.012 * brow) * H,
    ),
    skin,
    0.022,
  );
  for (const s of [1, -1])
    out.push({
      shape: place(sphere(0.022 * H), at(0.037 * s, 0.006, rz - 0.004)),
      color: skin,
      follow: 'head',
      k: 0.012,
      carve: true,
    });
  // Ears.
  const hw = head.headwear ?? 'none';
  const hooded = ['hood', 'cowl', 'coif', 'greathelm'].includes(hw);
  if (!hooded)
    for (const s of [1, -1]) {
      if (head.ears === 'pointed')
        add(
          capsule(at(rx * s, -0.005, -0.01), at((rx + 0.055) * s, 0.05, -0.035), 0.016 * H, 0.003 * H),
          skin,
          0.012,
        );
      else
        add(
          place(
            ellipsoid(
              0.013 * H,
              (head.ears === 'big' ? 0.042 : 0.03) * H,
              (head.ears === 'big' ? 0.03 : 0.022) * H,
            ),
            at((rx - 0.004) * s, -0.008, -0.008),
          ),
          skin,
          0.012,
        );
    }
  // Hair.
  const covered = ['hood', 'cowl', 'coif', 'greathelm', 'kabuto', 'turban', 'skullcap', 'crest'].includes(hw);
  const hair = head.hair ?? 'bald';
  const hc = pal.hair;
  const capOf = (k: number, line = 0.032): Shape =>
    intersect(
      place(ellipsoid(rx * k * H, ry * k * H, rz * k * H), at(0, 0.008, -0.006)),
      halfSpace(at(0, line, 0.06), [0, 0.75, -0.66], BIG),
      0.01,
    );
  if (!covered && hair !== 'bald') {
    if (hair === 'shaved') add(capOf(1.012), mix(skin, hc, 0.55), 0.004);
    else if (hair === 'tonsure')
      add(subtract(capOf(1.07), place(sphere(0.06 * H), at(0, ry + 0.01, -0.01)), 0.01), hc, 0.008);
    else if (hair === 'mohawk')
      add(place(roundBox(0.016 * H, 0.04 * H, 0.11 * H, 0.012 * H), at(0, ry + 0.012, -0.01)), hc, 0.012);
    else add(capOf(hair === 'wild' ? 1.12 : 1.07), hc, 0.008);
    if (hair === 'long' || hair === 'mane' || hair === 'braid')
      add(place(ellipsoid(0.098 * H, 0.15 * H, 0.05 * H), at(0, -0.1, -0.075)), hc, 0.03);
    if (hair === 'mane')
      for (const s of [1, -1])
        add(place(ellipsoid(0.03 * H, 0.12 * H, 0.06 * H), at(0.095 * s, -0.07, -0.02)), hc, 0.03);
    if (hair === 'topknot') add(place(sphere(0.036 * H), at(0, ry + 0.03, -0.02)), hc, 0.015);
    if (hair === 'bun') add(place(sphere(0.045 * H), at(0, 0.01, -rz - 0.025)), hc, 0.015);
    if (hair === 'braid')
      for (let i = 0; i < 4; i++) add(place(sphere(0.026 * H), at(0, -0.24 - i * 0.045, -0.085)), hc, 0.012);
    if (hair === 'wild')
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        add(
          place(sphere(0.035 * H), at(Math.cos(a) * 0.085, 0.07 + (i % 2) * 0.02, Math.sin(a) * 0.08 - 0.03)),
          hc,
          0.02,
        );
      }
  }
  // Beard.
  const beard = head.beard ?? 'none';
  if (bearded) {
    const full = intersect(
      place(ellipsoid(rx * 1.04 * H, 0.085 * H, rz * 1.05 * H), at(0, -0.055, 0.012)),
      halfSpace(at(0, -0.028, 0), [0, -1, 0.25], BIG),
      0.012,
    );
    if (beard === 'goatee')
      add(place(ellipsoid(0.024 * H, 0.04 * H, 0.022 * H), at(0, -0.105, rz - 0.035)), hc, 0.012);
    else if (beard !== 'mustache') add(full, hc, 0.012);
    if (beard === 'long')
      add(place(frustum(0.06 * H, 0.012 * H, 0.06 * H, 0.008), at(0, -0.17, 0.06)), hc, 0.03);
    if (beard === 'braided')
      for (let i = 0; i < 3; i++) add(place(sphere(0.022 * H), at(0, -0.145 - i * 0.04, 0.07)), hc, 0.012);
    if (beard === 'forked')
      for (const s of [1, -1])
        add(capsule(at(0.025 * s, -0.12, 0.06), at(0.04 * s, -0.2, 0.06), 0.025 * H, 0.008 * H), hc, 0.02);
    for (const s of [1, -1])
      add(
        capsule(at(0.004 * s, -0.036, rz - 0.004), at(0.042 * s, -0.052, rz - 0.022), 0.011 * H, 0.007 * H),
        mix(hc, '#000000', 0.12),
        0.006,
      );
  }
  // Mask.
  const mask = head.mask ?? 'none';
  const mc = head.maskColor ? readable(head.maskColor) : FORGE_COLORS.pupil;
  if (mask === 'cloth' || mask === 'veil') {
    // A cloth wrap, painted onto the lower face and nose it covers.
    const wrap = intersect(
      place(ellipsoid(rx * 1.4 * H, ry * 1.3 * H, rz * 1.4 * H), c),
      halfSpace(at(0, -0.004, 0), [0, -1, mask === 'veil' ? 0.1 : 0], BIG),
    );
    for (const p of out)
      if (p.follow === 'head' && p.color === skin)
        (p as { paint?: readonly Paint[] }).paint = [...(p.paint ?? []), { shape: wrap, color: mc }];
  }
  if (mask === 'iron' || mask === 'oni' || mask === 'bone' || mask === 'menpo' || mask === 'grille') {
    const full = mask === 'iron' || mask === 'oni' || mask === 'bone';
    let plate = intersect(
      place(ellipsoid(rx * 1.09 * H, ry * 1.04 * H, rz * 1.1 * H), c),
      halfSpace(at(0, 0, 0.045), [0, 0, 1], BIG),
      0.008,
    );
    if (!full) plate = intersect(plate, halfSpace(at(0, -0.015, 0), [0, -1, 0], BIG), 0.006);
    else
      for (const s of [1, -1])
        plate = subtract(
          plate,
          place(ellipsoid(0.022 * H, 0.011 * H, 0.06 * H), at(0.037 * s, 0.008, rz)),
          0.004,
        );
    add(plate, mask === 'bone' ? FORGE_COLORS.bone : mc, 0.004, { metal: mask !== 'bone' });
    if (mask === 'oni')
      for (const s of [1, -1])
        add(
          capsule(at(0.04 * s, 0.06, rz - 0.01), at(0.06 * s, 0.12, rz - 0.03), 0.012 * H, 0.002 * H),
          mc,
          0.008,
        );
  }
  if (mask === 'beak')
    add(
      place(
        frustum(0.07 * H, 0.032 * H, 0.004, 0.003),
        at(0, -0.035, rz + 0.06),
        euler(Math.PI / 2 + 0.3, 0, 0),
      ),
      mc,
      0.01,
    );
  // Headwear.
  out.push(...headwear(c, H, R, head, hl));
  return out;
}

function headwear(c: V3, H: number, R: V3, head: Head, hl: HumanLook): Part[] {
  const hw = head.headwear ?? 'none';
  const at = (x: number, y: number, z: number): V3 => [c[0] + x * H, c[1] + y * H, c[2] + z * H];
  const [rx, ry, rz] = R;
  const color = readable(head.headwearColor ?? hl.cloth);
  const gold = head.headwearColor ? readable(head.headwearColor) : FORGE_COLORS.gold;
  const P = (shape: Shape, col: string, k: number, extra: Partial<Part> = {}): Part => ({
    shape,
    color: col,
    follow: 'head',
    k,
    ...extra,
  });
  const E = (k: number, dy = 0, dz = 0): Shape =>
    place(ellipsoid(rx * k * H, ry * k * H, rz * k * H), at(0, dy, dz));
  switch (hw) {
    case 'hood':
    case 'cowl':
    case 'coif': {
      const outer = hw === 'coif' ? 1.16 : 1.34;
      const opening = place(ellipsoid(0.075 * H, 0.095 * H, 0.15 * H), at(0, -0.012, rz + 0.04));
      // The hood hugs the skull (no gap inside for outlines to show through), open at the face.
      let hood = subtract(subtract(E(outer, 0.012, -0.012), E(1.0, 0, 0)), opening, 0.012);
      if (hw === 'hood')
        hood = union(
          0.03,
          hood,
          capsule(at(0, ry * 0.95, -rz * 0.75), at(0, ry * 0.7, -rz * 1.55), 0.035 * H, 0.004),
        );
      return [
        P(hood, hw === 'coif' ? FORGE_COLORS.darkSteel : color, 0.01, hw === 'coif' ? { metal: true } : {}),
      ];
    }
    case 'kabuto':
    case 'crest':
    case 'skullcap': {
      const k = hw === 'skullcap' ? 1.08 : 1.22;
      const dome = intersect(E(k, 0.01, -0.004), halfSpace(at(0, 0.03, 0), [0, 1, 0], BIG), 0.006);
      const parts = [P(dome, color, 0.006, { metal: hw !== 'skullcap' })];
      if (hw === 'kabuto') {
        const guard = intersect(
          place(shell(frustum(0.045 * H, 0.17 * H, 0.13 * H), 0.007), at(0, -0.005, -0.005)),
          halfSpace(at(0, 0, 0.02), [0, 0, -1], BIG),
        );
        parts.push(P(guard, color, 0.006, { metal: true }));
        for (const s of [1, -1])
          parts.push(
            P(
              capsule(at(0.02 * s, 0.07, rz + 0.01), at(0.075 * s, 0.17, rz - 0.01), 0.008 * H, 0.004 * H),
              FORGE_COLORS.gold,
              0.006,
              { metal: true },
            ),
          );
      }
      if (hw === 'crest')
        parts.push(
          P(
            place(roundBox(0.014 * H, 0.045 * H, 0.12 * H, 0.012 * H), at(0, ry * 1.2 + 0.02, -0.01)),
            mix(color, '#b02020', 0.55),
            0.01,
          ),
        );
      return parts;
    }
    case 'greathelm': {
      let helm: Shape = place(frustum(0.155 * H, 0.138 * H, 0.128 * H, 0.03 * H), at(0, 0.0, -0.004));
      helm = subtract(
        helm,
        place(roundBox(0.075 * H, 0.008 * H, 0.06 * H, 0.004), at(0, 0.012, rz + 0.04)),
        0.003,
      );
      helm = subtract(
        helm,
        place(roundBox(0.006 * H, 0.04 * H, 0.06 * H, 0.003), at(0, -0.05, rz + 0.04)),
        0.003,
      );
      return [
        P(helm, color, 0.004, {
          metal: true,
          paint: [{ shape: place(roundBox(0.2, 0.012 * H, 0.2), at(0, 0.075, 0)), color: FORGE_COLORS.gold }],
        }),
      ];
    }
    case 'crown':
    case 'circlet':
    case 'laurel':
    case 'bandana': {
      const col = hw === 'laurel' ? '#6a9a46' : hw === 'bandana' ? color : gold;
      const band = place(
        stretch(
          torus(rx * 1.02 * H, (hw === 'crown' ? 0.016 : hw === 'laurel' ? 0.013 : 0.008) * H),
          1,
          1,
          rz / rx,
        ),
        at(0, 0.05, -0.006),
      );
      const parts = [P(band, col, 0.004, { metal: hw === 'crown' || hw === 'circlet' })];
      if (hw === 'crown')
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          parts.push(
            P(
              place(
                frustum(0.03 * H, 0.016 * H, 0.002),
                at(Math.cos(a) * rx * 1.0, 0.085, Math.sin(a) * rz * 1.0 - 0.006),
              ),
              col,
              0.004,
              { metal: true },
            ),
          );
        }
      if (hw === 'bandana') parts.push(P(place(sphere(0.022 * H), at(0, 0.05, -rz - 0.015)), col, 0.01));
      return parts;
    }
    case 'widebrim':
    case 'pointed': {
      const parts = [
        P(
          place(frustum(0.006 * H, 0.23 * H, 0.22 * H, 0.004), at(0, 0.07, -0.006), euler(-0.08, 0, 0)),
          color,
          0.004,
        ),
      ];
      if (hw === 'widebrim')
        parts.push(P(place(frustum(0.055 * H, 0.1 * H, 0.085 * H, 0.012), at(0, 0.13, -0.008)), color, 0.02));
      else {
        parts.push(
          P(
            union(
              0.03,
              place(frustum(0.12 * H, 0.106 * H, 0.045 * H, 0.006), at(0, 0.19, -0.012), euler(-0.1, 0, 0)),
              place(frustum(0.08 * H, 0.046 * H, 0.004, 0.003), at(0, 0.36, -0.07), euler(-0.65, 0, 0)),
            ),
            color,
            0.02,
          ),
        );
        parts.push(
          P(
            place(torus(0.103 * H, 0.012 * H), at(0, 0.088, -0.008)),
            mix(color, FORGE_COLORS.gold, 0.6),
            0.004,
          ),
        );
      }
      return parts;
    }
    case 'mitre':
    case 'eboshi': {
      const tall = hw === 'mitre' ? 0.13 : 0.11;
      const parts = [
        P(
          place(
            stretch(frustum(tall * H, 0.088 * H, 0.06 * H, 0.012), 1, 1, 0.7),
            at(0, 0.07 + tall, -0.012),
            euler(hw === 'eboshi' ? -0.3 : 0, 0, 0),
          ),
          color,
          0.01,
        ),
      ];
      if (hw === 'mitre')
        parts.push(
          P(
            place(roundBox(0.012 * H, tall * H, 0.05 * H, 0.004), at(0, 0.07 + tall, 0.02)),
            FORGE_COLORS.gold,
            0.004,
            { metal: true },
          ),
        );
      return parts;
    }
    case 'turban':
      return [
        P(
          union(
            0.02,
            place(ellipsoid(0.125 * H, 0.085 * H, 0.125 * H), at(0, 0.06, -0.01)),
            place(torus(0.105 * H, 0.03 * H), at(0, 0.035, -0.006), euler(0.1, 0, 0.1)),
          ),
          color,
          0.01,
        ),
      ];
    case 'horns':
    case 'antlers': {
      const col = hw === 'horns' ? FORGE_COLORS.bone : FORGE_COLORS.wood;
      const parts: Part[] = [];
      for (const s of [1, -1]) {
        parts.push(
          P(capsule(at(0.07 * s, 0.07, 0), at(0.14 * s, 0.13, -0.02), 0.026 * H, 0.018 * H), col, 0.015),
        );
        parts.push(
          P(capsule(at(0.14 * s, 0.13, -0.02), at(0.16 * s, 0.22, 0.03), 0.018 * H, 0.004 * H), col, 0.01),
        );
        if (hw === 'antlers')
          parts.push(
            P(capsule(at(0.12 * s, 0.12, -0.015), at(0.1 * s, 0.2, -0.05), 0.01 * H, 0.003 * H), col, 0.008),
          );
      }
      return parts;
    }
    case 'feather':
      return [
        P(
          place(ellipsoid(0.012 * H, 0.09 * H, 0.03 * H), at(0.06, 0.13, -0.05), euler(-0.5, 0, -0.3)),
          color,
          0.01,
        ),
      ];
    case 'halo':
      return [
        P(
          place(torus(0.12 * H, 0.01 * H), at(0, ry + 0.07, -0.02), euler(-0.2, 0, 0)),
          head.headwearColor ? readable(head.headwearColor) : '#ffe08a',
          0,
        ),
      ];
    case 'antenna':
      return [
        P(
          union(
            0.01,
            capsule(at(0, ry, 0), at(0, ry + 0.13, 0), 0.006 * H, 0.006 * H),
            place(sphere(0.02 * H), at(0, ry + 0.14, 0)),
          ),
          color,
          0.01,
        ),
      ];
    default:
      return [];
  }
}

/** Eyes: whites and pupils set into the sockets (found on the modelled face). */
function eyesOf(rig: Rig, head: Head, headParts: readonly Part[]): Part[] {
  const H = rig.dims.head;
  const c = rig.headCentre;
  const field = fieldOf(headParts);
  const eyes = head.eyes ?? 'dots';
  const hw = head.headwear ?? 'none';
  if (hw === 'greathelm') return [];
  const masked = head.mask === 'iron' || head.mask === 'oni' || head.mask === 'bone';
  const out: Part[] = [];
  for (const s of [1, -1]) {
    const x = c[0] + 0.037 * s * H;
    const y = c[1] + 0.006 * H;
    // March in from the front to the face's surface at the eye.
    let z = c[2] + 0.3;
    for (let i = 0; i < 200 && field(x, y, z) > 0.0005; i++) z -= Math.max(0.0005, field(x, y, z) * 0.8);
    const e: V3 = [x, y, z - (masked ? 0.006 : 0.004) * H];
    const P = (shape: Shape, color: string, k = 0): Part => ({ shape, color, follow: 'head', k });
    if (eyes === 'patch' && s < 0) {
      out.push(
        P(
          place(roundBox(0.024 * H, 0.02 * H, 0.008 * H, 0.006 * H), v(e, [0, 0, 0.006])),
          FORGE_COLORS.pupil,
        ),
      );
      continue;
    }
    if (eyes === 'slits')
      out.push(
        P(
          place(roundBox(0.017 * H, 0.0045 * H, 0.008 * H, 0.003 * H), e),
          head.eyeColor ?? FORGE_COLORS.pupil,
        ),
      );
    else if (eyes === 'hollow')
      out.push(P(place(ellipsoid(0.017 * H, 0.014 * H, 0.008 * H), e), FORGE_COLORS.pupil));
    else if (eyes === 'glow')
      out.push(P(place(ellipsoid(0.016 * H, 0.012 * H, 0.009 * H), e), head.eyeColor ?? '#ffd860'));
    else if (eyes === 'visor' || eyes === 'lens') {
      if (s > 0)
        out.push(
          P(
            place(roundBox(0.06 * H, 0.012 * H, 0.008 * H, 0.004 * H), [c[0], y, z]),
            head.eyeColor ?? '#9fe0ff',
          ),
        );
    } else {
      out.push(P(place(ellipsoid(0.017 * H, 0.0135 * H, 0.01 * H), e), FORGE_COLORS.white));
      out.push(
        P(
          place(sphere(0.0078 * H), v(e, [0.002 * -s * H, 0, 0.0065 * H])),
          head.eyeColor ? readable(head.eyeColor) : '#3a2a20',
        ),
      );
      out.push(P(place(sphere(0.0042 * H), v(e, [0.002 * -s * H, 0, 0.0098 * H])), FORGE_COLORS.pupil));
    }
  }
  return out;
}

// ---- Gear ----

type M3 = readonly number[];
/** Three.js's 'XYZ' Euler order as a matrix (Rx · Ry · Rz), row-major. */
function turnOf(r: V3): M3 {
  const [cx, sx, cy, sy, cz, sz] = [
    Math.cos(r[0]),
    Math.sin(r[0]),
    Math.cos(r[1]),
    Math.sin(r[1]),
    Math.cos(r[2]),
    Math.sin(r[2]),
  ];
  return [
    cy * cz,
    -cy * sz,
    sy,
    cx * sz + sx * sy * cz,
    cx * cz - sx * sy * sz,
    -sx * cy,
    sx * sz - cx * sy * cz,
    sx * cz + cx * sy * sz,
    cx * cy,
  ];
}
function mul(a: M3, b: M3): M3 {
  const o: number[] = [];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      o.push(
        (a[i * 3] ?? 0) * (b[j] ?? 0) +
          (a[i * 3 + 1] ?? 0) * (b[3 + j] ?? 0) +
          (a[i * 3 + 2] ?? 0) * (b[6 + j] ?? 0),
      );
  return o;
}
/** A bone's world turn in a pose: its ancestors' turns and its own, composed. */
function worldTurn(pose: Pose, bone: Bone): M3 {
  const chain: Bone[] = [];
  for (let b: Bone | null = bone; b; b = PARENT[b]) chain.unshift(b);
  let m: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  for (const b of chain) m = mul(m, turnOf(pose[b] ?? [0, 0, 0]));
  return m;
}
/** A world direction carried back into the bone's rest frame (the inverse turn is the transpose). */
function turnBack(m: M3, d: V3): V3 {
  return [
    (m[0] ?? 0) * d[0] + (m[3] ?? 0) * d[1] + (m[6] ?? 0) * d[2],
    (m[1] ?? 0) * d[0] + (m[4] ?? 0) * d[1] + (m[7] ?? 0) * d[2],
    (m[2] ?? 0) * d[0] + (m[5] ?? 0) * d[1] + (m[8] ?? 0) * d[2],
  ];
}
/** The turn taking local +y onto `y` and local +z as near `z` as allows. */
function frame(
  y: V3,
  z: V3,
): readonly [number, number, number, number, number, number, number, number, number] {
  const yy = unit(y);
  const d = z[0] * yy[0] + z[1] * yy[1] + z[2] * yy[2];
  const zz = unit([z[0] - yy[0] * d, z[1] - yy[1] * d, z[2] - yy[2] * d]);
  const xx: V3 = [
    yy[1] * zz[2] - yy[2] * zz[1],
    yy[2] * zz[0] - yy[0] * zz[2],
    yy[0] * zz[1] - yy[1] * zz[0],
  ];
  return [xx[0], yy[0], zz[0], xx[1], yy[1], zz[1], xx[2], yy[2], zz[2]];
}

/** Weapons, books and shields, modelled in the rest pose in the hand or on the forearm. */
function gearOf(rig: Rig, input: ModelInput): Group[] {
  const J = rig.joints;
  const out: Group[] = [];
  const accent = mix(readable(input.human.cloth), '#ffffff', 0.25);
  for (const name of input.props) {
    if (/Cape|Cloak/.test(name)) continue;
    if (/Shield/.test(name)) {
      const el = J.forearm_l;
      const wr = J.hand_l;
      // Facing forward in the guard: the forearm's turn in the standing pose, undone at rest.
      const R = worldTurn(stand(stanceOf(input.props), true), 'forearm_l');
      const n = unit(turnBack(R, [0.35, 0.08, 0.93]));
      const upDir = turnBack(R, [0, 1, 0]);
      const centre = v(lerp(el, wr, 0.5), n, 0.07);
      const rot = frame(n, upDir);
      const color = mix(readable(input.human.cloth2), readable(input.human.cloth), 0.35);
      const round = /Round|Badge|Spike/.test(name);
      const plate = round
        ? intersect(
            place(shell(sphere(0.85), 0.014), [0, -0.83, 0]),
            place(frustum(0.1, 0.25, 0.25), [0, 0, 0]),
          )
        : intersect(
            place(shell(sphere(0.9), 0.014), [0, -0.88, 0]),
            place(roundBox(0.18, 0.1, 0.25, 0.04), [0, 0, 0]),
          );
      const rim = round
        ? place(stretch(torus(0.245, 0.016), 1, 1, 1), [0, 0.002, 0])
        : place(roundBox(0.19, 0.022, 0.26, 0.03), [0, -0.003, 0]);
      const parts: Part[] = [
        {
          shape: place(
            subtract(rim, place(roundBox(round ? 0.2 : 0.165, 0.1, round ? 0.2 : 0.235, 0.03), [0, 0, 0])),
            centre,
            rot,
          ),
          color: FORGE_COLORS.darkSteel,
          follow: 'forearm_l',
          k: 0,
          metal: true,
        },
        {
          shape: place(plate, centre, rot),
          color,
          follow: 'forearm_l',
          k: 0.004,
          paint: [
            {
              shape: place(roundBox(0.03, 0.1, round ? 0.2 : 0.22, 0.01), centre, rot),
              color: mix(color, '#f4e2b0', 0.6),
            },
          ],
        },
        {
          shape: place(place(sphere(0.045), [0, 0.012, 0]), centre, rot),
          color: FORGE_COLORS.steel,
          follow: 'forearm_l',
          k: 0.006,
          metal: true,
        },
      ];
      out.push({ name, h: FORGE_GRID.gear, parts });
      continue;
    }
    const left = /Offhand|Spellbook/.test(name);
    const s = left ? 'l' : 'r';
    const wr = J[`hand_${s}`];
    const tip = rig.tips[`hand_${s}`];
    const d = unit(v(tip, wr, -1));
    const grip = v(wr, d, 0.05);
    // The weapon's local frame: grip at the origin, length along +z (the fist's forward).
    const W = (shape: Shape): Shape => place(shape, grip);
    const along = (z0: number, z1: number, r0: number, r1: number): Shape =>
      capsule([0, 0, z0], [0, 0, z1], r0, r1);
    const Z = euler(Math.PI / 2, 0, 0);
    const parts: Part[] = [];
    const add = (shape: Shape, color: string, k = 0, metal = false): void => {
      parts.push({ shape: W(shape), color, follow: `hand_${s}`, k, metal });
    };
    if (/Sword|Knife|Dagger/.test(name)) {
      const L = /Knife|Dagger/.test(name) ? 0.22 : /2H_/.test(name) ? 0.9 : 0.62;
      add(along(-0.06, 0.06, 0.015, 0.015), FORGE_COLORS.leather);
      add(place(roundBox(0.075, 0.013, 0.016, 0.008), [0, 0, 0.072]), FORGE_COLORS.gold, 0, true);
      add(
        place(stretch(frustum(L / 2, 0.026, 0.006, 0.003), 1, 1, 0.24), [0, 0, 0.085 + L / 2], Z),
        FORGE_COLORS.steel,
        0.004,
        true,
      );
      add(place(sphere(0.02), [0, 0, -0.075]), FORGE_COLORS.gold, 0.006, true);
    } else if (/Axe/.test(name)) {
      const L = /2H_/.test(name) ? 0.95 : 0.6;
      add(along(-0.14, L - 0.12, 0.016, 0.014), FORGE_COLORS.wood);
      add(
        union(
          0.01,
          place(roundBox(0.075, 0.012, 0.05, 0.01), [0.07, 0, L - 0.2]),
          place(
            stretch(frustum(0.08, 0.01, 0.075, 0.006), 1, 1, 0.2),
            [0.13, 0, L - 0.2],
            euler(0, 0, -Math.PI / 2),
          ),
        ),
        FORGE_COLORS.steel,
        0.006,
        true,
      );
    } else if (/Mace|Hammer/.test(name)) {
      add(along(-0.12, 0.5, 0.016, 0.014), FORGE_COLORS.wood);
      add(
        /Hammer/.test(name)
          ? place(roundBox(0.09, 0.05, 0.05, 0.012), [0, 0, 0.5])
          : place(sphere(0.06), [0, 0, 0.5]),
        FORGE_COLORS.steel,
        0.01,
        true,
      );
    } else if (/Spear|Halberd|Pike/.test(name)) {
      add(along(-0.55, 1.15, 0.016, 0.014), FORGE_COLORS.wood);
      add(
        place(stretch(frustum(0.09, 0.03, 0.002, 0.002), 1, 1, 0.3), [0, 0, 1.24], Z),
        FORGE_COLORS.steel,
        0.006,
        true,
      );
    } else if (/Staff/.test(name)) {
      add(along(-0.5, 1.08, 0.019, 0.016), FORGE_COLORS.wood);
      add(place(sphere(0.055), [0, 0, 1.15]), accent, 0.004);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        add(
          capsule([0, 0, 1.06], [Math.cos(a) * 0.045, Math.sin(a) * 0.045, 1.17], 0.008, 0.004),
          FORGE_COLORS.gold,
          0.006,
          true,
        );
      }
    } else if (/Wand/.test(name)) {
      add(along(-0.04, 0.3, 0.01, 0.006), FORGE_COLORS.wood);
      add(place(sphere(0.02), [0, 0, 0.32]), accent, 0.004);
    } else if (/Crossbow/.test(name)) {
      add(place(roundBox(0.025, 0.025, 0.22, 0.01), [0, 0.02, 0.12]), FORGE_COLORS.wood);
      add(
        intersect(place(torus(0.24, 0.012), [0, 0.02, 0.08]), halfSpace([0, 0, 0.22], [0, 0, 1], BIG)),
        FORGE_COLORS.darkSteel,
        0,
        true,
      );
    } else if (/Bow/.test(name)) {
      const Rb = /Long/.test(name) ? 0.52 : 0.42;
      add(
        intersect(
          place(torus(Rb, 0.013), [0, Rb * 0.95, 0], euler(0, 0, Math.PI / 2)),
          halfSpace([0, Rb * 0.3, 0], [0, -1, 0], BIG),
        ),
        FORGE_COLORS.wood,
      );
      const chord = Math.sqrt(Rb * Rb - (Rb * 0.65) ** 2);
      add(capsule([0, Rb * 0.3, -chord], [0, Rb * 0.3, chord], 0.003, 0.003), FORGE_COLORS.white);
    } else if (/Spellbook|Tome/.test(name)) {
      add(place(roundBox(0.075, 0.024, 0.1, 0.008), [0, 0, 0.06]), mix(accent, '#000000', 0.35));
      add(place(roundBox(0.066, 0.027, 0.092, 0.004), [0.01, 0, 0.06]), FORGE_COLORS.paper);
    } else if (/Throwable/.test(name)) {
      add(place(sphere(0.04), [0, 0, 0.02]), FORGE_COLORS.pupil);
    }
    if (parts.length > 0) out.push({ name, h: FORGE_GRID.gear, parts });
  }
  return out;
}
