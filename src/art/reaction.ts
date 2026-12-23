/**
 * How a unit reacts to a blow, a death or a dodge: which tier the blow falls in, which clip (if
 * any) to play, how far and which way the body is pushed, how long the flash and the impact freeze
 * last. Pure data, no Three.js, deterministic per unit and tick, so it is unit-testable and a
 * replayed battle reacts the same way.
 *
 * Angles: `bearing` is where the source stands in the struck unit's own frame, in radians:
 * 0 = straight ahead, +π/2 = on its left (+x of a model facing +z), ±π = behind.
 */
import type { Clips } from './look3d';
import { SCHOOL_COLORS, type School } from './spellLook';

export type HitTier = 'graze' | 'hit' | 'heavy' | 'guard' | 'kill';

export type DamageCause =
  | 'attack'
  | 'ability'
  | 'item'
  | 'trait'
  | 'dot'
  | 'reflect'
  | 'overtime'
  | 'shared'
  | 'chained'
  | 'weather'
  | 'battery';

export interface Blow {
  /** Damage to health. */
  readonly amount: number;
  /** Damage a shield took. */
  readonly absorbed: number;
  readonly maxHp: number;
  readonly cause: DamageCause;
  /** The attacker's weight (`Feel.weight`), 1 when there is no attacker. */
  readonly weight: number;
  /** Where the source stands, in the struck unit's frame; null when there is no source. */
  readonly bearing: number | null;
  /** The blow took the unit's last health. */
  readonly lethal: boolean;
  /** The whole blow was blocked (a block effect): shown as a guard. */
  readonly blocked?: boolean;
  /** Variety seed: the struck unit's id. */
  readonly uid: number;
  readonly tick: number;
}

export interface HitPlan {
  readonly tier: HitTier;
  /** Reaction clip (a key of the unit's `Clips`), or null for a bone flinch only (a graze never restarts a clip). */
  readonly clip: Extract<keyof Clips, 'hit' | 'hitHeavy' | 'guard'> | null;
  /** Peak knockback offset, world units, and how long it takes to settle. */
  readonly knock: number;
  readonly knockSec: number;
  /** Flinch impulse in the unit's frame, radians: pitch (+ leans forward), roll (+ tips to its right), twist (+ turns left). */
  readonly pitch: number;
  readonly roll: number;
  readonly twist: number;
  /** Shake of the struck body along the blow, world units. */
  readonly shake: number;
  /** Seconds the struck unit's animation freezes on the blow. */
  readonly hold: number;
  /** Peak strength and length of the glow on the struck side. */
  readonly flash: number;
  readonly flashSec: number;
}

/** Share of max health below which a blow only grazes. */
export const GRAZE_SHARE = 0.05;
/** Share of max health from which a blow is heavy. */
export const HEAVY_SHARE = 0.16;
/** Attacker weight from which a solid blow (half the heavy share) lands heavy. */
export const HEAVY_WEIGHT = 1.25;

const TIER = {
  graze: { knock: 0.03, knockSec: 0.16, flinch: 0.07, shake: 0, hold: 0.025, flash: 0.45, flashSec: 0.16 },
  hit: { knock: 0.07, knockSec: 0.22, flinch: 0.14, shake: 0.012, hold: 0.05, flash: 0.7, flashSec: 0.24 },
  heavy: { knock: 0.13, knockSec: 0.3, flinch: 0.22, shake: 0.032, hold: 0.085, flash: 0.95, flashSec: 0.32 },
  guard: { knock: 0.04, knockSec: 0.2, flinch: 0.06, shake: 0.008, hold: 0.04, flash: 0.6, flashSec: 0.26 },
  kill: { knock: 0.2, knockSec: 0.34, flinch: 0.26, shake: 0.045, hold: 0.11, flash: 1.1, flashSec: 0.36 },
} as const satisfies Record<HitTier, Record<string, number>>;

