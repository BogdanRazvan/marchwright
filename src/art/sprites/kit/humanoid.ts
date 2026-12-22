/**
 * Builds a humanoid sprite from the shared kit (spec 0027): the unit's own head, a torso and legs
 * for its build, the arm and weapon for its weapon class, an off hand and a back piece, all in the
 * unit's own ramps. One pose table drives every animation, so units of a kind move alike.
 */
import { anim, at, frame, part, scale2x, tones } from '../build';
import type {
  SpriteAnim,
  SpriteDef,
  SpriteKey,
  SpriteKitLook,
  SpritePart,
  SpritePlacement,
  SpriteRole,
} from '../types';
import { CAMEL_LIFT, CAMEL_PARTS } from './camel';
import { FACTION_KIT, factionOf, signatureKeys, signatureParts, type FactionKit } from './factions';
import { HORSE_PARTS } from './horse';
import { WOLF_PARTS } from './wolf';
import { RUN_HIP, RUN_LEGS } from './legs';
import { ARM_PARTS, KIT_PARTS } from './parts';
import {
  bowPart,
  crossbowPart,
  gunPart,
  handCannonPart,
  reachArm,
  weaponPart,
  type WeaponKind,
} from './weapons';

/** `sumo`, `sumo2`, `sumo3`: a bare round belly over a mawashi, fatter at each rank (the sumo line). */
export type Build = 'plate' | 'light' | 'robe' | 'sumo' | 'sumo2' | 'sumo3';
/**
 * `hand`: no weapon, the spell cast from the bare hand (priests). `shuriken`: a throwing star held
 * in the hand, gone once it is thrown. `none`: no free hand shown (a book).
 */
export type Weapon =
  | 'sword'
  | 'gsword'
  | 'bow'
  | 'xbow'
  | 'staff'
  | 'spear'
  /** A gravedigger's shovel (spec 0050). */
  | 'shovel'
  /** The dwarves' tools and blunderbuss (spec 0112). */
  | 'hammer'
  | 'warhammer'
  | 'pick'
  | 'gun'
  | 'handcannon'
  | 'wrench'
  | 'lance'
  | 'dagger'
  | 'axe2h'
  | 'axe'
  | 'bo'
  | 'wand'
  | 'hand'
  | 'shuriken'
  | 'none';
/** `dagger`, `sword` and `axe`: a second weapon in the near hand. */
export type Offhand =
  | 'shield_kite'
  | 'shield_round'
  | 'shield_badge'
  | 'shield_anvil'
  | 'book'
  | 'dagger'
  | 'sword'
  | 'axe'
  | null;
/** `pelt`: the Northmen's short fur over the shoulders, in the garb colour (spec 0033). */
/** `pack`: a tinkerer's tool pack, tools sticking out (spec 0112). */
/** `wings`: a valkyrie's white feathered wings, folded behind the shoulders (spec 0044). */
export type Back = 'cape' | 'pelt' | 'quiver' | 'wings' | 'pack' | null;
/** How the unit attacks and casts: a blow, a shot, or a spell. */
/** `throw`: a shuriken flung from the hand (ranged fighters without a bow). */
export type Style = 'melee' | 'shoot' | 'spell' | 'throw';

export interface KitUnit {
  readonly unit: string;
  /** The faction whose silhouette it wears; read from the unit's character file when omitted. */
  readonly faction?: string;
  readonly build: Build;
  /** The unit's head: rows in kit letters (skin k l m, hair h i j, headwear e f g n). */
  readonly head: string;
  /** Head's top left, relative to the build's default spot. */
  readonly headAt?: readonly [number, number];
  readonly weapon: Weapon;
  readonly offhand?: Offhand;
  readonly back?: Back;
  readonly style: Style;
  /** A bow's height in pixels (a longbow is about 38, a hunting bow 30). */
  readonly bowLength?: number;
  /** 2 for a big unit (a boss): every part doubled with Scale2x, placements doubled. */
  readonly scale?: 2;
  /** A dwarf (spec 0112): the body sits low over the legs, so he stands short and broad. */
  readonly stout?: true;
  /**
   * A djinn (spec 0114): smoke below the waist, the build only a frame for the chest and arms. Its look
   * reports the build as `spirit`, so a wrestler's frame carries no wrestler's mark.
   */
  readonly spirit?: true;
  /** A rider: the mount's coat and mane ramps; `hump` for a camel (spec 0114), `wolf` for an orc's war wolf (spec 0117). */
  readonly mount?: {
    readonly coat: string;
    readonly mane: string;
    readonly hump?: true;
    readonly wolf?: true;
  };
  /** Ramps per letter group. */
  readonly colours: {
    readonly armour: string;
    readonly legs: string;
    readonly feet: string;
    readonly garb: string;
    readonly trim: string;
    readonly skin: string;
    readonly hair: string;
    readonly headwear?: string;
    /** The fallen head in the death heap: the headwear's ramp for helmed units, else the hair's. */
    readonly heapHead: string;
    /** The tabard (T U V X): the side's team colour unless set (an all black shinobi). */
    readonly tabard?: string;
    /** Glowing eyes (K O): ember unless set. */
    readonly eyes?: string;
  };
}

/** A ramp's tones for a letter group, clamped to the ramp's length. */
function group(ramp: string, letters: string, length: number): Record<string, SpriteKey> {
  return Object.fromEntries(
    [...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, length - 1) }] as const),
  );
}

/** Tone counts of the ramps (kept here so the builder needs no ramp import cycle). */
import { SPRITE_RAMPS } from '../ramps';
const len = (r: string): number => SPRITE_RAMPS[r]?.length ?? 1;

export function kitKeys(c: KitUnit['colours']): Record<string, SpriteKey> {
  return {
    o: { ramp: 'outline', tone: 0 },
    W: { ramp: 'white', tone: 0 },
    z: { ramp: 'cloth', tone: 0 },
    ...group(c.armour, 'ABCD', len(c.armour)),
    ...group(c.legs, '1234', len(c.legs)),
    ...group(c.feet, '567', len(c.feet)),
    ...(c.tabard ? group(c.tabard, 'TUVX', len(c.tabard)) : tones('team', 'TUVX')),
    ...group(c.garb, 'PQRS', len(c.garb)),
    ...group(c.trim, 'GHI', len(c.trim)),
    ...tones('leather', 'LMN'),
    ...group(c.skin, 'klm', len(c.skin)),
    ...group(c.hair, 'hij', len(c.hair)),
    ...group(c.headwear ?? c.hair, 'efgn', len(c.headwear ?? c.hair)),
    ...tones('wood', 'wxy'),
    ...tones('steel', 'stuv'),
    ...tones('magic', 'aEF'),
    ...group(c.eyes ?? 'ember', 'KO', len(c.eyes ?? 'ember')),
    // gold accents on any unit (helmet crests): Y light, Z dark
    Y: { ramp: 'gold', tone: 0 },
    Z: { ramp: 'gold', tone: 2 },
    ...group(c.heapHead, '890', len(c.heapHead)),
  };
}

