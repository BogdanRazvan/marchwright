import type { PassiveDef, UnitDef, UnitRole } from '../core/defs';
import type { BaseStats } from '../core/stats';
import { COMMONS, type CommonSpec, type Faction } from './roster';

/**
 * Evolved units. Three identical units evolve into one of two new units of the next rarity that
 * keep their faction and role: common → rare → unique → legendary.
 *
 * Every common has its own line: two rares, two uniques and two legendaries, one per evolution
 * path of its role (see PATHS). Both keep the common's ability, whose numbers are per level, so it
 * grows as the unit climbs; the path sets the stat shape and adds a signature passive.
 */

/** Rarity levels for evolved units (1 = common, defined in units.ts). */
const LEVELS = [2, 3, 4] as const;

/** Value in recruit points: three of the previous level. */
const COST_BY_LEVEL: Record<number, number> = { 2: 4, 3: 12, 4: 36 };
/** HP and attack damage multiplier over the role baseline. */
const POWER_BY_LEVEL: Record<number, number> = { 2: 2.0, 3: 3.6, 4: 6.5 };

export const ROLE_BASE: Record<Exclude<UnitRole, 'turret'>, BaseStats> = {
  tank: {
    maxHp: 720,
    attackDamage: 44,
    attackSpeed: 0.6,
    range: 1,
    armor: 35,
    magicResist: 20,
    maxMana: 90,
    startingMana: 30,
  },
  fighter: { maxHp: 560, attackDamage: 58, attackSpeed: 0.8, range: 1, armor: 20, maxMana: 70 },
  marksman: { maxHp: 430, attackDamage: 54, attackSpeed: 0.75, range: 4, armor: 10, maxMana: 80 },
  caster: {
    maxHp: 450,
    attackDamage: 32,
    attackSpeed: 0.65,
    range: 3,
    armor: 10,
    magicResist: 15,
    maxMana: 60,
    startingMana: 20,
  },
};

/** Name templates per level, [variant A, variant B]; `#` is the common's name. */
const TITLES: Record<Faction, Record<number, readonly [string, string]>> = {
  templars: { 2: ['Sworn #', 'Oathbound #'], 3: ['Exalted #', 'Hallowed #'], 4: ['Grand #', 'Saint #'] },
  mages: { 2: ['Adept #', 'Warded #'], 3: ['Arcane #', 'Runebound #'], 4: ['Archon #', 'Eternal #'] },
  ninjas: { 2: ['Silent #', 'Veiled #'], 3: ['Midnight #', 'Phantom #'], 4: ['Kage #', 'Ghost #'] },
  robots: { 2: ['# Mk II', 'Reinforced #'], 3: ['# Mk III', 'Armored #'], 4: ['# Omega', 'Titanium #'] },
  rangers: { 2: ['Keen #', 'Thornbound #'], 3: ['Wild #', 'Elder #'], 4: ['Apex #', 'Ancient #'] },
};

export const slug = (name: string): string =>
  name
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

/**
 * Evolution paths. Each role splits into two paths that play differently: a stat shape plus a
 * signature passive. Both paths keep the common's ability. `npm run evolutions` checks that the
 * two paths of every line are evenly matched (see .agents/skills/faction-builder for budgets).
 */
interface PathSpec {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  /** Multipliers on the role baseline (hp, attack damage, attack speed, armor and magic resist). */
  readonly hpK: number;
  readonly adK: number;
  readonly asK: number;
  readonly defK: number;
  readonly extra?: (base: BaseStats) => Partial<BaseStats>;
  readonly passive: Omit<PassiveDef, 'id' | 'name' | 'role'>;
}

const self = { kind: 'self' } as const;

