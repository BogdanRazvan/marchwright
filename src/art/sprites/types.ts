/**
 * Pixel sprite data (spec 0026): hand placed pixel parts posed into frames. Pure data types, no
 * three.js, so the preview tool and the tests read them in node.
 */
import type { UnitId } from '../../core/ids';

/** The animations each sprite draws; every clip role the battle view plays maps to one. */
export type SpriteRole =
  | 'idle'
  | 'run'
  | 'attack'
  | 'cast'
  | 'hit'
  | 'guard'
  | 'death'
  | 'dodge'
  | 'victory'
  /** Dazed while stunned: a slumped, swaying loop (shown by the battle view, not by a clip). */
  | 'stunned';

export const SPRITE_ROLES: readonly SpriteRole[] = [
  'idle',
  'run',
  'attack',
  'cast',
  'hit',
  'guard',
  'death',
  'dodge',
  'victory',
  'stunned',
];

/** One pixel part: one character per pixel, `.` transparent, every other a key of the def. */
export interface SpritePart {
  readonly id: string;
  readonly rows: readonly string[];
  /** Light, not matter (a smear, a spark): no outline is traced round it, and its letters are `FX_KEYS`. */
  readonly bare?: boolean;
}

/** A part placed in a frame: top left corner in frame pixels, optionally mirrored. */
export interface SpritePlacement {
  readonly part: string;
  readonly x: number;
  readonly y: number;
  readonly flip?: boolean;
}

export interface SpriteFrame {
  /** Drawn in list order, later on top. */
  readonly parts: readonly SpritePlacement[];
  /** Frames at 16 fps this frame lasts (default 1). */
  readonly hold?: number;
  /** The impact flash: every drawn pixel shows the `white` ramp (the hit's first frame). */
  readonly flash?: boolean;
  /** Degrees the whole figure has toppled forward about its feet: the in-betweens of a fall. */
  readonly tilt?: number;
}

export interface SpriteAnim {
  /** 6 to 10 frames. */
  readonly frames: readonly SpriteFrame[];
  readonly loop: boolean;
  /** Frame index where a blow lands or a spell leaves (attack and cast). */
  readonly contact?: number;
  /** Where a shot leaves at contact, in sprite pixels from the anchor: x ahead of it, y above it. */
  readonly muzzle?: readonly [number, number];
}

export interface SpriteKey {
  readonly ramp: string;
  readonly tone: number;
}

export interface SpriteDef {
  readonly unit: UnitId;
  readonly keys: Readonly<Record<string, SpriteKey>>;
  readonly parts: readonly SpritePart[];
  readonly anims: Readonly<Record<SpriteRole, SpriteAnim>>;
  /** Frame canvas in pixels. */
  readonly size: { readonly w: number; readonly h: number };
  /** The feet point in the frame canvas (the ground line under the feet). */
  readonly anchor: { readonly x: number; readonly y: number };
  /** What a kit-built sprite is made of; the faction looks read it (spec 0035). */
  readonly kit?: SpriteKitLook;
}

/** The kit pieces and colour ramps a unit was built from (spec 0035). */
export interface SpriteKitLook {
  readonly build: string;
  readonly weapon: string;
  readonly offhand: string | null;
  readonly back: string | null;
  readonly mounted: boolean;
  /** Riding a camel (spec 0114), not a horse. */
  readonly camel: boolean;
  /** Riding an orc's war wolf (spec 0117), not a horse. */
  readonly wolf: boolean;
  /** Its faction, from the content files (spec 0130); null for a summon or a hand drawn sprite. */
  readonly faction: string | null;
  /** The one silhouette piece its faction wears (spec 0130), e.g. `carved column leg`. */
  readonly silhouette: string | null;
  /** Ramps of the armour, legs, garb, trim and headwear. */
  readonly ramps: {
    readonly armour: string;
    readonly legs: string;
    readonly garb: string;
    readonly trim: string;
    readonly headwear: string | null;
  };
}

/** The letters of bare parts, the same for every unit: white hot, pale, and the last of it. */
export const FX_KEYS: Readonly<Record<string, SpriteKey>> = {
  '#': { ramp: 'white', tone: 0 },
  '+': { ramp: 'linen', tone: 0 },
  '-': { ramp: 'linen', tone: 1 },
};

/** Sprite frames play at this rate. */
export const SPRITE_FPS = 16;
