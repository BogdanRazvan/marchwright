import type { Scalar, StatusId, UnitId } from '../ids';
import type { StatMods } from '../stats';

/**
 * One effect system shared by abilities, items and traits.
 * An ability is a list of steps; an item or trait is stat mods plus triggered steps.
 */

export type DamageType = 'physical' | 'magic' | 'true';

/** The stacking ailments (spec 0055); the hex is the Coven's (spec 0115). */
export type AilmentElement = 'fire' | 'frost' | 'poison' | 'bleed' | 'hex';
export const AILMENT_ELEMENTS: readonly AilmentElement[] = ['fire', 'frost', 'poison', 'bleed', 'hex'];

/** Quantities an Amount can scale from. "event*" refers to the event that fired the trigger. */
export type AmountSource =
  | 'selfAttackDamage'
  | 'selfMaxHp'
  | 'selfMaxMana'
  | 'targetMaxHp'
  | 'eventDamage' // damage dealt (onAttackHit/onAbilityHit) or taken (onDamaged)
  | 'previousStepDamage' // total damage dealt by the previous step
  | 'stored' // what the owner's thorns have stored since its last release (spec 0166, the Bramble Imp)
  | 'absorbed'; // what the owner took for allies through Martyr's Oath this fight (spec 0046)

export interface Amount {
  readonly flat?: Scalar;
  readonly pct?: { readonly of: AmountSource; readonly value: Scalar };
  /** Divide the amount between the step's targets (a heal shared by a row). */
  readonly split?: boolean;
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
      /** Only units below full health (spec 0044). */
      readonly hurtOnly?: boolean;
      /** None found: the owner itself (spec 0044, Winged Descent shields herself). */
      readonly fallbackSelf?: boolean;
    }
  | {
      readonly kind: 'area';
      /** `densest` (spec 0049): the enemy with the most enemies within 1 cell of it. */
      readonly center: 'self' | 'currentTarget' | 'previous' | 'densest' | 'eventTarget' | 'eventSource';
      readonly radius: number; // Chebyshev; 1 = the 8 adjacent cells
      readonly team: TeamRel;
      readonly includeCenter?: boolean;
      /** 'square' (default): all cells within radius. 'cross': orthogonal only (1 = the 4 side cells). */
      readonly shape?: 'square' | 'cross';
      /** At most this many, nearest the center first. */
      readonly max?: number;
      /** Summoned units only (spec 0052, the Death Knight's aura). */
      readonly summonsOnly?: boolean;
      /** Only units the owner summoned itself (the Lord of the Hunt's beasts). */
      readonly ownSummons?: boolean;
      /** Only units carrying this status, and never the event target (spec 0166, the Dusk Moth). */
      readonly others?: StatusId;
    }
  /**
   * A row of the board: the team's units in the row of its most hurt unit (by HP %) within
   * `maxDistance` of the owner, at most `max` of them, nearest to that unit first.
   */
  | { readonly kind: 'row'; readonly team: TeamRel; readonly maxDistance?: number; readonly max: number }
  | {
      readonly kind: 'random';
      readonly team: TeamRel;
      readonly count: Scalar;
      /** Allies only: never pick the owner itself. */
      readonly excludeSelf?: boolean;
      /** Enemies only: just those the owner could attack, within its range and minimum range (spec 0045). */
      readonly reachable?: boolean;
      /** Only units within this many cells of the owner. */
      readonly maxDistance?: number;
      /** With fewer candidates than `count`, pick again from them until there are `count` (repeats). */
      readonly fill?: boolean;
    }
  /**
   * A line one cell wide from the owner through its current target to the board's edge (spec 0045):
   * every enemy on it, nearest the owner first, hidden ones too; `first` keeps only the nearest.
   */
  | {
      readonly kind: 'line';
      readonly team: 'enemies';
      readonly first?: boolean;
      /** Only enemies past the current target, at most this many cells beyond it (spec 0053, a pierce). */
      readonly beyond?: number;
      /** Nobody, unless the hit that set this off was on the current target: a splash fires once a victim (spec 0161). */
      readonly mainHit?: true;
    }
  /** The enemy (or ally) nearest the owner; `ranged` keeps only units that aren't melee, when there are any. */
  | { readonly kind: 'nearest'; readonly team: TeamRel; readonly ranged?: boolean }
  /**
   * The unit with the most stars (the most powerful); a random one of them when several tie.
   * `excludeSelf` (allies only) never picks the owner.
   */
  | {
      readonly kind: 'mostStars';
      readonly team: TeamRel;
      readonly excludeSelf?: boolean;
      /** Only units a duel may pick (spec 0153): never a boss, a statue, an egg, a cannon or a summon. */
      readonly duellable?: boolean;
    }
  /** Units within `radius` of the owner, or of an ally of the owner that carries `status` (spec 0166, the Ash Sovereign). */
  | { readonly kind: 'around'; readonly team: TeamRel; readonly status: StatusId; readonly radius: number }
  /** The enemy with the most of this ailment left to deal (spec 0166, the Briar Stalker); none has any: the current target. */
  | { readonly kind: 'mostAilment'; readonly element: AilmentElement }
  /** The enemy farthest from the owner: the back row. */
  | { readonly kind: 'farthest'; readonly team: TeamRel }
  /** The enemy that hits hardest (spec 0166): most attack damage; ties go to the nearest, then the lowest uid. */
  | { readonly kind: 'strongest' }
  /** The unit with the most mana (spec 0122); ties go to the nearest, then the lowest uid. */
  | { readonly kind: 'mostMana'; readonly team: TeamRel }
  /** Every sleeping unit of the team the owner can pick (spec 0126). */
  | { readonly kind: 'sleepers'; readonly team: TeamRel }
  /**
   * Every enemy on the straight lines from the owner to the board's edges (spec 0166): the four rows and columns, or
   * all eight ways with `all`. `fullest`: only the one line with the most enemies on it, the nearest on a tie.
   */
  | { readonly kind: 'rays'; readonly all?: true; readonly fullest?: true }
  /** Every unit of the team on the two diagonals through the owner's current target, the target too (spec 0127). */
  | { readonly kind: 'diagonals'; readonly team: TeamRel }
  /** The owner's team's dragon egg while it stands, else the dragon it hatched (spec 0122); none: nobody. */
  | { readonly kind: 'egg' }
  /**
   * The enemy in the owner's reach with the most hex stacks (spec 0115, Bitter Eye), ties by uid; with none
   * hexed in reach, its current target.
   */
  | { readonly kind: 'mostHexed' }
  /** Every unit of a side; `faction` keeps only that faction's units (spec 0117: every orc). */
  /** `has` (spec 0166): only those carrying this status, `root`, `asleep` and `silence` too. */
  | { readonly kind: 'all'; readonly team: TeamRel; readonly faction?: string; readonly has?: StatusId }
  | {
      readonly kind: 'nearestTo';
      readonly origin: 'eventTarget' | 'currentTarget';
      readonly team: TeamRel;
      readonly count: Scalar;
      /** The origin itself first, on top of `count` (spec 0166, the Copyist). */
      readonly withOrigin?: true;
      /** Only units that aren't asleep (spec 0166). */
      readonly awake?: true;
    }
  /** The unit with the most attack damage that isn't asleep (spec 0166, the Golden Fleece). */
  | { readonly kind: 'strongestAwake'; readonly team: TeamRel };

