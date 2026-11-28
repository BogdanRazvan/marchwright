/**
 * How a unit looks in 3D: which CC0 KayKit body it uses, which of that body's props (weapons,
 * shields, hats, capes) are shown, which animation clips it plays, its colours and height. Each
 * character's file holds its looks (`looks` in src/content/characters/<faction>/<id>.ts); this
 * module defines the shapes and reads them. Pure data, no Three.js, so it is unit-testable.
 *
 * Bodies and props come from KayKit Adventurers / Skeletons (CC0, kaylousberg.com).
 */
import type { UnitDef } from '../core/defs';
import { characters } from '../content/characters';
import type { CharacterLooks } from '../content/characters/define';

export type Body =
  | 'Knight'
  | 'Barbarian'
  | 'Mage'
  | 'Rogue'
  | 'Rogue_Hooded'
  | 'Skeleton_Warrior'
  | 'Skeleton_Mage'
  | 'Skeleton_Rogue'
  | 'Skeleton_Minion';

export const BODIES: readonly Body[] = [
  'Knight',
  'Barbarian',
  'Mage',
  'Rogue',
  'Rogue_Hooded',
  'Skeleton_Warrior',
  'Skeleton_Mage',
  'Skeleton_Rogue',
  'Skeleton_Minion',
];

/** Optional props per body; anything not listed in a look is hidden. */
export const BODY_PROPS: Readonly<Record<Body, readonly string[]>> = {
  Knight: [
    '1H_Sword_Offhand',
    'Badge_Shield',
    'Rectangle_Shield',
    'Round_Shield',
    'Spike_Shield',
    '1H_Sword',
    '2H_Sword',
    'Knight_Helmet',
    'Knight_Cape',
  ],
  Barbarian: [
    '1H_Axe_Offhand',
    'Barbarian_Round_Shield',
    '1H_Axe',
    '2H_Axe',
    'Mug',
    'Barbarian_Hat',
    'Barbarian_Cape',
  ],
  Mage: ['Spellbook', 'Spellbook_open', '1H_Wand', '2H_Staff', 'Mage_Hat', 'Mage_Cape'],
  Rogue: ['Knife_Offhand', '1H_Crossbow', '2H_Crossbow', 'Knife', 'Throwable', 'Rogue_Cape'],
  Rogue_Hooded: ['Knife_Offhand', '1H_Crossbow', '2H_Crossbow', 'Knife', 'Throwable', 'Rogue_Cape'],
  Skeleton_Warrior: ['Skeleton_Warrior_Helmet', 'Skeleton_Warrior_Cloak'],
  Skeleton_Mage: ['Skeleton_Mage_Hat'],
  Skeleton_Rogue: ['Skeleton_Rogue_Hood', 'Skeleton_Rogue_Cape'],
  Skeleton_Minion: ['Skeleton_Minion_Cloak'],
};

export interface Clips {
  readonly idle: string;
  readonly run: string;
  /** Three basic attacks; each swing or shot plays one of them, picked by `pickAttack`. */
  readonly attack: string;
  readonly attack2: string;
  readonly attack3: string;
  readonly cast: string;
  /** Reactions (see art/reaction.ts): a hit, a heavy hit, a blow caught on the guard. */
  readonly hit: string;
  readonly hitHeavy: string;
  readonly guard: string;
  /** Thrown back (struck from the front) and crumpling forward (from behind, or no blow). */
  readonly death: string;
  readonly deathForward: string;
  /** Sidesteps: to its left, to its right, and back. */
  readonly dodge: string;
  readonly dodgeRight: string;
  readonly dodgeBack: string;
  readonly victory: string;
}

export interface Look3D {
  readonly body: Body;
  /** Props to show: the body's own, or gear borrowed from another body (same rig and bones). */
  readonly props: readonly string[];
  readonly clips: Clips;
  /** Hue (0..360) the outfit is recoloured to; null keeps the original texture. */
  readonly hue: number | null;
  /** Hue for the outfit's accent swatches (cool-toned cloth); null follows `hue`. */
  readonly accentHue: number | null;
  /** Lightness multiplier for recoloured cloth (variety between units of one faction). */
  readonly tone: number;
  /** Steel fittings turned to gold (unique and legendary units). */
  readonly gild: boolean;
  /** Main faction colour, hex string. */
  readonly color: string;
  readonly scale: number;
  /** Evolution level (1 to 4): rim light, aura, pips. */
  readonly stars: number;
  readonly boss: boolean;
  /** Ranged projectile, if the basic attack shoots. */
  readonly projectile: 'bolt' | 'orb' | null;
  /** How its blows land: weight, and the faction's impact style. */
  readonly feel: Feel;
}

/** How a unit's blows feel: heavy ones thump and stall the fight a beat; light ones cut twice, quick. */
export interface Feel {
  /** 0.7 (quick, light) .. 1.6 (a boss); 1 is an ordinary fighter. */
  readonly weight: number;
  /** Sparks on impact, in the faction's style. */
  readonly impact: string;
  /** Kind of impact debris: holy motes, arcane stars, shadow wisps, tech sparks, leaves, embers. */
  readonly debris: 'holy' | 'arcane' | 'shadow' | 'tech' | 'nature' | 'ember';
}

type Attacks = readonly [string, string, string];

/** A unit's three basic attack clips. */
export const attackClips = (c: Clips): Attacks => [c.attack, c.attack2, c.attack3];

/**
 * Which of its three attacks a unit plays for the basic attack it makes at `tick`: one in three
 * each, seeded by the unit and the tick, so a replayed or skipped battle shows the same swings.
 */
export function pickAttack(c: Clips, uid: number, tick: number): string {
  let h = Math.imul(uid ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(tick + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return attackClips(c)[(h >>> 0) % 3] ?? c.attack;
}

// ------------------------------------------------------------------------- reading the files

let registry: Map<string, Look3D> | null = null;

function fromLooks(def: UnitDef, l: CharacterLooks): Look3D {
  return {
    body: l.body,
    props: l.props,
    clips: l.clips,
    hue: l.hue,
    accentHue: l.accentHue,
    tone: l.tone,
    gild: l.gild,
    color: l.color,
    scale: l.height,
    stars: def.stars,
    boss: def.pool === 'enemy' && def.stars >= 4,
    projectile: l.projectile,
    feel: l.feel,
  };
}

export function look3d(def: UnitDef): Look3D {
  registry ??= new Map();
  const key = `${def.id}:${def.stars}:${def.pool}`;
  const known = registry.get(key);
  if (known) return known;
  const own = characters.find((c) => c.id === def.id);
  // A unit outside the content (tests, tools) borrows a character of its faction and role.
  const kin =
    own ?? characters.find((c) => c.faction === def.faction && c.role === def.role) ?? characters[0];
  if (!kin) throw new Error('no characters');
  const look = fromLooks(def, kin.looks);
  if (own) registry.set(key, look);
  return look;
}