type Pose = 'rest' | 'up' | 'fwd' | 'strike';
type Legs = 'legs' | 'legs_crouch' | 'legs_stride' | 'legs_pass' | 'legs_kneel';

/** Weapon parts per pose, placed for the plate build (other builds shift by their shoulder). */
const WEAPONS: Record<
  Exclude<
    Weapon,
    | 'none'
    | 'hand'
    | 'shuriken'
    | 'lance'
    | 'dagger'
    | 'axe2h'
    | 'axe'
    | 'bo'
    | 'shovel'
    | 'hammer'
    | 'warhammer'
    | 'pick'
    | 'gun'
    | 'handcannon'
    | 'wrench'
  >,
  Record<Pose, readonly [string, number, number]>
> = {
  sword: {
    rest: ['sword_rest', 33, 34],
    up: ['sword_up', 30, 11],
    fwd: ['sword_fwd', 33, 30],
    strike: ['sword_strike', 33, 30],
  },
  gsword: {
    rest: ['gsword_rest', 33, 33],
    up: ['gsword_up', 28, 10],
    fwd: ['gsword_fwd', 33, 30],
    strike: ['gsword_strike', 33, 30],
  },
  bow: {
    rest: ['bow_rest', 33, 34],
    up: ['bow_aim', 26, 23],
    fwd: ['bow_aim', 26, 23],
    strike: ['bow_loose', 26, 23],
  },
  xbow: {
    rest: ['xbow_rest', 33, 34],
    up: ['xbow_aim', 31, 28],
    fwd: ['xbow_aim', 31, 28],
    strike: ['xbow_fire', 30, 28],
  },
  staff: {
    rest: ['staff_rest', 33, 26],
    up: ['staff_up', 30, 8],
    fwd: ['staff_fwd', 33, 30],
    strike: ['staff_fwd', 34, 31],
  },
  spear: {
    rest: ['spear_rest', 33, 21],
    up: ['spear_up', 28, 9],
    fwd: ['spear_thrust', 31, 30],
    strike: ['spear_thrust', 33, 30],
  },
  wand: {
    rest: ['wand_rest', 31, 34],
    up: ['wand_up', 31, 18],
    fwd: ['wand_point', 29, 34],
    strike: ['wand_point', 30, 34],
  },
};

/**
 * Weapons held in the hand at their real size (spec 0027): per pose, the empty arm (its part, where
 * it goes, where its hand grips) and the weapon's angle there. The weapon is drawn by
 * `kit/weapons.ts`, its grip in the hand.
 */
interface Hold {
  readonly arm: string;
  readonly at: readonly [number, number];
  readonly grip: readonly [number, number];
  readonly angle: number;
}
const ARM: Record<string, Pick<Hold, 'arm' | 'grip'>> = {
  rest: { arm: 'arm_rest', grip: [6, 10] },
  up: { arm: 'arm_up', grip: [4, 6] },
  fwd: { arm: 'arm_fwd', grip: [8, 1] },
  strike: { arm: 'arm_strike', grip: [9, 8] },
  bowRest: { arm: 'arm_rest', grip: [6, 10] },
  bowAim: { arm: 'arm_bow_aim', grip: [19, 8] },
  bowLoose: { arm: 'arm_bow_loose', grip: [19, 8] },
  xbowRest: { arm: 'arm_rest', grip: [6, 10] },
  xbowAim: { arm: 'arm_xbow_aim', grip: [9, 2] },
};
const hold = (arm: keyof typeof ARM, x: number, y: number, angle: number): Hold => ({
  ...(ARM[arm] as Pick<Hold, 'arm' | 'grip'>),
  at: [x, y],
  angle,
});
const HOLDS: Partial<Record<Weapon, Record<Pose, Hold>>> = {
  sword: {
    rest: hold('rest', 33, 34, 112),
    up: hold('up', 30, 11, -45),
    fwd: hold('fwd', 33, 30, 90),
    strike: hold('strike', 33, 30, 135),
  },
  gsword: {
    rest: hold('rest', 33, 34, 100),
    up: hold('up', 30, 11, -40),
    fwd: hold('fwd', 33, 30, 90),
    strike: hold('strike', 33, 30, 112),
  },
  spear: {
    rest: hold('rest', 33, 34, 0),
    up: hold('up', 30, 11, 95),
    fwd: hold('fwd', 33, 30, 90),
    strike: hold('fwd', 34, 30, 90),
  },
  // The lance rests upright, is levelled for the charge and driven home on the hit.
  lance: {
    rest: hold('rest', 33, 34, 0),
    up: hold('fwd', 31, 30, 80),
    fwd: hold('fwd', 31, 30, 90),
    strike: hold('fwd', 33, 30, 90),
  },
  dagger: {
    rest: hold('rest', 33, 34, 150),
    up: hold('up', 30, 11, -30),
    fwd: hold('fwd', 33, 30, 90),
    strike: hold('strike', 33, 30, 135),
  },
  axe: {
    rest: hold('rest', 33, 34, 112),
    up: hold('up', 30, 11, -45),
    fwd: hold('fwd', 33, 30, 90),
    strike: hold('strike', 33, 30, 135),
  },
  hammer: {
    rest: hold('rest', 33, 34, 60),
    up: hold('up', 30, 11, -45),
    fwd: hold('fwd', 33, 30, 90),
    strike: hold('strike', 33, 30, 90),
  },
  warhammer: {
    rest: hold('rest', 33, 34, 8),
    up: hold('up', 30, 11, -40),
    fwd: hold('fwd', 33, 30, 90),
    strike: hold('strike', 33, 30, 100),
  },
  pick: {
    rest: hold('rest', 33, 34, 40),
    up: hold('up', 30, 11, -45),
    fwd: hold('fwd', 33, 30, 90),
    strike: hold('strike', 33, 30, 90),
  },
  wrench: {
    rest: hold('rest', 33, 34, 40),
    up: hold('up', 30, 11, -45),
    fwd: hold('fwd', 33, 30, 90),
    strike: hold('strike', 33, 30, 90),
  },
  handcannon: {
    rest: hold('xbowRest', 33, 34, 75),
    up: hold('xbowAim', 31, 28, 80),
    fwd: hold('xbowAim', 31, 28, 80),
    strike: hold('xbowAim', 29, 27, 75),
  },
  gun: {
    rest: hold('xbowRest', 33, 34, 70),
    up: hold('xbowAim', 31, 28, 90),
    fwd: hold('xbowAim', 31, 28, 90),
    strike: hold('xbowAim', 30, 28, 90),
  },
  axe2h: {
    rest: hold('rest', 33, 34, 15),
    up: hold('up', 30, 11, -50),
    fwd: hold('fwd', 33, 30, 75),
    strike: hold('strike', 33, 30, 105),
  },
  bo: {
    rest: hold('rest', 33, 34, 18),
    up: hold('up', 30, 11, 60),
    fwd: hold('fwd', 33, 30, 90),
    strike: hold('fwd', 34, 31, 100),
  },
  // The bare hand: the arm in each pose, nothing in it.
  hand: {
    rest: hold('rest', 33, 34, 0),
    up: hold('up', 30, 11, 0),
    fwd: hold('fwd', 33, 30, 90),
    strike: hold('fwd', 34, 31, 90),
  },
  // A throwing star in the hand: the bare hand's poses.
  shuriken: {
    rest: hold('rest', 33, 34, 0),
    up: hold('up', 30, 11, 0),
    fwd: hold('fwd', 33, 30, 90),
    strike: hold('fwd', 34, 31, 90),
  },
  // The Gravedigger's shovel (spec 0050): upright at rest, swung like a staff, the blade leading.
  shovel: {
    rest: hold('rest', 33, 34, 0),
    up: hold('up', 30, 11, 45),
    fwd: hold('fwd', 33, 30, 90),
    strike: hold('fwd', 34, 31, 100),
  },
  staff: {
    rest: hold('rest', 33, 34, 0),
    up: hold('up', 30, 11, 45),
    fwd: hold('fwd', 33, 30, 90),
    strike: hold('fwd', 34, 31, 90),
  },
  bow: {
    rest: hold('bowRest', 33, 34, 68),
    up: hold('bowAim', 26, 23, 0),
    fwd: hold('bowAim', 26, 23, 0),
    strike: hold('bowLoose', 26, 23, 0),
  },
  xbow: {
    rest: hold('xbowRest', 33, 34, 100),
    up: hold('xbowAim', 31, 28, 90),
    fwd: hold('xbowAim', 31, 28, 90),
    strike: hold('xbowAim', 30, 28, 90),
  },
};
/** Weapons held in both hands: the near arm reaches across to the grip. */
const TWO_HANDED: ReadonlySet<Weapon> = new Set(['gsword', 'axe2h', 'bo']);
/** Pixels the far arm and a two-handed weapon come in toward the body, per pose (the swing stays out). */
const TWO_HANDED_PULL: Partial<Record<'rest' | 'up' | 'fwd' | 'strike', number>> = { rest: 3, up: 2, fwd: 2 };
/** How far below the far hand (pixels along the shaft) the near hand may grip. */
const GRIP_SPAN = { gsword: 3, axe2h: 7, bo: 8 } as const;

