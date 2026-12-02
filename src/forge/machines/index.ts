/**
 * The machines (spec 0047): each id's builder, built once, and the checks every machine must pass.
 * Pure data and maths.
 */
import { ballista } from './ballista';
import { catapult } from './catapult';
import { bonesOf, motionLength } from './kinematics';
import { trebuchet } from './trebuchet';
import { REQUIRED_BONES, type Machine, type MachineId, type MachineMotion } from './types';

export { MACHINE_IDS, type MachineId } from './types';

const BUILDERS: Readonly<Record<MachineId, () => Machine>> = { ballista, catapult, trebuchet };
const built = new Map<MachineId, Machine>();

/** A machine by id, built once. */
export function machine(id: MachineId): Machine {
  let m = built.get(id);
  if (!m) {
    m = BUILDERS[id]();
    built.set(id, m);
  }
  return m;
}

/** When a motion's shot leaves, as a share of its length (0.4 when it has no release, as clipTiming). */
export function releaseFraction(m: MachineMotion): number {
  const len = motionLength(m);
  return m.release !== undefined && len > 0 ? m.release / len : 0.4;
}

/** Everything wrong with a machine's rig, parts and motions (empty when it is sound). */
export function machineProblems(m: Machine): string[] {
  const out: string[] = [];
  const bones = m.model.rig.bones;
  const names = new Set(bones.map((b) => b.name));
  if (names.size !== bones.length) out.push('two bones share a name');
  const roots = bones.filter((b) => b.parent === null);
  if (roots.length !== 1 || roots[0]?.name !== 'base') out.push('the one root must be base');
  for (const b of bones) {
    if (b.parent !== null && !names.has(b.parent)) out.push(`${b.name}: unknown parent ${b.parent}`);
    // Walk up: a cycle never reaches the root.
    let at: string | null = b.name;
    for (let i = 0; at !== null && i <= bones.length; i++)
      at = bones.find((x) => x.name === at)?.parent ?? null;
    if (at !== null) out.push(`${b.name}: its parents loop`);
  }
  for (const req of REQUIRED_BONES[m.id]) if (!names.has(req)) out.push(`missing bone ${req}`);
  for (const p of m.model.parts)
    for (const b of bonesOf(p)) if (!names.has(b)) out.push(`a part follows unknown bone ${b}`);
  for (const [job, motion] of Object.entries(m.motions)) {
    const len = motionLength(motion);
    let last = -1;
    for (const k of motion.keys) {
      if (k.t <= last) out.push(`${job}: keys out of order`);
      last = k.t;
      const used = [
        ...Object.keys(k.pose.turn ?? {}),
        ...Object.keys(k.pose.move ?? {}),
        ...(k.pose.hide ?? []),
      ];
      for (const b of used) if (!names.has(b)) out.push(`${job}: unknown bone ${b}`);
      const dying = job === 'death' || job === 'deathForward';
      if (!dying && (k.pose.turn?.base || k.pose.move?.base)) out.push(`${job}: the base moves`);
    }
    const fires = job === 'attack' || job === 'attack2' || job === 'attack3' || job === 'cast';
    if (!fires) continue;
    const r = motion.release;
    if (r === undefined || r <= 0 || r >= len) {
      out.push(`${job}: release outside the motion`);
      continue;
    }
    const at = (t: number): boolean => {
      // Hidden from the last key at or before t (keys are stepped for hiding).
      let hidden = false;
      for (const k of motion.keys) if (k.t <= t + 1e-9) hidden = (k.pose.hide ?? []).includes('ammo');
      return hidden;
    };
    if (at(r - 1e-3)) out.push(`${job}: ammo hidden before the release`);
    if (!at(r)) out.push(`${job}: ammo still shown at the release`);
    if (at(len)) out.push(`${job}: ammo not reloaded by the end`);
  }
  return out;
}
