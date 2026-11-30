/**
 * Pixel sprite characters (spec 0026). `SPRITE_PILOT` lists the units that show their sprite in
 * the battle and on the board (their hidden 3D model drives the animation). The preview sheets (`npm run sprites`)
 * were approved on 2026-11-30.
 */
import { genin } from './genin';
import { mageArchmage } from './mage_archmage';
import { marshal } from './marshal';
import type { SpriteDef } from './types';
import { knight } from './units/knight';
import { scout } from './units/scout';
import { knightBrother } from './units/knight_brother';
import { ashenMarshal } from './units/ashen_marshal';
import { ashigaru } from './units/ashigaru';
import { bhikkhuMonk } from './units/bhikkhu_monk';
import { chunin } from './units/chunin';
import { daimyo } from './units/daimyo';
import { gokenin } from './units/gokenin';
import { jonin } from './units/jonin';
import { joninGenin } from './units/jonin_genin';
import { samaneraMonk } from './units/samanera_monk';
import { theraMonk } from './units/thera_monk';
import { theraStatue } from './units/thera_statue';
import { ironShogun } from './units/iron_shogun';
import { squire } from './units/squire';
import { crusader } from './units/crusader';
import { footArcher } from './units/foot_archer';
import { longbowmen } from './units/longbowmen';
import { crossbowmen } from './units/crossbowmen';
import { monk } from './units/monk';
import { priest } from './units/priest';
import { cardinal } from './units/cardinal';

export const SPRITE_DEFS: Readonly<Record<string, SpriteDef>> = {
  marshal,
  mage_archmage: mageArchmage,
  genin,
  squire,
  iron_shogun: ironShogun,
  thera_statue: theraStatue,
  thera_monk: theraMonk,
  samanera_monk: samaneraMonk,
  jonin_genin: joninGenin,
  jonin: jonin,
  gokenin: gokenin,
  daimyo: daimyo,
  chunin: chunin,
  bhikkhu_monk: bhikkhuMonk,
  ashigaru: ashigaru,
  ashen_marshal: ashenMarshal,
  knight_brother: knightBrother,
  scout: scout,
  knight: knight,
  crusader: crusader,
  foot_archer: footArcher,
  longbowmen: longbowmen,
  crossbowmen: crossbowmen,
  monk: monk,
  priest: priest,
  cardinal: cardinal,
};

export const SPRITE_PILOT: ReadonlySet<string> = new Set<string>(['marshal', 'mage_archmage', 'genin']);
