/**
 * A character's figure (spec 0016): what makes its silhouette and face its own, over the shared
 * KayKit rig. Its build (head size, leg and arm length, bulk, hunch), body parts borrowed from
 * other models, a head built in code (skull shape, face, hair, beard, mask, headwear) and garb laid
 * over the body. Each character file holds one in `looks.figure`; `render3d/figure.ts` builds it.
 * Pure data, no Three.js, so it is unit-testable.
 */
import type { Body } from './look3d';

/** Body proportions. Every number is a multiplier on the KayKit figure. */
export interface Build {
  /** Head size (KayKit heads are chibi: 1 is the model's own, about 0.5 reads as an adult). */
  readonly head: number;
  /** Leg length (KayKit legs are stubs: 1.8 reads as an adult). */
  readonly legs: number;
  /** Torso length, from the hips to the chest. */
  readonly torso: number;
  /** Arm length. */
  readonly arms: number;
  /** Upper body size: chest and shoulders. */
  readonly bulk: number;
  /** Hip and belly size. */
  readonly hips: number;
  /** Forward lean of the spine, radians (0 upright, 0.35 a heavy stoop). */
  readonly hunch: number;
}

/** Allowed range of each build number (tests hold every figure to these). */
export const BUILD_RANGES: Readonly<Record<keyof Build, readonly [number, number]>> = {
  head: [0.42, 0.7],
  legs: [1.3, 2.4],
  torso: [1, 1.6],
  arms: [0.85, 1.35],
  bulk: [0.75, 1.45],
  hips: [0.75, 1.4],
  hunch: [0, 0.45],
};

export const HEAD_SHAPES = [
  'round',
  'long',
  'square',
  'gaunt',
  'broad',
  'skull',
  'bot',
  'dome',
  'lamp',
] as const;
export const NOSES = ['none', 'small', 'hook', 'broad', 'long', 'snout'] as const;
export const JAWS = ['none', 'strong', 'pointed', 'heavy'] as const;
export const EYES = ['dots', 'slits', 'glow', 'hollow', 'patch', 'visor', 'lens'] as const;
export const EARS = ['none', 'pointed', 'big'] as const;
export const HAIRS = [
  'bald',
  'short',
  'long',
  'topknot',
  'mohawk',
  'braid',
  'wild',
  'tonsure',
  'bun',
  'shaved',
  'mane',
] as const;
export const BEARDS = ['none', 'stubble', 'full', 'long', 'goatee', 'mustache', 'braided', 'forked'] as const;
export const MASKS = ['none', 'cloth', 'beak', 'oni', 'iron', 'veil', 'bone', 'menpo', 'grille'] as const;
export const HEADWEAR = [
  'none',
  'hood',
  'cowl',
  'kabuto',
  'greathelm',
  'crown',
  'circlet',
  'widebrim',
  'antlers',
  'feather',
  'turban',
  'mitre',
  'pointed',
  'horns',
  'coif',
  'bandana',
  'skullcap',
  'antenna',
  'crest',
  'halo',
  'eboshi',
  'laurel',
] as const;
export const GARB = [
  'robe',
  'skirt',
  'pauldrons',
  'spikedPauldrons',
  'mantle',
  'tabard',
  'sash',
  'belt',
  'bandolier',
  'chains',
  'gorget',
  'quiver',
  'banner',
  'beads',
  'scarf',
  'bracers',
  'greaves',
  'pipes',
  'plating',
  'tassets',
  'loincloth',
  'satchel',
  'horn',
  'lantern',
  'tome',
  'vials',
  'collar',
  'apron',
  'shoulderCape',
  'rivets',
] as const;

export type HeadShape = (typeof HEAD_SHAPES)[number];
export type Nose = (typeof NOSES)[number];
export type Jaw = (typeof JAWS)[number];
export type Eyes = (typeof EYES)[number];
export type Ears = (typeof EARS)[number];
export type Hair = (typeof HAIRS)[number];
export type Beard = (typeof BEARDS)[number];
export type Mask = (typeof MASKS)[number];
export type Headwear = (typeof HEADWEAR)[number];
export type GarbPiece = (typeof GARB)[number];

/** A head built in code. Colours are hex strings; anything left out is `none` (or bald). */
export interface Head {
  readonly shape: HeadShape;
  /** Skin (or metal, for the robot shapes). Hands take this tone too. */
  readonly skin: string;
  readonly nose?: Nose;
  /** Brow ridge, 0 (none) to 1 (heavy). */
  readonly brow?: number;
  readonly jaw?: Jaw;
  readonly eyes?: Eyes;
  /** Eye colour: the glow of `glow`, `visor` and `lens` eyes; dark otherwise. */
  readonly eyeColor?: string;
  readonly ears?: Ears;
  readonly hair?: Hair;
  readonly hairColor?: string;
  readonly beard?: Beard;
  readonly scar?: boolean;
  readonly mask?: Mask;
  readonly maskColor?: string;
  readonly headwear?: Headwear;
  readonly headwearColor?: string;
}

export interface Garb {
  readonly piece: GarbPiece;
  readonly color: string;
}

/** Body parts borrowed from another KayKit body (same rig): its torso, arms or legs. */
export interface Parts {
  readonly torso?: Body;
  readonly arms?: Body;
  readonly legs?: Body;
}

export interface Figure {
  readonly build: Build;
  readonly parts?: Parts;
  /** A built head, or `own` to keep the model's own (a skeleton's skull), sized by `build.head`. */
  readonly head: Head | 'own';
  readonly garb: readonly Garb[];
}

/**
 * What a player can tell apart at a glance, colours left out: parts, build (to a tenth), head
 * shape and face, hair, beard, mask, headwear and garb. Two figures with the same signature are
 * the same silhouette in different paint.
 */
export function figureSignature(f: Figure, body: Body): string {
  const b = f.build;
  const r = (n: number): string => n.toFixed(1);
  const parts = [f.parts?.torso ?? body, f.parts?.arms ?? body, f.parts?.legs ?? body].join('/');
  const build = [b.head, b.legs, b.torso, b.arms, b.bulk, b.hips, b.hunch].map(r).join(',');
  const h = f.head;
  const head =
    h === 'own'
      ? 'own'
      : [
          h.shape,
          h.nose ?? 'none',
          r(h.brow ?? 0),
          h.jaw ?? 'none',
          h.eyes ?? 'dots',
          h.ears ?? 'none',
          h.hair ?? 'bald',
          h.beard ?? 'none',
          h.scar ? 'scar' : '',
          h.mask ?? 'none',
          h.headwear ?? 'none',
        ].join(',');
  const garb = f.garb
    .map((g) => g.piece)
    .sort()
    .join('+');
  return [parts, build, head, garb].join('|');
}

/** The face and head alone (no build, parts or garb): what tells two people apart up close. */
export function faceSignature(f: Figure): string {
  const h = f.head;
  if (h === 'own') return 'own';
  return [
    h.shape,
    h.nose ?? 'none',
    h.jaw ?? 'none',
    h.eyes ?? 'dots',
    h.ears ?? 'none',
    h.hair ?? 'bald',
    h.beard ?? 'none',
    h.mask ?? 'none',
    h.headwear ?? 'none',
  ].join(',');
}