/** A timed modifier on a unit. Negative stats = debuff (e.g. chill). */
export interface BuffSpec {
  readonly id: StatusId;
  readonly durationSec?: Scalar; // omitted = rest of battle
  readonly charges?: number; // consumed by the buff's own triggers (Spellblade)
  readonly stats?: StatMods;
  readonly triggers?: readonly TriggeredEffect[];
  readonly stacking: 'refresh' | 'stack' | 'ignore';
  /** With `stacking: 'stack'`: how many copies one application adds (default 1; spec 0117, rage). */
  readonly stacks?: number;
  /** With `stacking: 'stack'`: the most copies a unit can carry; more are ignored (spec 0117, Bloodlust). */
  readonly maxStacks?: number;
  /** With `maxStacks`: the cap counts only the copies this caster put there (spec 0166, the Shard Thrower). */
  readonly perCaster?: true;
  /** With `maxStacks`: these stats too, while the unit carries all of them (spec 0117). */
  readonly atCap?: StatMods;
  /** Attacks on its bearer don't end the attacker's stealth (spec 0166, the Candle Thief). */
  readonly keepsStealth?: true;
  /** When its bearer dies, it moves to that unit's nearest ally, at a fresh timer (spec 0166). */
  readonly passes?: true;
  /** Its bearer only reaches the cells next to it (spec 0166, the Lanternbane). */
  readonly shortSight?: true;
  /** Healing on its bearer goes to whoever put this on it, while they live (spec 0166, the Pale Cutthroat). */
  readonly healsCaster?: true;
  /** Its bearer can't be stunned, rooted or put to sleep (spec 0166, the Waking Lord). */
  readonly steady?: true;
}

/** A minion that bursts (spec 0133): physical `damage` to every enemy within `radius` cells of it. */
export interface MinionBurst {
  readonly damage: Scalar;
  readonly radius: number;
}

