import { localFloor } from './acts';
import type { BattleUnitSetup, Team } from '../battle/types';
import { recipeFor } from '../content';
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import type { Cell, ItemId, UnitId } from '../ids';
import type { MapNode } from '../map/types';
import type { Rng } from '../rng';
import type { StatMods } from '../stats';
import { unitValue } from '../units';
import type { BossPick } from './boss';
import { unlockedFoes } from './pool';
import { itemPool } from './offers';
import { teamSizeAt } from './roster';

import { COLUMN_ORDER, standRows } from '../board';
import { placeable, terrainAt, type TerrainGrid } from '../terrain';

/**
 * Where the computer stands a team: each unit as far back as it can and still attack the other side's front
 * line without a step (`standRows`), centred. The shortest reach picks first, so a longer one gives way.
 * Returns one cell per unit, in input order.
 */
export function autoPlace(ctx: GameCtx, defs: readonly UnitId[], team: Team, terrain?: TerrainGrid): Cell[] {
  const used = new Set<string>();
  const take = (order: readonly number[]): Cell => {
    for (const y of order)
      for (const x of COLUMN_ORDER) {
        const k = `${x},${y}`;
        // Never on river or rock (spec 0036).
        if (!used.has(k) && placeable(terrainAt(terrain, x, y))) {
          used.add(k);
          return { x, y };
        }
      }
    throw new Error('autoPlace: no free cell');
  };
  const out: Cell[] = [];
  defs
    .map((id, i) => ({ i, range: ctx.content.db.units[id]?.stats.range ?? 1 }))
    .sort((a, b) => a.range - b.range || a.i - b.i)
    .forEach(({ i, range }) => {
      out[i] = take(standRows(team, range));
    });
  return out;
}

export function scalingBonus(act: ActDef, floor: number): StatMods {
  const m = act.scaling.enemyStatMult[floor - 1] ?? 1;
  const pct = Math.round((m - 1) * 100);
  return pct === 0 ? {} : { pct: { maxHp: pct, attackDamage: pct } };
}

/** Pair up components into fused items where recipes exist, greedily. */
export function fuseGreedy(ctx: GameCtx, items: readonly ItemId[]): ItemId[] {
  const pool = items.slice();
  const out: ItemId[] = [];
  while (pool.length) {
    const a = pool.shift() as ItemId;
    const j = pool.findIndex((b) => recipeFor(ctx.content, a, b) !== undefined);
    if (j >= 0) {
      const b = pool.splice(j, 1)[0] as ItemId;
      out.push(recipeFor(ctx.content, a, b) as ItemId);
    } else out.push(a);
  }
  return out;
}

