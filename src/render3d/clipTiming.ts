/**
 * Where each one-shot clip "lands", as a fraction of its length: the frame a blade connects, an
 * arrow leaves the string or a spell leaves the hand. Measured from the KayKit rigs by sampling
 * the right hand's speed frame by frame (peak speed ≈ the strike), then rounded.
 */
import type { Clips } from '../art/look3d';
import type { MachineId } from '../forge/machines/types';
import { machineRelease } from './machines';

const CONTACT: Readonly<Record<string, number>> = {
  '1H_Melee_Attack_Chop': 0.55,
  '1H_Melee_Attack_Slice_Horizontal': 0.23,
  '1H_Melee_Attack_Slice_Diagonal': 0.38,
  '1H_Melee_Attack_Stab': 0.24,
  '2H_Melee_Attack_Stab': 0.24,
  Dualwield_Melee_Attack_Stab: 0.24,
  Spellcast_Raise: 0.12,
  Throw: 0.52,
  '2H_Melee_Attack_Chop': 0.5,
  '2H_Melee_Attack_Slice': 0.36,
  '2H_Melee_Attack_Spin': 0.5,
  Dualwield_Melee_Attack_Slice: 0.5,
  Dualwield_Melee_Attack_Chop: 0.45,
  Block_Attack: 0.34,
  '1H_Ranged_Shoot': 0.12,
  '2H_Ranged_Shoot': 0.14,
  '1H_Ranged_Shooting': 0.3,
  '2H_Ranged_Shooting': 0.31,
  Spellcast_Shoot: 0.1,
  Spellcast_Long: 0.3,
  // Unarmed (the sumo line, spec 0031): the striking hand or foot.
  Unarmed_Melee_Attack_Punch_A: 0.29,
  Unarmed_Melee_Attack_Punch_B: 0.29,
  Unarmed_Melee_Attack_Kick: 0.34,
};

/** Clips with measured timing (the rest fall back to an estimate). */
export const hasTiming = (clip: string): boolean => clip in CONTACT && clip in COCKED;

export function contactFraction(clip: string): number {
  return CONTACT[clip] ?? 0.4;
}

/**
 * The "cocked" frame: weapon drawn fully back just before the strike (the slowest point of the
 * hand between wind-up start and contact), as a fraction of the clip.
 */
const COCKED: Readonly<Record<string, number>> = {
  '1H_Melee_Attack_Chop': 0.48,
  '1H_Melee_Attack_Slice_Horizontal': 0.18,
  '1H_Melee_Attack_Slice_Diagonal': 0.31,
  '1H_Melee_Attack_Stab': 0.2,
  '2H_Melee_Attack_Stab': 0.2,
  Dualwield_Melee_Attack_Stab: 0.2,
  Spellcast_Raise: 0.02,
  Throw: 0.42,
  '2H_Melee_Attack_Chop': 0.36,
  '2H_Melee_Attack_Slice': 0.29,
  '2H_Melee_Attack_Spin': 0.23,
  Dualwield_Melee_Attack_Slice: 0.43,
  Dualwield_Melee_Attack_Chop: 0.25,
  Block_Attack: 0.23,
  '1H_Ranged_Shoot': 0.03,
  '2H_Ranged_Shoot': 0.03,
  '1H_Ranged_Shooting': 0.25,
  '2H_Ranged_Shooting': 0.09,
  Spellcast_Shoot: 0.02,
  Spellcast_Long: 0.13,
  Unarmed_Melee_Attack_Punch_A: 0.21,
  Unarmed_Melee_Attack_Punch_B: 0.2,
  Unarmed_Melee_Attack_Kick: 0.17,
};

export function cockedFraction(clip: string): number {
  return Math.min(contactFraction(clip), COCKED[clip] ?? contactFraction(clip) * 0.7);
}

/** A unit's contact fraction for a clip: a machine's from its motion's release (spec 0047), else the table. */
export function contactOf(
  look: { readonly machine: MachineId | null; readonly clips: Clips },
  clip: string,
): number {
  return look.machine ? machineRelease(look.machine, look.clips, clip) : contactFraction(clip);
}

/** A unit's cocked fraction: a machine's is 0.7 of its release, else the table. */
export function cockedOf(
  look: { readonly machine: MachineId | null; readonly clips: Clips },
  clip: string,
): number {
  return look.machine ? contactOf(look, clip) * 0.7 : cockedFraction(clip);
}
