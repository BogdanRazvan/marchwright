/**
 * How a unit looks in 3D: which CC0 KayKit body it uses, which of that body's props (weapons,
 * shields, hats, capes) are shown, which animation clips it plays, its colours and height. Each
 * character's file holds its looks (`looks` in src/content/characters/<faction>/<id>.ts); this
 * module defines the shapes and reads them. Pure data, no Three.js, so it is unit-testable.
 *
 * Bodies and props come from KayKit Adventurers / Skeletons (CC0, kaylousberg.com); extra weapons
 * from KayKit Fantasy Weapons Bits (CC0); the horse from Quaternius (CC0, quaternius.com).
 */
import { SCULPT_PILOT } from './sculpt';
import { machine, type MachineId } from '../forge/machines/index';
import type { UnitDef } from '../core/defs';
import { characters } from '../content/characters';
import type { CharacterLooks } from '../content/characters/define';
import type { Figure } from './figure';
import { humanFromLooks, type HumanLook } from './human';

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

/**
 * Gear no KayKit body carries, from KayKit Fantasy Weapons Bits (same style and palette): each is
 * its own file under public/models/kaykit-weapons/, hung on a hand bone of any body. A look names
 * it in `props` like a body's own gear.
 */
export interface ExtraProp {
  /** File name, without `.glb`; absent for gear built from a shape (`shape`). */
  readonly file?: string;
  /**
   * Gear borrowed from another KayKit body's model (same rig): a copy of its rigid `node`, kept at its
   * own place on the bone (the Barrow Wights hold the Knight's sword).
   */
  readonly fromBody?: { readonly body: Body; readonly node: string };
  /**
   * Gear built in code where no model exists: `cone` is a wide, shallow cone, its radius and height in
   * `size`, in `color` (an ashigaru's jingasa hat).
   */
  readonly shape?:
    | {
        readonly kind: 'cone';
        readonly radius: number;
        readonly height: number;
        readonly color: string;
      }
    /** A gravedigger's shovel (spec 0050): a wooden haft with a T grip and a flat steel blade. */
    | { readonly kind: 'shovel'; readonly wood: string; readonly steel: string };
  /** The bone it hangs on, as the glTF names it (three.js drops the dot when loading). */
  readonly bone: 'handslot.l' | 'handslot.r' | 'head' | 'chest';
  /** Offset, rotation (Euler XYZ, radians) and uniform scale in the bone's frame. */
  readonly position: readonly [number, number, number];
  readonly rotation: readonly [number, number, number];
  readonly scale: number;
}

export const EXTRA_PROPS = {
  /**
   * A short bow, upright in the shooting hand (the ranged clips aim with the right arm): limbs
   * turned vertical, then pointed where the hand aims, like the rig's crossbows.
   */
  Bow: {
    file: 'bow_A_withString',
    bone: 'handslot.r',
    position: [-0.05, 0, 0],
    rotation: [0, Math.PI / 2, Math.PI / 2],
    scale: 0.85,
  },
  /** A tall war bow, held the same way. */
  Longbow: {
    file: 'bow_B_withString',
    bone: 'handslot.r',
    position: [-0.05, 0, 0],
    rotation: [0, Math.PI / 2, Math.PI / 2],
    scale: 1.05,
  },
  /** A jingasa: the ashigaru's wide conical hat of lacquered iron or leather, built from a cone. */
  Jingasa: {
    shape: { kind: 'cone', radius: 0.82, height: 0.36, color: '#2b2420' },
    bone: 'head',
    position: [0, 1.02, 0],
    rotation: [0, 0, 0],
    scale: 1,
  },
  /** A spear, held like a staff in the right hand. */
  /** A shovel built in code (the Gravedigger line): no model of one exists. */
  Shovel: {
    shape: { kind: 'shovel', wood: '#7a5230', steel: '#8a939d' },
    bone: 'handslot.r',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: 0.8,
  },
  /** The Knight's one-handed sword, for bodies that carry none (the Barrow Host's skeletons). */
  Sword: {
    fromBody: { body: 'Knight', node: '1H_Sword' },
    bone: 'handslot.r',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: 1,
  },
  // Gear borrowed from the adventurers' bodies for the Barrow Host's later lines (spec 0052).
  /** The Barbarian's great axe, a death knight's. */
  Greataxe: {
    fromBody: { body: 'Barbarian', node: '2H_Axe' },
    bone: 'handslot.r',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: 1,
  },
  /** The Knight's two-handed sword. */
  Greatsword: {
    fromBody: { body: 'Knight', node: '2H_Sword' },
    bone: 'handslot.r',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: 1,
  },
  /** The Mage's staff and its open spellbook. */
  Staff: {
    fromBody: { body: 'Mage', node: '2H_Staff' },
    bone: 'handslot.r',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: 1,
  },
  Tome: {
    fromBody: { body: 'Mage', node: 'Spellbook_open' },
    bone: 'handslot.l',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: 1,
  },
  /** The Rogue's throwable flask. */
  Flask: {
    fromBody: { body: 'Rogue', node: 'Throwable' },
    bone: 'handslot.r',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: 1,
  },
  /** Capes on the chest: the skeleton rogue's tattered one and the mage's long one, for any body. */
  Grave_Cape: {
    fromBody: { body: 'Skeleton_Rogue', node: 'Skeleton_Rogue_Cape' },
    bone: 'chest',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: 1,
  },
  Shroud_Cape: {
    fromBody: { body: 'Mage', node: 'Mage_Cape' },
    bone: 'chest',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: 1,
  },
  Spear: {
    file: 'spear_A',
    bone: 'handslot.r',
    position: [0, 0, 0],
    rotation: [0, Math.PI, 0],
    scale: 0.8,
  },
  // The Daimyo's yari, slung across his back beside the bow: the head over the left shoulder.
  Spear_Slung: {
    file: 'spear_A',
    bone: 'chest',
    position: [0, 0.1, -0.3],
    rotation: [0, 0, 0.45],
    scale: 0.8,
  },
} as const satisfies Record<string, ExtraProp>;

