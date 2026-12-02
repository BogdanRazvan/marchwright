/**
 * The Ballista (spec 0047): a great crossbow on a post. Its bow arms sit in twisted rope skeins and
 * flex back as the slider (`nock`) winches the string and bolt back; the release snaps them forward.
 * The bow, stock and winch turn on the post (`turret`); the cross legs stay put (`base`). Pure data.
 */
import { frustum, place, roundBox, sphere, union, type V3 } from '../sdf';
import { MACHINE_COLORS as C, banner, beam, drum, key, motionSet, pose, rigid, rod, rope } from './parts';
import type { Machine, MachineMotion, MachinePart, MachinePose, MachineRig } from './types';

const POST_TOP = 0.36;
const STOCK_Y = 0.47;
const BOW_Z = 0.26;
const PIVOT_X = 0.13;
const TIP: V3 = [0.5, STOCK_Y, 0.13];
const NOCK: V3 = [0, STOCK_Y + 0.035, 0.1];
const STRING_R = 0.04;

const rig: MachineRig = {
  footprint: 0.6,
  bones: [
    { name: 'base', parent: null, pivot: [0, 0, 0] },
    { name: 'turret', parent: 'base', pivot: [0, POST_TOP, 0] },
    { name: 'limb_l', parent: 'turret', pivot: [PIVOT_X, STOCK_Y, BOW_Z] },
    { name: 'limb_r', parent: 'turret', pivot: [-PIVOT_X, STOCK_Y, BOW_Z] },
    { name: 'nock', parent: 'turret', pivot: NOCK },
    { name: 'ammo', parent: 'nock', pivot: NOCK },
    { name: 'banner', parent: 'turret', pivot: [0.2, STOCK_Y, -0.34] },
  ],
};

const mirror = (p: V3): V3 => [-p[0], p[1], p[2]];

function parts(): MachinePart[] {
  const out: MachinePart[] = [];
  // Base: two crossed legs on the ground and a post.
  for (const [a, b] of [
    [
      [-0.42, 0.04, -0.42],
      [0.42, 0.04, 0.42],
    ],
    [
      [0.42, 0.04, -0.42],
      [-0.42, 0.04, 0.42],
    ],
  ] as [V3, V3][])
    out.push(rigid('base', beam(a, b, 0.075), C.darkWood));
  for (const s of [-1, 1] as const)
    for (const t of [-1, 1] as const)
      out.push(
        rigid('base', place(roundBox(0.05, 0.03, 0.05, 0.01), [0.4 * s, 0.04, 0.4 * t]), C.iron, {
          metal: true,
        }),
      );
  out.push(rigid('base', drum([0, 0.2, 0], 0.34, 0.07, 0.055), C.wood));
  out.push(rigid('base', drum([0, 0.09, 0], 0.06, 0.095, 0.085), C.iron, { metal: true }));
  // Top: the yoke on the post, the long stock with its groove, the bow frame and the winch.
  out.push(rigid('turret', drum([0, POST_TOP + 0.02, 0], 0.05, 0.08, 0.075), C.iron, { metal: true }));
  out.push(rigid('turret', place(roundBox(0.09, 0.05, 0.1, 0.015), [0, POST_TOP + 0.08, 0]), C.wood));
  out.push(rigid('turret', beam([0, STOCK_Y, -0.48], [0, STOCK_Y, 0.42], 0.075), C.wood));
  out.push(
    rigid('turret', place(roundBox(0.012, 0.02, 0.44), [0, STOCK_Y + 0.04, -0.03]), C.darkWood, {
      carve: true,
      k: 0.004,
    }),
  );
  out.push(rigid('turret', place(roundBox(0.2, 0.065, 0.06, 0.012), [0, STOCK_Y, BOW_Z]), C.wood));
  for (const z of [BOW_Z - 0.065, BOW_Z + 0.065])
    out.push(
      rigid('turret', place(roundBox(0.21, 0.072, 0.008, 0.004), [0, STOCK_Y, z]), C.iron, { metal: true }),
    );
  for (const x of [PIVOT_X, -PIVOT_X])
    out.push(rigid('turret', drum([x, STOCK_Y, BOW_Z], 0.2, 0.038), C.darkRope, { grid: 'fittings' }));
  out.push(rigid('turret', rod([-0.13, STOCK_Y, -0.43], [0.13, STOCK_Y, -0.43], 0.035), C.darkWood));
  for (const s of [-1, 1])
    out.push(
      rigid('turret', rod([0.14 * s, STOCK_Y, -0.43], [0.14 * s, STOCK_Y + 0.09, -0.48], 0.012), C.iron, {
        metal: true,
      }),
    );
  for (const z of [-0.43, 0.35])
    out.push(
      rigid('turret', place(roundBox(0.045, 0.044, 0.012, 0.004), [0, STOCK_Y, z]), C.iron, { metal: true }),
    );
  // Bow arms, tapering out to iron tips.
  for (const [bone, s] of [
    ['limb_l', 1],
    ['limb_r', -1],
  ] as const) {
    const pivot: V3 = [PIVOT_X * s, STOCK_Y, BOW_Z];
    const tip = s > 0 ? TIP : mirror(TIP);
    out.push(rigid(bone, place(frustum(0.05, 0.045, 0.04), pivot), C.wood));
    out.push(rigid(bone, union(0.01, beam(pivot, tip, 0.04, 0.012)), C.paleWood));
    out.push(rigid(bone, place(sphere(0.026), tip), C.iron, { metal: true }));
  }
  // The slider that carries the string and bolt back.
  out.push(
    rigid('nock', place(roundBox(0.05, 0.022, 0.04, 0.008), [0, STOCK_Y + 0.03, NOCK[2]]), C.iron, {
      metal: true,
    }),
  );
  // The bolt, loaded.
  const by = STOCK_Y + 0.065;
  out.push(
    rigid('ammo', rod([0, by, NOCK[2] - 0.02], [0, by, NOCK[2] + 0.4], 0.016), C.paleWood, {
      grid: 'fittings',
    }),
  );
  out.push(
    rigid(
      'ammo',
      place(frustum(0.035, 0.028, 0.002, 0.002), [0, by, NOCK[2] + 0.43], [1, 0, 0, 0, 0, -1, 0, 1, 0]),
      C.steel,
      {
        metal: true,
      },
    ),
  );
  for (const r of [0, Math.PI / 2])
    out.push(
      rigid(
        'ammo',
        place(roundBox(0.03 * Math.cos(r) + 0.003, 0.03 * Math.sin(r) + 0.003, 0.04), [
          0,
          by,
          NOCK[2] + 0.02,
        ]),
        '#d9ccb0',
        { grid: 'fittings' },
      ),
    );
  // The string: two halves from each arm tip to the slider, bending as both move.
  out.push(rope('limb_l', 'nock', TIP, NOCK, STRING_R));
  out.push(rope('limb_r', 'nock', mirror(TIP), NOCK, STRING_R));
  out.push(...banner('banner', [0.2, STOCK_Y, -0.34], 0.5, 0.3));
  return out;
}

