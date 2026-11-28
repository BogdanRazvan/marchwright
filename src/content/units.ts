import { ContentError } from '../core/content';
import type { AbilityDef, UnitDef } from '../core/defs';
import { characters } from './characters';
import { RARITY_NAMES, type CharacterDef } from './characters/define';

/**
 * Units come from the character files (src/content/characters, one file per character). This turns
 * each file into the engine's UnitDef and gathers the abilities they cast.
 */
function toUnit(c: CharacterDef): UnitDef {
  return {
    id: c.id,
    name: c.name,
    faction: c.faction,
    role: c.role,
    stars: c.stars,
    rarity: RARITY_NAMES.indexOf(c.rarity) + 1,
    cost: c.cost,
    evolvesInto: c.upgrade,
    stats: c.stats,
    ability: c.abilities.cast.id,
    unlocked: c.unlocked,
    pool: c.pool,
    ...(c.abilities.passive ? { passive: c.abilities.passive } : {}),
  };
}

export const units: Record<string, UnitDef> = Object.fromEntries(characters.map((c) => [c.id, toUnit(c)]));

/**
 * Every ability some character casts, by id. An evolution casts its base character's ability (the
 * same object); two different abilities sharing one id are a content error.
 */
export const abilities: Record<string, AbilityDef> = (() => {
  const out: Record<string, AbilityDef> = {};
  const problems: string[] = [];
  for (const c of characters) {
    const a = c.abilities.cast;
    const seen = out[a.id];
    if (seen && seen !== a)
      problems.push(`ability ${a.id}: defined differently by ${c.id} and another character`);
    else out[a.id] = a;
  }
  if (problems.length) throw new ContentError(problems);
  return out;
})();
