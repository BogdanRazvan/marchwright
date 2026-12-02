/**
 * The Catapult (spec 0047): a throwing arm in a twisted rope skein, wound down at the back with a
 * stone in its cup; it swings up and slams the padded crossbar, and the stone flies. The frame turns on
 * a low round platform (`turret` on `base`). Pure data.
 */
import { halfSpace, intersect, place, roundBox, shell, sphere, torus, type V3 } from '../sdf';
import { MACHINE_COLORS as C, banner, beam, drum, key, motionSet, pose, rigid, rod } from './parts';
import type { Machine, MachineMotion, MachinePart, MachinePose, MachineRig } from './types';

const DECK = 0.07;
const RAIL_Y = DECK + 0.08;
const AXLE: V3 = [0, RAIL_Y + 0.07, -0.12];
const CUP: V3 = [0, RAIL_Y + 0.12, -0.66];
const BAR_Z = 0.22;
const BAR_Y = 0.66;
/** The arm's turn from wound down to slammed on the crossbar (radians about x). */
const SLAM = 2.05;

const rig: MachineRig = {
  footprint: 0.75,
  bones: [
    { name: 'base', parent: null, pivot: [0, 0, 0] },
    { name: 'turret', parent: 'base', pivot: [0, DECK, 0] },
    { name: 'arm', parent: 'turret', pivot: AXLE },
    { name: 'ammo', parent: 'arm', pivot: CUP },
    { name: 'banner', parent: 'turret', pivot: [0.3, RAIL_Y, -0.5] },
  ],
};

function parts(): MachinePart[] {
  const out: MachinePart[] = [];
  // Base: a low round platform with an iron rim.
  out.push(rigid('base', drum([0, DECK / 2, 0], DECK, 0.58, 0.55, 0.01), C.darkWood));
  out.push(
    rigid('base', place(torus(0.585, 0.02), [0, DECK - 0.012, 0]), C.iron, { metal: true, grid: 'frame' }),
  );
  out.push(rigid('base', drum([0, DECK + 0.004, 0], 0.012, 0.1, 0.1, 0.003), C.iron, { metal: true }));
  // Frame: two side rails, cross beams, the uprights and the padded crossbar.
  for (const s of [-1, 1]) {
    out.push(rigid('turret', beam([0.26 * s, RAIL_Y, -0.74], [0.26 * s, RAIL_Y, 0.5], 0.08), C.wood));
    out.push(rigid('turret', beam([0.26 * s, RAIL_Y, BAR_Z - 0.04], [0.22 * s, BAR_Y, BAR_Z], 0.07), C.wood));
    out.push(
      rigid(
        'turret',
        beam([0.26 * s, RAIL_Y, BAR_Z + 0.3], [0.23 * s, BAR_Y - 0.05, BAR_Z + 0.02], 0.05),
        C.darkWood,
      ),
    );
    out.push(
      rigid('turret', place(roundBox(0.05, 0.05, 0.05, 0.01), [0.26 * s, RAIL_Y, AXLE[2]]), C.iron, {
        metal: true,
      }),
    );
    out.push(rigid('turret', drum([0.15 * s, AXLE[1], AXLE[2]], 0.02, 0.05), C.iron, { metal: true }));
  }
  for (const z of [-0.7, AXLE[2] + 0.2, 0.46])
    out.push(rigid('turret', beam([-0.3, RAIL_Y, z], [0.3, RAIL_Y, z], 0.07), C.darkWood));
  out.push(rigid('turret', beam([-0.26, BAR_Y, BAR_Z], [0.26, BAR_Y, BAR_Z], 0.08), C.wood));
  out.push(
    rigid('turret', rod([-0.16, BAR_Y, BAR_Z - 0.045], [0.16, BAR_Y, BAR_Z - 0.045], 0.045), C.leather),
  );
  // The twisted skein the arm sits in, across the frame.
  out.push(
    rigid('turret', rod([-0.22, AXLE[1], AXLE[2]], [0.22, AXLE[1], AXLE[2]], 0.055), C.darkRope, {
      grid: 'fittings',
    }),
  );
  // A winch at the back, and the rope down to the arm's tip.
  out.push(
    rigid('turret', rod([-0.25, RAIL_Y + 0.06, -0.72], [0.25, RAIL_Y + 0.06, -0.72], 0.035), C.darkWood),
  );
  // The arm, from the skein back to the cup.
  out.push(
    rigid(
      'arm',
      beam([0, AXLE[1], AXLE[2] + 0.04], [0, CUP[1] - 0.02, CUP[2] + 0.06], 0.06, 0.014),
      C.paleWood,
    ),
  );
  for (const t of [0.3, 0.62]) {
    const at: V3 = [0, AXLE[1] + (CUP[1] - AXLE[1]) * t, AXLE[2] + (CUP[2] - AXLE[2]) * t];
    out.push(rigid('arm', place(roundBox(0.04, 0.04, 0.012, 0.004), at), C.iron, { metal: true }));
  }
  const bowl = intersect(
    shell(sphere(0.1), 0.012),
    halfSpace([0, 0, 0], [0, -1, 0], [-0.12, -0.12, -0.12, 0.12, 0.12, 0.12]),
  );
  out.push(rigid('arm', place(bowl, [CUP[0], CUP[1] + 0.07, CUP[2]]), C.iron, { metal: true, k: 0.01 }));
  // The stone in the cup.
  out.push(
    rigid('ammo', place(sphere(0.075), [CUP[0], CUP[1] + 0.085, CUP[2]]), C.stone, { grid: 'fittings' }),
  );
  out.push(...banner('banner', [0.3, RAIL_Y, -0.5], 0.62, 0.34));
  return out;
}