export type Effect =
  | {
      readonly type: 'damage';
      readonly amount: Amount;
      readonly damageType: DamageType;
      /**
       * Break the ice (Hew, spec 0048): on a chilled target this blow deals `bonusPct`% more, and if it
       * deals damage every chill on the target ends.
       */
      /** `jumps` (Frostbane, spec 0166): the blow then goes on to the nearest chilled enemy within this many cells, once each. */
      readonly breakChill?: { readonly bonusPct: Scalar; readonly jumps?: number };
      /** Every Nth knife the owner throws, skill and passive counted together, also does this (spec 0166, the Knife Juggler). */
      readonly torch?: { readonly every: number; readonly effect: Effect };
      /** If this kills, enemies within `radius` of the victim take `effects` (spec 0166, the Reaver). */
      readonly ifKills?: { readonly radius: number; readonly effects: readonly Effect[] };
      /** If this kills, it lands once more on the enemy nearest the victim (spec 0166, the Master of Blades). */
      readonly again?: true;
      /** Soul Rend (spec 0052): this % more on a target under half health. */
      readonly lowHpBonusPct?: Scalar;
      /** This % more against a target with no ally of its own next to it (the Shade). */
      readonly loneBonusPct?: Scalar;
      /** Rook Witch (spec 0115): times this on a target already hexed. */
      readonly vsHexedMult?: Scalar;
      /** Pale Hunter: kills a target under this % of its health outright (never a boss or a statue). */
      readonly executeBelowPct?: Scalar;
      /** Gladius Drill (spec 0116): this % more for each living ally next to the owner. */
      readonly perAdjacentAllyPct?: Scalar;
      /**
       * Pack Hunting (spec 0120): times the living allies of the owner's faction (not the owner) next to the
       * target; none, no damage.
       */
      readonly perPackmate?: boolean;
      /** What this deals is added to the owner's store (spec 0166, the Bramble Imp's thorns). */
      readonly store?: true;
    }
  /** The owner's store is emptied (spec 0166): after a release. */
  | { readonly type: 'emptyStore' }
  /**
   * Tear out an ailment (spec 0166, the Bramble Stalker): all the damage it still had to deal lands now, at once,
   * and the ailment ends. The owner heals `healPct`% of it.
   */
  | { readonly type: 'detonate'; readonly element: AilmentElement; readonly healPct?: Scalar }
  /**
   * A tie (spec 0166, the Bramble Archer): the target and the enemy nearest it are bound for `durationSec`. Each
   * cell one of them moves away from the other, `effects` land on both. A new tie replaces the owner's old one.
   */
  | {
      readonly type: 'tie';
      readonly durationSec: Scalar;
      readonly effects: readonly Effect[];
      /** An enemy that steps between two of them is bound in, and takes `effects`. */
      readonly catches?: true;
      /** When one dies, the others are dragged to where it fell and bound to the enemy nearest them. */
      readonly drags?: true;
    }
  /**
   * Ground that hurts (spec 0166): every enemy of the owner within `radius` of the target's cell takes `effects`
   * now and then each `everySec`, `pulses` times in all, even if the owner has died. `follows`: it moves with the
   * target while that lives, and stays where it fell.
   */
  | {
      readonly type: 'zone';
      readonly radius: number;
      readonly pulses: Scalar;
      readonly everySec: number;
      readonly effects: readonly Effect[];
      readonly follows?: true;
      /** On the cell where the event target fell (the Plague Lord). */
      readonly whereFell?: true;
      /** `diagonals` (the Cardinal of Squares): the two diagonals through the cell, the whole board long. */
      readonly shape?: 'diagonals';
      /** Each enemy takes `effects` once: when it lands, or when it first stands in it (The Sandman's cloud). */
      readonly once?: true;
      /** What the owner's allies standing in it take. */
      readonly allies?: readonly Effect[];
      /** Each pulse it lights the next cell toward the nearest enemy as well (Flame Tongue's fire). */
      readonly spreads?: true;
    }
  /**
   * `zone` on every cell from the owner's target to `beyond` cells behind it (spec 0166, the Ember Monk); one that
   * `spreads` does so from the last cell.
   */
  | { readonly type: 'blaze'; readonly beyond: number; readonly zone: Extract<Effect, { type: 'zone' }> }
  /** The owner's zones all go off: enemies on or next to them take `effects`, once each, and the ground cools (Dragon Breath). */
  | { readonly type: 'erupt'; readonly effects: readonly Effect[] }
  /** The target gains `pct`% of the mana the event target held when it died (spec 0166, the Treasurer). */
  | { readonly type: 'inheritMana'; readonly pct: Scalar }
  /**
   * Time held back (spec 0166, the Clock Knight): for `durationSec` what the target takes waits, and hurts nothing.
   * Then `selfPct`% of it lands on the target at once, and `aroundPct`% is split among the enemies next to it, as
   * pure damage. `toDealers`: split among whoever dealt it instead, however far. `allies`: what the allies next to it take waits too.
   */
  | {
      readonly type: 'hold';
      readonly durationSec: Scalar;
      readonly selfPct: number;
      readonly aroundPct?: number;
      readonly toDealers?: true;
      readonly allies?: true;
    }
  /** The target gets back the health it had `sec` seconds ago, if that was more (spec 0166, the Abbot of Hours). */
  | { readonly type: 'restore'; readonly sec: number }
  /** The target gets every stack of this buff the owner carries (spec 0166, The Eternal). */
  | { readonly type: 'shareBuff'; readonly id: StatusId }
  /**
   * A beam turns once around the owner in `durationSec`, clockwise from the target (spec 0166, the Sundial Keeper):
   * `effects` hit each enemy within `reach` cells as it passes. `beams`: two, opposite each other. `settle`: then
   * they stay on the most hurt enemy in reach, and `effects` hit it `pulses` times, `everySec` apart.
   */
  | {
      readonly type: 'sweep';
      readonly durationSec: Scalar;
      readonly reach: number;
      readonly effects: readonly Effect[];
      readonly beams?: 2;
      readonly settle?: {
        readonly pulses: number;
        readonly everySec: number;
        readonly effects: readonly Effect[];
      };
    }
  /** The target's ailments (burn, frost, poison, bleed, hex) end now (spec 0166, the Archbishop). */
  | { readonly type: 'cleanse' }
  /**
   * Plague Flask: every stack of this ailment on the target, whoever added it, and every one it gets before the ailment
   * ends deals `perStack` a second. Copies that spread from it keep that damage.
   */
  | { readonly type: 'worsen'; readonly element: AilmentElement; readonly perStack: Scalar }
  /** A buff on the target ends now, all its stacks (spec 0166). */
  | { readonly type: 'endBuff'; readonly id: StatusId }
  /** The owner's allies within `radius` cells of it that can reach the target attack it now (spec 0166, the King). */
  /**
   * `summonsOnly` (spec 0166, the Death Knight): the team's summons within `radius` cells of the target, not of the
   * owner, and those out of reach walk to it. One cast that rallies them to two targets sends each to the nearer.
   */
  | { readonly type: 'rally'; readonly radius: number; readonly summonsOnly?: true }
  | {
      readonly type: 'heal';
      readonly amount: Amount;
      /** Devour (spec 0052): times this when the previous step killed one of its targets. */
      readonly killMult?: number;
      /** Fen Mother (spec 0115): times the hex stacks on enemies within 1 cell of the owner. */
      readonly perNearbyHex?: boolean;
    }
  /** Heal over time: `hps` per second, in half-second pulses. */
  | { readonly type: 'hot'; readonly id: StatusId; readonly hps: Amount; readonly durationSec: Scalar }
  | {
      readonly type: 'shield';
      readonly amount: Amount;
      readonly durationSec?: Scalar;
      /** Run by the shield's caster when damage breaks this shield (not when it expires). */
      readonly onBreak?: readonly EffectStep[];
      /** Form Testudo (spec 0116): times the living allies next to the target (at least 1). */
      readonly perAdjacentAlly?: boolean;
      /** Bellow (spec 0117): times the number of targets the previous step had (at least 1). */
      readonly perPreviousTarget?: boolean;
      /** Part of another shield (the Vanguards' share): never cut for landing on one (spec 0134). */
      readonly whole?: boolean;
    }
  /**
   * The target's next `attacks` basic attacks taken deal nothing (they are blocked). `refill` (spec 0114,
   * a sand image): tops the count up to `attacks` instead of adding to it.
   */
  | { readonly type: 'block'; readonly attacks: Scalar; readonly refill?: boolean }
  /**
   * The target fights for the owner's side for `durationSec`, or until it dies when 0 (spec 0114, the
   * Grand Vizier). It does not keep either side in the fight. Bosses and statues are immune.
   */
  /** `killerSec` (spec 0166): whoever kills the target while it is charmed is charmed too, for that long. */
  | { readonly type: 'charm'; readonly durationSec: Scalar; readonly killerSec?: Scalar }
  /** The target's buffs (statuses its own side gave it) move to the owner, with the time they have left. */
  | { readonly type: 'stealBuffs' }
  /**
   * A wall of sand (spec 0114, the Sand Warden): on the row in front of the owner, `width` cells wide
   * centred on it (0: the whole row), for `durationSec`. An enemy's ranged basic attack whose path crosses it
   * at one of the owner's allies hits the wall instead, and `onBlock` lands on the shooter.
   */
  | {
      readonly type: 'sandWall';
      readonly width: number;
      readonly durationSec: Scalar;
      readonly onBlock?: readonly Effect[];
      /** When the wall falls and its owner still stands: on every enemy in it or next to it (spec 0166). */
      readonly onFall?: readonly Effect[];
    }
  /** `plusUnderground`: that much longer, plus the time its owner's last tunnel took (spec 0112). */
  | { readonly type: 'stun'; readonly durationSec: Scalar; readonly plusUnderground?: boolean }
  | { readonly type: 'buff'; readonly buff: BuffSpec }
  /**
   * A stacking ailment (spec 0055): adds `stacks` (default 1) to the target's shared pile of this
   * element. Each stack deals `dps` (poison: always the rule's own `dps`, so the effect has none) and credits the applier; the
   * element's cap, length, damage type and slow come from config `ailments`.
   */
  | {
      readonly type: 'ailment';
      readonly element: AilmentElement;
      readonly dps?: Amount;
      readonly stacks?: Scalar;
      /** When the unit dies with it, its stacks jump to that unit's nearest ally, at a fresh timer. */
      readonly spreads?: boolean;
      /**
       * Corpse Burst (spec 0052): when the unit dies with it, every ally of that unit within this many
       * cells gets its stacks, at a fresh timer.
       */
      readonly burst?: number;
      /** With `burst` (spec 0166): it also passes them on each time it casts its skill, and keeps its own. */
      readonly coughs?: true;
    }
  | { readonly type: 'taunt'; readonly durationSec: Scalar } // targets must attack the caster
  /** `perKill` (spec 0166, The Last Chapter): times the enemies its owner killed since these steps began. */
  | { readonly type: 'gainMana'; readonly amount: Amount; readonly perKill?: true }
  | { readonly type: 'dash' } // caster moves to the nearest free cell adjacent to the target
  /** Caster moves at once to the free cell next to the target nearest it (spec 0044); allowed while rooted. */
  | { readonly type: 'leap' }
  /**
   * Hold the Line (spec 0116): the owner and the target (an ally) trade cells at once. `foe` (spec 0121, Maul):
   * the target is an enemy instead; never a boss or a statue, never across a siege's wall.
   */
  | { readonly type: 'swap'; readonly foe?: boolean }
  /**
   * Form Testudo (spec 0116): every living ally of the owner's faction, summons too, steps at once to the
   * free cell nearest the owner, if that is nearer than where it stands; nearest first, ties by unit id.
   */
  | { readonly type: 'formUp' }
  /**
   * The owner leaps to `count` more enemies in a row, the nearest one it has not leapt to yet, one every
   * `everySec`, and runs `steps` on landing (the Moonblade). Dying or being stunned ends it.
   */
  | {
      readonly type: 'chainLeap';
      readonly count: Scalar;
      readonly everySec: number;
      readonly steps: readonly EffectStep[];
    }
  /** The target gets every stack of this ailment the event target carries, or died with (the Briarmage). */
  | { readonly type: 'passPile'; readonly element: AilmentElement }
  /**
   * Fimbulwinter (spec 0049): chill the next row of living enemies, front to back as they stand, wrapping
   * to the front after the last; each enemy in it takes `chill`.
   */
  | {
      readonly type: 'winterPulse';
      readonly chill: Effect;
      /** On the same row, after the chill (spec 0153, Marching Winter). */
      readonly also?: readonly Effect[];
    }
  /**
   * A duel (spec 0153): for `durationSec` the owner and the target can only attack each other. No taunt
   * breaks it; it ends early when either dies.
   */
  | { readonly type: 'duel'; readonly durationSec: Scalar }
  /** Ethereal (spec 0052): the target is untouchable and hidden from enemies for a while. */
  | { readonly type: 'untouchable'; readonly durationSec: Scalar }
  /**
   * Offering (spec 0052, the Bone Priest): the owner consumes its team's weakest summon, else its weakest
   * ally under `belowPct`% health (never itself, a boss, or the Cult's egg or dragon). With `healPct`, that
   * share of the consumed unit's max health is healed among the owner's team, the owner included: the one missing the
   * most health is filled first, then the next, until it runs out. With `shield` (the Hollow King), the most hurt
   * other ally (else the owner) gets `pct`% of it as a shield for `durationSec`.
   */
  | {
      readonly type: 'offering';
      readonly belowPct: number;
      readonly healPct?: Scalar;
      readonly shield?: { readonly pct: Scalar; readonly durationSec: Scalar };
      /** A summon it kills bursts (spec 0166, the Bone Bishop). */
      readonly burst?: MinionBurst;
      /** A summon it kills rises again after this many seconds, once (spec 0166, the Charnel Pontiff). */
      readonly risesSec?: number;
    }
  /**
   * Soul Chains (spec 0137, the Lich): the skill's targets are chained together for `durationSec`. When one
   * loses health or shield, each of the others takes `sharePct`% of it as pure damage.
   */
  | {
      readonly type: 'soulChain';
      readonly durationSec: Scalar;
      readonly sharePct: Scalar;
      /** An enemy that dies on the chain rises as this unit on the owner's side (spec 0166, the Lich). */
      readonly raises?: UnitId;
    }
  /** The owner's bone pile is ready again (spec 0166, the Ghoul). */
  | { readonly type: 'mend' }
  /** Every skeleton its Grave Mark raised shoots its own target at once (spec 0166, the Wraith Archer). */
  /** `summons`: every unit the owner summoned does instead (the Grand Artificer's turrets). */
  | { readonly type: 'volleyAlong'; readonly summons?: true }
  | { readonly type: 'extraAttack' } // immediate additional basic attack on the target
  | { readonly type: 'revive'; readonly hpPct: number }
  /** Place `count` copies of a unit on the free cells nearest the owner, on its team. */
  | {
      readonly type: 'summon';
      readonly unit: UnitId;
      readonly count: Scalar;
      /** At most this many of the owner's own standing at once (spec 0112, the Tinkerer's machines). */
      readonly max?: Scalar;
      /** A Gravedigger's Dig at his cap (spec 0133): his most hurt minion bursts and makes room. */
      readonly burst?: MinionBurst;
      /** With `max` standing already: these land on each of them instead. */
      readonly full?: readonly Effect[];
      /** Placed next to where the event target fell, and gone after this many seconds (spec 0166, the Ink Colossus). */
      readonly fromFallenSec?: Scalar;
      /** Placed around the step's target instead of the owner (spec 0166, the Kobold Digger's tunnel). */
      readonly round?: true;
      /** Placed this many seconds later instead of now, if the owner still stands (spec 0115, Nine Lives). */
      readonly delaySec?: Scalar;
    }
  /**
   * A familiar's pounce (spec 0115, the Hearth Witch): each of the owner's standing `unit` summons leaps
   * to the free cell next to the target, takes it as its target, and `effects` land on it from that summon.
   */
  | { readonly type: 'pounce'; readonly unit: UnitId; readonly effects: readonly Effect[] }
  /**
   * Doom Brew (spec 0115, the Cauldron Crone): the target's hex, if it has one, bursts now, with the team's burst numbers
   * (at a tier without a burst, the first tier's that has one), and the stacks it had go to every other
   * enemy within `radius`, rooted for `root` seconds when set. `all`: every hexed enemy bursts so. With
   * no Coven tier active on the team, `otherwise` lands on the target instead.
   */
  | {
      readonly type: 'doomBrew';
      readonly radius: number;
      readonly otherwise: readonly Effect[];
      readonly root?: Scalar;
      readonly all?: boolean;
      /** The share of the burst's damage it deals, in % (default 100). */
      readonly burstPct?: Scalar;
    }
  /**
   * Push the target `cells` cells straight away from the owner, as far as free cells allow. With
   * `stunIfBlocked`, a target that can't be pushed at all is stunned that long instead. `slam` (spec 0112)
   * lands on both when the push drives the target into another enemy of the owner. `outward` pushes away
   * from the middle of the strike that carries it instead (the owner, for whoever stands right on it).
   */
  | {
      readonly type: 'knockback';
      readonly cells: Scalar;
      readonly stunIfBlocked?: Scalar;
      readonly slam?: readonly Effect[];
      readonly outward?: boolean;
      /** An enemy right behind the target is pushed first, and so on down the line (spec 0166). */
      readonly domino?: true;
    }
  /**
   * Drag the target up to `cells` cells straight toward the owner, through free cells, stopping at the
   * first one taken (the Harpooner's harpoon, spec 0039). A bleeding target bleeds for each cell.
   * `over` (Death Grip, spec 0135): past whoever is in the way, onto the free cell next to the owner nearest to it.
   */
  /** `toTarget` (spec 0166, the Mother of Brambles): toward the owner's current target instead. */
  | { readonly type: 'pull'; readonly cells: Scalar; readonly over?: boolean; readonly toTarget?: true }
  /**
   * Carve `count` runes on the free cells nearest the target, the side facing the owner first (the
   * Rune Carver, spec 0040). An enemy that steps onto one (on foot, pushed or dragged across) takes
   * `step`; a rune nobody steps on bursts after `durationSec`, giving `burst` to every enemy on or next
   * to it (an empty `burst` is a trap that just fades). Runes fade when their carver dies.
   */
  | {
      readonly type: 'rune';
      readonly count: Scalar;
      readonly durationSec: Scalar;
      readonly step: readonly Effect[];
      readonly burst: readonly Effect[];
      /** When one of the owner's runes is stepped on, all his others burst at once. */
      readonly chain?: boolean;
      /** Mana the owner gains each time one of his runes goes off, stepped or burst. */
      readonly manaOnTrigger?: Scalar;
      /** On the cell where the event target fell (spec 0166, the Kobold King's pits). */
      readonly whereFell?: true;
    }
  /**
   * The owner steps straight away from the target until it is `to` cells away, as far as free cells
   * allow (Ashigaru's Shove). Not while rooted.
   */
  /**
   * Human Cannonball: the target flies to the free cell next to the enemy farthest from the caster, and `slam`
   * lands on both. With no other enemy, no free cell, or a target that can't be moved, it is stunned where it stands.
   */
  | { readonly type: 'hurl'; readonly slam: readonly Effect[]; readonly stunIfHeld: Scalar }
  | { readonly type: 'stepBack'; readonly to: Scalar }
  /**
   * The owner rides to a random free cell from which it can still hit the target: within its range,
   * never next to it, attacking on the way (Camel Archer's Hit and Run). Not while rooted.
   */
  | { readonly type: 'reposition' }
  /**
   * Change of Act (spec 0119, the Ringmaster): the target, an enemy, trades cells with the owner's ally
   * (never the owner) nearest any enemy, ties by unit id. Bosses and statues don't move.
   */
  | { readonly type: 'exchange' }
  /** The target turns into its wolf form now (spec 0120), if it has one and is still human. */
  | { readonly type: 'transform' }
  /** Feed the owner's team's dragon egg (spec 0122): `amount` toward its hatch, from a Cult cast or hit. */
  | { readonly type: 'feedEgg'; readonly amount: Scalar }
  /**
   * The target gains `charges` mirrors (spec 0123): each sends the next enemy skill that would hurt it back.
   * `refill`: tops it up to `charges` instead, so they never pile up.
   */
  | { readonly type: 'mirror'; readonly charges: Scalar; readonly refill?: boolean }
  /**
   * The owner becomes a copy of the target for `durationSec` (spec 0123): its attack damage, attack speed, armor
   * and magic resist rise to the target's where the target's are higher, and it looks like the target.
   */
  | {
      readonly type: 'mimic';
      readonly durationSec: Scalar;
      /** The copied unit loses what was copied for as long (spec 0166, the Perfect Copy). */
      readonly steals?: true;
    }
  /**
   * Pulls every stack of the owner's `buff` out of all enemies (spec 0166, the Shard Thrower): `amount` physical for
   * each stack, and `cut` once to each other enemy next to the way back. `mirrorAt`: this many enemies hit give the owner a mirror.
   */
  | {
      readonly type: 'recall';
      readonly buff: StatusId;
      readonly amount: Amount;
      readonly cut: Amount;
      readonly mirrorAt?: number;
    }
  /** The stacks of `buff` the owner had put on the dead event target fly into the enemies within 2 cells of it, `amount` each. */
  | { readonly type: 'scatter'; readonly buff: BuffSpec; readonly amount: Amount }
  /**
   * The owner's beam bounces off its nearest ally holding a mirror (`all`: off each of them) to the enemy nearest that
   * ally (spec 0166, the Lens Grinder). `twice`: on enemies hit twice by one cast, its line `beyond` included.
   */
  | {
      readonly type: 'bounce';
      readonly amount: Amount;
      readonly all?: true;
      readonly beyond: number;
      readonly twice?: readonly Effect[];
    }
  /** The target and a random other ally are linked: `pct`% of each heal on one heals the other too (spec 0166). */
  /** `mirrors`: a mirror given to either while the link holds goes to both. */
  | { readonly type: 'twin'; readonly durationSec: Scalar; readonly pct: Scalar; readonly mirrors?: true }
  /** Runs `steps` as the owner's skill `delaySec` later, their targets picked then; not if the owner has died (spec 0166). */
  | { readonly type: 'later'; readonly delaySec: Scalar; readonly steps: readonly EffectStep[] }
  /** The owner steps at once into the cell where the event target fell, if it is free (spec 0166, the Triarius). */
  | { readonly type: 'takePlace' }
  /** The target, an ally, gains the mana the event target, a dead enemy, still held (spec 0166, the Consul). */
  | { readonly type: 'spoils' }
  /** A glass copy of the owner stands beside it with `hpPct`% of its health, and enemies next to the copy must attack it. */
  | { readonly type: 'decoy'; readonly durationSec: Scalar; readonly hpPct: Scalar }
  /** The target can't cast its skill for `durationSec` (spec 0124, the Living Library's Shush); its mana still fills. */
  /** `onFull` (spec 0166, Vespera): if its mana is full while silenced, it loses it all and these run; it is the event target. */
  | { readonly type: 'silence'; readonly durationSec: Scalar; readonly onFull?: readonly EffectStep[] }
  /**
   * Swallow Light (spec 0166): for `durationSec`, the next skill an enemy casts within `radius` of the target does
   * nothing (its mana is spent), and `steps` run as the target's; the caster is the event source.
   */
  | {
      readonly type: 'swallow';
      readonly radius: number;
      readonly durationSec: Scalar;
      readonly steps: readonly EffectStep[];
    }
  /**
   * The target falls asleep for `durationSec` (spec 0126, the Dreamwalkers): it is in the Dream, where only units in
   * the Dream and Dreamwalkers can pick it (areas still reach it). It doesn't act; its mana still fills.
   */
  /** `wakes` (spec 0166): run by the owner when this sleep ends, or the sleeper dies in it; the sleeper is the event target. */
  | { readonly type: 'sleep'; readonly durationSec: Scalar; readonly wakes?: readonly EffectStep[] }
  /** If the target is asleep, nothing can touch the owner until it wakes or dies (spec 0166, the Mare Queen). */
  | { readonly type: 'refuge' }
  /** The target wakes (spec 0126, the Dream Knight's Rouse): its sleep, stun and root end now. */
  /** `passMinSec` (spec 0166): each one ended lands on the enemy nearest the target, for its time left, at least this long. */
  | { readonly type: 'rouse'; readonly passMinSec?: number }
  /**
   * Errata (spec 0124): the target's attack damage and armor trade values for `durationSec`, as they stand when
   * it lands (a timed `rewritten` status).
   */
  | { readonly type: 'rewrite'; readonly durationSec: Scalar }
  /**
   * The target loses up to `amount` mana (spec 0122). With `feed`, what it lost goes to the owner's team's egg,
   * or to the dragon once it hatched.
   */
  /**
   * `gives` (spec 0166, the Living Library): what it lost goes, in equal parts, to the owner and its allies of its
   * faction (`faction`), or all to the ally with the least mana left to fill (`next`).
   */
  | {
      readonly type: 'drainMana';
      readonly amount: Scalar;
      readonly feed?: boolean;
      readonly gives?: 'faction' | 'next';
      /** With `feed`: the egg or dragon also gets a shield of this much for each mana (spec 0166, the Gold Warden). */
      readonly shieldEach?: Scalar;
      /** The mana lost bursts: this much magic damage for each, to every enemy next to the target (the Sky Lancer). */
      readonly burstEach?: Scalar;
      /** How long that shield lasts; 5 when left out. */
      readonly shieldSec?: Scalar;
    }
  /** The target and the owner's most hurt ally trade health shares, `maxPct`% of their max at most; never a boss. */
  | { readonly type: 'tradeHealth'; readonly maxPct: Scalar }
  /** The target gets the buffs the event target had stolen, with the time they had left (spec 0166, the Bookworm). */
  | { readonly type: 'passStolen' }
  /** The target loses its shields; the owner gets a shield as large for `durationSec` (spec 0166). */
  | { readonly type: 'takeShield'; readonly durationSec: Scalar }
  /** Once a fight: the first of the owner's team to die comes back beside it with `hpPct`% health (spec 0166). */
  | { readonly type: 'writeBack'; readonly hpPct: Scalar }
  /** Entangle: the target cannot move (it can still attack and cast). */
  /** `leaves` (spec 0166): when the root ends, this trap is left on the cell the target stands on. */
  | {
      readonly type: 'root';
      readonly durationSec: Scalar;
      readonly leaves?: Extract<Effect, { type: 'rune' }>;
    }
  /** Enemies cannot pick the target until it expires or the target lands a basic attack. */
  | { readonly type: 'stealth'; readonly durationSec: Scalar }
  /** The first hit that would kill the target leaves it at 1 health instead (once). */
  | { readonly type: 'deathWard' }
  /** The target stops attacking the caster's ally it was fighting (it picks a new target). */
  | { readonly type: 'dropTarget' }
  /**
   * A strike from afar (spec 0045): the target's cell and every cell within `radius` are marked now;
   * `delaySec` later, `effects` hit every enemy of the owner standing in them (the cells stay where
   * they were marked). It lands even if the owner has died; one still pending when the battle ends
   * never lands.
   */
  | {
      readonly type: 'strike';
      readonly radius: number;
      readonly delaySec: Scalar;
      readonly effects: readonly Effect[];
      /** What the unit it was aimed at takes if it left the marked cells in time (spec 0166, the Prophet). */
      readonly left?: readonly Effect[];
    }
  /**
   * Tunnel (spec 0112): the target goes underground, hidden and untouchable, and digs at `cellsPerSec` to
   * the enemy farthest from it, following it. It comes up beside that enemy, makes it its target and runs
   * `steps` (the enemy is their `eventTarget`).
   */
  | { readonly type: 'tunnel'; readonly cellsPerSec: Scalar; readonly steps: readonly EffectStep[] }
  /**
   * A chasm (spec 0112): the row of the enemy's half with the most enemies on it, the whole width of the
   * board, splits open for `durationSec`. `effects` hit the enemies standing on it; nobody can step onto
   * it while it is open. `cross` opens the half's fullest column with it. `close` hits the enemies on or
   * next to it when it slams shut. It stays open when its maker dies.
   */
  | {
      readonly type: 'chasm';
      readonly durationSec: Scalar;
      readonly effects: readonly Effect[];
      readonly close?: readonly Effect[];
      readonly cross?: boolean;
    }
  /**
   * A bomb on the target (spec 0112): it moves with it, and `delaySec` later, or at once when the target
   * dies, `effects` hit every enemy of the owner within `radius`. It blows up even if the owner has died.
   */
  | {
      readonly type: 'bomb';
      readonly radius: number;
      readonly delaySec: Scalar;
      readonly effects: readonly Effect[];
    };

