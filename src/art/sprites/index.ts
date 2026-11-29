/**
 * Pixel sprite characters (spec 0026). `SPRITE_PILOT` lists the units that show their sprite in
 * the pixel look; it stays empty until you approve the preview sheets (`npm run sprites`).
 */
import { genin } from './genin';
import { mageArchmage } from './mage_archmage';
import { marshal } from './marshal';
import type { SpriteDef } from './types';

export const SPRITE_DEFS: Readonly<Record<string, SpriteDef>> = {
  marshal,
  mage_archmage: mageArchmage,
  genin,
};

export const SPRITE_PILOT: ReadonlySet<string> = new Set<string>([]);
