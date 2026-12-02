/**
 * Helpers the machine builders share (spec 0047): colours, a part maker, beams between two points,
 * the Templar banner, and motion keys for the poses every machine has. Pure data and maths.
 */
import { MACHINE_MARK } from '../../art/factionLooks';
import type { Job } from '../motion';
import { FORGE_COLORS } from '../model';
import { alignY, capsule, frustum, place, roundBox, union, type Shape, type V3 } from '../sdf';
import type { MachineGrid, MachineKey, MachineMotion, MachinePaint, MachinePart, MachinePose } from './types';

export const MACHINE_COLORS = {
  wood: FORGE_COLORS.wood,
  darkWood: '#563a24',
  paleWood: '#9a7046',
  iron: FORGE_COLORS.darkSteel,
  steel: FORGE_COLORS.steel,
  rope: '#b39a6a',
  darkRope: '#7d6a48',
  leather: FORGE_COLORS.leather,
  stone: '#8d877c',
} as const;

export interface PartOpts {
  readonly k?: number;
  readonly metal?: boolean;
  readonly carve?: boolean;
  readonly grid?: MachineGrid;
  readonly paint?: readonly MachinePaint[];
}

/** A rigid part on `bone`. */
export function rigid(bone: string, shape: Shape, color: string, o: PartOpts = {}): MachinePart {
  return {
    shape,
    color,
    k: o.k ?? 0.004,
    grid: o.grid ?? (o.metal ? 'fittings' : 'frame'),
    follow: { bone },
    ...(o.metal ? { metal: true } : {}),
    ...(o.carve ? { carve: true } : {}),
    ...(o.paint ? { paint: o.paint } : {}),
  };
}

/** A rope or string from `a` (on bone `from`) to `b` (on bone `to`), bending between them. */
export function rope(
  from: string,
  to: string,
  a: V3,
  b: V3,
  r: number,
  color: string = MACHINE_COLORS.rope,
): MachinePart {
  return { shape: capsule(a, b, r, r), color, k: 0, grid: 'fittings', follow: { bend: [from, to], a, b } };
}

/** A square beam from `a` to `b`, `w` across, edges rounded. */
export function beam(a: V3, b: V3, w: number, round = 0.006): Shape {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  return place(roundBox(w / 2, len / 2, w / 2, round), mid, alignY(d));
}

/** A round rod (axle, pole, drum) from `a` to `b`. */
export function rod(a: V3, b: V3, r: number): Shape {
  return capsule(a, b, r, r);
}

/** A disc or drum standing on its axis along y, at `at`. */
export function drum(at: V3, h: number, r1: number, r2 = r1, round = 0.004): Shape {
  return place(frustum(h / 2, r1, r2, round), at);
}

/**
 * The Templar banner on `bone`: a pole from `foot` up `height`, a cloth hanging from its top on the
 * side `side` (+1 to +x), white with the red cross (the Templar mark, spec 0035).
 */
export function banner(bone: string, foot: V3, height: number, size: number, side = 1): MachinePart[] {
  const mark = MACHINE_MARK.templars;
  const top: V3 = [foot[0], foot[1] + height, foot[2]];
  const w = size * 0.42;
  const h = size * 0.6;
  const c: V3 = [foot[0] + side * (w + 0.012), top[1] - h - 0.03, foot[2]];
  const t = 0.009;
  // The cloth hangs across x, facing forward and back; the cross is painted through both faces.
  const crossOnCloth: Shape = union(
    0,
    place(roundBox(w * 0.16, h * 0.86, t * 2), c),
    place(roundBox(w * 0.86, w * 0.16, t * 2), [c[0], c[1] + h * 0.2, c[2]]),
  );
  return [
    rigid(bone, rod(foot, top, 0.014), MACHINE_COLORS.darkWood, { grid: 'banner' }),
    rigid(bone, drum(top, 0.03, 0.022), MACHINE_COLORS.iron, { metal: true, grid: 'banner' }),
    rigid(
      bone,
      rod([foot[0], top[1] - 0.03, foot[2]], [c[0] + side * w, top[1] - 0.03, foot[2]], 0.009),
      MACHINE_COLORS.darkWood,
      {
        grid: 'banner',
      },
    ),
    rigid(bone, place(roundBox(w, h, t, 0.004), c), mark.cloth, {
      grid: 'banner',
      paint: [{ shape: crossOnCloth, color: mark.cross }],
    }),
  ];
}

/** A key. */
export const key = (t: number, pose: MachinePose = {}): MachineKey => ({ t, pose });

/** Holds the rest pose (a machine cannot walk, dodge or cheer). */
export const still: MachineMotion = { keys: [key(0), key(1)], loop: true };

/** Merge poses: turns and moves add, hides join. */
export function pose(...ps: readonly MachinePose[]): MachinePose {
  const turn: Record<string, V3> = {};
  const move: Record<string, V3> = {};
  const hide = new Set<string>();
  for (const p of ps) {
    for (const [k, v] of Object.entries(p.turn ?? {})) {
      const c = turn[k] ?? [0, 0, 0];
      turn[k] = [c[0] + v[0], c[1] + v[1], c[2] + v[2]];
    }
    for (const [k, v] of Object.entries(p.move ?? {})) {
      const c = move[k] ?? [0, 0, 0];
      move[k] = [c[0] + v[0], c[1] + v[1], c[2] + v[2]];
    }
    for (const h of p.hide ?? []) hide.add(h);
  }
  return { turn, move, ...(hide.size ? { hide: [...hide] } : {}) };
}

/** A short jolt of the top (a hit), or a bigger rock that tilts the frame (a heavy hit). */
export function jolt(heavy: boolean): MachineMotion {
  const s = heavy ? 2.2 : 1;
  return {
    loop: false,
    keys: [
      key(0),
      key(0.06, { turn: { turret: [-0.05 * s, 0, 0.03 * s] }, move: { turret: [0, 0, -0.02 * s] } }),
      key(0.16, { turn: { turret: [0.025 * s, 0, -0.02 * s] } }),
      key(heavy ? 0.5 : 0.3),
    ],
  };
}

/** Scale a motion's pace (its times) by `f`. */
export function paced(m: MachineMotion, f: number): MachineMotion {
  return {
    loop: m.loop,
    keys: m.keys.map((k) => ({ t: k.t * f, pose: k.pose })),
    ...(m.release !== undefined ? { release: m.release * f } : {}),
  };
}

/** The full set of motions, from a machine's firing, ability, and two deaths. */
export function motionSet(
  fire: (variant: 0 | 1 | 2) => MachineMotion,
  cast: MachineMotion,
  death: MachineMotion,
  deathForward: MachineMotion,
): Record<Job, MachineMotion> {
  return {
    idle: still,
    run: still,
    attack: fire(0),
    attack2: fire(1),
    attack3: fire(2),
    cast,
    hit: jolt(false),
    hitHeavy: jolt(true),
    guard: still,
    death,
    deathForward,
    dodge: still,
    dodgeRight: still,
    dodgeBack: still,
    victory: still,
  };
}
