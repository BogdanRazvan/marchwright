/**
 * Artist-made human characters (spec 0021): the free CC0 Quaternius kit (Universal Base Characters,
 * Modular Outfits: Fantasy, Universal Animation Library, standard tiers). Each unit dresses one of
 * two bodies in a Ranger or Peasant outfit, shows or hides its pieces, and takes hair, beard, skin,
 * cloth colour, a KayKit helmet or hat, and its weapons and shields, all read from the figure and
 * gear it already has (spec 0016). Robots and skeletal units stay on the KayKit bodies. Pure data.
 */
import { BUILD_RANGES, type Build, type Figure, type Head } from './figure';

export type HumanSex = 'Male' | 'Female';
export type HumanOutfit = 'Ranger' | 'Peasant';
export const HUMAN_HAIRS = ['Buzzed', 'BuzzedFemale', 'Long', 'Buns', 'SimpleParted'] as const;
export type HumanHair = (typeof HUMAN_HAIRS)[number];

export interface HumanLook {
  readonly sex: HumanSex;
  readonly outfit: HumanOutfit;
  /** Outfit pieces shown (hood, pauldrons, bracers, belts); the rest are hidden. */
  readonly hood: boolean;
  readonly pauldrons: boolean;
  readonly bracers: boolean;
  readonly belts: boolean;
  readonly hair: HumanHair | null;
  readonly beard: boolean;
  /** Tints (hex), multiplied over the kit's textures. */
  readonly skin: string;
  readonly hairColor: string;
  readonly cloth: string;
  /** Second cloth colour (the outfit's trousers, hood or vest), so outfits read in two colours. */
  readonly cloth2: string;
  /** Body shape from the figure's build: bone scales and overall width and height. */
  readonly shape: HumanShape;
  /** KayKit gear hung on the figure: weapons, shields, capes and a helmet or hat. */
  readonly gear: readonly string[];
}

/** Body shape multipliers (1 is the kit's own body). */
export interface HumanShape {
  /** Head size. */
  readonly head: number;
  /** Chest and shoulders (the upper spine, arms included). */
  readonly chest: number;
  /** Overall width and depth of the whole figure. */
  readonly width: number;
  /** Overall height. */
  readonly height: number;
  /** Arm length and thickness. */
  readonly arms: number;
  /** Forward lean of the upper spine, radians. */
  readonly hunch: number;
}

/**
 * How far each build number moves the kit body, as [at the low end, at the high end] of the build's
 * range. Kept mild: the kit's adult proportions hold, the silhouettes still differ at a glance.
 */
export const SHAPE_SPAN = {
  head: [0.88, 1.18],
  chest: [0.84, 1.32],
  width: [0.84, 1.26],
  height: [0.88, 1.12],
  arms: [0.88, 1.16],
  hunch: [0, 0.35],
} as const;

const along = (b: Build, k: keyof Build, span: readonly [number, number]): number => {
  const [lo, hi] = BUILD_RANGES[k];
  const t = Math.max(0, Math.min(1, (b[k] - lo) / (hi - lo)));
  return span[0] + (span[1] - span[0]) * t;
};

/** The kit body's shape for a figure's build. */
export function shapeOf(b: Build): HumanShape {
  const r = (x: number): number => Math.round(x * 1000) / 1000;
  return {
    head: r(along(b, 'head', SHAPE_SPAN.head)),
    chest: r(along(b, 'bulk', SHAPE_SPAN.chest)),
    width: r((along(b, 'bulk', SHAPE_SPAN.width) + along(b, 'hips', SHAPE_SPAN.width)) / 2),
    height: r((along(b, 'legs', SHAPE_SPAN.height) * 2 + along(b, 'torso', SHAPE_SPAN.height)) / 3),
    arms: r(along(b, 'arms', SHAPE_SPAN.arms)),
    hunch: r(along(b, 'hunch', SHAPE_SPAN.hunch)),
  };
}