/** Arms whose aim is drawn over the body (both hands on the weapon). */
const OVER_BODY: ReadonlySet<string> = new Set(['arm_bow_aim', 'arm_bow_loose', 'arm_xbow_aim']);

interface Held {
  readonly parts: SpritePart[];
  /** Per pose: the weapon part and the arm, each with its spot (before the build's shoulder shift). */
  readonly poses: Record<
    Pose,
    {
      weapon: string;
      wx: number;
      wy: number;
      arm: string;
      ax: number;
      ay: number;
      /** Two-handed weapons: the near arm reaching to the grip, and where its fist closes. */
      reach?: { id: string; x: number; y: number; hx: number; hy: number };
    }
  >;
}

/** The unit's weapon drawn at its real size in every pose. */
function heldFor(k: KitUnit): Held | null {
  const holds = HOLDS[k.weapon];
  if (!holds) return null;
  const parts: SpritePart[] = [];
  const poses = {} as Held['poses'];
  for (const pose of ['rest', 'up', 'fwd', 'strike'] as const) {
    const h = holds[pose];
    const id = `w_${pose}`;
    if (k.weapon === 'hand') {
      // nothing in the hand: the arm alone
      poses[pose] = { weapon: h.arm, wx: h.at[0], wy: h.at[1], arm: h.arm, ax: h.at[0], ay: h.at[1] };
      continue;
    }
    if (k.weapon === 'shuriken') {
      // the star in the hand while it rests and winds up; the throw ('fwd', 'strike') has let it go
      const held = pose === 'rest' || pose === 'up';
      poses[pose] = {
        weapon: held ? 'shuriken_star' : h.arm,
        wx: held ? h.at[0] + h.grip[0] - 3 : h.at[0],
        wy: held ? h.at[1] + h.grip[1] - 3 : h.at[1],
        arm: h.arm,
        ax: h.at[0],
        ay: h.at[1],
      };
      continue;
    }
    const made =
      k.weapon === 'bow'
        ? bowPart(k.bowLength ?? 30, h.angle, id, h.arm === 'arm_bow_aim' ? [-18, -1] : null)
        : k.weapon === 'xbow'
          ? crossbowPart(h.angle, id, pose !== 'strike')
          : k.weapon === 'gun'
            ? gunPart(h.angle, id)
            : k.weapon === 'handcannon'
              ? handCannonPart(h.angle, id)
              : weaponPart(k.weapon as WeaponKind, h.angle, id);
    parts.push(made.part);
    // A two-handed weapon is held in closer to the body: the far arm and the weapon come in.
    const pull = TWO_HANDED.has(k.weapon) ? (TWO_HANDED_PULL[pose] ?? 0) : 0;
    const gx = h.at[0] - pull + h.grip[0];
    const gy = h.at[1] + h.grip[1];
    poses[pose] = {
      weapon: id,
      wx: gx - made.grip[0],
      wy: gy - made.grip[1],
      arm: h.arm,
      ax: h.at[0] - pull,
      ay: h.at[1],
    };
    if (TWO_HANDED.has(k.weapon)) {
      // The near arm holds the weapon low, the way two hands hold a staff or a great sword: the upper
      // arm hangs at the side like the free arm does, the forearm bends forward across the waist, and
      // the hand closes on the grip below the far hand (a hand's width down a sword's hilt, further
      // down a long shaft) at the spot nearest the elbow.
      const b = BUILD[k.build];
      const a = (h.angle * Math.PI) / 180;
      const dir = [Math.sin(a), -Math.cos(a)] as const;
      const sh: [number, number] = [b.arm[0] + 5.5, b.arm[1] + 1];
      const elbow: [number, number] = [b.arm[0] + 9, b.arm[1] + 10];
      const gxs = gx + b.shoulder[0];
      const gys = gy + b.shoulder[1];
      const tNear = (elbow[0] - gxs) * dir[0] + (elbow[1] - gys) * dir[1];
      const t = Math.min(-3, Math.max(-GRIP_SPAN[k.weapon as 'gsword'], tNear));
      const hand: [number, number] = [Math.round(gxs + dir[0] * t) - 1, Math.round(gys + dir[1] * t) - 1];
      // A raised grip (overhead, a high thrust) lifts the elbow with it: the arm bends on its own.
      const r = reachArm(`reach_${pose}`, sh, hand, hand[1] >= elbow[1] - 3 ? elbow : undefined);
      parts.push(r.part);
      poses[pose].reach = { id: r.part.id, x: r.at[0], y: r.at[1], hx: hand[0], hy: hand[1] };
    }
  }
  return { parts, poses };
}

