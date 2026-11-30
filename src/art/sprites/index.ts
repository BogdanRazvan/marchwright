/**
 * Pixel sprite characters (spec 0026). `SPRITE_PILOT` lists the units that show their sprite in
 * the battle and on the board (their hidden 3D model drives the animation). The preview sheets (`npm run sprites`)
 * were approved on 2026-11-30.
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

export const SPRITE_PILOT: ReadonlySet<string> = new Set<string>(['marshal', 'mage_archmage', 'genin']);
