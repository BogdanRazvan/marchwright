/**
 * The Trebuchet (spec 0047): a long arm on a tall A frame, a heavy box of stones hung from its short
 * end. Loaded, the long end rests low at the back with the stone in a sling lying along the frame; the
 * weight drops, the arm swings up and over, the sling whips the pouch round and the stone flies. The
 * frame turns on a low platform (`turret` on `base`). Pure data.
 */
import { ellipsoid, place, roundBox, sphere, type V3 } from '../sdf';
import { MACHINE_COLORS as C, banner, beam, drum, key, motionSet, pose, rigid, rod, rope } from './parts';
import type { Machine, MachineMotion, MachinePart, MachinePose, MachineRig } from './types';

const DECK = 0.06;
const RAIL_Y = DECK + 0.05;
const AXLE: V3 = [0, 1.2, 0];
const TIP: V3 = [0, 0.16, -0.68];
/** The short end, opposite the tip, about a quarter of the arm's length. */
const SHORT: V3 = [0, AXLE[1] + (AXLE[1] - TIP[1]) * 0.27, AXLE[2] + (AXLE[2] - TIP[2]) * 0.27];
const POUCH: V3 = [0, 0.1, -0.32];
const SLING_R = 0.056;
/** The arm's turn from loaded to the top of its swing (radians about x). */
const OVER = 3.0;
/** The pouch's turn about the tip that lines the sling up with the arm. */
const STRAIGHT = 1.98;

const rig: MachineRig = {
  footprint: 0.9,
  bones: [
    { name: 'base', parent: null, pivot: [0, 0, 0] },
    { name: 'turret', parent: 'base', pivot: [0, DECK, 0] },
    { name: 'arm', parent: 'turret', pivot: AXLE },
    { name: 'weight', parent: 'arm', pivot: SHORT },
    { name: 'pouch', parent: 'arm', pivot: TIP },
    { name: 'ammo', parent: 'pouch', pivot: POUCH },
    { name: 'banner', parent: 'turret', pivot: [0.32, RAIL_Y, -0.46] },
  ],
};

function parts(): MachinePart[] {
  const out: MachinePart[] = [];
  // Base: a low square platform, iron at the corners.
  out.push(rigid('base', place(roundBox(0.5, DECK / 2, 0.5, 0.012), [0, DECK / 2, 0]), C.darkWood));
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      out.push(
        rigid('base', place(roundBox(0.06, 0.02, 0.06, 0.008), [0.46 * s, DECK, 0.46 * t]), C.iron, {
          metal: true,
        }),
      );
  out.push(rigid('base', drum([0, DECK + 0.004, 0], 0.012, 0.12, 0.12, 0.003), C.iron, { metal: true }));
  // Frame: rails and cross beams on the platform, two A frames up to the axle, side braces.
  for (const s of [-1, 1]) {
    out.push(rigid('turret', beam([0.27 * s, RAIL_Y, -0.56], [0.27 * s, RAIL_Y, 0.56], 0.08), C.wood));
    for (const z of [-0.5, 0.5])
      out.push(rigid('turret', beam([0.27 * s, RAIL_Y, z], [0.23 * s, AXLE[1] - 0.02, 0], 0.07), C.wood));
    out.push(
      rigid(
        'turret',
        beam([0.27 * s, RAIL_Y + 0.42, -0.31], [0.27 * s, RAIL_Y + 0.42, 0.31], 0.05),
        C.darkWood,
      ),
    );
    out.push(rigid('turret', beam([0.27 * s, RAIL_Y, 0.06], [0.48 * s, RAIL_Y, 0.06], 0.05), C.darkWood));
    out.push(rigid('turret', beam([0.48 * s, RAIL_Y, 0.06], [0.25 * s, 0.6, 0.06], 0.045), C.darkWood));
    out.push(
      rigid('turret', place(roundBox(0.045, 0.06, 0.06, 0.01), [0.23 * s, AXLE[1], 0]), C.iron, {
        metal: true,
      }),
    );
  }
  for (const z of [-0.5, 0.5])
    out.push(rigid('turret', beam([-0.31, RAIL_Y, z], [0.31, RAIL_Y, z], 0.07), C.darkWood));
  out.push(rigid('turret', rod([-0.27, AXLE[1], 0], [0.27, AXLE[1], 0], 0.03), C.iron, { metal: true }));
  // The trough the sling lies in, between the rails at the back.
  out.push(rigid('turret', place(roundBox(0.12, 0.012, 0.3, 0.006), [0, RAIL_Y - 0.02, -0.3]), C.paleWood));
  // The arm: thick at the axle, tapering to the tip, banded with iron.
  out.push(rigid('arm', beam(SHORT, TIP, 0.07, 0.016), C.paleWood));
  out.push(rigid('arm', place(roundBox(0.06, 0.06, 0.06, 0.012), AXLE), C.wood));
  for (const t of [0.35, 0.65]) {
    const at: V3 = [0, AXLE[1] + (TIP[1] - AXLE[1]) * t, AXLE[2] + (TIP[2] - AXLE[2]) * t];
    out.push(rigid('arm', place(roundBox(0.045, 0.045, 0.045, 0.006), at), C.iron, { metal: true }));
  }
  out.push(rigid('arm', place(sphere(0.022), TIP), C.iron, { metal: true }));
  // The counterweight: an iron strapped box hanging from the short end.
  const box: V3 = [SHORT[0], SHORT[1] - 0.2, SHORT[2]];
  for (const s of [-1, 1])
    out.push(
      rigid('weight', rod([0.06 * s, SHORT[1], SHORT[2]], [0.1 * s, box[1] + 0.1, box[2]], 0.012), C.iron, {
        metal: true,
      }),
    );
  out.push(
    rigid('weight', rod([-0.1, SHORT[1], SHORT[2]], [0.1, SHORT[1], SHORT[2]], 0.02), C.iron, {
      metal: true,
    }),
  );
  out.push(rigid('weight', place(roundBox(0.15, 0.11, 0.12, 0.014), box), C.darkWood));
  for (const y of [-0.06, 0.06])
    out.push(
      rigid('weight', place(roundBox(0.156, 0.012, 0.126, 0.004), [box[0], box[1] + y, box[2]]), C.iron, {
        metal: true,
      }),
    );
  // The sling and its pouch, and the stone in it.
  out.push(rope('arm', 'pouch', TIP, POUCH, SLING_R));
  out.push(rigid('pouch', place(ellipsoid(0.07, 0.045, 0.08), POUCH), C.leather, { grid: 'fittings' }));
  out.push(
    rigid('ammo', place(sphere(0.07), [POUCH[0], POUCH[1] + 0.05, POUCH[2]]), C.stone, { grid: 'fittings' }),
  );
  out.push(...banner('banner', [0.32, RAIL_Y, -0.46], 0.85, 0.36));
  return out;
}