/** A small deterministic hash of (uid, tick) in [0, 1). */
export function vary(uid: number, tick: number): number {
  let h = Math.imul(uid ^ 0x27d4eb2f, 0x165667b1) ^ Math.imul(tick + 0x61c88647, 0x85ebca77);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export function hitTier(b: Blow): HitTier {
  if (b.lethal) return 'kill';
  if (b.blocked) return 'guard';
  // Ticks from within (a burn, poison, overtime) never raise a guard, even when a shield eats them.
  if (b.cause === 'dot' || b.cause === 'chained' || b.cause === 'overtime') return 'graze';
  if (b.amount <= 0) return b.absorbed > 0 ? 'guard' : 'graze';
  const share = b.amount / Math.max(1, b.maxHp);
  if (share >= HEAVY_SHARE) return 'heavy';
  if (b.cause === 'attack' && b.weight >= HEAVY_WEIGHT && share >= HEAVY_SHARE / 2) return 'heavy';
  if (share < GRAZE_SHARE && b.weight < HEAVY_WEIGHT) return 'graze';
  return 'hit';
}

export function planHit(b: Blow): HitPlan {
  const tier = hitTier(b);
  const t = TIER[tier];
  // Heavier attackers push harder; a little variety so a flurry never looks copy-pasted.
  const weight = b.cause === 'attack' ? Math.max(0.75, Math.min(1.6, b.weight)) : 1;
  const jitter = 0.85 + vary(b.uid, b.tick) * 0.3;
  const amp = t.flinch * jitter * (0.7 + 0.3 * weight);
  // Away from the source: a blow from the front tips the body back, from the left tips it right.
  const bearing = b.bearing ?? 0;
  const sin = b.bearing === null ? 0 : Math.sin(bearing);
  const cos = b.bearing === null ? 1 : Math.cos(bearing);
  const clip = tier === 'graze' ? null : tier === 'guard' ? 'guard' : tier === 'hit' ? 'hit' : 'hitHeavy';
  if (b.cause === 'dot' || b.cause === 'chained') {
    // A burn, poison or bleed tick, or a soul chain's share, hurts from within: the body hunches a little, nothing pushes it.
    return { ...base(tier, clip), knock: 0, pitch: amp * 0.7, roll: 0, twist: 0, shake: 0, hold: 0 };
  }
  return {
    tier,
    clip,
    knock: t.knock * (0.75 + 0.25 * weight),
    knockSec: t.knockSec,
    pitch: -amp * cos,
    roll: amp * sin,
    // Turn the chest away from the side the blow came from.
    twist: -amp * 0.8 * sin,
    shake: t.shake * weight,
    hold: t.hold * Math.max(0.7, weight),
    flash: t.flash,
    flashSec: t.flashSec,
  };
}

function base(tier: HitTier, clip: HitPlan['clip']): HitPlan {
  const t = TIER[tier];
  return {
    tier,
    clip,
    knock: t.knock,
    knockSec: t.knockSec,
    pitch: 0,
    roll: 0,
    twist: 0,
    shake: t.shake,
    hold: t.hold,
    flash: t.flash,
    flashSec: t.flashSec,
  };
}

export interface DeathPlan {
  /** `death` is thrown back, `deathForward` crumples forward (keys of the unit's `Clips`). */
  readonly clip: Extract<keyof Clips, 'death' | 'deathForward'>;
  /** Playback speed (Death_B is long; it is sped up so the body lands in good time). */
  readonly timeScale: number;
  /**
   * Turn the body (radians, in its own frame) so it falls straight away from the killer, or null
   * to keep its facing. Death_A falls backwards, so the body faces the killer; Death_B falls
   * forwards, so it turns its back.
   */
  readonly turn: number | null;
  /** Seconds after the death until the fallen body starts to dissolve, and how long that takes. */
  readonly dissolveAt: number;
  readonly dissolveSec: number;
}

/** Natural lengths of the KayKit rig's `Death_A` and `Death_B`, which the default clip set uses. */
const DEATH_A_SEC = 0.8;
const DEATH_B_SEC = 2.63;

/**
 * The killing blow decides the fall: struck from the front (or the side), thrown back; from behind,
 * or with nobody to blame (damage over time, overtime), crumple forward.
 */
export function planDeath(bearing: number | null, cause: DamageCause | null): DeathPlan {
  const noBlow = bearing === null || cause === 'dot' || cause === 'chained' || cause === 'overtime';
  const fromFront = !noBlow && Math.abs(wrap(bearing)) <= (100 * Math.PI) / 180;
  if (fromFront) {
    return {
      clip: 'death',
      timeScale: 1,
      turn: wrap(bearing),
      dissolveAt: DEATH_A_SEC + 0.45,
      dissolveSec: 0.9,
    };
  }
  const timeScale = 1.7;
  return {
    clip: 'deathForward',
    timeScale,
    turn: noBlow ? null : wrap(bearing + Math.PI),
    dissolveAt: DEATH_B_SEC / timeScale + 0.35,
    dissolveSec: 0.9,
  };
}

/**
 * How far a fallen body has dissolved, `sinceDeath` seconds after it fell: null while it is still
 * landing, then 0 to 1 (1 = gone). Without a plan (a death replayed without effects), the defaults
 * match a `death` fall.
 */
export function dissolveProgress(sinceDeath: number, plan: DeathPlan | null): number | null {
  const at = plan?.dissolveAt ?? DEATH_A_SEC + 0.45;
  if (sinceDeath < at) return null;
  return Math.min(1, (sinceDeath - at) / (plan?.dissolveSec ?? 0.9));
}

/** Sidestep away from the attacker: left or right if it stands to a side, else back or to a side. */
export function dodgeClip(
  bearing: number | null,
  uid: number,
  tick: number,
): Extract<keyof Clips, 'dodge' | 'dodgeRight' | 'dodgeBack'> {
  if (bearing !== null) {
    const b = wrap(bearing);
    // Attacker on the unit's left (+bearing): step to its right, and the other way round.
    if (b > 0.5 && b < 2.6) return 'dodgeRight';
    if (b < -0.5 && b > -2.6) return 'dodge';
  }
  const r = vary(uid, tick);
  return r < 0.4 ? 'dodgeBack' : r < 0.7 ? 'dodge' : 'dodgeRight';
}

/** Statuses whose damage ticks carry their element's colour, most telling first. */
const DOT_STATUS: readonly (readonly [string, School])[] = [
  ['fire', 'fire'],
  ['poison', 'poison'],
  ['bleed', 'blood'],
  ['frost', 'frost'],
];

/** The school a damage-over-time tick shows, from the statuses on the unit (null if none match). */
export function dotSchool(statuses: ReadonlySet<string>): School | null {
  for (const [status, school] of DOT_STATUS) if (statuses.has(status)) return school;
  return null;
}

/** Glow colour of a blow from a spell school. */
export function schoolGlow(school: School): string {
  return SCHOOL_COLORS[school].glow;
}

/** Colour of a soul chain and of the share it passes on (spec 0137). */
export const SOUL_CHAIN_COLOR = '#9a78dc';
/** Colour of the shield taking a blow. */
export const GUARD_COLOR = '#9fd0ff';
/** Colour of a blow with no attacker and no element (overtime). */
export const PLAIN_COLOR = '#ff6a4a';

/** Bearing of a point (dx, dz from the unit) in the frame of a unit with yaw `yaw` (0 faces +z). */
export function bearingOf(dx: number, dz: number, yaw: number): number {
  return wrap(Math.atan2(dx, dz) - yaw);
}

/** Wrap an angle to (-π, π]. */
export function wrap(a: number): number {
  let x = a % (Math.PI * 2);
  if (x > Math.PI) x -= Math.PI * 2;
  if (x <= -Math.PI) x += Math.PI * 2;
  return x;
}