/** Weapons whose aim or thrust is drawn over the body (both hands on it). */
const TWO_HANDS: ReadonlySet<string> = new Set(['bow_aim', 'bow_loose', 'xbow_aim', 'xbow_fire']);

const BUILD = {
  // `head`: the head's left edge and the row its chin sits on (the neck line).
  plate: { torso: 'torso_plate', at: [14, 28], head: [21, 29], shoulder: [0, 0], arm: [16, 31], off: [0, 0] },
  light: {
    torso: 'torso_light',
    at: [16, 28],
    head: [21, 29],
    shoulder: [-1, 0],
    arm: [17, 30],
    off: [2, 0],
  },
  // The neck sits under the head (x 25) whatever the girth; the near arm hangs at the belly's edge.
  sumo: { torso: 'torso_sumo', at: [15, 28], head: [21, 29], shoulder: [-1, 0], arm: [16, 30], off: [2, 0] },
  sumo2: { torso: 'torso_sumo2', at: [14, 28], head: [21, 29], shoulder: [0, 0], arm: [15, 30], off: [1, 0] },
  sumo3: { torso: 'torso_sumo3', at: [10, 28], head: [21, 29], shoulder: [1, 0], arm: [11, 30], off: [0, 0] },
  robe: {
    torso: 'torso_robe',
    at: [17, 28],
    head: [22, 30],
    shoulder: [-2, -1],
    arm: [17, 30],
    off: [3, -1],
  },
} as const;

const LEGS_AT: Record<Legs, readonly [number, number, number]> = {
  legs: [17, 44, 0],
  legs_crouch: [16, 46, 2],
  legs_stride: [16, 46, 1],
  legs_pass: [19, 46, 1],
  legs_kneel: [16, 47, 3],
};
/** Robes swap the legs for skirts. */
const SKIRT: Record<Legs, readonly [string, number, number, number]> = {
  legs: ['skirt', 16, 41, 0],
  legs_crouch: ['skirt', 16, 42, 1],
  legs_stride: ['skirt_stride', 15, 42, 0],
  legs_pass: ['skirt', 16, 40, -1],
  legs_kneel: ['skirt_kneel', 15, 46, 5],
};

/** How many pixels a dwarf's body sits lower over the legs (spec 0112). */
const STOUT: Record<Legs, number> = { legs: 5, legs_crouch: 4, legs_stride: 4, legs_pass: 4, legs_kneel: 0 };
/** Grip offsets inside the off-hand blade parts (filled when the unit is built). */
type OffWeapon = 'dagger' | 'sword' | 'axe';
const isOffWeapon = (o: Offhand | undefined): o is OffWeapon =>
  o === 'dagger' || o === 'sword' || o === 'axe';
const OFF_GRIP: Record<OffWeapon, [number, number]> = { dagger: [0, 0], sword: [0, 0], axe: [0, 0] };

const OFFHAND_AT: Record<Exclude<Offhand, null | OffWeapon>, readonly [number, number]> = {
  shield_kite: [13, 32],
  shield_round: [12, 31],
  shield_badge: [13, 34],
  shield_anvil: [12, 27],
  book: [15, 34],
};

interface P {
  legs?: Legs;
  flip?: boolean;
  dx?: number;
  dy?: number;
  hx?: number;
  hy?: number;
  pose?: Pose;
  /** Weapon drawn over the body. */
  front?: boolean;
  /** Off hand shift (a raised shield or book). */
  ox?: number;
  oy?: number;
  book?: 'book' | 'book_open';
  flow?: boolean;
  /** Riders: the gallop phase (0 to 7) this run frame shows. */
  gait?: number;
  /** On foot: the run cycle frame (0 to 7); the legs come from `kit/legs.ts`. */
  run?: number;
  fx?: SpritePlacement[];
}

/**
 * Riders (spec 0027): the horse at a fixed spot (each gait pose carries its own rise and fall), the
 * rider seated on the saddle, following the horse's back.
 */
const HORSE_AT = [12, 33] as const;
/** How far the horse's back rises (negative) or falls in each gallop phase. */
const GALLOP_LIFT = [0, 0, -1, -1, -1, -2, -1, 0] as const;
const RIDER = { dx: 15, dy: 7, leg: [37, 51], cloth: [31, 50] } as const;
/** Light torsos are two rows shorter, so they sit two rows lower. */
const SEAT: Record<Build, number> = { plate: 0, light: 2, robe: 0, sumo: 2, sumo2: 2, sumo3: 2 };
/** Horse pose per stride, and how far its back rises or falls (the rider follows). */
const HORSE_POSE: Record<Legs, readonly [string, number]> = {
  legs: ['horse_stand', 0],
  legs_crouch: ['horse_stand', 0],
  legs_stride: ['horse_reach', 1],
  legs_pass: ['horse_gather', -1],
  legs_kneel: ['horse_kneel', 10],
};

function poser(
  k: KitUnit,
  headRows: number,
  held: Held | null,
  sig: FactionKit | undefined,
): (p?: P) => SpritePlacement[] {
  const b = BUILD[k.build];
  const stand = standPoser(k, headRows, b, held, sig);
  if (!k.mount) return stand;
  return (p: P = {}) => {
    const legs = p.legs ?? 'legs';
    const gait = p.gait;
    const [horse, gaitBob] =
      gait !== undefined
        ? ([`horse_g${gait + 1}`, GALLOP_LIFT[gait] ?? 0] as const)
        : legs === 'legs_stride' && p.flip
          ? (['horse_tuck', 0] as const)
          : HORSE_POSE[legs];
    // In the gallop the rider rides the horse's rise and fall, nothing more.
    if (gait !== undefined) p = { ...p, dy: 0 };
    const { run: _run, ...seat } = p;
    const rider = stand({ ...seat, legs: 'legs', flip: false });
    const legIndex = rider.findIndex((q) => q.part === 'legs');
    // A camel (spec 0114) carries the saddle on its hump, higher than a horse's back.
    const camel = k.mount?.hump === true;
    const bob = gaitBob - (camel ? CAMEL_LIFT : 0);
    const seatY = RIDER.dy + SEAT[k.build] + bob;
    const seated = rider
      .filter((q, i) => i !== legIndex && q.part !== 'cape_inner' && q.part !== 'pelt_inner')
      // In the saddle the cape keeps its short cut, over the horse's back (the long one is for standing).
      .map((q) => ({
        ...q,
        part: q.part === 'cape_long' ? 'cape' : q.part === 'pelt_long' ? 'pelt' : q.part,
        x: q.x + RIDER.dx,
        y: q.y + seatY,
      }));
    const torsoIndex = seated.findIndex((q) => q.part === b.torso);
    const leg = at('rider_leg', RIDER.leg[0] + (p.dx ?? 0), RIDER.leg[1] + bob + (p.dy ?? 0));
    seated.splice(torsoIndex + 1, 0, leg);
    // A cape is behind the rider but over the horse's back.
    return [
      at(
        camel ? horse.replace('horse_', 'camel_') : k.mount?.wolf ? horse.replace('horse_', 'wolf_') : horse,
        HORSE_AT[0],
        HORSE_AT[1],
      ),
      at('horse_cloth', RIDER.cloth[0], RIDER.cloth[1] + bob),
      ...seated,
    ];
  };
}

