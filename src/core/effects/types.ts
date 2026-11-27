import type { Scalar, StatusId, UnitId } from '../ids';
import type { StatMods } from '../stats';

/**
 * One effect system shared by abilities, items and traits.
 * An ability is a list of steps; an item or trait is stat mods plus triggered steps.
 */

export type DamageType = 'physical' | 'magic' | 'true';

/** Quantities an Amount can scale from. "event*" refers to the event that fired the trigger. */
export type AmountSource =
  | 'selfAttackDamage'
  | 'selfMaxHp'
  | 'selfMaxMana'
  | 'targetMaxHp'
  | 'eventDamage' // damage dealt (onAttackHit/onAbilityHit) or taken (onDamaged)
  | 'previousStepDamage'; // total damage dealt by the previous step

export interface Amount {
  readonly flat?: Scalar;
  readonly pct?: { readonly of: AmountSource; readonly value: Scalar };
  /** Multiply by (1 + abilityPower/100). Abilities set this; most item procs don't. */
  readonly ap?: boolean;
}

export type TeamRel = 'enemies' | 'allies';

export type TargetSelector =
  | { readonly kind: 'self' }
  | { readonly kind: 'currentTarget' }
  | { readonly kind: 'eventSource' } // e.g. the attacker in onDamaged
  | { readonly kind: 'eventTarget' } // e.g. the unit hit in onAttackHit
  | { readonly kind: 'previous' } // same targets as the previous step
  | {
      readonly kind: 'lowest';
      readonly team: TeamRel;
      readonly by: 'hp' | 'hpPct';
      readonly maxDistance?: number; // omitted = anywhere
      readonly includeSelf?: boolean;
    }
  | {
      readonly kind: 'area';
      readonly center: 'self' | 'currentTarget' | 'previous';
      readonly radius: number; // Chebyshev; 1 = the 8 adjacent cells
      readonly team: TeamRel;
      readonly includeCenter?: boolean;
    }
  | { readonly kind: 'random'; readonly team: TeamRel; readonly count: Scalar }
  /** The enemy farthest from the owner: the back row. */
  | { readonly kind: 'farthest'; readonly team: TeamRel }
  | { readonly kind: 'all'; readonly team: TeamRel }
  | {
      readonly kind: 'nearestTo';
      readonly origin: 'eventTarget' | 'currentTarget';
      readonly team: TeamRel;
      readonly count: Scalar;
    };

/** A timed modifier on a unit. Negative stats = debuff (e.g. chill). */
export interface BuffSpec {
  readonly id: StatusId;
  readonly durationSec?: Scalar; // omitted = rest of battle
  readonly charges?: number; // consumed by the buff's own triggers (Spellblade)
  readonly stats?: StatMods;
  readonly triggers?: readonly TriggeredEffect[];
  readonly stacking: 'refresh' | 'stack' | 'ignore';
}

export type Effect =
  | { readonly type: 'damage'; readonly amount: Amount; readonly damageType: DamageType }
  | { readonly type: 'heal'; readonly amount: Amount }
  | { readonly type: 'shield'; readonly amount: Amount; readonly durationSec?: Scalar }
  | { readonly type: 'stun'; readonly durationSec: Scalar }
  | { readonly type: 'buff'; readonly buff: BuffSpec }
  | {
      readonly type: 'dot';
      readonly id: StatusId;
      /** Damage per second, or per cell moved when `onMove` is set (bleed). */
      readonly dps: Amount;
      readonly durationSec: Scalar;
      readonly damageType: DamageType;
      /** Stat mods while it lasts, e.g. poison and frost slow (negative pct). */
      readonly stats?: StatMods;
      /** Deal its damage each time the unit moves a cell, instead of every second. */
      readonly onMove?: boolean;
    }
  | { readonly type: 'taunt'; readonly durationSec: Scalar } // targets must attack the caster
  | { readonly type: 'gainMana'; readonly amount: Amount }
  | { readonly type: 'dash' } // caster moves to the nearest free cell adjacent to the target
  | { readonly type: 'extraAttack' } // immediate additional basic attack on the target
  | { readonly type: 'revive'; readonly hpPct: number }
  /** Place `count` copies of a unit on the free cells nearest the owner, on its team. */
  | { readonly type: 'summon'; readonly unit: UnitId; readonly count: Scalar }
  /** Push the target `cells` cells straight away from the owner, as far as free cells allow. */
  | { readonly type: 'knockback'; readonly cells: Scalar }
  /** Entangle: the target cannot move (it can still attack and cast). */
  | { readonly type: 'root'; readonly durationSec: Scalar }
  /** Enemies cannot pick the target until it expires or the target lands a basic attack. */
  | { readonly type: 'stealth'; readonly durationSec: Scalar };

export interface EffectStep {
  readonly target: TargetSelector;
  readonly effects: readonly Effect[];
}

export type Trigger =
  | 'onBattleStart'
  | 'onInterval'
  | 'onAttack' // before the hit resolves
  | 'onAttackHit' // after a basic attack lands
  | 'onAbilityHit' // after ability damage lands on a target
  | 'onCast'
  | 'onDamaged'
  | 'onDodge'
  | 'onLowHealth'
  | 'onDeath'
  | 'onKill';

export interface TriggeredEffect {
  readonly trigger: Trigger;
  readonly steps: readonly EffectStep[];
  /** 0..1, rolled on the battle RNG. */
  readonly chance?: number;
  /** Fire on every Nth occurrence (Twinstrike: 3). */
  readonly everyN?: number;
  readonly oncePerBattle?: boolean;
  /** onInterval period. */
  readonly intervalSec?: number;
  /** onLowHealth threshold as a fraction of max HP. */
  readonly hpThreshold?: number;
  /** onDamaged filter. */
  readonly damageFrom?: 'attack' | 'ability' | 'any';
  /** Consumes one charge of the owning buff each time it fires. */
  readonly consumesCharge?: boolean;
  /** Trait triggers only: registered on the team's first member, so it fires once per team. */
  readonly teamOnce?: boolean;
}
