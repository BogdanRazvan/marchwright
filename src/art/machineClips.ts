/**
 * Machine clip names (spec 0047), apart from `look3d.ts` so the character files can import them without
 * a cycle (look3d reads the characters). Pure data.
 */
import type { Clips } from './look3d';

/** A machine's clips (spec 0047): one fixed name per job, built by the forge's machine rig. */
export const MACHINE_CLIPS: Clips = {
  idle: 'Machine_Idle',
  run: 'Machine_Run',
  attack: 'Machine_Fire',
  attack2: 'Machine_Fire_2',
  attack3: 'Machine_Fire_3',
  cast: 'Machine_Fire_Big',
  hit: 'Machine_Hit',
  hitHeavy: 'Machine_Hit_Heavy',
  guard: 'Machine_Guard',
  death: 'Machine_Wreck',
  deathForward: 'Machine_Wreck_Forward',
  dodge: 'Machine_Dodge',
  dodgeRight: 'Machine_Dodge_Right',
  dodgeBack: 'Machine_Dodge_Back',
  victory: 'Machine_Victory',
};