function standPoser(
  k: KitUnit,
  headRows: number,
  b: (typeof BUILD)[Build],
  held: Held | null,
  sig: FactionKit | undefined,
): (p?: P) => SpritePlacement[] {
  return (p: P = {}) => {
    const legs = p.legs ?? 'legs';
    let legPart: SpritePlacement;
    let sink: number;
    // A signature that replaces the legs (the Chess Court's column): it slides with the body
    // instead of walking.
    const column = !k.mount && sig?.legs !== undefined;
    if (column) {
      const [x, , s] = LEGS_AT[legs];
      // The column stands on the ground line in every pose; the piece above it leans and strikes.
      legPart = at(sig.legs, x + (p.dx ?? 0), 43 + Math.min(0, p.dy ?? 0));
      sink = s;
    } else if (k.build === 'robe') {
      const [id, x, y, s] = SKIRT[legs];
      // a body that rises (a hop, a stride in the air, a spell lifting it) takes its legs along,
      // so the waist never parts
      legPart = at(id, x, y + Math.min(0, p.dy ?? 0), p.flip ?? false);
      sink = s;
    } else {
      const [x, y, s] = LEGS_AT[legs];
      legPart = at(legs, x, y + Math.min(0, p.dy ?? 0), p.flip ?? false);
      sink = s;
    }
    // The run cycle (armoured and light builds): the planted foot on the ground line, the hips
    // carrying the torso, the whole figure riding the cycle's bob.
    if (p.run !== undefined && k.build !== 'robe' && !column) {
      const f = RUN_LEGS[p.run] as (typeof RUN_LEGS)[number];
      const top = 56 - f.bottom + f.bob;
      legPart = at(f.part.id, 25 - RUN_HIP[0] + (p.dx ?? 0), top);
      sink = top + RUN_HIP[1] - 44 - (p.dy ?? 0);
    }
    const dx = p.dx ?? 0;
    const dy = (p.dy ?? 0) + sink + (k.stout ? STOUT[legs] : 0);
    const out: SpritePlacement[] = [];
    // A signature base stays on the ground while the figure above it leans and strikes.
    if (sig?.base !== undefined && !k.mount) out.push(at(sig.base, 6, 52));
    const flow = p.flow === true;
    // To the ankles while it fits the frame; a figure sunk low (a fall, a deep kneel) keeps the short cut.
    const long = (top: number): boolean => top + LONG_BACK_ROWS <= STAND_FLOOR;
    // A long cape also shows between the legs: its far side hangs behind them, down to the same hem.
    const inner = (id: string, top: number): void => {
      if (k.build === 'robe' || p.run !== undefined) return;
      out.push(at(id, legPart.x + INNER_DX, top + LONG_BACK_ROWS - INNER_ROWS));
    };
    if (k.back === 'cape') {
      const top = b.at[1] + 2 + dy;
      if (!flow && long(top)) inner('cape_inner', top);
      out.push(
        flow
          ? at('cape_flow', b.at[0] - 9 + dx, top)
          : at(long(top) ? 'cape_long' : 'cape', b.at[0] - 4 + dx, top),
      );
    }
    if (k.back === 'pelt') {
      const top = b.at[1] + 1 + dy;
      if (!flow && long(top)) inner('pelt_inner', top);
      out.push(
        flow
          ? at('pelt_flow', b.at[0] - 7 + dx, b.at[1] + 2 + dy)
          : at(long(top) ? 'pelt_long' : 'pelt', b.at[0] - 4 + dx, top),
      );
    }
    // Wings rise above the shoulders, behind everything (spec 0044); the garb colour is the feathers.
    if (k.back === 'wings') out.push(at('wings', b.at[0] - 7 + dx, b.at[1] - 6 + dy));
    if (k.back === 'pack') out.push(at('pack', b.at[0] - 5 + dx, b.at[1] - 3 + dy));
    if (k.back === 'quiver') out.push(at('quiver', b.at[0] - 3 + dx, b.at[1] + 1 + dy));
    // A faction's own back piece (wings, a halo, a book pack) sits behind the body too.
    if (sig?.back !== undefined) {
      const [sx, sy] = sig.backAt ?? [0, 0];
      out.push(at(sig.back, b.at[0] + sx + dx, b.at[1] + sy + dy));
    }
    // The weapon, then the arm over its grip (the hand closes on it).
    let weaponAt: SpritePlacement[] = [];
    let twoHands = false;
    if (held) {
      const w = held.poses[p.pose ?? 'rest'];
      const sx = b.shoulder[0] + dx;
      const sy = b.shoulder[1] + dy;
      weaponAt = [at(w.weapon, w.wx + sx, w.wy + sy), at(w.arm, w.ax + sx, w.ay + sy)];
      twoHands = OVER_BODY.has(w.arm);
    } else if (k.weapon in WEAPONS) {
      const [id, x, y] = WEAPONS[k.weapon as keyof typeof WEAPONS][p.pose ?? 'rest'];
      weaponAt = [at(id, x + b.shoulder[0] + dx, y + b.shoulder[1] + dy)];
      twoHands = TWO_HANDS.has(id);
    }
    const front = p.front === true || twoHands;
    if (!front) out.push(...weaponAt);
    // A two-handed grip: the near arm, over the body, bent to the grip.
    const reach = held?.poses[p.pose ?? 'rest'].reach;
    const reachFront = reach && !(k.offhand ?? null);
    out.push(legPart);
    out.push(at(b.torso, b.at[0] + dx, b.at[1] + dy));
    // A faction's chest and shoulder piece (a cross, an obi, a fur mantle) goes over the torso.
    if (sig?.body !== undefined) {
      const [sx, sy] = sig.bodyAt ?? [0, 0];
      out.push(at(sig.body, b.at[0] + sx + dx, b.at[1] + sy + dy));
    }
    const [hx0, hy0] = k.headAt ?? [0, 0];
    const headAt = at(
      'head',
      b.head[0] + hx0 + dx + (p.hx ?? 0),
      b.head[1] - headRows + 1 + hy0 + dy + (p.hy ?? 0),
    );
    if (sig?.headBack !== undefined) {
      const [sx, sy] = sig.headBackAt ?? [0, 0];
      out.push(at(sig.headBack, headAt.x + sx, headAt.y + sy));
    }
    out.push(headAt);
    // A faction's head piece (a nightcap) goes over the head; the head still shows below it.
    if (sig?.head !== undefined) {
      const [sx, sy] = sig.headAt ?? [0, 0];
      out.push(at(sig.head, headAt.x + sx, headAt.y + sy));
    }
    const off = k.offhand ?? null;
    if (off === 'book' || (off === null && k.build === 'robe' && k.weapon === 'wand')) {
      const [ox, oy] = OFFHAND_AT.book;
      out.push(at(p.book ?? 'book', ox + b.off[0] + dx + (p.ox ?? 0), oy + b.off[1] + dy + (p.oy ?? 0)));
    } else if (isOffWeapon(off)) {
      // a second blade: the weapon, then the near arm over its grip
      const ax = b.arm[0] + dx + (p.ox ?? 0);
      const ay = b.arm[1] + dy;
      out.push(at('off_w', ax + 2 - OFF_GRIP[off][0], ay + 12 - OFF_GRIP[off][1]), at('arm_near', ax, ay));
    } else if (off) {
      const [ox, oy] = OFFHAND_AT[off];
      out.push(at(off, ox + b.off[0] + dx + (p.ox ?? 0), oy + b.off[1] + dy + (p.oy ?? 0)));
    } else if (reachFront) {
      out.push(at(reach.id, reach.x + dx, reach.y + dy));
    } else if (!twoHands) {
      const raised = (p.oy ?? 0) < -2;
      out.push(
        at(
          raised ? 'arm_near_up' : 'arm_near',
          b.arm[0] + dx + (p.ox ?? 0),
          b.arm[1] + dy + (raised ? -6 : 0),
        ),
      );
    }
    if (front) out.push(...weaponAt);
    out.push(...(p.fx ?? []));
    return out;
  };
}