const PATHS: Record<Exclude<UnitRole, 'turret'>, readonly [PathSpec, PathSpec]> = {
  tank: [
    {
      id: 'bastion',
      name: 'Bastion',
      role: 'Protector: heavy armor, shields the allies beside it.',
      hpK: 1.09,
      adK: 0.78,
      asK: 1,
      defK: 1.5,
      passive: {
        description: 'Every {0.intervalSec}s, shields itself and adjacent allies for {0.0.0}.',
        triggers: [
          {
            trigger: 'onInterval',
            intervalSec: 5,
            steps: [
              {
                target: { kind: 'area', center: 'self', radius: 1, team: 'allies' },
                effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 6 } }, durationSec: 3 }],
              },
            ],
          },
        ],
      },
    },
    {
      id: 'vanguard',
      name: 'Vanguard',
      role: 'Brawler: hits harder and faster, heals from its blows.',
      hpK: 0.97,
      adK: 1.33,
      asK: 1.15,
      defK: 1,
      passive: {
        description: 'Heals for {0.0.0} by its attacks.',
        triggers: [
          {
            trigger: 'onAttackHit',
            steps: [
              {
                target: self,
                effects: [{ type: 'heal', amount: { pct: { of: 'eventDamage', value: 40 } } }],
              },
            ],
          },
        ],
      },
    },
  ],
  fighter: [
    {
      id: 'duelist',
      name: 'Duelist',
      role: 'Fast blade: every third attack strikes twice.',
      hpK: 1.01,
      adK: 1.12,
      asK: 1.3,
      defK: 1,
      passive: {
        description: 'Every {0.everyN}rd attack strikes twice.',
        triggers: [
          {
            trigger: 'onAttackHit',
            everyN: 3,
            steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'extraAttack' }] }],
          },
        ],
      },
    },
    {
      id: 'juggernaut',
      name: 'Juggernaut',
      role: 'Heavy hitter: huge health, a second wind when low.',
      hpK: 1.2,
      adK: 0.98,
      asK: 0.85,
      defK: 1.1,
      passive: {
        description:
          'The first time it drops below {0.hpThreshold%} health it heals {0.0.0} and attacks {0.0.1.buff.stats.pct.attackSpeed}% faster for {0.0.1.buff.durationSec}s.',
        triggers: [
          {
            trigger: 'onLowHealth',
            hpThreshold: 0.4,
            oncePerBattle: true,
            steps: [
              {
                target: self,
                effects: [
                  { type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 30 } } },
                  {
                    type: 'buff',
                    buff: {
                      id: 'second_wind',
                      durationSec: 5,
                      stats: { pct: { attackSpeed: 50 } },
                      stacking: 'refresh',
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  ],
  marksman: [
    {
      id: 'sharpshooter',
      name: 'Sharpshooter',
      role: 'Sniper: slow, heavy shots from farther away that tear through big targets.',
      hpK: 1.03,
      adK: 1.46,
      asK: 0.75,
      defK: 1,
      extra: (b) => ({ range: Math.min(6, b.range + 1) }),
      passive: {
        description: 'Attacks also deal {0.0.0}.',
        triggers: [
          {
            trigger: 'onAttackHit',
            steps: [
              {
                target: { kind: 'eventTarget' },
                effects: [
                  {
                    type: 'damage',
                    damageType: 'physical',
                    amount: { pct: { of: 'targetMaxHp', value: 3 } },
                  },
                ],
              },
            ],
          },
        ],
      },
    },
    {
      id: 'skirmisher',
      name: 'Skirmisher',
      role: 'Rapid fire: quick shots that ricochet to a second enemy.',
      hpK: 0.93,
      adK: 0.79,
      asK: 1.35,
      defK: 1,
      passive: {
        description: 'Every {0.everyN}nd shot ricochets to the nearest other enemy for {0.0.0}.',
        triggers: [
          {
            trigger: 'onAttackHit',
            everyN: 2,
            steps: [
              {
                target: { kind: 'nearestTo', origin: 'eventTarget', team: 'enemies', count: 1 },
                effects: [
                  {
                    type: 'damage',
                    damageType: 'physical',
                    amount: { pct: { of: 'eventDamage', value: 70 } },
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  ],
  caster: [
    {
      id: 'arcanist',
      name: 'Arcanist',
      role: 'Burst caster: more spell power and faster casting.',
      hpK: 1.05,
      adK: 1.16,
      asK: 1,
      defK: 1,
      passive: {
        description: 'Gains {stats.flat.abilityPower}% ability power. After casting, restores {0.0.0} mana.',
        stats: { flat: { abilityPower: 20 } },
        triggers: [
          {
            trigger: 'onCast',
            steps: [{ target: self, effects: [{ type: 'gainMana', amount: { flat: 15 } }] }],
          },
        ],
      },
    },
    {
      id: 'mystic',
      name: 'Mystic',
      role: 'Support caster: sturdier, heals the weakest ally whenever it casts.',
      hpK: 1.12,
      adK: 0.77,
      asK: 1,
      defK: 1.3,
      passive: {
        description: 'Whenever it casts, heals the weakest ally for {0.0.0}.',
        triggers: [
          {
            trigger: 'onCast',
            steps: [
              {
                target: { kind: 'lowest', team: 'allies', by: 'hpPct' },
                effects: [{ type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 12 } } }],
              },
            ],
          },
        ],
      },
    },
  ],
};

/**
 * Per role and level [rare, unique, legendary]: path A's health and damage are multiplied by this
 * and path B's divided by it, so the two paths stay even as their passives scale differently.
 * Measured with `npm run evolutions` (mirror matches, team of four).
 */
const PATH_TUNING: Record<Exclude<UnitRole, 'turret'>, readonly [number, number, number]> = {
  tank: [1.044, 1.013, 1.09],
  fighter: [1.0, 1.006, 0.982],
  marksman: [0.981, 0.989, 1.006],
  caster: [1.013, 1.012, 0.969],
};

function stats(c: CommonSpec, level: number, path: PathSpec, k: 0 | 1): BaseStats {
  const base = { ...ROLE_BASE[c.role], ...c.stats };
  const tune = PATH_TUNING[c.role][level - 2] ?? 1;
  const p = (POWER_BY_LEVEL[level] ?? 1) * (k === 0 ? tune : 1 / tune);
  const growth = (1 + (level - 1) * 0.25) * path.defK;
  return {
    ...base,
    maxHp: Math.round(ROLE_BASE[c.role].maxHp * p * path.hpK),
    attackDamage: Math.round(ROLE_BASE[c.role].attackDamage * p * path.adK),
    attackSpeed: Math.round(base.attackSpeed * path.asK * 100) / 100,
    armor: Math.round(base.armor * growth),
    ...(base.magicResist ? { magicResist: Math.round(base.magicResist * growth) } : {}),
    ...(c.role === 'marksman' && level === 4 ? { range: Math.min(5, base.range + 1) } : {}),
    ...(path.extra?.(base) ?? {}),
  };
}

function nameOf(c: CommonSpec, level: number, k: 0 | 1): string {
  return (TITLES[c.faction][level]?.[k] ?? `# ${level}`).replace('#', c.name);
}

/** Ids of the two units at a level of a common's line. */
export function evolutionIds(c: CommonSpec, level: number): [string, string] {
  return [slug(nameOf(c, level, 0)), slug(nameOf(c, level, 1))];
}

export const evolvedUnits: UnitDef[] = COMMONS.flatMap((c) =>
  LEVELS.flatMap((level) => {
    const ids = evolutionIds(c, level);
    const next = level < 4 ? evolutionIds(c, level + 1) : [];
    return PATHS[c.role].map((path, k): UnitDef => ({
      id: ids[k] as string,
      name: nameOf(c, level, k as 0 | 1),
      faction: c.faction,
      role: c.role,
      rarity: level,
      cost: COST_BY_LEVEL[level] ?? 1,
      evolvesInto: next,
      ability: c.ability.id,
      unlocked: true,
      pool: 'player',
      stats: stats(c, level, path, k as 0 | 1),
      passive: { id: path.id, name: path.name, role: path.role, ...path.passive },
    }));
  }),
);
