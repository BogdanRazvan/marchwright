/**
 * The forge's machines (spec 0047): siege engines built from rigid parts on named hinges, with a few
 * bending strings and ropes. A separate pipeline from the forge's people: machines share only the clay
 * (`sdf.ts`) and the mesher (`mesher.ts`). Pure data.
 */
import type { Job } from '../motion';
import type { Clay } from '../mesher';
import type { Shape, V3 } from '../sdf';

export const MACHINE_IDS = ['ballista', 'catapult', 'trebuchet'] as const;
export type MachineId = (typeof MACHINE_IDS)[number];

/** A hinge: its parent, and the point it turns about at rest (model metres, +y up, +z toward the enemy). */
export interface MachineBone {
  readonly name: string;
  readonly parent: string | null;
  readonly pivot: V3;
}

export interface MachineRig {
  readonly bones: readonly MachineBone[];
  /**
   * The share of a board cell the machine's turning circle fills: its largest radius from the
   * turret's axis, over every motion but death, is half of this.
   */
  readonly footprint: number;
}

/** Grid spacing of each kind of part, metres (spec 0047). */
export const MACHINE_GRID = { frame: 0.022, fittings: 0.01, banner: 0.012 } as const;
export type MachineGrid = keyof typeof MACHINE_GRID;

/** A colour painted over part of a part's surface. */
export interface MachinePaint {
  readonly shape: Shape;
  readonly color: string;
}

/** A part follows one bone rigidly, or bends between two along a segment from `a` (on `from`) to `b`. */
export type MachineFollow =
  { readonly bone: string } | { readonly bend: readonly [string, string]; readonly a: V3; readonly b: V3 };

export interface MachinePart extends Clay {
  readonly color: string;
  readonly grid: MachineGrid;
  readonly follow: MachineFollow;
  readonly paint?: readonly MachinePaint[];
  /** Iron (the forge's shiny material) rather than wood, rope or cloth. */
  readonly metal?: boolean;
}

export interface MachineModel {
  readonly rig: MachineRig;
  readonly parts: readonly MachinePart[];
}

/**
 * A pose: bones turned from rest (radians, as a Three.js 'XYZ' Euler in the parent's frame), moved from
 * rest (metres), and hidden (the loaded ammo after it flies).
 */
export interface MachinePose {
  readonly turn?: Readonly<Record<string, V3>>;
  readonly move?: Readonly<Record<string, V3>>;
  readonly hide?: readonly string[];
}

export interface MachineKey {
  readonly t: number;
  readonly pose: MachinePose;
}

export interface MachineMotion {
  readonly keys: readonly MachineKey[];
  readonly loop: boolean;
  /** Seconds into the motion the shot leaves (firing motions only). */
  readonly release?: number;
}

export interface Machine {
  readonly id: MachineId;
  readonly model: MachineModel;
  readonly motions: Readonly<Record<Job, MachineMotion>>;
}

/** The bones every machine of an id must have (spec 0047, AC-4). */
export const REQUIRED_BONES: Readonly<Record<MachineId, readonly string[]>> = {
  ballista: ['base', 'turret', 'limb_l', 'limb_r', 'nock', 'ammo', 'banner'],
  catapult: ['base', 'turret', 'arm', 'ammo', 'banner'],
  trebuchet: ['base', 'turret', 'arm', 'weight', 'pouch', 'ammo', 'banner'],
};
