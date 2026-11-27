import type { UnitDef } from '../core/defs';
import { evolutionIds, evolvedUnits, ROLE_BASE } from './evolutions';
import { COMMONS, type CommonSpec } from './roster';

/**
 * Commons: the only units ever offered. They differ in power and cost (1 to 3 recruit points);
 * HP and attack damage scale with cost so stronger commons are pricier. Three identical
 * commons evolve into a rare of the same faction and role (see evolutions.ts).
 */
const COST_MULT = [1, 1.22, 1.48] as const;

function common(c: CommonSpec): UnitDef {
  const base = ROLE_BASE[c.role];
  const m = COST_MULT[c.cost - 1] ?? 1;
  return {
    id: c.id,
    name: c.name,
    faction: c.faction,
    role: c.role,
    rarity: 1,
    cost: c.cost,
    evolvesInto: evolutionIds(c, 2),
    ability: c.ability.id,
    unlocked: true,
    pool: 'player',
    stats: {
      ...base,
      maxHp: Math.round(base.maxHp * m),
      attackDamage: Math.round(base.attackDamage * m),
      ...c.stats,
    },
  };
}

/** Built mid-battle by Engineer Bots and the Robots bonus. Never offered; cannot move. */
const sentryTurret: UnitDef = {
  id: 'sentry_turret',
  name: 'Sentry Turret',
  faction: 'robots',
  role: 'turret',
  rarity: 1,
  cost: 1,
  evolvesInto: [],
  ability: 'sentry_idle',
  unlocked: true,
  pool: 'summon',
  stats: {
    maxHp: 160,
    attackDamage: 10,
    attackSpeed: 0.9,
    range: 4,
    armor: 15,
    magicResist: 15,
    maxMana: 0,
    moveSpeed: 0,
  },
};

/** Act 1 boss: one cell like any unit, strong through stats and its ability. Never offered. */
const boss: UnitDef = {
  id: 'ashen_marshal',
  name: 'The Ashen Marshal',
  faction: 'templars',
  role: 'tank',
  rarity: 4,
  cost: 40,
  evolvesInto: [],
  ability: 'cinderfall',
  unlocked: true,
  pool: 'enemy',
  stats: {
    maxHp: 7400,
    attackDamage: 85,
    attackSpeed: 0.7,
    range: 1,
    armor: 40,
    magicResist: 30,
    maxMana: 100,
    startingMana: 20,
  },
};

export const units: Record<string, UnitDef> = Object.fromEntries(
  [...COMMONS.map(common), ...evolvedUnits, sentryTurret, boss].map((u) => [u.id, u]),
);
