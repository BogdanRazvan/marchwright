import type { createDesktopPlatform } from '../src/platform/electron';
import { simulate } from '../src/core/battle/simulate';
import type { BattleEvent, BattleInput, BattleResult, BattleUnitSetup } from '../src/core/battle/types';
import { buildContentIndex } from '../src/core/content';
import type { GameConfig } from '../src/core/config/types';
import type { GameCtx } from '../src/core/context';
import type { AbilityDef, ContentDb, UnitDef } from '../src/core/defs';
import { contentDb } from '../src/content';
import { config } from '../src/content/config';

/** Real content plus inert test units, so item and trait effects can be isolated. */
const noop: AbilityDef = {
  id: 't_noop',
  name: 'Nothing',
  description: 'Does nothing.',
  steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
};

/** Casts a plain 220 magic damage hit on its target: for ability, armor and item tests. */
const zap: AbilityDef = {
  id: 't_zap',
  name: 'Zap',
  description: 'Zaps its target for {0.0} damage.',
  steps: [
    {
      target: { kind: 'currentTarget' },
      effects: [{ type: 'damage', damageType: 'magic', amount: { flat: 220 } }],
    },
  ],
};

const testUnit = (
  id: string,
  faction: string,
  styles: UnitDef['styles'],
  stats: Partial<UnitDef['stats']> = {},
  ability = 't_noop',
): UnitDef => ({
  id,
  name: id,
  faction,
  styles,
  stars: 1,
  rarity: 1,
  cost: 1,
  evolvesInto: [],
  ability,
  unlocked: true,
  pool: 'enemy',
  stats: { maxHp: 1000, attackDamage: 50, attackSpeed: 1, range: 1, armor: 0, maxMana: 0, ...stats },
});

export const testUnits: Record<string, UnitDef> = Object.fromEntries(
  [
    testUnit('t_dummy', 't_neutral', ['tank'], { maxHp: 100000, attackDamage: 0 }),
    testUnit('t_striker', 't_neutral', ['dps']),
    testUnit('t_archer', 't_neutral', ['dps'], { range: 4 }),
    testUnit('t_frail', 't_neutral', ['tank'], { maxHp: 10, attackDamage: 0, attackSpeed: 0.1 }),
    testUnit('t_caster', 't_neutral', ['dps'], { maxMana: 50 }),
    testUnit('t_mover', 't_neutral', ['dps'], { attackDamage: 0, moveSpeed: 4 }),
    testUnit('t_zapper', 't_neutral', ['dps'], { maxMana: 50 }, 't_zap'),
  ].map((u) => [u.id, u]),
);

export const testDb: ContentDb = {
  ...contentDb,
  units: { ...contentDb.units, ...testUnits },
  abilities: { ...contentDb.abilities, t_noop: noop, t_zap: zap },
  // Inert faction for test units, so faction bonuses never leak into item and formula tests.
  traits: {
    ...contentDb.traits,
    t_neutral: {
      id: 't_neutral',
      kind: 'faction',
      name: 'Neutral',
      thresholds: [{ count: 11, appliesTo: 'members', description: 'Nothing.' }],
    },
  },
};

type BattleCfg = GameConfig['battle'];

/** A context whose battle config is patched (spec 0034: turn the damage range or crits up or off). */
export function ctxWithBattle(
  battle: Partial<Omit<BattleCfg, 'defaultStats'>>,
  stats: Partial<BattleCfg['defaultStats']> = {},
  db: ContentDb = testDb,
): GameCtx {
  const cfg: GameConfig = {
    ...config,
    battle: { ...config.battle, ...battle, defaultStats: { ...config.battle.defaultStats, ...stats } },
  };
  return { content: buildContentIndex(db, cfg), config: cfg };
}

/** No damage range and no crits: every hit is exact, for tests that check exact numbers. */
export const exactCtx = (db: ContentDb = testDb): GameCtx =>
  ctxWithBattle({ damageSpread: 0 }, { critChance: 0 }, db);

export const ctx: GameCtx = exactCtx();

export function setup(
  def: string,
  x: number,
  y: number,
  extra: Partial<BattleUnitSetup> = {},
): BattleUnitSetup {
  return { def, items: [], cell: { x, y }, ...extra };
}

export function battle(
  player: BattleUnitSetup[],
  enemy: BattleUnitSetup[],
  seed = 1,
  c: GameCtx = ctx,
): BattleResult {
  const input: BattleInput = { seed, player, enemy };
  return simulate(input, c);
}

export function eventsOf<T extends BattleEvent['type']>(
  r: BattleResult,
  type: T,
): Extract<BattleEvent, { type: T }>[] {
  return r.events.filter((e): e is Extract<BattleEvent, { type: T }> => e.type === type);
}

/** Uid of the first spawned unit with this def on this team. */
export function uidOf(r: BattleResult, def: string, team: 'player' | 'enemy' = 'player'): number {
  const e = eventsOf(r, 'unitSpawned').find((s) => s.def === def && s.team === team);
  if (!e) throw new Error(`no ${team} ${def}`);
  return e.uid;
}

/** A `localStorage` in memory; it refuses texts longer than `room`. */
export function fakeStorage(kept = new Map<string, string>(), room = Infinity): Storage {
  return {
    get length() {
      return kept.size;
    },
    key: (i) => [...kept.keys()][i] ?? null,
    getItem: (k) => kept.get(k) ?? null,
    setItem: (k, v) => {
      if (v.length > room) throw new Error('full');
      kept.set(k, v);
    },
    removeItem: (k) => void kept.delete(k),
    clear: () => kept.clear(),
  };
}

type Bridge = Parameters<typeof createDesktopPlatform>[0];

/** The desktop shell as the page sees it, saying yes to everything and offline. */
export const fakeBridge = (more: Partial<Bridge> = {}): Bridge => ({
  write: () => Promise.resolve(),
  unlock: () => Promise.resolve(),
  presence: () => Promise.resolve(),
  boardSubmit: () => Promise.resolve('offline'),
  boardRead: () => Promise.resolve('offline'),
  ...more,
});
