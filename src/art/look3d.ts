/**
 * How a unit looks in 3D: which CC0 KayKit body it uses, which of that body's props (weapons,
 * shields, hats, capes) are shown, which animation clips it plays, its faction colour and its
 * rarity dressing. Pure data, no Three.js, so it is unit-testable and cheap to tweak.
 *
 * Bodies and props come from KayKit Adventurers / Skeletons (CC0, kaylousberg.com).
 */
import type { UnitDef } from '../core/defs';
import { contentDb } from '../content';
import { factionColors } from '../ui/theme';
import { artShape } from './role';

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
  readonly rarity: number;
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

const FACTION_IMPACT: Readonly<Record<string, { impact: string; debris: Feel['debris'] }>> = {
  templars: { impact: '#ffe08a', debris: 'holy' },
  mages: { impact: '#c7b2ff', debris: 'arcane' },
  ninjas: { impact: '#c89bff', debris: 'shadow' },
  robots: { impact: '#8eeaff', debris: 'tech' },
  rangers: { impact: '#b8ec8a', debris: 'nature' },
};

/** Weight by role and body: tanks and big two-handers hit heavy, ninjas and archers light. */
export function feelFor(def: UnitDef, body: Body, props: readonly string[], boss: boolean): Feel {
  const style = FACTION_IMPACT[def.faction] ?? { impact: '#ffd9a0', debris: 'ember' as const };
  let weight = def.role === 'tank' ? 1.3 : def.role === 'fighter' ? 1 : 0.8;
  if (props.some((p) => p.startsWith('2H_Sword') || p.startsWith('2H_Axe'))) weight += 0.15;
  if (body === 'Barbarian') weight += 0.1;
  if (def.faction === 'ninjas' && def.role === 'fighter') weight = 0.75;
  weight += (def.rarity - 1) * 0.05;
  if (boss) weight = 1.6;
  return { weight: Math.round(weight * 100) / 100, ...style };
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hueOf(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return h < 0 ? h + 360 : h;
}

/**
 * Outfit hue per faction. Templars (white and gold) and robots (steel) keep the textures' own
 * metal tones rather than forcing a hue.
 */
const FACTION_HUE: Readonly<Record<string, number | null>> = {
  templars: null,
  mages: 270,
  ninjas: 355,
  robots: null,
  rangers: 100,
};

type Attacks = readonly [string, string, string];

const base = (idle: string, [attack, attack2, attack3]: Attacks, cast: string): Clips => ({
  idle,
  run: 'Running_A',
  attack,
  attack2,
  attack3,
  cast,
  hit: 'Hit_A',
  hitHeavy: 'Hit_B',
  guard: 'Block_Hit',
  death: 'Death_A',
  deathForward: 'Death_B',
  dodge: 'Dodge_Left',
  dodgeRight: 'Dodge_Right',
  dodgeBack: 'Dodge_Backward',
  victory: 'Cheer',
});

/**
 * Three basic attacks per weapon style, all from the shared KayKit rig. Each has measured contact
 * timing in render3d/clipTiming.ts, so any of them lands on the hit's tick.
 */
const ATTACKS = {
  oneHand: ['1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Stab'],
  dual: ['Dualwield_Melee_Attack_Slice', 'Dualwield_Melee_Attack_Stab', '1H_Melee_Attack_Slice_Diagonal'],
  twoHandAxe: ['2H_Melee_Attack_Chop', '2H_Melee_Attack_Slice', '2H_Melee_Attack_Stab'],
  twoHandSword: ['2H_Melee_Attack_Slice', '2H_Melee_Attack_Stab', '2H_Melee_Attack_Chop'],
  // Ranged: an aimed shot, a quick snap shot and a rapid one.
  crossbow: ['2H_Ranged_Shoot', '1H_Ranged_Shoot', '2H_Ranged_Shooting'],
  handCrossbow: ['1H_Ranged_Shoot', '1H_Ranged_Shooting', '2H_Ranged_Shoot'],
  // Casters: a bolt from the hand, one called down from overhead, one flung.
  spell: ['Spellcast_Shoot', 'Spellcast_Raise', 'Throw'],
} as const satisfies Record<string, Attacks>;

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

// ------------------------------------------------------------------------- kits

/** A weapon loadout: the props in hand and the clips that suit them. */
interface Loadout {
  readonly props: readonly string[];
  readonly clips: Clips;
}

const ONE_HAND = (weapon: string, offhand: string): Loadout => ({
  props: [weapon, offhand],
  clips: base('Idle', ATTACKS.oneHand, 'Block_Attack'),
});
const DUAL = (main: string, off: string): Loadout => ({
  props: [main, off],
  clips: base('Idle', ATTACKS.dual, 'Dualwield_Melee_Attack_Chop'),
});

/** Bodies and loadouts per art shape. Every combination is valid on every body (one rig). */
const KITS: Record<string, { bodies: readonly Body[]; loadouts: readonly Loadout[] }> = {
  guardian: {
    bodies: ['Knight', 'Barbarian', 'Skeleton_Warrior', 'Skeleton_Minion', 'Rogue_Hooded'],
    loadouts: ['1H_Sword', '1H_Axe']
      .flatMap((w) =>
        ['Rectangle_Shield', 'Badge_Shield', 'Round_Shield', 'Spike_Shield', 'Barbarian_Round_Shield'].map(
          (s) => ONE_HAND(w, s),
        ),
      )
      .concat([
        // Two-handers, for the Vanguard path (commons always carry a shield).
        { props: ['2H_Axe'], clips: base('2H_Melee_Idle', ATTACKS.twoHandAxe, '2H_Melee_Attack_Spin') },
        {
          props: ['2H_Sword'],
          clips: base('2H_Melee_Idle', ATTACKS.twoHandSword, '2H_Melee_Attack_Spin'),
        },
      ]),
  },
  blade: {
    bodies: [
      'Rogue',
      'Barbarian',
      'Knight',
      'Rogue_Hooded',
      'Skeleton_Rogue',
      'Skeleton_Warrior',
      'Skeleton_Minion',
    ],
    loadouts: [
      { props: ['2H_Sword'], clips: base('2H_Melee_Idle', ATTACKS.twoHandSword, '2H_Melee_Attack_Spin') },
      { props: ['2H_Axe'], clips: base('2H_Melee_Idle', ATTACKS.twoHandAxe, '2H_Melee_Attack_Spin') },
      DUAL('Knife', 'Knife_Offhand'),
      DUAL('1H_Axe', '1H_Axe_Offhand'),
      DUAL('1H_Sword', '1H_Sword_Offhand'),
      DUAL('1H_Sword', 'Knife_Offhand'),
      DUAL('Knife', '1H_Axe_Offhand'),
    ],
  },
  ranger: {
    bodies: ['Rogue_Hooded', 'Rogue', 'Barbarian', 'Knight', 'Skeleton_Rogue', 'Skeleton_Minion'],
    loadouts: [
      { props: ['2H_Crossbow'], clips: base('2H_Melee_Idle', ATTACKS.crossbow, '2H_Ranged_Shooting') },
      ...['Knife_Offhand', 'Round_Shield', 'Badge_Shield'].map((off) => ({
        props: ['1H_Crossbow', off],
        clips: base('Idle', ATTACKS.handCrossbow, '1H_Ranged_Shooting'),
      })),
    ],
  },
  mage: {
    bodies: ['Mage', 'Skeleton_Mage', 'Rogue_Hooded', 'Barbarian', 'Knight', 'Rogue'],
    loadouts: [
      { props: ['2H_Staff'], clips: base('2H_Melee_Idle', ATTACKS.spell, 'Spellcast_Long') },
      { props: ['1H_Wand', 'Spellbook'], clips: base('Idle', ATTACKS.spell, 'Spellcast_Long') },
      { props: ['1H_Wand', 'Spellbook_open'], clips: base('Idle', ATTACKS.spell, 'Spellcast_Long') },
    ],
  },
};

/**
 * Each evolution path carries its own weapon family, so the two choices read differently at a
 * glance (shield vs two-hander, twin blades vs a great weapon, heavy vs hand crossbow, staff vs
 * wand and book). Commons of a role use the base family.
 */
const twoHanded = (l: Loadout): boolean => l.props[0]?.startsWith('2H_') === true;
const PATH_LOADOUTS: Readonly<Record<string, (l: Loadout) => boolean>> = {
  bastion: (l) => l.props.some((p) => p.includes('Shield')),
  vanguard: twoHanded,
  duelist: (l) => !twoHanded(l),
  juggernaut: twoHanded,
  sharpshooter: (l) => l.props[0] === '2H_Crossbow',
  skirmisher: (l) => l.props[0] === '1H_Crossbow',
  arcanist: (l) => l.props[0] === '2H_Staff',
  mystic: (l) => l.props[0] === '1H_Wand',
};
/** Commons: tanks always carry a shield; other roles use their whole kit. */
const COMMON_LOADOUTS: Readonly<Record<string, (l: Loadout) => boolean>> = {
  guardian: (l) => l.props.some((p) => p.includes('Shield')),
};
/** Path B wears a contrasting accent colour, path A a neighbouring one. */
const SECOND_PATHS = new Set(['vanguard', 'juggernaut', 'skirmisher', 'mystic']);

const SKELETON = (b: Body): boolean => b.startsWith('Skeleton');

/** Headgear that fits a body's head (adventurer and skeleton heads differ). */
function hats(body: Body, shape: string): readonly (string | null)[] {
  if (body === 'Rogue_Hooded') return [null];
  if (SKELETON(body)) return [null, 'Skeleton_Warrior_Helmet', 'Skeleton_Rogue_Hood', 'Skeleton_Mage_Hat'];
  return shape === 'mage' ? ['Mage_Hat', null, 'Knight_Helmet'] : [null, 'Knight_Helmet', 'Barbarian_Hat'];
}

const CAPES: Readonly<Record<string, readonly string[]>> = {
  adventurer: ['Knight_Cape', 'Barbarian_Cape', 'Mage_Cape', 'Rogue_Cape'],
  skeleton: ['Skeleton_Rogue_Cape'],
};

/** Hue offsets (degrees) and tones that keep a unit inside its faction's colour family. */
const HUE_SHIFTS = [0, 26, -26, 48, -48] as const;
const TONES = [1, 0.82, 1.15] as const;

// ------------------------------------------------------------------------- registry

/**
 * Units of the same faction and role are dealt different (body, loadout, headgear, palette)
 * combinations, so no two look alike; evolutions sit in the same group, so an upgrade never
 * looks like the unit it came from. Commons are dealt first, so they differ the most.
 */
let registry: Map<string, Look3D> | null = null;

function buildRegistry(): Map<string, Look3D> {
  const groups = new Map<string, UnitDef[]>();
  for (const u of Object.values(contentDb.units)) {
    const k = `${u.faction}/${artShape(u)}`;
    const list = groups.get(k) ?? [];
    list.push(u);
    groups.set(k, list);
  }
  const out = new Map<string, Look3D>();
  for (const list of groups.values()) {
    list.sort((a, b) => a.rarity - b.rarity || a.cost - b.cost || (a.id < b.id ? -1 : 1));
    list.forEach((u, i) => out.set(u.id, compose(u, i)));
  }
  return out;
}

/** Mixed-radix pick: consecutive indices differ in body first, then loadout, hat and palette. */
function compose(def: UnitDef, index: number): Look3D {
  const shape = artShape(def);
  const kit = KITS[shape] ?? KITS.guardian!;
  const h = hash(def.id);
  const pathId = def.passive?.id;
  const allow = (pathId ? PATH_LOADOUTS[pathId] : COMMON_LOADOUTS[shape]) ?? (() => true);
  const loadouts = kit.loadouts.filter(allow);
  const B = kit.bodies.length;
  const L = loadouts.length;
  // Step the loadout with the body so the first few units differ in both.
  const body = kit.bodies[index % B] as Body;
  const loadout = loadouts[(index + Math.floor(index / B)) % L] as Loadout;
  const cycle = Math.floor(index / (B * L));
  const hatList = hats(body, shape);
  const hat = hatList[(Math.floor(index / B) + cycle) % hatList.length] ?? null;
  const r = def.rarity;
  const props = [...loadout.props];
  // Upgrades dress up: headgear from rare, a cape from rare, gilded metal from unique.
  const head = hat ?? (r >= 2 ? (hatList.find((x) => x !== null) ?? null) : null);
  if (head) props.push(head);
  if (r >= 2) {
    const capes = SKELETON(body) ? CAPES.skeleton! : CAPES.adventurer!;
    props.push(capes[h % capes.length] as string);
  }
  const color = factionColors[def.faction] ?? '#9c9282';
  const factionHue = def.faction in FACTION_HUE ? (FACTION_HUE[def.faction] ?? null) : hueOf(color);
  const shift = HUE_SHIFTS[(index + cycle) % HUE_SHIFTS.length] ?? 0;
  const hue = factionHue === null ? null : (factionHue + shift + 360) % 360;
  // Accent cloth takes a second colour: a neighbour for commons and path A, a bold complement for
  // path B, so the two upgrade choices also differ in colour.
  const second = pathId !== undefined && SECOND_PATHS.has(pathId);
  const accentHue =
    factionHue === null
      ? r >= 2
        ? ((h % 180) + (second ? 180 : 0)) % 360
        : null
      : (factionHue + (second ? 180 : 40 + (h % 40)) + 360) % 360;
  const tone = TONES[Math.floor(index / 2) % TONES.length] ?? 1;
  return finish(def, body, props, loadout.clips, hue, accentHue, tone, color);
}

function finish(
  def: UnitDef,
  body: Body,
  props: string[],
  clips: Clips,
  hue: number | null,
  accentHue: number | null,
  tone: number,
  color: string,
): Look3D {
  const r = def.rarity;
  const boss = def.pool === 'enemy' && r >= 4;
  const shape = artShape(def);
  let projectile: Look3D['projectile'] = shape === 'ranger' ? 'bolt' : shape === 'mage' ? 'orb' : null;
  if (def.role === 'turret') {
    // A squat sentry: small hooded figure behind a heavy crossbow.
    body = 'Rogue_Hooded';
    props = ['2H_Crossbow'];
    clips = base('2H_Melee_Idle', ATTACKS.crossbow, '2H_Ranged_Shooting');
    projectile = 'bolt';
  }
  if (boss) {
    body = 'Knight';
    props = ['2H_Sword', 'Knight_Helmet', 'Knight_Cape'];
    clips = base('2H_Melee_Idle', ATTACKS.twoHandAxe, '2H_Melee_Attack_Spin');
    projectile = null;
  }
  const scale =
    (def.role === 'turret' ? 0.72 : 1) *
    (boss ? 1.55 : 1) *
    (r >= 4 ? 1.2 : r === 3 ? 1.12 : r === 2 ? 1.05 : 1) *
    (r === 1 ? 1 + (def.cost - 1) * 0.04 : 1);
  return {
    body,
    props,
    clips,
    hue,
    accentHue,
    tone,
    gild: r >= 3 || boss,
    color,
    scale,
    rarity: r,
    boss,
    projectile,
    feel: feelFor(def, body, props, boss),
  };
}

export function look3d(def: UnitDef): Look3D {
  registry ??= buildRegistry();
  const known = registry.get(def.id);
  if (known) return known;
  // Units outside the content (tests, tools): a stable pick from the id alone.
  return compose(def, hash(def.id) % 97);
}
