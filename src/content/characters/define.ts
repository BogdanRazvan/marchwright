/**
 * What one character file holds. Every unit in the game (the ones players recruit, enemies, bosses
 * and summons) is one file under `src/content/characters/<faction>/<id>.ts`, listed in `index.ts`.
 * `units.ts` turns these into the engine's `UnitDef`s; `art/look3d.ts` reads `looks`.
 */
import type { Figure } from '../../art/figure';
import type { Body, Clips, Feel, Mount, Projectile } from '../../art/look3d';
import type { MachineId } from '../../forge/machines/types';
import type { AbilityDef, BattleStyle, BossSkill, PassiveDef, UnitDef } from '../../core/defs';
import type { Stats } from '../../core/stats';

/** How likely a character is to be offered; names follow `config.units.rarities`. */
export type RarityName = 'common' | 'rare' | 'unique' | 'legendary';
export const RARITY_NAMES: readonly RarityName[] = ['common', 'rare', 'unique', 'legendary'];

/** Everything the 3D figure uses. Changing how a character looks means editing this. */
export interface CharacterLooks {
  /** KayKit body model. */
  readonly body: Body;
  /** Gear shown (weapons, shields, hats, capes): the body's own mesh names, or `EXTRA_PROPS` names. */
  readonly props: readonly string[];
  /** Animation clips by job: idle, run, three attacks, cast, reactions, victory. */
  readonly clips: Clips;
  /** Outfit hue (0..360) the cloth is recoloured to; null keeps the texture's own colours. */
  readonly hue: number | null;
  /** Hue for the accent (cool-toned) cloth; null follows `hue`. */
  readonly accentHue: number | null;
  /** Lightness multiplier for recoloured cloth. */
  readonly tone: number;
  /** Steel fittings turned to gold. */
  readonly gild: boolean;
  /** Main colour (hex): name labels, auras, sparkles. */
  readonly color: string;
  /** Height in board cells (1 = a standard figure). */
  readonly height: number;
  /** What its basic attack shoots, if anything (a machine throws its own ammo: 'machine'). */
  readonly projectile: Projectile | null;
  /** How its blows land: weight, impact colour and debris. */
  readonly feel: Feel;
  /** What it rides (a horse); omitted = on foot. */
  readonly mount?: Mount;
  /** Its own build, head and garb over the body (spec 0016). */
  readonly figure?: Figure;
  /**
   * A siege machine sculpted in the forge (spec 0047) instead of a person: no figure; `body`, `props`
   * and `height` are not used for its model.
   */
  readonly machine?: MachineId;
}

/** Base stats, all stated. Names are the engine's (the same keys items and traits modify). */
export type CharacterStats = Pick<
  Stats,
  | 'maxHp'
  | 'armor'
  | 'magicResist'
  | 'moveSpeed'
  | 'turnSpeed'
  | 'attackDamage'
  | 'attackSpeed'
  | 'range'
  | 'maxMana'
  | 'startingMana'
> &
  Partial<Stats>;

export interface CharacterDef {
  readonly id: string;
  readonly name: string;
  readonly faction: string;
  /**
   * Its class (spec 0030), the second trait it counts toward: vanguard, blade, mystic or marksman.
   * Every character a player can field has one, the same through its whole line.
   */
  readonly class?: string;
  /**
   * What it does for the team, one or more of dps, tank, support, disabler, summoner, set by hand.
   * The first one is its main job (it leads the library sort and the evolution report).
   */
  readonly styles: readonly BattleStyle[];
  /** 'player' can be offered; 'enemy' only fights against you; 'summon' is created mid-battle. */
  readonly pool: 'player' | 'enemy' | 'summon';
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  readonly cost: number;
  readonly unlocked: boolean;
  readonly looks: CharacterLooks;
  readonly stats: CharacterStats;
  /** An act boss's five skills (spec 0153); it then casts nothing else (`hiddenSkills`) and has no mana. */
  readonly bossSkills?: readonly BossSkill[];
  /** Counts for no faction and gets no trait bonus (spec 0153). */
  readonly unaligned?: true;
  readonly abilities: {
    /** Cast whenever its mana is full. Numbers given as lists are per star (1 to 4). */
    readonly cast: AbilityDef;
    /** An evolved character's innate passive. */
    readonly passive?: PassiveDef;
    /** What it casts once it turns wolf (spec 0121, the Moonbound); its passive needs a `wolf` form. */
    readonly wolf?: AbilityDef;
  };
  /** What three of it evolve into: one character, or two for the player to pick from; none at 4 stars. */
  readonly upgrade: readonly string[];
  /** Set on the top of a line that stops before 4 stars (no upgrade, on purpose). */
  readonly lineEnds?: true;
  /** How many times it has evolved, plus one: 1 to 4. */
  readonly stars: 1 | 2 | 3 | 4;
  /** How likely it is to be offered (only 1 star characters are offered; evolutions keep their base's). */
  readonly rarity: RarityName;
  /**
   * Attack priority; omitted = 'nearest' (the nearest enemy in reach, else the nearest enemy). See
   * `UnitDef.targeting` for the others.
   */
  readonly targeting?: UnitDef['targeting'];
  /** The shape of its basic attack (spec 0045); omitted = a single hit. See `UnitDef.attackShape`. */
  readonly attackShape?: UnitDef['attackShape'];
  /**
   * What its basic attacks deal (spec 0054); omitted = magic for a Mystic, physical for the rest. Set
   * it only to break that rule ('true': pure damage, the Shade line and the Dao Master).
   */
  readonly attackDamageType?: UnitDef['attackDamageType'];
}

/** What a boss with `bossSkills` has in place of a skill (spec 0153): it names none of them. */
export const hiddenSkills = (boss: string): AbilityDef => ({
  id: `${boss}_hidden`,
  name: 'Hidden skills',
  description: 'Its skills stay hidden until it uses them.',
  steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
});

/** Type-checks a character file. */
export const defineCharacter = (c: CharacterDef): CharacterDef => c;