function rgbOf(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Hue (degrees), saturation and lightness of a hex colour. */
export function hslOf(hex: string): [number, number, number] {
  const [r, g, b] = rgbOf(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

/** Highest cloth saturation: dyed cloth, not neon. */
const MAX_SAT = 0.55;

/** A colour with its lightness held inside [lo, hi] and saturation capped, so cloth reads as cloth. */
export function clampLight(hex: string, lo: number, hi: number): string {
  const [h, s, l] = hslOf(hex);
  return hsl(h, Math.min(MAX_SAT, s), Math.max(lo, Math.min(hi, l)));
}

/** Neutral second colours, picked by the unit's id when its garb has only one colour. */
const SECOND = ['#3b3532', '#5a4632', '#33404f', '#6e6a60', '#6b2a24', '#cfc4a8', '#2f3d2c', '#4a3550'];

/** The second cloth colour: another garb colour that differs enough, else a neutral by id. */
function secondColour(primary: string, garb: readonly string[], h: number): string {
  const [ph, , pl] = hslOf(primary);
  const differs = (c: string): boolean => {
    const [hh, , ll] = hslOf(c);
    const dh = Math.min(Math.abs(hh - ph), 360 - Math.abs(hh - ph));
    return dh > 35 || Math.abs(ll - pl) > 0.18;
  };
  const own = garb.find((c) => c.toLowerCase() !== primary.toLowerCase() && differs(c));
  if (own) return own;
  const pool = SECOND.filter(differs);
  return pool[h % Math.max(1, pool.length)] ?? SECOND[h % SECOND.length] ?? '#3b3532';
}

export interface HumanSource {
  readonly id: string;
  readonly faction: string;
  readonly figure: Figure | null;
  readonly props: readonly string[];
  readonly hue: number | null;
  readonly tone: number;
  readonly color: string;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function hsl(h: number, s: number, l: number): string {
  const k = (n: number): number => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number): number => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return `#${[f(0), f(8), f(4)]
    .map((v) =>
      Math.round(Math.max(0, Math.min(1, v)) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/** A colour lifted toward white, so multiplying it over a texture tints without blackening it. */
export function tintOf(hex: string, lift: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * lift));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

const ROBOT_HEADS: readonly Head['shape'][] = ['bot', 'dome', 'lamp', 'skull'];
const HELMETS: Partial<Record<NonNullable<Head['headwear']>, string>> = {
  greathelm: 'Knight_Helmet',
  kabuto: 'Knight_Helmet',
  crest: 'Knight_Helmet',
  horns: 'Barbarian_Hat',
  antlers: 'Barbarian_Hat',
  pointed: 'Mage_Hat',
  mitre: 'Mage_Hat',
  widebrim: 'Mage_Hat',
};
/** KayKit gear that suits an adult figure: weapons, shields, capes (not the chibi hats). */
const GEAR =
  /(Sword|Axe|Staff|Wand|Crossbow|Knife|Spellbook|Throwable|Shield|Cape|Cloak|^Bow$|^Longbow$|^Spear$)/;

/** The human look for a unit, or null when it stays on a KayKit body (robots, skeletons). */
export function humanFromLooks(src: HumanSource): HumanLook | null {
  const f = src.figure;
  if (src.faction === 'robots' || !f || f.head === 'own') return null;
  const head = f.head;
  if (ROBOT_HEADS.includes(head.shape)) return null;
  const garb = new Set(f.garb.map((g) => g.piece));
  const h = hash(src.id);
  const bearded = head.beard !== undefined && head.beard !== 'none';
  const sex: HumanSex = !bearded && h % 3 === 0 ? 'Female' : 'Male';
  const ranged = src.props.some((p) => /Crossbow|^Bow$|^Longbow$|Knife|Throwable/.test(p));
  const caster = src.props.some((p) => /Staff|Wand|Spellbook/.test(p));
  const hooded = head.headwear === 'hood' || head.headwear === 'cowl';
  const outfit: HumanOutfit =
    garb.has('robe') || garb.has('apron') || garb.has('skirt') || (caster && !hooded)
      ? 'Peasant'
      : src.faction === 'rangers' || ranged || hooded || garb.has('quiver') || garb.has('bandolier')
        ? 'Ranger'
        : h % 2 === 0
          ? 'Ranger'
          : 'Peasant';
  const hairOf = (): HumanHair | null => {
    switch (head.hair ?? 'bald') {
      case 'bald':
        return null;
      case 'short':
      case 'shaved':
      case 'tonsure':
      case 'mohawk':
        return sex === 'Female' ? 'BuzzedFemale' : 'Buzzed';
      case 'long':
      case 'mane':
      case 'wild':
      case 'braid':
        return 'Long';
      case 'bun':
      case 'topknot':
        return 'Buns';
    }
  };
  const firstCloth = f.garb.find((g) =>
    ['robe', 'tabard', 'skirt', 'apron', 'shoulderCape', 'scarf', 'sash'].includes(g.piece),
  );
  const cloth =
    firstCloth?.color ?? (src.hue !== null ? hsl(src.hue, 0.45, 0.4 * src.tone + 0.1) : src.color);
  const primary = clampLight(cloth, 0.22, 0.62);
  const cloth2 = clampLight(
    secondColour(
      primary,
      f.garb.map((g) => g.color),
      h >>> 3,
    ),
    0.16,
    0.7,
  );
  const helmet = head.headwear ? HELMETS[head.headwear] : undefined;
  const gear = [
    ...src.props.filter((p) => GEAR.test(p)),
    ...(helmet && !(outfit === 'Ranger' && hooded) ? [helmet] : []),
  ];
  return {
    sex,
    outfit,
    hood: outfit === 'Ranger' && hooded,
    pauldrons: garb.has('pauldrons') || garb.has('spikedPauldrons') || garb.has('mantle'),
    bracers: garb.has('bracers') || outfit === 'Ranger',
    belts: garb.has('belt') || garb.has('bandolier') || garb.has('sash'),
    hair: hairOf(),
    beard: sex === 'Male' && bearded,
    skin: head.skin,
    hairColor: head.hairColor ?? '#2a2018',
    cloth: primary,
    cloth2,
    shape: shapeOf(f.build),
    gear,
  };
}

/** The kit's animations for each of a unit's clip jobs (Universal Animation Library, standard). */
export function humanClipFor(job: string, ranged: boolean, caster: boolean): string {
  switch (job) {
    case 'idle':
      return ranged || caster ? 'Idle_Loop' : 'Sword_Idle';
    case 'run':
      return 'Jog_Fwd_Loop';
    case 'attack':
      return caster ? 'Spell_Simple_Shoot' : ranged ? 'Pistol_Shoot' : 'Sword_Attack';
    case 'attack2':
      return caster ? 'Spell_Simple_Shoot' : ranged ? 'Pistol_Shoot' : 'Punch_Cross';
    case 'attack3':
      return caster ? 'Spell_Simple_Shoot' : ranged ? 'Pistol_Shoot' : 'Punch_Jab';
    case 'cast':
      return 'Spell_Simple_Shoot';
    case 'hit':
    case 'guard':
      return 'Hit_Chest';
    case 'hitHeavy':
      return 'Hit_Head';
    case 'death':
    case 'deathForward':
      return 'Death01';
    case 'dodge':
    case 'dodgeRight':
    case 'dodgeBack':
      return 'Roll';
    case 'victory':
      return 'Dance_Loop';
    default:
      return 'Idle_Loop';
  }
}
