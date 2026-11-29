/**
 * A paper puppet (spec 0020): a character drawn as flat cut-out pieces, each hung on a bone of the
 * shared KayKit skeleton. Pieces are polygons in drawing space (200 wide, 360 tall, feet at y 350,
 * the figure facing right), coloured by role from the puppet's palette, layered in list order (later
 * pieces nearer the camera). Pure data, no Three.js.
 */

/** Bones a piece can hang on, by their glTF names. */
export const PUPPET_BONES = [
  'hips',
  'spine',
  'chest',
  'head',
  'upperarm.l',
  'upperarm.r',
  'lowerarm.l',
  'lowerarm.r',
  'hand.l',
  'hand.r',
  'upperleg.l',
  'upperleg.r',
  'lowerleg.l',
  'lowerleg.r',
  'foot.l',
  'foot.r',
] as const;
export type PuppetBone = (typeof PUPPET_BONES)[number];

export interface PuppetPiece {
  /** Palette key for its colour. */
  readonly role: string;
  /** Polygon points as "x,y x,y ..." in drawing space. */
  readonly pts: string;
  readonly bone: PuppetBone;
  /** Glows (eyes, gems): lit, not shaded. */
  readonly glow?: boolean;
}

export interface Puppet {
  /** Colours by role (hex). */
  readonly pal: Readonly<Record<string, string>>;
  readonly pieces: readonly PuppetPiece[];
}

/** Drawing space: the hips' height (y) every puppet is drawn to, and the feet's. */
export const PUPPET_HIPS_Y = 230;
export const PUPPET_FEET_Y = 350;

/** A piece's points as numbers. */
export function puppetPoints(p: PuppetPiece): [number, number][] {
  return p.pts
    .trim()
    .split(/\s+/)
    .map((s) => {
      const [x, y] = s.split(',').map(Number);
      return [x ?? 0, y ?? 0];
    });
}
