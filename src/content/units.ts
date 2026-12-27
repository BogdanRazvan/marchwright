import { ContentError } from '../core/content';
import type { AbilityDef, UnitDef } from '../core/defs';
import { isCaster } from '../core/units';
import { characters } from './characters';
import { RARITY_NAMES, type CharacterDef } from './characters/define';

/**
 * Units come from the character files (src/content/characters, one file per character). This turns
 * each file into the engine's UnitDef and gathers the abilities they cast.
 */
/** The passive, its wolf form pointed at the character's wolf skill (spec 0121) when it has one. */
function withWolfSkill(c: CharacterDef): NonNullable<UnitDef['passive']> {
  const p = c.abilities.passive!;
  const skill = c.abilities.wolf;
  if (!skill) return p;
  if (!p.wolf) throw new ContentError([`${c.id}: a wolf skill without a wolf form`]);
  return { ...p, wolf: { ...p.wolf, ability: skill.id } };
}

function toUnit(c: CharacterDef): UnitDef {
  return {
    id: c.id,
    name: c.name,
    faction: c.faction,
    ...(c.class ? { class: c.class } : {}),
    styles: c.styles,
    stars: c.stars,
    rarity: RARITY_NAMES.indexOf(c.rarity) + 1,
    cost: c.cost,
    evolvesInto: c.upgrade,
    stats: c.stats,
    ability: c.abilities.cast.id,
    unlocked: c.unlocked,
    pool: c.pool,
    ...(c.abilities.passive ? { passive: withWolfSkill(c) } : {}),
    ...(c.bossSkills ? { bossSkills: c.bossSkills } : {}),
    ...(c.unaligned ? { unaligned: true as const } : {}),
    ...(c.targeting ? { targeting: c.targeting } : {}),
    ...(c.attackShape ? { attackShape: c.attackShape } : {}),
    // Mystics and Heralds attack with magic unless the file says otherwise (spec 0054).
    attackDamageType: c.attackDamageType ?? (isCaster(c) ? 'magic' : 'physical'),
    ...(c.lineEnds ? { lineEnds: true } : {}),
  };
}

export const units: Record<string, UnitDef> = Object.fromEntries(characters.map((c) => [c.id, toUnit(c)]));

/**
 * Every ability some character casts, by id. An evolution casts its base character's ability (the
 * same object); two different abilities sharing one id are a content error.
 */
export const abilities: Record<string, AbilityDef> = (() => {
  const out: Record<string, AbilityDef> = {};
  const by = new Map<string, string>();
  const problems: string[] = [];
  for (const c of characters)
    for (const a of c.abilities.wolf ? [c.abilities.cast, c.abilities.wolf] : [c.abilities.cast]) {
      const seen = out[a.id];
      if (seen && seen !== a)
        problems.push(
          `ability ${a.id}: ${c.id} defines its own copy; cast ${by.get(a.id) ?? '?'}'s (import it) or use a new id`,
        );
      else if (!seen) {
        out[a.id] = a;
        by.set(a.id, c.id);
      }
    }
  // Passive ids are path names (every Bastion has 'bastion'), so those are shared on purpose.
  if (problems.length) throw new ContentError(problems);
  return out;
})();