function shift(ps: SpritePlacement[], dx: number, dy: number): SpritePlacement[] {
  return ps.map((q) => ({ ...q, x: q.x + dx, y: q.y + dy }));
}

function animsFor(
  k: KitUnit,
  headRows: number,
  held: Held | null,
  sig: FactionKit | undefined,
): Record<SpriteRole, SpriteAnim> {
  const pose = poser(k, headRows, held, sig);
  const rest = pose();
  const breathe = pose({ dy: 1 });
  const crouch = pose({ legs: 'legs_crouch' });
  const shielded = k.offhand?.startsWith('shield') === true;
  const lightish = k.build === 'light' || k.build.startsWith('sumo');
  const heapId = k.build === 'robe' ? 'heap_robe' : lightish ? 'heap_light' : 'heap_plate';
  const heap = k.mount
    ? [
        at(k.mount.hump ? 'camel_heap' : k.mount.wolf ? 'wolf_heap' : 'horse_heap', HORSE_AT[0], HORSE_AT[1]),
        at(heapId, 2, lightish ? 80 : 77),
      ]
    : [at(heapId, k.build === 'robe' ? 12 : 10, lightish ? 51 : k.build === 'robe' ? 50 : 48)];
  // The tip of the weapon at contact, for the spark or shot.
  const tip: Record<Style, SpritePlacement[]> = {
    melee: [at('slash', 44, 30)],
    shoot:
      k.weapon === 'gun'
        ? [at('spark', 54, 35), at('spark', 57, 33)]
        : k.weapon === 'handcannon'
          ? [at('spark', 53, 26), at('spark', 56, 24)]
          : [at(k.weapon === 'xbow' ? 'xbolt_fly' : 'arrow_fly', 52, 30)],
    spell: k.weapon === 'hand' ? [at('bolt', 40, 28)] : [at('bolt', 44, 30)],
    // A spear thrown (the Harpooner, spec 0039) flies like a long shaft.
    throw:
      k.weapon === 'shuriken'
        ? [at('shuriken_star', 49, 27)]
        : k.weapon === 'wrench'
          ? [at('cog', 50, 34)]
          : k.weapon === 'spear'
            ? [at('arrow_fly', 52, 30)]
            : [at('shuriken', 50, 28)],
  };

  const attack =
    k.style === 'melee'
      ? anim(
          [
            frame(rest),
            frame(pose({ legs: 'legs_crouch', pose: 'fwd', dx: -1, ox: 1 })),
            frame(pose({ pose: 'up', dx: -2, hx: -1, ox: 2 }), 2),
            frame(pose({ pose: 'fwd', dx: 1, front: true })),
            frame(pose({ legs: 'legs_crouch', pose: 'strike', dx: 3, hx: 1, front: true, fx: tip.melee }), 2),
            frame(pose({ legs: 'legs_crouch', pose: 'strike', dx: 2, hx: 1, front: true }), 2),
            frame(pose({ legs: 'legs_crouch', dx: 1 })),
            frame(rest, 2),
          ],
          false,
          4,
        )
      : k.style === 'shoot'
        ? anim(
            [
              frame(rest),
              frame(pose({ legs: 'legs_crouch', pose: 'up' })),
              frame(pose({ legs: 'legs_crouch', pose: 'fwd', hx: -1 }), 2),
              frame(pose({ legs: 'legs_crouch', pose: 'fwd', dx: -1, hx: -1 }), 2),
              frame(pose({ legs: 'legs_crouch', pose: 'strike', dx: -1, fx: tip.shoot }), 2),
              frame(pose({ legs: 'legs_crouch', pose: 'strike', dx: -1 })),
              frame(pose({ dx: -1 })),
              frame(rest, 2),
            ],
            false,
            4,
          )
        : anim(
            [
              frame(rest),
              frame(pose({ dx: -1, hx: -1, pose: 'up' })),
              frame(pose({ dx: -1, pose: 'up', fx: k.style === 'throw' ? [] : [at('bolt', 33, 9)] }), 2),
              frame(pose({ dx: 1, pose: 'fwd' })),
              frame(pose({ dx: 2, hx: 1, pose: 'fwd', fx: k.style === 'throw' ? tip.throw : tip.spell }), 2),
              frame(pose({ dx: 2, hx: 1, pose: 'fwd' })),
              frame(pose({ dx: 1 })),
              frame(rest, 2),
            ],
            false,
            4,
          );

  // The spark at the raised wand or staff; a book-only caster's spell rises from the book.
  const raised = (x: number, y: number): SpritePlacement[] =>
    k.weapon === 'none'
      ? [at('bolt', 20, 29)]
      : k.weapon === 'hand'
        ? [at('bolt', 29, 13)]
        : [at('bolt', x, y)];
  const cast =
    k.style === 'spell' || k.offhand === 'book'
      ? anim(
          [
            frame(rest),
            frame(pose({ book: 'book_open', oy: -1 })),
            frame(pose({ book: 'book_open', oy: -2, pose: 'up', dy: -1 })),
            frame(pose({ book: 'book_open', oy: -2, pose: 'up', dy: -1, fx: raised(33, 9) })),
            frame(
              pose({
                book: 'book_open',
                oy: -3,
                pose: 'up',
                dy: -2,
                fx: [at('glow', 14, 20), ...raised(33, 8)],
              }),
              2,
            ),
            frame(pose({ book: 'book_open', oy: -3, pose: 'up', dy: -2, fx: [at('glow', 14, 19)] }), 2),
            frame(pose({ book: 'book_open', oy: -1, dy: -1, fx: [at('bolt', 18, 30)] })),
            frame(rest, 2),
          ],
          false,
          4,
        )
      : shielded
        ? anim(
            [
              frame(rest),
              frame(pose({ legs: 'legs_crouch', ox: 2 })),
              frame(pose({ ox: 4, oy: -4, hx: -1 })),
              frame(pose({ ox: 4, oy: -5, hx: -1, fx: [at('spark', 23, 28)] })),
              frame(pose({ ox: 4, oy: -5, hx: -1, fx: [at('ward', 15, 22)] }), 2),
              frame(pose({ ox: 4, oy: -5, hx: -1, fx: [at('ward', 15, 22)] }), 2),
              frame(pose({ ox: 3, oy: -3, fx: [at('spark', 19, 24), at('spark', 30, 34)] })),
              frame(rest, 2),
            ],
            false,
            4,
          )
        : anim(
            [
              frame(crouch),
              frame(pose({ legs: 'legs_crouch', pose: 'up', dx: -2, hx: -1, fx: [at('spark', 30, 8)] })),
              frame(
                pose({ legs: 'legs_crouch', pose: 'up', dx: -3, dy: -2, hx: -1, fx: [at('glow', 14, 18)] }),
                2,
              ),
              frame(
                pose({
                  legs: 'legs_stride',
                  pose: k.style === 'shoot' ? 'fwd' : 'fwd',
                  dx: 2,
                  front: true,
                  flow: true,
                }),
              ),
              frame(
                pose({
                  legs: 'legs_stride',
                  pose: 'strike',
                  dx: 3,
                  hx: 1,
                  front: true,
                  flow: true,
                  fx: [...tip[k.style], at('spark', 46, 24), at('spark', 50, 34)],
                }),
                2,
              ),
              frame(
                pose({ legs: 'legs_stride', pose: 'strike', dx: 3, front: true, fx: [at('spark', 48, 28)] }),
              ),
              frame(pose({ legs: 'legs_crouch', dx: 1 })),
              frame(rest, 2),
            ],
            false,
            4,
          );

  const guard = shielded
    ? [
        frame(crouch),
        frame(pose({ legs: 'legs_crouch', ox: 3, oy: -3 })),
        frame(pose({ legs: 'legs_crouch', ox: 4, oy: -6, hx: -1 }), 2),
        frame(pose({ legs: 'legs_crouch', dx: -1, ox: 4, oy: -6, hx: -1 }), 2),
        frame(pose({ legs: 'legs_crouch', ox: 4, oy: -6, hx: -1 }), 2),
        frame(pose({ legs: 'legs_crouch', ox: 2, oy: -3 })),
      ]
    : [
        frame(crouch),
        frame(pose({ legs: 'legs_crouch', pose: 'up', dx: -1 })),
        frame(pose({ legs: 'legs_crouch', pose: 'up', dx: -2, hx: -1 }), 2),
        frame(pose({ legs: 'legs_crouch', pose: 'up', dx: -3, hx: -1 }), 2),
        frame(pose({ legs: 'legs_crouch', pose: 'up', dx: -2, hx: -1 }), 2),
        frame(crouch),
      ];

  const cheer: P = k.weapon === 'none' ? { book: 'book_open', oy: -4 } : {};
  // Stunned: knees bent, slumped, the head lolling as the body sways side to side (a loop).
  const dazed = (dx: number, hx: number, hy: number): SpritePlacement[] =>
    pose({ legs: 'legs_crouch', dx, dy: 1, hx, hy });
  const stunned = anim(
    [
      frame(dazed(0, 1, 1), 3),
      frame(dazed(-1, 0, 2), 3),
      frame(dazed(-1, -1, 1), 3),
      frame(dazed(0, 0, 2), 3),
      frame(dazed(1, 1, 1), 3),
      frame(dazed(1, 0, 2), 3),
    ],
    true,
  );
  // A unit with no weapon (a book only) attacks with the book too.
  const out: Record<SpriteRole, SpriteAnim> = {
    stunned,
    idle: anim(
      [
        frame(rest, 3),
        frame(rest, 2),
        frame(breathe, 2),
        frame(breathe, 3),
        frame(breathe, 2),
        frame(rest, 2),
      ],
      true,
    ),
    run: anim(
      [
        frame(pose({ legs: 'legs_stride', dx: 1, flow: true, gait: 0, run: 0 })),
        frame(pose({ legs: 'legs_stride', dx: 1, dy: -1, flow: true, gait: 1, run: 1 })),
        frame(pose({ legs: 'legs_pass', dx: 1, dy: -2, flow: true, gait: 2, run: 2 })),
        frame(pose({ legs: 'legs_pass', dx: 1, dy: -1, flow: true, gait: 3, run: 3 })),
        frame(pose({ legs: 'legs_stride', flip: true, dx: 1, flow: true, gait: 4, run: 4 })),
        frame(pose({ legs: 'legs_stride', flip: true, dx: 1, dy: -1, flow: true, gait: 5, run: 5 })),
        frame(pose({ legs: 'legs_pass', flip: true, dx: 1, dy: -2, flow: true, gait: 6, run: 6 })),
        frame(pose({ legs: 'legs_pass', flip: true, dx: 1, dy: -1, flow: true, gait: 7, run: 7 })),
      ],
      true,
    ),
    attack: k.weapon === 'none' ? cast : attack,
    cast,
    hit: anim(
      [
        frame(pose({ dx: -2, hx: -2, hy: 1 }), 1, true),
        frame(pose({ dx: -2, hx: -2, hy: 1 })),
        frame(pose({ legs: 'legs_crouch', dx: -2, hx: -1 }), 2),
        frame(pose({ legs: 'legs_crouch', dx: -1 })),
        frame(pose({ dx: -1 })),
        frame(rest),
      ],
      false,
    ),
    guard: anim(guard, false),
    death: anim(
      [
        frame(pose({ dx: -2, hx: -2, hy: 1 })),
        frame(pose({ legs: 'legs_crouch', dx: -3, hx: -2, hy: 1 })),
        frame(pose({ legs: 'legs_kneel', dx: -2, hx: 1, hy: 2 }), 2),
        frame(pose({ legs: 'legs_kneel', dx: -1, dy: 1, hx: 2, hy: 3 }), 2),
        frame(shift(heap, 0, -2)),
        frame(heap, 6),
      ],
      false,
    ),
    dodge: anim(
      [
        frame(crouch),
        frame(pose({ legs: 'legs_crouch', dx: -2, hx: -1 })),
        frame(pose({ legs: 'legs_pass', dx: -3, dy: -2, hx: -1, flow: true })),
        frame(pose({ legs: 'legs_crouch', dx: -2 })),
        frame(pose({ legs: 'legs_crouch', dx: -1 })),
        frame(rest),
      ],
      false,
    ),
    // Victory raises the weapon; a book-only unit lifts its open book.
    victory: anim(
      [
        frame(rest),
        frame(crouch),
        frame(pose({ pose: 'up', dy: -1, ...cheer }), 2),
        frame(pose({ pose: 'up', dy: -2, hy: -1, ...cheer }), 2),
        frame(pose({ pose: 'up', dy: -1, ...cheer }), 2),
        frame(pose({ pose: 'up', dy: -2, hy: -1, ...cheer }), 3),
      ],
      false,
    ),
  };
  // A fallen figure keeps no signature base or column: the heap on the floor is the whole piece.
  const sign = new Set(
    [sig?.body, sig?.head, sig?.headBack, sig?.back, sig?.legs, sig?.base].filter(
      (id): id is string => id !== undefined,
    ),
  );
  if (sign.size > 0) {
    out.death = {
      ...out.death,
      frames: out.death.frames.map((f) => ({
        ...f,
        parts: f.parts.filter((q) => !sign.has(q.part)),
      })),
    };
  }
  return out;
}