/** The arm turned by `a`, the weight kept hanging, the pouch turned by `p` about the tip. */
const swing = (a: number, p: number, extra: MachinePose = {}): MachinePose =>
  pose({ turn: { arm: [a, 0, 0], weight: [-a, 0, 0], pouch: [p, 0, 0] } }, extra);

function fire(variant: 0 | 1 | 2, big = false): MachineMotion {
  const pace = big ? 1.25 : ([1, 0.94, 1.06][variant] ?? 1);
  const kick = big ? 1.4 : ([1, 1.15, 0.9][variant] ?? 1);
  const t = (s: number): number => s * pace;
  const release = t(1.02);
  const flown = { hide: ['ammo'] };
  const rock: MachinePose = { turn: { turret: [-0.03 * kick, 0, 0] }, move: { turret: [0, 0, 0.02 * kick] } };
  return {
    loop: false,
    release,
    keys: [
      key(0),
      key(t(0.3), swing(-0.04, 0)),
      key(t(0.72), swing(1.0, -0.45)),
      key(t(0.92), swing(2.1, 0.7)),
      key(release, swing(2.7, STRAIGHT, pose(rock, flown))),
      key(t(1.16), swing(OVER, 2.8, flown)),
      key(t(1.4), swing(OVER - 0.42, 2.3, flown)),
      key(t(1.7), swing(OVER - 0.12, 2.0, flown)),
      key(t(2.5), swing(0.45, 0.4, flown)),
      key(t(2.8), swing(0, 0)),
      key(t(2.95)),
    ],
  };
}

function wreck(forward: boolean): MachineMotion {
  const s = forward ? 1 : -1;
  const broken: MachinePose = pose(
    {
      turn: { turret: [0.2 * s, 0, 0.14], banner: [0, 0, -1.45] },
      move: {
        base: [0, -0.05, 0],
        turret: [0, -0.18, 0.05 * s],
        arm: [0.1, -0.5, 0.15 * s],
        weight: [0, -0.25, 0],
      },
      hide: ['ammo'],
    },
    swing(1.2 * s, 0.6),
  );
  return {
    loop: false,
    keys: [
      key(0),
      key(0.16, swing(0.4 * s, 0.2, { hide: ['ammo'] })),
      key(0.48, pose(broken, { move: { turret: [0, 0.06, 0] } })),
      key(0.7, broken),
      key(1.4, broken),
    ],
  };
}

export function trebuchet(): Machine {
  return {
    id: 'trebuchet',
    model: { rig, parts: parts() },
    motions: motionSet((v) => fire(v), fire(0, true), wreck(false), wreck(true)),
  };
}