const arm = (a: number, extra: MachinePose = {}): MachinePose => pose({ turn: { arm: [a, 0, 0] } }, extra);

function fire(variant: 0 | 1 | 2, big = false): MachineMotion {
  const pace = big ? 1.3 : ([1, 0.93, 1.07][variant] ?? 1);
  const kick = big ? 1.5 : ([1, 1.15, 0.85][variant] ?? 1);
  const t = (s: number): number => s * pace;
  const release = t(0.66);
  const shake: MachinePose = {
    turn: { turret: [0.05 * kick, 0, 0] },
    move: { turret: [0, 0.015 * kick, 0.02 * kick] },
  };
  const flown = { hide: ['ammo'] };
  return {
    loop: false,
    release,
    keys: [
      key(0),
      key(t(0.36), arm(-0.1)),
      key(t(0.5), arm(-0.12)),
      key(t(0.6), arm(1.3)),
      key(release, arm(SLAM, pose(shake, flown))),
      key(t(0.74), arm(SLAM - 0.22, flown)),
      key(t(0.84), arm(SLAM - 0.04, flown)),
      key(t(1.05), arm(SLAM, flown)),
      key(t(1.5), arm(0.5, flown)),
      key(t(1.62), arm(0.05)),
      key(t(1.75)),
    ],
  };
}

function wreck(forward: boolean): MachineMotion {
  const s = forward ? 1 : -1;
  const broken: MachinePose = {
    turn: { turret: [0.22 * s, 0, -0.12], arm: [1.0, 0.5, 0.45], banner: [0.3, 0, 1.4] },
    move: { base: [0, -0.04, 0], turret: [0, -0.12, 0.04 * s], arm: [0.08, -0.12, 0.05] },
    hide: ['ammo'],
  };
  return {
    loop: false,
    keys: [
      key(0),
      key(0.14, arm(0.9, { hide: ['ammo'] })),
      key(0.36, pose(broken, { move: { turret: [0, 0.05, 0] } })),
      key(0.56, broken),
      key(1.4, broken),
    ],
  };
}

export function catapult(): Machine {
  return {
    id: 'catapult',
    model: { rig, parts: parts() },
    motions: motionSet((v) => fire(v), fire(0, true), wreck(false), wreck(true)),
  };
}