/** The unit's sprite from the kit. */
/** Rows in `cape_long` and `pelt_long` (both fall to the ankles). */
const LONG_BACK_ROWS = 24;
/** Rows in `cape_inner` and `pelt_inner`, and their offset from the legs (to sit behind the gap). */
const INNER_ROWS = 14;
const INNER_DX = 5;
/** The lowest row a standing figure's pieces may reach: the frame's bottom row and the outline stay clear. */
const STAND_FLOOR = 58;

/** Rows of headroom above the figure, so a raised spear, staff or greatsword stays on the canvas. */
const HEADROOM = { stand: 14, mount: 12 } as const;

function lift(anims: Record<SpriteRole, SpriteAnim>, dy: number): Record<SpriteRole, SpriteAnim> {
  return Object.fromEntries(
    Object.entries(anims).map(([r, a]) => [
      r,
      { ...a, frames: a.frames.map((f) => ({ ...f, parts: f.parts.map((q) => ({ ...q, y: q.y + dy })) })) },
    ]),
  ) as unknown as Record<SpriteRole, SpriteAnim>;
}

/** The pieces and ramps of a kit unit, for the faction looks (spec 0035) and silhouettes (spec 0130). */
function kitLook(k: KitUnit, faction: string | null, sig: FactionKit | undefined): SpriteKitLook {
  const c = k.colours;
  return {
    build: k.spirit ? 'spirit' : k.build,
    weapon: k.weapon,
    offhand: k.offhand ?? null,
    back: k.back ?? null,
    mounted: k.mount !== undefined,
    camel: k.mount?.hump === true,
    wolf: k.mount?.wolf === true,
    faction,
    silhouette: sig?.signature ?? null,
    ramps: { armour: c.armour, legs: c.legs, garb: c.garb, trim: c.trim, headwear: c.headwear ?? null },
  };
}