export interface EffectStep {
  readonly target: TargetSelector;
  readonly effects: readonly Effect[];
  /** Apply only one of `effects`, rolled once for the whole step (every target gets the same one). */
  readonly pickOne?: boolean;
  /** With `pickOne`: every this many casts, all of `effects` instead (spec 0166, the Illuminator). */
  readonly allEvery?: number;
  /**
   * This step and those after it only run if this holds (spec 0166): the step before had at least `previous` targets,
   * or the owner has killed since the steps began (`kill`; a charge begins them anew where it lands).
   */
  readonly needs?: { readonly previous?: number; readonly kill?: true };
  /** Skipped, alone, unless the owner carries this status (spec 0166); the next step's `previous` stays as it was. */
  readonly ifSelfHas?: StatusId;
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
  | 'onStealth' // the owner just slipped into stealth (spec 0166)
  | 'onMiss' // the owner's own basic attack missed (missChance)
  | 'onLowHealth'
  | 'onDeath'
  | 'onKill'
  | 'onEnemyDeath' // an enemy died for real, whoever killed it (the Briarmage)
  | 'onAllyDeath' // an ally (not the owner) died for real (spec 0052)
  | 'onEnemyMiss' // an enemy's basic attack missed, whoever it was meant for (spec 0166); it is the event target
  | 'onSummonStole' // a unit the owner summoned stole a buff (spec 0166); it is the event target
  | 'onSummoned' // the owner called a unit to the board (spec 0166); it is the event target
  | 'onSummonDeath' // a unit the owner summoned broke or died (spec 0112, Spare Parts)
  | 'onEnemyAdjacent' // an enemy walked into a cell next to the owner (spec 0053, Spear Wall)
  | 'onTeamCast' // the owner or an ally cast its skill (spec 0112, Aftershock)
  | 'onCannonFire' // the team's faction cannon fired (spec 0112)
  | 'onAllyHit' // the owner or an ally landed a basic attack (spec 0166): eventSource the ally, eventTarget the enemy
  | 'onAllyAttacked' // an ally (not the owner) was hit by an enemy's basic attack
  | 'onBlock' // one of the owner's blocks stopped a basic attack (spec 0114); the attacker is the event source
  | 'onTransform' // the owner just turned into its wolf form (spec 0120)
  | 'onGiftReflect' // a mirror the owner gave sent a skill back (spec 0166): eventTarget its holder, eventSource the caster
  | 'onReflect' // one of the owner's mirrors just sent a skill back (spec 0123); eventSource: the caster
  | 'onStandEnd' // the owner's last stand is over and it can be hurt again (spec 0166, the Holy Champion)
  | 'onHexBurst' // an enemy hexed by the owner's team burst (spec 0115); the hexer is the source, the enemy the target
  | 'onEggHatch'; // the team's dragon egg just hatched (spec 0122); the dragon is the event target

export interface TriggeredEffect {
  readonly trigger: Trigger;
  readonly steps: readonly EffectStep[];
  /** 0..1, rolled on the battle RNG. */
  readonly chance?: number;
  /** Fire on every Nth occurrence (Twinstrike: 3). */
  readonly everyN?: number;
  /** With `everyN`: fire when the count leaves this remainder instead of 0 (spec 0114, Three Wishes in turn). */
  readonly everyNAt?: number;
  readonly oncePerBattle?: boolean;
  /** onInterval period. */
  readonly intervalSec?: number;
  /** onInterval filter: the clock only runs while the team has no standing cannon (spec 0112). */
  readonly withoutCannon?: boolean;
  /** onLowHealth threshold as a fraction of max HP. */
  readonly hpThreshold?: number;
  /** onDamaged filter. */
  readonly damageFrom?: 'attack' | 'ability' | 'any';
  /** onDamaged / onAllyAttacked / onDodge filter: only when the blow comes from a melee unit (range 1). */
  readonly fromMelee?: boolean;
  /** onDodge / onDamaged (spec 0123) filter: only when the blow comes from a ranged unit. */
  readonly fromRanged?: boolean;
  /** Only while the owner's attacks in a row have sped it up all the way to `rampCap` (the Stormbow). */
  readonly atFullRamp?: boolean;
  /** onAllyAttacked filter: only when the ally hit is a ranged unit (range above 1). */
  readonly allyRanged?: boolean;
  /** Fires at most this many times for each other unit (the event target, else the event source). */
  readonly perUnitLimit?: number;
  /** With `everyN`: the count restarts whenever the event target changes. */
  readonly sameTarget?: boolean;
  /** onAttackHit filter: only when the event target is at least this many cells away. */
  readonly minDistance?: number;
  /**
   * onAttack / onAttackHit / onAbilityHit / onEnemyDeath / onAllyDeath filter: only when the event target carries this status or
   * damage over time (e.g. 'frost'), or is rooted ('root') or asleep ('asleep'); onKill and onEnemyMiss too. Spec 0033, 0166.
   */
  readonly targetHas?: StatusId;
  /** With `targetHas`: at least this many stacks of it (spec 0166, the Lucid). */
  readonly targetStacks?: number;
  /** Seconds before it can fire again. */
  readonly cooldownSec?: number;
  /**
   * Consumes one charge of the owning buff each time it fires. With `everyN`, every counted occurrence
   * spends a charge, even the ones that don't fire.
   */
  readonly consumesCharge?: boolean;
  /** onAttackHit filter: blows from `extraAttack` neither fire it nor count for `everyN` (spec 0166, the Dusk Moth). */
  readonly ownBlows?: true;
  /** onAllyHit filter: only when an ally, not the owner, hits the enemy the owner is fighting within its own reach (spec 0166). */
  readonly onMyTarget?: true;
  /** onHexBurst filter: only when the owner put the last stacks on the enemy that burst (spec 0115). */
  readonly mineOnly?: boolean;
  /** onAllyDeath / onEnemyDeath filter: only when the event target is within this many cells of the owner (spec 0116, 0117). */
  readonly within?: number;
  /** Trait triggers only: registered on the team's first member, so it fires once per team. */
  readonly teamOnce?: boolean;
  /** Fires only while the owner is in this form (spec 0120): a wolf, or still human. */
  readonly form?: 'human' | 'wolf';
  /** Fires only while the owner does not carry this status (spec 0120, Unnatural Vigor). */
  readonly selfLacks?: StatusId;
  /** Fires only while the owner carries this status (spec 0166, the Thicket). */
  readonly selfHas?: StatusId;
  /** onAllyAttacked / onAllyDeath filter: only when the ally hit or dead is the team's dragon egg (spec 0122, 0166). */
  readonly allyEgg?: boolean;
  /** With `allyEgg` on onAllyAttacked: the dragon it hatched into counts too (spec 0166). */
  readonly orDragon?: true;
  /** With `allyEgg` on onAllyAttacked: a ranged ally struck by a melee enemy counts too (the Scale Guard). */
  readonly orShooter?: true;
  /** onAllyHit filter: only the blows of units the owner summoned (spec 0166, the Index Dragon). */
  readonly bySummon?: true;
  /** onAllyAttacked filter: only when the ally hit is of this faction (spec 0166). */
  readonly allyFaction?: string;
}