export type ExtraPropName = keyof typeof EXTRA_PROPS;

/** The extra prop a name stands for, or null for a body's own gear. */
export function extraProp(name: string): ExtraProp | null {
  return (EXTRA_PROPS as Record<string, ExtraProp | undefined>)[name] ?? null;
}

/**
 * An animal the figure rides (public/models/quaternius/). The rider keeps its own clips for the
 * upper body and sits in a riding pose; the animal idles, walks or gallops as the unit moves.
 */
export interface Mount {
  readonly animal: 'Horse';
  /** Coat and mane colours (hex) over the model's bay brown and black; null keeps the model's own. */
  readonly coat: string | null;
  readonly mane: string | null;
  /** Saddle blanket colour (hex); null rides on the bare saddle. */
  readonly cloth: string | null;
  /** Trim on the blanket's edge and the saddle's cantle (hex); null is a darker cloth and leather. */
  readonly trim: string | null;
}

/**
 * The horse clips the battle view plays, as named in Horse.glb. The idle variants and the hit
 * reactions are optional (null: the model has none; the horse then keeps to its idle and shies only
 * with the whole unit's flinch).
 */
export const HORSE_CLIPS = {
  idle: 'Idle',
  /** Idle variants, played now and then while it stands: a weight shift, a lowered head. */
  idleShift: null,
  idleLow: null,
  walk: 'Walk',
  gallop: 'Run',
  death: 'Death',
  hitLeft: null,
  hitRight: null,
} as const satisfies Record<string, string | null>;

/**
 * Where in its walk and run (gallop) clips the front-left hoof touches down, as a fraction of the
 * cycle (measured), so a change of gait carries on in step.
 */
export const HORSE_STRIDE = { walk: 0.45, gallop: 0.52 } as const;

/** The rider's clip whose first frame gives the seated lower body (every KayKit body has it). */
export const SEAT_CLIP = 'Sit_Chair_Pose';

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
  readonly projectile: Projectile | null;
  /** How its blows land: weight, and the faction's impact style. */
  readonly feel: Feel;
  /** What it rides, if anything. */
  readonly mount: Mount | null;
  /** Its own build, head and garb (spec 0016); null wears the bare KayKit body. */
  readonly figure: Figure | null;
  /** An artist-made human from the CC0 Quaternius kit (spec 0021); null keeps the KayKit body. */
  readonly human: HumanLook | null;
  /** Sculpted by Marchwright's own engine (spec 0023): the unit's id, its cache key; null otherwise. */
  readonly sculpt: string | null;
  /** A siege machine on the forge's machine rig (spec 0047); null for everyone else. */
  readonly machine: MachineId | null;
}

export { MACHINE_CLIPS } from './machineClips';

/**
 * What a basic attack shoots, matching the weapon (2026-12-02): `bolt` a bow's arrow, `quarrel` a
 * crossbow's short heavy bolt, `harpoon` a thrown barbed harpoon, `ofuda` a paper talisman, `orb` magic,
 * `shuriken` a thrown star, `machine` a siege machine's own bolt or stone (spec 0047).
 */
export type Projectile = 'bolt' | 'quarrel' | 'harpoon' | 'ofuda' | 'orb' | 'shuriken' | 'machine';

/** A unit drawn as a machine (spec 0047): the one rule that exempts it from the human figure checks. */
export const isMachine = (look: { readonly machine?: MachineId | null | undefined }): boolean =>
  look.machine !== undefined && look.machine !== null;

/** A machine's look scale: its turning circle's diameter over a standard figure's base disc (0.64). */
const machineScale = (id: MachineId): number => machine(id).model.rig.footprint / 0.64;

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
    scale: l.machine ? machineScale(l.machine) : l.height,
    stars: def.stars,
    boss: def.pool === 'enemy' && def.stars >= 4,
    projectile: l.projectile,
    feel: l.feel,
    mount: l.mount ?? null,
    figure: l.figure ?? null,
    // People wear the CC0 Quaternius kit (spec 0021); robots and skeletons stay on KayKit.
    human: humanFromLooks({
      id: def.id,
      faction: def.faction,
      figure: l.figure ?? null,
      props: l.props,
      hue: l.hue,
      tone: l.tone,
      color: l.color,
    }),
    // Marchwright's own sculpted figures (spec 0023): the pilot units, people only.
    sculpt: SCULPT_PILOT.has(def.id) && l.figure && l.figure.head !== 'own' ? def.id : null,
    machine: l.machine ?? null,
  };
}

export function look3d(def: UnitDef): Look3D {
  registry ??= new Map();
  const key = `${def.id}:${def.stars}:${def.pool}`;
  const known = registry.get(key);
  if (known) return known;
  const own = characters.find((c) => c.id === def.id);
  // A unit outside the content (tests, tools) borrows a character of its faction.
  const kin = own ?? characters.find((c) => c.faction === def.faction) ?? characters[0];
  if (!kin) throw new Error('no characters');
  const look = fromLooks(def, kin.looks);
  if (own) registry.set(key, look);
  return look;
}
