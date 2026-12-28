import { localFloor } from './acts';
import type { BattleUnitSetup, Team } from '../battle/types';
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import type { Cell, ItemId, UnitId } from '../ids';
import type { MapNode } from '../map/types';
import type { Rng } from '../rng';
import type { StatMods } from '../stats';
import { isCaster, unitValue } from '../units';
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

/** The floor's scaling and what the trial adds on top of it (spec 0162), `ownPct` for its kind of place. */
export function enemyBonus(ctx: GameCtx, act: ActDef, floor: number, ownPct = 0): StatMods {
  const base = scalingBonus(act, floor).pct?.maxHp ?? 0;
  const tougher = (1 + ctx.config.run.enemyPct.all / 100) * (1 + ownPct / 100);
  const pct = Math.round((100 + base) * tougher - 100);
  return pct === 0 ? {} : { pct: { maxHp: pct, attackDamage: pct } };
}

/** What an item is for, by its stats: one item can serve more than one kind of unit. */
function itemServes(ctx: GameCtx, id: ItemId, kind: 'tank' | 'caster' | 'damage'): boolean {
  const { flat = {}, pct = {} } = ctx.content.db.items[id]?.stats ?? {};
  if (kind === 'tank')
    return Boolean(flat.armor || flat.maxHp || flat.magicResist || flat.dodgeChance || pct.maxHp);
  if (kind === 'caster') return Boolean(pct.manaGainMult || flat.startingMana || flat.doubleCastChance);
  return Boolean(flat.attackDamage || pct.attackSpeed || flat.critChance || pct.attackDamage);
}

/** Vanguards hold the line, mystics and heralds cast, the rest deal damage; a unit without a class goes by its first style. */
function itemKind(ctx: GameCtx, id: UnitId): 'tank' | 'caster' | 'damage' {
  const d = ctx.content.db.units[id];
  if (d?.class === 'vanguard' || (!d?.class && d?.styles[0] === 'tank')) return 'tank';
  return d && isCaster(d) && d.stats.maxMana > 0 ? 'caster' : 'damage';
}

/**
 * Deals `count` rolled items of a tier over a team, on top of what its units hold: one each from the most
 * valuable down, then round again, each an item that suits its holder and that it does not hold yet.
 * A tier between two mixes them: at 2.4, four in ten are tier 3, dealt first, and the rest tier 2.
 */
function dealItems(
  ctx: GameCtx,
  team: readonly { readonly def: UnitId; readonly items: ItemId[] }[],
  count: number,
  tier: number,
  rng: Rng,
): void {
  const low = Math.floor(tier);
  const pool = itemPool(ctx, low);
  const better = tier > low ? itemPool(ctx, low + 1) : [];
  const betterCount = Math.round(count * (tier - low));
  const value = (id: UnitId): number => {
    const d = ctx.content.db.units[id];
    return d ? unitValue(d) : 0;
  };
  const order = team
    .map((u, i) => ({ u, i, v: value(u.def) }))
    .sort((a, b) => b.v - a.v || a.i - b.i)
    .map((x) => x.u);
  let left = count;
  for (let round = 0; round < ctx.config.run.itemSlots; round++)
    for (const u of order) {
      if (left <= 0) return;
      if (u.items.length >= ctx.config.run.itemSlots) continue;
      const fresh = (count - left < betterCount ? better : pool).filter((id) => !u.items.includes(id));
      const kind = itemKind(ctx, u.def);
      const suits = fresh.filter((id) => itemServes(ctx, id, kind));
      const from = suits.length ? suits : fresh;
      if (!from.length) continue;
      u.items.push(rng.pick(from));
      left--;
    }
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
    /** No more than the floor's natural size, without the act's extra units. */
    readonly noExtraUnits?: true;
    /** At a boss (spec 0153): which one and its skills (default: the act's first, with its first three). */
    readonly boss?: BossPick;
  } = {},
): BattleUnitSetup[] {
  // The act's own tables are indexed by its local floor; team size grows with the run floor.
  const floor = localFloor(ctx, act.id, node.floor);
  // Trials toughen enemies on top of everything else (spec 0162).
  const { elite: elitePct, boss: bossExtra } = ctx.config.run.enemyPct;
  const own = node.type === 'elite' ? elitePct : node.type === 'boss' ? bossExtra : 0;
  const bonus = enemyBonus(ctx, act, floor, own);
  const itemCount =
    (act.scaling.enemyItems[floor - 1] ?? 0) + (node.type === 'elite' ? act.scaling.eliteItems : 0);
  const itemTier = act.scaling.itemTier[floor - 1] ?? 1;
  const withBonus = (s: Omit<BattleUnitSetup, 'bonus'>): BattleUnitSetup => (bonus.pct ? { ...s, bonus } : s);

  if (node.type === 'boss') {
    const boss = opts.boss?.boss ?? act.bosses[0];
    if (!boss) throw new Error(`act ${act.id} has no boss`);
    const skills = opts.boss?.skills;
    const list: { def: UnitId; items: ItemId[]; skills?: readonly string[] }[] = [
      { def: boss.unit, items: [...boss.items], ...(skills ? { skills } : {}) },
      ...unlockedFoes(ctx, boss.escort).map((def) => ({ def, items: [] as ItemId[] })),
    ];
    dealItems(ctx, list, itemCount, itemTier, rng);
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
  // Your natural size and the act's extra units, which stand in for the slots you buy (2026-12-27).
  const cap =
    teamSizeAt(ctx, node.floor) + (opts.noExtraUnits ? 0 : (act.scaling.extraUnits[floor - 1] ?? 0));
  const team: { def: UnitId; items: ItemId[] }[] = [];
  const valueOf = (id: UnitId): number => {
    const d = ctx.content.db.units[id];
    return d ? unitValue(d) : Infinity;
  };

  // Star caps for the floor (absent: none). Evolved means 2★ or above.
  const capAt = (table: readonly number[] | undefined): number =>
    table ? (table[floor - 1] ?? table[table.length - 1] ?? Infinity) : Infinity;
  const evolvedCap = capAt(act.scaling.evolvedCap) + (elite ? (act.scaling.eliteEvolvedBonus ?? 0) : 0);
  const threeStarCap = capAt(act.scaling.threeStarCap) + (elite ? (act.scaling.eliteThreeStarBonus ?? 0) : 0);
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
        team.push({ def: id, items: [] });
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
    if (cheapest) team.push({ def: cheapest, items: [] });
  }

  // A lighter fight (a siege's wall, a guard) carries fewer items too.
  dealItems(ctx, team, Math.round(itemCount * (opts.budgetMult ?? 1)), itemTier, rng);

  const cells = autoPlace(
    ctx,
    team.map((u) => u.def),
    'enemy',
    terrain,
  );
  return team.map((u, i) => withBonus({ ...u, cell: cells[i] as Cell }));
}