/** Drawn back: the slider winched back, the arms flexed. */
const drawn = (k: number): MachinePose => ({
  move: { nock: [0, 0, -0.3 * k] },
  turn: { limb_l: [0, 0.38 * k, 0], limb_r: [0, -0.38 * k, 0] },
});

function fire(variant: 0 | 1 | 2, big = false): MachineMotion {
  const pace = big ? 1.35 : ([1, 0.92, 1.08][variant] ?? 1);
  const kick = big ? 1.5 : ([1, 1.2, 0.85][variant] ?? 1);
  const t = (s: number): number => s * pace;
  const release = t(0.6);
  const recoil: MachinePose = {
    turn: { turret: [-0.06 * kick, 0, 0] },
    move: { turret: [0, 0, -0.025 * kick] },
  };
  return {
    loop: false,
    release,
    keys: [
      key(0),
      key(t(0.18), drawn(0.25)),
      key(t(0.52), drawn(1)),
      key(release, pose(drawn(1), { hide: ['ammo'] })),
      key(
        t(0.66),
        pose(recoil, {
          turn: { limb_l: [0, -0.1, 0], limb_r: [0, 0.1, 0] },
          move: { nock: [0, 0, 0.03] },
          hide: ['ammo'],
        }),
      ),
      key(t(0.78), pose({ turn: { limb_l: [0, 0.04, 0], limb_r: [0, -0.04, 0] }, hide: ['ammo'] })),
      key(t(1.0), { hide: ['ammo'] }),
      key(t(1.1)),
    ],
  };
}

function wreck(forward: boolean): MachineMotion {
  const s = forward ? 1 : -1;
  const broken: MachinePose = {
    turn: {
      turret: [0.32 * s, 0, 0.18],
      limb_l: [0.6, 0.5, -0.9],
      limb_r: [-0.4, -0.3, 0.7],
      banner: [0, 0.2, -1.3],
    },
    move: {
      base: [0, -0.06, 0],
      turret: [0, -0.16, 0.05 * s],
      limb_l: [0.05, -0.25, 0],
      limb_r: [-0.04, -0.3, 0.02],
      nock: [0, 0.02, -0.12],
    },
    hide: ['ammo'],
  };
  return {
    loop: false,
    keys: [
      key(0),
      key(0.12, { turn: { turret: [0.08 * s, 0, 0.05] }, move: { nock: [0, 0, 0.04] }, hide: ['ammo'] }),
      key(0.42, pose(broken, { move: { turret: [0, 0.06, 0] } })),
      key(0.62, broken),
      key(1.4, broken),
    ],
  };
}

export function ballista(): Machine {
  return {
    id: 'ballista',
    model: { rig, parts: parts() },
    motions: motionSet((v) => fire(v), fire(0, true), wreck(false), wreck(true)),
  };
}