export function humanoid(k: KitUnit): SpriteDef {
  const head: SpritePart = part('head', k.head);
  const held = heldFor(k);
  const faction = k.faction ?? factionOf(k.unit);
  const sig = faction ? FACTION_KIT[faction] : undefined;
  const off = isOffWeapon(k.offhand) ? k.offhand : null;
  // the off-hand blade points down and forward, the sword flatter so its tip clears the ground
  const offPart = off ? weaponPart(off, off === 'sword' ? 118 : 150, 'off_w') : null;
  if (off && offPart) OFF_GRIP[off] = [offPart.grip[0], offPart.grip[1]];
  if (k.scale === 2) return giant(k, head, held, faction, sig);
  const m = k.mount;
  const room = m ? HEADROOM.mount : HEADROOM.stand;
  const extra = [
    ...(held ? [...ARM_PARTS, ...held.parts] : []),
    ...RUN_LEGS.map((f) => f.part),
    ...(offPart ? [offPart.part] : []),
  ];
  return {
    unit: k.unit,
    kit: kitLook(k, faction, sig),
    keys: {
      ...kitKeys(k.colours),
      ...signatureKeys(faction, SPRITE_RAMPS),
      ...(m
        ? {
            ...group(m.coat, 'cdpq', len(m.coat)),
            r: { ramp: m.mane, tone: 1 },
            J: { ramp: m.mane, tone: len(m.mane) - 1 },
          }
        : {}),
    },
    parts: [
      ...KIT_PARTS,
      ...extra,
      ...signatureParts(faction),
      ...(m ? [...HORSE_PARTS, ...(m.hump ? CAMEL_PARTS : []), ...(m.wolf ? WOLF_PARTS : [])] : []),
      head,
    ],
    size: m ? { w: 120, h: 90 + room } : { w: 88, h: 60 + room },
    anchor: m ? { x: 48, y: 86 + room } : { x: 26, y: 58 + room },
    anims: lift(animsFor(k, head.rows.length, held, sig), room),
  };
}

/** A big unit: the kit at twice the size, every placement doubled. */
function giant(
  k: KitUnit,
  head: SpritePart,
  held: Held | null,
  faction: string | null,
  sig: FactionKit | undefined,
): SpriteDef {
  const anims = lift(animsFor(k, head.rows.length, held, sig), HEADROOM.stand);
  const double = (a: SpriteAnim): SpriteAnim => ({
    ...a,
    frames: a.frames.map((f) => ({ ...f, parts: f.parts.map((q) => ({ ...q, x: q.x * 2, y: q.y * 2 })) })),
  });
  return {
    unit: k.unit,
    kit: kitLook(k, faction, sig),
    keys: { ...kitKeys(k.colours), ...signatureKeys(faction, SPRITE_RAMPS) },
    parts: [
      ...KIT_PARTS,
      ...(held ? [...ARM_PARTS, ...held.parts] : []),
      ...RUN_LEGS.map((f) => f.part),
      ...signatureParts(faction),
      head,
    ].map(scale2x),
    size: { w: 176, h: 148 },
    anchor: { x: 52, y: 143 },
    anims: Object.fromEntries(Object.entries(anims).map(([r, a]) => [r, double(a)])) as unknown as Record<
      SpriteRole,
      SpriteAnim
    >,
  };
}