export function generateEnemies(
  ctx: GameCtx,
  act: ActDef,
  node: MapNode,
  rng: Rng,
  terrain?: TerrainGrid,
  /** A place's own fight (spec 0059): units drawn from `pool` instead of the act's, budget times `budgetMult`. */
  opts: {
    readonly pool?: readonly UnitId[];
    readonly budgetMult?: number;
    /** At a boss (spec 0153): which one and its skills (default: the act's first, with its first three). */
    readonly boss?: BossPick;
  } = {},
): BattleUnitSetup[] {
  const cfg = ctx.config;
  // The act's own tables are indexed by its local floor; team size grows with the run floor.
  const floor = localFloor(ctx, act.id, node.floor);
  // Trials toughen enemies on top of everything else (spec 0162).
  const { all, elite: elitePct, boss: bossExtra } = cfg.run.enemyPct;
  const own = node.type === 'elite' ? elitePct : node.type === 'boss' ? bossExtra : 0;
  const tougher = (1 + all / 100) * (1 + own / 100);
  const toughen = (pct: number): number => Math.round((100 + pct) * tougher - 100);
  const bossPct = toughen(scalingBonus(act, floor).pct?.maxHp ?? 0);
  const bonus: StatMods = bossPct === 0 ? {} : { pct: { maxHp: bossPct, attackDamage: bossPct } };
  const withBonus = (s: Omit<BattleUnitSetup, 'bonus'>): BattleUnitSetup => (bonus.pct ? { ...s, bonus } : s);

  if (node.type === 'boss') {
    const boss = opts.boss?.boss ?? act.bosses[0];
    if (!boss) throw new Error(`act ${act.id} has no boss`);
    const skills = opts.boss?.skills;
    const list: { def: UnitId; items: readonly ItemId[]; skills?: readonly string[] }[] = [
      { def: boss.unit, items: boss.items, ...(skills ? { skills } : {}) },
      ...unlockedFoes(ctx, boss.escort).map((def) => ({ def, items: [] as ItemId[] })),
    ];
    const cells = autoPlace(
      ctx,
      list.map((l) => l.def),
      'enemy',
      terrain,
    );
    return list.map((l, i) => withBonus({ ...l, cell: cells[i] as Cell }));
  }

  const elite = node.type === 'elite';
  // Only factions you have unlocked are fought (spec 0032).
  const pool = unlockedFoes(ctx, opts.pool ?? (elite ? act.elitePool : act.enemyPool));
  let budget =
    (act.scaling.battleBudget[floor - 1] ?? 0) *
    (elite ? act.scaling.eliteBudgetMult : 1) *
    (opts.budgetMult ?? 1);
  // Up to your natural size; slots bought with gold or at an inn stay your edge (spec 0099).
  const cap = teamSizeAt(ctx, node.floor);
  const team: { def: UnitId }[] = [];
  const valueOf = (id: UnitId): number => {
    const d = ctx.content.db.units[id];
    return d ? unitValue(d) : Infinity;
  };

  // Star caps for the floor (absent: none). Evolved means 2★ or above.
  const capAt = (table: readonly number[] | undefined): number =>
    table ? (table[floor - 1] ?? table[table.length - 1] ?? Infinity) : Infinity;
  const evolvedCap = capAt(act.scaling.evolvedCap) + (elite ? (act.scaling.eliteEvolvedBonus ?? 0) : 0);
  const threeStarCap = capAt(act.scaling.threeStarCap);
  const starsOf = (id: UnitId): number => ctx.content.db.units[id]?.stars ?? 1;
  /** Would the team stay inside the star caps with `add` joining (or replacing `remove`, an evolution)? */
  const fits = (add: UnitId, remove?: UnitId): boolean => {
    const at = (min: number, id?: UnitId): number => (id !== undefined && starsOf(id) >= min ? 1 : 0);
    const count = (min: number): number =>
      team.reduce((n, u) => n + at(min, u.def), 0) - at(min, remove) + at(min, add);
    return count(2) <= evolvedCap && count(3) <= threeStarCap;
  };

  for (let guard = 0; guard < 64; guard++) {
    if (team.length < cap) {
      const affordable = pool.filter((id) => valueOf(id) <= budget && fits(id));
      if (affordable.length) {
        const id = rng.pick(affordable);
        team.push({ def: id });
        budget -= valueOf(id);
        continue;
      }
    }
    // Team full (or nothing cheap left): evolve the cheapest affordable unit, picking its evolution at random.
    const upgrades = team
      .map((u, i) => {
        const options = ctx.content.db.units[u.def]?.evolvesInto ?? [];
        const into = options.length ? rng.pick(options) : null;
        return { i, into, cost: into ? valueOf(into) - valueOf(u.def) : Infinity };
      })
      .filter((x) => x.into !== null && x.cost <= budget && fits(x.into, team[x.i]?.def))
      .sort((a, b) => a.cost - b.cost || a.i - b.i);
    const up = upgrades[0];
    const unit = up ? team[up.i] : undefined;
    if (!up || !unit || !up.into) break;
    unit.def = up.into;
    budget -= up.cost;
  }
  if (team.length === 0) {
    const cheapest = pool.slice().sort((a, b) => valueOf(a) - valueOf(b))[0];
    if (cheapest) team.push({ def: cheapest });
  }

  // Elites carry items, given to their most valuable units first.
  const items: ItemId[][] = team.map(() => []);
  if (elite && act.scaling.eliteItems > 0) {
    const comps = itemPool(ctx, 1);
    const rolled = Array.from({ length: act.scaling.eliteItems }, () => rng.pick(comps));
    const fused = fuseGreedy(ctx, rolled);
    const order = team
      .map((u, i) => ({ i, v: valueOf(u.def) }))
      .sort((a, b) => b.v - a.v || a.i - b.i)
      .map((x) => x.i);
    let k = 0;
    for (const it of fused) {
      for (let tries = 0; tries < order.length; tries++) {
        const idx = order[(k + tries) % order.length] as number;
        const slot = items[idx];
        if (slot && slot.length < cfg.run.itemSlots) {
          slot.push(it);
          k = (k + tries + 1) % order.length;
          break;
        }
      }
    }
  }

  const cells = autoPlace(
    ctx,
    team.map((u) => u.def),
    'enemy',
    terrain,
  );
  // Budget the star caps left unspent toughens the team instead (2026-12-01), so a capped fight keeps
  // its weight without the 2★ wall.
  const spent = team.reduce((n, u) => n + valueOf(u.def), 0);
  const extra = Math.round(
    (100 * Math.max(0, budget) * (act.scaling.leftoverToStats ?? 0)) / Math.max(1, spent),
  );
  const base = scalingBonus(act, floor).pct?.maxHp ?? 0;
  const total = toughen(base + extra);
  const final: StatMods = total === 0 ? {} : { pct: { maxHp: total, attackDamage: total } };
  return team.map((u, i) => ({
    def: u.def,
    items: items[i] ?? [],
    cell: cells[i] as Cell,
    ...(final.pct ? { bonus: final } : {}),
  }));
}
