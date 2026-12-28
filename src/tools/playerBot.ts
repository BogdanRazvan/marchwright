/**
 * The player bot: it plays the way the user does (2026-12-27), through the same applyAction() the UI uses and with
 * nothing a player can't see. Its rules, in the user's order:
 *   1. A board slot whenever it can pay for one, except on the first floor.
 *   2. Units that switch on faction and class bonuses.
 *   3. Copies that evolve what it has. A unit it wants and can't pay for yet: it locks the row.
 *   4. As much gold as the road offers, all of it spent on the warband.
 *   5. Every ranged unit stands where an enemy is already in reach.
 *   6. Items are bought only with more than `ITEM_GOLD` gold.
 *   7. Meals only when nearly dead and rich. A 2★ common or rare whose copies stopped turning up gives way to
 *      unique and legendary units.
 *   8. Mana for the casters, defence for the Vanguards, damage for the Marksmen and Blades.
 * And from the user's winning runs (their run history, 2026-12-27): a few lines taken deep, few Vanguards, a fight on
 * most free floors, elites as soon as it can beat them, items piled on its best units, and pits drafted as a team.
 * The other minigames, quests, bands, sieges and prizes are played by the plain bot (`botStep`).
 */
import {
  applyAction,
  autoPlace,
  boardUnits,
  benchUnits,
  BOARD_W,
  canAcquire,
  cheb,
  choices,
  COLUMN_ORDER,
  copiesToEvolve,
  craftOptions,
  currentAct,
  draftDone,
  eventChoices,
  freeBenchIndex,
  isPlayerCell,
  localFloor,
  nextSlotPrice,
  pickable,
  pitBets,
  pitPickBlocked,
  placeable,
  PLAYER_ROWS,
  previewEquip,
  recipeFor,
  sellValue,
  teamPower,
  teamSize,
  terrainAt,
  tollBlocked,
  tollTo,
  traitLevel,
  traitsOf,
  type BattleUnitSetup,
  type Cell,
  type EventChoice,
  type EventOutcome,
  type GameCtx,
  type ItemId,
  type MapNode,
  type OwnedUnit,
  type PlayerAction,
  type RunState,
  type TerrainGrid,
  type UnitDef,
  type UnitId,
  isCaster,
} from '../core';
import { openLines } from '../core/run/offers';
import { hasTrade } from '../core/run/smithy';
import { botStep, type BotLog } from './bot';

/** Rule 6: items are bought only while holding more than this. */
export const ITEM_GOLD = 15;
/** Rule 7: a meal only at this much health or less, holding at least this much gold. */
export const MEAL = { health: 30, gold: 20 } as const;
/** Rule 7: a line is hard to find when its next evolution would take more recruit rows than this. */
export const HARD_TO_FIND_ROWS = 25;

/** What the bot weighs, tuned with `npm run sim` (2026-12-27); most of these change little either way. */
const TUNE = {
  /** What an active bonus adds to the board, in % for each unit it needs, and what being on the way to one adds. */
  bonusPct: 6,
  towardsPct: 1.5,
  /** What copies held are worth, against the evolution they lead to. */
  copies: 0.7,
  /**
   * How much more a line counts once it has its 2★: a few lines taken deep beat many shallow ones. The user holds
   * spare 2★ copies from floor 6 on and has the first 3★ long before the first boss.
   */
  deep: 2,
  /** A stuck 2★'s worth on the board: a little less, so its replacement gets the slot sooner. */
  stuck: 0.85,
  /** What the board loses for each tank it is short of, one for every `tankPer` units (the user fields two or three). */
  tankPer: 6,
  noTankPct: 8,
  /** The gain, in `WORTH`, that makes a unit worth locking the row for. */
  lockGain: 1,
  /** Our warband over the enemies (`edge`) before the bot looks for elites, sieges and bounties. */
  strong: 1,
  /** What a battle and an elite it can beat are worth on the road, in gold: the user fights on most free floors. */
  battle: 20,
  elite: 30,
  /** What each item already carried takes off the next one's worth: near 1, the best unit gets them all. */
  stack: 0.9,
  /** In a pit's draft, how much taking a fighter from the other side counts. */
  deny: 0.5,
};

const ROLES = ['caster', 'tank', 'damage'] as const;
type Role = (typeof ROLES)[number];

function act(ctx: GameCtx, s: RunState, a: PlayerAction): RunState {
  const r = applyAction(ctx, s, a);
  if (!r.ok) throw new Error(`player bot action ${a.type} failed: ${r.error}`);
  return r.state;
}

const defOf = (ctx: GameCtx, id: UnitId): UnitDef => {
  const d = ctx.content.db.units[id];
  if (!d) throw new Error(`no unit ${id}`);
  return d;
};
const rootOf = (ctx: GameCtx, id: UnitId): UnitId => ctx.content.lineRoot.get(id) ?? id;
const floorOf = (s: RunState): number => {
  const at = 'node' in s.phase ? s.map.nodes[s.phase.node] : undefined;
  return (at?.site ? s.map.nodes[at.site.gate] : at)?.floor ?? s.map.firstFloor ?? 1;
};

/** Rule 8: whom an item is for. */
export function roleOf(d: UnitDef): Role {
  if (isCaster(d)) return 'caster';
  if (d.class === 'vanguard') return 'tank';
  if (d.class) return 'damage';
  return d.styles[0] === 'tank' ? 'tank' : d.styles[0] === 'dps' ? 'damage' : 'caster';
}

// ------------------------------------------------------------------ what a warband is worth

/** Recruit rows until this line has shown `copies` more of its unit, at this floor's odds. */
function rowsFor(ctx: GameCtx, s: RunState, root: UnitId, copies: number): number {
  const rarity = defOf(ctx, root).rarity;
  const odds = ctx.config.economy.rarityOdds;
  const row = odds[Math.min(odds.length, floorOf(s)) - 1] ?? [];
  const total = row.reduce((a, b) => a + b, 0);
  const same = openLines(ctx, s).filter((id) => defOf(ctx, id).rarity === rarity).length;
  if (!s.pool.lines.includes(root) || !row[rarity - 1]) return Infinity;
  const perRow = (ctx.config.economy.recruit.offerSize * (row[rarity - 1] ?? 0)) / total / Math.max(1, same);
  return copies / perRow;
}

/** Copies of its 1★ unit a line still needs for its next evolution past `def`, with those held counted. */
function copiesLeft(ctx: GameCtx, defs: readonly UnitId[], def: UnitId): number {
  const d = defOf(ctx, def);
  if (!d.evolvesInto.length) return Infinity;
  const root = rootOf(ctx, def);
  const first = copiesToEvolve(ctx, root);
  const ones = defs.filter((x) => x === root).length;
  if (d.stars === 1) return Math.max(0, first - ones);
  const twos = defs.filter((x) => x === def).length;
  return Math.max(0, first * (copiesToEvolve(ctx, def) - twos) - ones);
}

/** Rule 7: a 2★ common or rare whose third star is too far off. */
export function isStuck(ctx: GameCtx, s: RunState, defs: readonly UnitId[], def: UnitId): boolean {
  const d = defOf(ctx, def);
  return (
    d.stars === 2 &&
    d.rarity <= 2 &&
    d.evolvesInto.length > 0 &&
    rowsFor(ctx, s, rootOf(ctx, def), copiesLeft(ctx, defs, def)) > HARD_TO_FIND_ROWS
  );
}

/**
 * What a unit is worth in a fight, by stars and rarity, against a common 1★: 1★ and 2★ are the averages of the fitted
 * strengths in `docs/playtest/match-model.json` (2026-12-27), 3★ goes on by the growth in health and damage. Price
 * says little here: a unique 1★ costs three commons and fights like one and a half.
 */
const WORTH: readonly (readonly number[])[] = [
  [1, 1.25, 1.4, 2.4],
  [3.3, 4.7, 7, 11],
  [14, 19, 28, 45],
];
const worth = (d: UnitDef): number => WORTH[Math.min(d.stars, WORTH.length) - 1]?.[d.rarity - 1] ?? d.cost;

/** A board's worth: its units, more for each bonus switched on, less without a front line. */
function boardWorth(ctx: GameCtx, units: readonly { d: UnitDef; w: number }[]): number {
  let raw = 0;
  let front = 0;
  const lines = new Set<string>();
  const count = new Map<string, number>();
  for (const { d, w } of units) {
    raw += w;
    if (roleOf(d) === 'tank') front++;
    const root = rootOf(ctx, d.id);
    if (lines.has(root) || d.unaligned) continue;
    lines.add(root);
    for (const t of traitsOf(d)) count.set(t, (count.get(t) ?? 0) + 1);
  }
  let pct = 0;
  const rule = ctx.warlord?.traits;
  for (const [id, n] of count) {
    const t = ctx.content.db.traits[id];
    if (!t) continue;
    const own = traitLevel(t, n);
    const more = rule && t.kind === 'faction' && n >= rule.from ? traitLevel(t, n + rule.plus) : own;
    const level = Math.max(own, more);
    pct += (t.thresholds[level]?.count ?? 0) * TUNE.bonusPct;
    const next = t.thresholds[level + 1];
    if (next) pct += Math.min(n, next.count) * (n / next.count) * TUNE.towardsPct;
  }
  // A tank for every four units, or the ranged ones are reached at once.
  const missing = Math.max(0, Math.ceil(units.length / TUNE.tankPer) - front);
  return raw * (1 + pct / 100) * (1 - (TUNE.noTankPct / 100) * missing);
}

/** The best board out of these units (indexes into `defs`): the strongest, then swaps while they help. */
function bestBoard(ctx: GameCtx, s: RunState, defs: readonly UnitId[]): { at: number[]; worth: number } {
  const max = teamSize(ctx, s);
  const all = defs.map((id) => {
    const d = defOf(ctx, id);
    return { d, w: worth(d) * (isStuck(ctx, s, defs, id) ? TUNE.stuck : 1) };
  });
  const order = all.map((_, i) => i).sort((a, b) => (all[b]?.w ?? 0) - (all[a]?.w ?? 0) || a - b);
  const pick = (at: readonly number[]): { d: UnitDef; w: number }[] =>
    at.flatMap((i) => (all[i] ? [all[i]] : []));
  let at = order.slice(0, max);
  let best = boardWorth(ctx, pick(at));
  for (let pass = 0; pass < 4; pass++) {
    let better: number[] | null = null;
    const bench = order.filter((i) => !at.includes(i));
    const tried = new Set<string>();
    for (const b of bench) {
      if (tried.has(defs[b] ?? '')) continue;
      tried.add(defs[b] ?? '');
      for (let k = 0; k < at.length; k++) {
        const next = at.map((x, i) => (i === k ? b : x));
        const w = boardWorth(ctx, pick(next));
        if (w > best + 1e-9) {
          best = w;
          better = next;
        }
      }
    }
    if (!better) break;
    at = better;
  }
  return { at, worth: best };
}

/** The whole warband's worth: its best board, plus what the copies it holds may still become. */
function warbandWorth(ctx: GameCtx, s: RunState, defs: readonly UnitId[]): number {
  let total = bestBoard(ctx, s, defs).worth;
  for (const def of new Set(defs)) {
    const d = defOf(ctx, def);
    const into = d.evolvesInto[0];
    if (!into) continue;
    // A line that has its 2★ counts its loose copies there, towards the third star.
    if (
      d.stars === 1 &&
      defs.some((x) => x !== def && rootOf(ctx, x) === def && defOf(ctx, x).evolvesInto[0])
    )
      continue;
    const root = rootOf(ctx, def);
    const first = copiesToEvolve(ctx, root);
    const need = d.stars === 1 ? first : first * copiesToEvolve(ctx, def);
    const left = copiesLeft(ctx, defs, def);
    const rows = rowsFor(ctx, s, root, left);
    const likely = Math.min(1, HARD_TO_FIND_ROWS / Math.max(1, rows));
    // One copy of a 1★ leads nowhere yet.
    const have = (need - left - (d.stars === 1 ? 1 : first)) / need;
    total +=
      (d.stars === 1 ? 1 : TUNE.deep) *
      TUNE.copies *
      likely *
      Math.max(0, have) *
      (worth(defOf(ctx, into)) - worth(d) / 2);
  }
  return total;
}

/** The warband after one more `def`, evolved as far as it goes. */
function withUnit(ctx: GameCtx, defs: readonly UnitId[], def: UnitId): UnitId[] {
  let out = [...defs, def];
  for (;;) {
    const id = out.find((x) => {
      const n = out.filter((y) => y === x).length;
      return defOf(ctx, x).evolvesInto.length > 0 && n >= copiesToEvolve(ctx, x);
    });
    if (id === undefined) return out;
    let gone = copiesToEvolve(ctx, id);
    out = [...out.filter((x) => x !== id || gone-- <= 0), defOf(ctx, id).evolvesInto[0] as UnitId];
  }
}

/** The unit the warband misses least. */
function leastMissed(ctx: GameCtx, s: RunState, units: readonly OwnedUnit[]): OwnedUnit | undefined {
  const defs = units.map((u) => u.def);
  const seen = new Map<UnitId, number>();
  let best: { u: OwnedUnit; w: number } | undefined;
  units.forEach((u, i) => {
    if (u.slot.kind === 'board' && units.some((x) => x.slot.kind === 'bench')) return;
    const w =
      seen.get(u.def) ??
      warbandWorth(
        ctx,
        s,
        defs.filter((_, k) => k !== i),
      );
    seen.set(u.def, w);
    if (!best || w > best.w) best = { u, w };
  });
  return best?.u;
}

interface Plan {
  readonly index: number;
  readonly gain: number;
  /** Benched units sold first, for the gold or the room. */
  readonly sell: readonly OwnedUnit[];
  /** What it still costs over the gold in hand. */
  readonly short: number;
}

/** What each unit on sale would add to the warband, best first; those that add nothing are left out. */
function plans(
  ctx: GameCtx,
  s: RunState,
  offers: readonly { readonly id: UnitId; readonly cost: number; readonly sold: boolean }[],
): Plan[] {
  const now = warbandWorth(
    ctx,
    s,
    s.units.map((u) => u.def),
  );
  const out: Plan[] = [];
  offers.forEach((o, index) => {
    if (o.sold) return;
    const sell: OwnedUnit[] = [];
    let left = [...s.units];
    let gold = s.gold;
    // Selling pays a unit's full worth back: trading one that does nothing for one that does is free.
    let room = canAcquire(ctx, s, o.id);
    for (let i = 0; i < 4 && (!room || gold < o.cost); i++) {
      const bench = left.filter((u) => u.slot.kind === 'bench' && u.def !== o.id);
      const u = bench.length ? leastMissed(ctx, s, left) : undefined;
      if (!u || u.slot.kind !== 'bench' || u.def === o.id) break;
      sell.push(u);
      left = left.filter((x) => x !== u);
      gold += sellValue(ctx, u.def);
      room = true;
    }
    if (!room) return;
    const short = Math.max(0, o.cost - gold);
    const kept = short > 0 ? s.units : left;
    const after = warbandWorth(
      ctx,
      s,
      withUnit(
        ctx,
        kept.map((u) => u.def),
        o.id,
      ),
    );
    if (after > now + 0.05 * o.cost)
      out.push({ index, gain: after - now, sell: short > 0 ? [] : sell, short });
  });
  return out.sort((a, b) => b.gain - a.gain || a.index - b.index);
}

const sellAll = (ctx: GameCtx, s: RunState, units: readonly OwnedUnit[]): RunState =>
  units.reduce((st, u) => act(ctx, st, { type: 'sellUnit', uid: u.uid }), s);

// ------------------------------------------------------------------ recruiting (rules 1 to 4)

/** Whether an inn, with its board slot, is one step ahead. */
const innAhead = (s: RunState, node: string): boolean =>
  (s.map.nodes[node]?.next ?? []).some((id) => s.map.nodes[id]?.type === 'inn');

function recruit(ctx: GameCtx, s: RunState, log: BotLog): RunState {
  const node = s.phase.kind === 'prepare' ? s.phase.node : '';
  const boss = s.map.nodes[node]?.type === 'boss';
  const reroll = ctx.config.economy.recruit.rerollCost;
  let st = s;
  for (let guard = 0; guard < 200; guard++) {
    // Rule 1: the slot first.
    const price = nextSlotPrice(ctx, st);
    if (price !== null && floorOf(st) > 1 && st.gold >= price) {
      st = act(ctx, st, { type: 'buySlot' });
      continue;
    }
    const row = st.recruitRow;
    if (!row) break;
    const wanted = plans(ctx, st, row.offers);
    const buy = wanted.find((p) => p.short === 0);
    const id = buy && row.offers[buy.index]?.id;
    if (buy && id) {
      st = act(ctx, sellAll(ctx, st, buy.sell), { type: 'recruitBuy', index: buy.index });
      log.picks.push(id);
      continue;
    }
    // Rule 3: what it wants and can't pay for waits on a locked row.
    const wait = wanted[0];
    if (wait && wait.gain >= TUNE.lockGain && !boss) {
      if (!row.locked) st = act(ctx, st, { type: 'recruitLock' });
      break;
    }
    // Rule 4: the rest looks for more, but for the slot of an inn just ahead.
    const keep = !boss && innAhead(st, node) ? ctx.config.places.inn.slotPrice : 0;
    if (st.gold - reroll < keep || st.gold < reroll + 1) break;
    st = act(ctx, st, { type: 'recruitReroll' });
  }
  return st;
}

// ------------------------------------------------------------------ placement (rule 5)

/**
 * A cell for each unit against these enemies: ranged units as far back as still leaves an enemy in reach, the
 * fewest cells to choose from first; Vanguards in the middle of the front row, the other melee beside them.
 */
export function placeAgainst(
  ctx: GameCtx,
  units: readonly { readonly def: UnitId; readonly items: readonly ItemId[] }[],
  enemy: readonly Pick<BattleUnitSetup, 'cell'>[],
  terrain?: TerrainGrid,
): Cell[] {
  const cells = PLAYER_ROWS.flatMap((y) =>
    COLUMN_ORDER.filter((x) => placeable(terrainAt(terrain, x, y))).map((x) => ({ x, y })),
  );
  const front = PLAYER_ROWS[0] ?? 0;
  const mid = enemy.length ? enemy.reduce((n, e) => n + e.cell.x, 0) / enemy.length : (BOARD_W - 1) / 2;
  const near = (c: Cell): number => enemy.reduce((n, e) => Math.min(n, cheb(c, e.cell)), Infinity);
  const info = units.map((u, i) => {
    const d = defOf(ctx, u.def);
    const melee = d.stats.range <= 1;
    const range =
      d.stats.range +
      (melee ? 0 : u.items.reduce((n, id) => n + (ctx.content.db.items[id]?.stats.flat?.range ?? 0), 0));
    const least = d.stats.minRange ?? 0;
    const reach = (c: Cell): boolean =>
      enemy.some((e) => cheb(c, e.cell) <= range && cheb(c, e.cell) >= least);
    // Healers follow their own line: they need the front row in reach, not the enemy.
    const heals = d.targeting === 'allies';
    const good = melee ? [] : cells.filter((c) => (heals ? c.y - front <= range : reach(c)));
    return { i, melee, tank: roleOf(d) === 'tank', good };
  });
  const out: Cell[] = [];
  const used = new Set<string>();
  const take = (i: number, from: readonly Cell[], cost: (c: Cell) => number): void => {
    let best: Cell | undefined;
    for (const c of from) if (!used.has(`${c.x},${c.y}`) && (!best || cost(c) < cost(best))) best = c;
    if (!best) throw new Error('player bot: no free cell');
    used.add(`${best.x},${best.y}`);
    out[i] = best;
  };
  const free = (from: readonly Cell[]): boolean => from.some((c) => !used.has(`${c.x},${c.y}`));
  const aside = (c: Cell): number => Math.abs(c.x - mid);
  for (const r of info.filter((x) => !x.melee).sort((a, b) => a.good.length - b.good.length || a.i - b.i))
    if (free(r.good)) take(r.i, r.good, (c) => -10 * c.y + aside(c));
    else take(r.i, cells, (c) => 10 * near(c) + (c.y === front ? 5 : 0) + aside(c) / 10);
  for (const m of info.filter((x) => x.melee).sort((a, b) => +b.tank - +a.tank || a.i - b.i))
    take(m.i, cells, (c) => 10 * (c.y - front) + aside(c));
  return out;
}

/** Field the best board and stand it against the enemy on screen. */
export function field(ctx: GameCtx, s: RunState): RunState {
  const ph = s.phase;
  if (ph.kind !== 'prepare') return s;
  const best = bestBoard(
    ctx,
    s,
    s.units.map((u) => u.def),
  );
  const chosen = best.at.flatMap((i) => (s.units[i] ? [s.units[i]] : []));
  const uids = new Set(chosen.map((u) => u.uid));
  let st = s;
  // Off the board first: swap each unit that leaves with one that comes in, then the rest to free cells.
  const leaving = boardUnits(s).filter((u) => !uids.has(u.uid));
  const coming = chosen.filter((u) => u.slot.kind === 'bench');
  for (const u of leaving) {
    const c = coming.shift();
    const index = freeBenchIndex(ctx, st);
    if (c) st = act(ctx, st, { type: 'moveUnit', uid: c.uid, to: u.slot });
    else if (index !== null)
      st = act(ctx, st, { type: 'moveUnit', uid: u.uid, to: { kind: 'bench', index } });
  }
  for (const u of coming) {
    const taken = new Set(
      boardUnits(st).flatMap((x) => (x.slot.kind === 'board' ? [`${x.slot.x},${x.slot.y}`] : [])),
    );
    const cell = PLAYER_ROWS.flatMap((y) => COLUMN_ORDER.map((x) => ({ x, y }))).find(
      (c) =>
        isPlayerCell(c.x, c.y) && placeable(terrainAt(ph.terrain, c.x, c.y)) && !taken.has(`${c.x},${c.y}`),
    );
    if (cell) st = act(ctx, st, { type: 'moveUnit', uid: u.uid, to: { kind: 'board', ...cell } });
  }
  st = giveItems(ctx, st);
  const board = boardUnits(st);
  const cells = placeAgainst(ctx, board, ph.enemy, ph.terrain);
  board.forEach((u, i) => {
    const c = cells[i];
    if (c) st = act(ctx, st, { type: 'moveUnit', uid: u.uid, to: { kind: 'board', x: c.x, y: c.y } });
  });
  return st;
}

// ------------------------------------------------------------------ items (rules 6 and 8)

/** One component's worth of each stat, and whom it is for (rule 8). */
const STAT_FOR: Readonly<Record<string, readonly [Role, number]>> = {
  'flat.attackDamage': ['damage', 12],
  'pct.attackDamage': ['damage', 15],
  'pct.attackSpeed': ['damage', 12],
  'flat.attackSpeed': ['damage', 0.12],
  'flat.critChance': ['damage', 0.15],
  'flat.critDamage': ['damage', 0.4],
  'flat.rampCap': ['damage', 40],
  'flat.range': ['damage', 1],
  'flat.armor': ['tank', 20],
  'flat.maxHp': ['tank', 150],
  'pct.maxHp': ['tank', 15],
  'flat.magicResist': ['tank', 20],
  'flat.dodgeChance': ['tank', 0.1],
  'flat.damageReductionFlat': ['tank', 10],
  'flat.manaFromDamageMult': ['tank', 1],
  'pct.manaGainMult': ['caster', 15],
  'flat.startingMana': ['caster', 15],
  'flat.doubleCastChance': ['caster', 0.2],
};

/** How well an item suits a role: its stats for that role, a little for the rest and for its effect. */
export function itemFit(ctx: GameCtx, id: ItemId, role: Role): number {
  const it = ctx.content.db.items[id];
  if (!it) return 0;
  let fit = 0;
  for (const kind of ['flat', 'pct'] as const)
    for (const [k, v] of Object.entries(it.stats[kind] ?? {})) {
      const [who, one] = STAT_FOR[`${kind}.${k}`] ?? ['damage', Infinity];
      fit += (v / one) * (who === role ? 1 : 0.25);
    }
  return fit + (it.tier - 1) * 0.4 + (it.relic ? 1 : 0);
}

/** The roles an item suits best (two when it is as good for either). */
const rolesFor = (ctx: GameCtx, id: ItemId): readonly Role[] => {
  const top = bestFit(ctx, id);
  return ROLES.filter((r) => itemFit(ctx, id, r) >= top - 0.01);
};

const bestFit = (ctx: GameCtx, id: ItemId): number => Math.max(...ROLES.map((r) => itemFit(ctx, id, r)));

/** Combine what combines, the best result for one role first, then hand every item to the unit it suits. */
function giveItems(ctx: GameCtx, s: RunState): RunState {
  const loose = s.inventory.length > 0 || benchUnits(s).some((u) => u.items.length > 0);
  if (!loose) return s;
  let st = s;
  for (const u of s.units)
    for (let i = u.items.length - 1; i >= 0; i--)
      st = act(ctx, st, { type: 'unequipItem', uid: u.uid, itemIndex: i });
  for (;;) {
    const best = craftOptions(ctx, st).sort((a, b) => bestFit(ctx, b.output) - bestFit(ctx, a.output))[0];
    if (!best) break;
    st = act(ctx, st, { type: 'craftItem', parts: best.parts });
  }
  for (let guard = 0; guard < 80; guard++) {
    let best: { index: number; uid: number; fuse: number | null; score: number } | undefined;
    const board = boardUnits(st);
    st.inventory.forEach((id, index) => {
      const roles = rolesFor(ctx, id);
      for (const u of board) {
        const p = previewEquip(ctx, st, id, u.uid);
        if (p.kind === 'blocked') continue;
        const d = defOf(ctx, u.def);
        // Its own kind of unit first, whatever the others are worth.
        const own = roles.includes(roleOf(d)) ? 1000 : 1;
        const score = own * itemFit(ctx, id, roleOf(d)) * worth(d) * TUNE.stack ** u.items.length;
        if (!best || score > best.score)
          best = {
            index,
            uid: u.uid,
            fuse: p.kind === 'fuse' ? (p.options[0]?.heldIndex ?? 0) : null,
            score,
          };
      }
    });
    if (!best) break;
    st = act(ctx, st, { type: 'equipItem', inventoryIndex: best.index, uid: best.uid, fuseWith: best.fuse });
  }
  return st;
}

/** What one more item is worth: for its best role, more when it combines with one held. */
function itemWorth(ctx: GameCtx, s: RunState, id: ItemId): number {
  const held = [...s.inventory, ...s.units.flatMap((u) => u.items)];
  const made = held.flatMap((h) => {
    const out = recipeFor(ctx.content, h, id);
    return out ? [bestFit(ctx, out) - bestFit(ctx, h)] : [];
  });
  return Math.max(bestFit(ctx, id), ...made);
}

const bestItem = (ctx: GameCtx, s: RunState, ids: readonly ItemId[]): number =>
  ids.reduce((b, id, i) => (itemWorth(ctx, s, id) > itemWorth(ctx, s, ids[b] ?? id) ? i : b), 0);

/** Rule 6: the best item on sale it can pay for, holding more than `ITEM_GOLD`. */
function itemToBuy(
  ctx: GameCtx,
  s: RunState,
  offers: readonly {
    readonly kind: string;
    readonly id: string;
    readonly price: number;
    readonly sold: boolean;
  }[],
): number | null {
  if (s.gold <= ITEM_GOLD) return null;
  const open = offers.flatMap((o, i) => (o.kind === 'item' && !o.sold && o.price <= s.gold ? [i] : []));
  const value = (i: number): number => itemWorth(ctx, s, offers[i]?.id ?? '');
  return open.sort((a, b) => value(b) - value(a) || a - b)[0] ?? null;
}

// ------------------------------------------------------------------ the road (rule 4)

/** Our board's worth over that of a fight here: `mult` times a battle's enemies, items and stats counted. */
export function edge(ctx: GameCtx, s: RunState, runFloor: number, mult = 1): number {
  const a = currentAct(ctx, s);
  const floor = localFloor(ctx, a.id, runFloor) - 1;
  const sc = a.scaling;
  // Items at the worth `unitPower` gives ours.
  const worn = 2 * ((sc.enemyItems[floor] ?? 0) + (mult > 1 ? sc.eliteItems : 0));
  const theirs = ((sc.battleBudget[floor] ?? 0) * mult + worn) * (sc.enemyStatMult[floor] ?? 1);
  return theirs > 0 ? teamPower(ctx, boardUnits(s)) / theirs : 1;
}

/** Roughly what a place is worth in gold, items and units, to this warband now. */
function placeWorth(ctx: GameCtx, s: RunState, n: MapNode): number {
  const elite = currentAct(ctx, s).scaling.eliteBudgetMult;
  const hurt = s.health < 50;
  switch (n.type) {
    case 'treasure':
      return 14;
    case 'battle':
      return edge(ctx, s, n.floor) < 1.2 && hurt ? TUNE.battle / 2 : TUNE.battle;
    case 'elite':
      return edge(ctx, s, n.floor, elite) >= TUNE.strong ? TUNE.elite : hurt ? -8 : 3;
    case 'siege':
      return edge(ctx, s, n.floor) >= TUNE.strong ? 26 : -4;
    case 'inn':
      return 10;
    case 'smithy':
      return hasTrade(ctx, s) ? 9 : 2;
    case 'hoard':
      return 10;
    case 'rest':
      return hurt ? 14 : 5;
    case 'excursion':
      return s.health > 50 ? 20 : 0;
    case 'detour':
      return s.health > ctx.config.detours.botMinHealth ? 5 : -10;
    case 'bounty':
      return edge(ctx, s, n.floor, elite) >= TUNE.strong ? 10 : 1;
    case 'boss':
      return 0;
    default:
      return 7;
  }
}

function road(ctx: GameCtx, s: RunState): RunState {
  if (s.site) return botStep(ctx, s, { picks: [] });
  const memo = new Map<string, number>();
  const from = s.path[s.path.length - 1];
  const onward = (id: string): number => {
    const hit = memo.get(id);
    if (hit !== undefined) return hit;
    const n = s.map.nodes[id];
    if (!n) return 0;
    const toll = (to: string): number => (n.tolls?.[to]?.amount ?? 0) * (s.health < 50 ? 0.8 : 0.3);
    // A gate leads back to where the march stood.
    const next = n.next.filter((to) => !s.map.nodes[to]?.site);
    const v =
      placeWorth(ctx, s, n) + (next.length ? Math.max(...next.map((to) => onward(to) - toll(to))) : 0);
    memo.set(id, v);
    return v;
  };
  const all = choices(s);
  const open = all.filter((id) => !tollBlocked(s, id));
  const here = (id: string): number => {
    const n = s.map.nodes[id];
    // The gate comes on top of whatever the road brings after it.
    const rest = n?.type === 'excursion' ? 100 * Math.sign(placeWorth(ctx, s, n) - 1) : 0;
    return onward(id) + rest - (from ? (tollTo(s, id)?.amount ?? 0) * (s.health < 50 ? 0.8 : 0.3) : 0);
  };
  const to = [...(open.length ? open : all)].sort((a, b) => here(b) - here(a) || (a < b ? -1 : 1))[0];
  return act(ctx, s, { type: 'chooseNode', node: to as string });
}

/** What an item of each tier would cost at a shop, about. */
const TIER_GOLD = [0, 5, 11, 20, 32];

/** An event card's outcome in gold. */
function outcomeGold(ctx: GameCtx, s: RunState, o: EventOutcome): number {
  const sum = (list: readonly EventOutcome[]): number => list.reduce((n, x) => n + outcomeGold(ctx, s, x), 0);
  const hp = s.health < 50 ? 0.7 : 0.3;
  switch (o.kind) {
    case 'gold':
      return o.amount;
    case 'health':
      return Math.min(o.amount, ctx.config.run.health - s.health) * hp;
    case 'item':
      return TIER_GOLD[ctx.content.db.items[o.item]?.tier ?? 1] ?? 5;
    case 'randomItem':
      return TIER_GOLD[o.tier] ?? 5;
    case 'randomUnit':
      return o.cost;
    case 'recruit':
      return ctx.content.db.units[o.unit]?.cost ?? 1;
    case 'boardStats':
      return 5;
    case 'bless':
      return o.picked ? 2 : o.trait ? 3 : 5;
    case 'gamble':
      return o.chance * sum(o.win) + (1 - o.chance) * sum(o.lose);
    case 'challenge':
      return o.foe ? 0.7 * sum(o.win) - 1 : edge(ctx, s, floorOf(s), o.budgetMult ?? 1) > 1 ? sum(o.win) : -6;
    case 'sellPicked':
      return o.bonus;
    case 'losePicked':
    case 'loseRandomBenchUnit':
      return -2;
    case 'copyPicked':
      return 6;
    // A god is worth more than its price late in a run; the one with a unit already gets stronger (spec 0173).
    case 'blessGod':
      return 40 + 10 * s.units.filter((u) => u.god === o.god).length;
    case 'replaceItem':
      return 5;
    case 'loseRandomItem':
      return -(TIER_GOLD[o.tier ?? 1] ?? 5);
    case 'peek':
      return 1;
    case 'omen':
      switch (o.omen.kind) {
        case 'harder':
          return o.omen.gold + (TIER_GOLD[o.omen.itemTier ?? 0] ?? 0) - 6;
        case 'foeJoins':
          return -3;
        case 'tithe':
          return ((o.omen.gold ?? 0) + (o.omen.health ?? 0) * hp) * o.omen.fights;
        case 'skip':
          return -8;
        case 'bossHp':
          return o.omen.pct * 0.5;
        case 'shopTax':
          return -2 * o.omen.gold * o.omen.visits;
      }
      return 0;
    default:
      return 0;
  }
}

function wayside(ctx: GameCtx, s: RunState, log: BotLog): RunState {
  const ph = s.phase;
  if (ph.kind !== 'event' || ph.chosen !== null) return botStep(ctx, s, log);
  if (ph.rolled && !['forge', 'crates', 'gods'].includes(ph.rolled.kind)) return botStep(ctx, s, log);
  const cards = eventChoices(ctx, s, ph);
  // A sealed crate is a guess, not a look inside.
  const value = (c: EventChoice): number =>
    c.sealed ? 7 : c.outcomes.reduce((n, o) => n + outcomeGold(ctx, s, o), 0) - (c.pay ?? 0);
  const order = cards.map((c, i) => ({ c, i, v: value(c) })).sort((a, b) => b.v - a.v || a.i - b.i);
  for (const { c, i } of order) {
    const units = c.pick ? pickable(ctx, s, c) : [];
    const gives = c.outcomes.some((o) => ['sellPicked', 'losePicked', 'gamble'].includes(o.kind));
    const sorted = [...units].sort(
      (a, b) => worth(defOf(ctx, b.def)) - worth(defOf(ctx, a.def)) || a.uid - b.uid,
    );
    const uid = (gives ? sorted[sorted.length - 1] : sorted[0])?.uid;
    const r = applyAction(ctx, s, { type: 'eventChoose', index: i, ...(uid !== undefined ? { uid } : {}) });
    if (r.ok) return r.state;
  }
  return act(ctx, s, { type: 'leaveNode' });
}

function inn(ctx: GameCtx, s: RunState, log: BotLog): RunState {
  const ph = s.phase;
  if (ph.kind !== 'inn') return s;
  if (!ph.slot.sold && s.gold >= ph.slot.price) return act(ctx, s, { type: 'innSlot' });
  const units = ph.offers.map((o) => ({ id: o.id, cost: o.price, sold: o.sold || o.kind !== 'unit' }));
  const buy = plans(
    ctx,
    s,
    units.map((u) => (u.sold ? { ...u, id: '' } : u)),
  ).find((p) => p.short === 0);
  if (buy) {
    log.picks.push(units[buy.index]?.id ?? '');
    return act(ctx, sellAll(ctx, s, buy.sell), { type: 'innBuy', index: buy.index });
  }
  // Rule 7: nearly dead and rich.
  if (s.health <= MEAL.health && s.gold >= MEAL.gold) return act(ctx, s, { type: 'innEat', meals: 1 });
  const item = itemToBuy(ctx, s, ph.offers);
  if (item !== null) return act(ctx, s, { type: 'innBuy', index: item });
  return act(ctx, s, { type: 'leaveNode' });
}

// ------------------------------------------------------------------ the Fighting Pit

/** The pit's draft as the user plays it: fighters that make a team, taken with an eye on what the other side wants. */
function pit(ctx: GameCtx, s: RunState, log: BotLog): RunState {
  const ph = s.phase;
  if (ph.kind !== 'minigame' || ph.setup.game !== 'pit') return botStep(ctx, s, log);
  const { setup, state } = ph;
  const d = state.draft;
  if (state.stage === 'done') return botStep(ctx, s, log);
  if (!state.bet || !d)
    return act(ctx, s, {
      type: 'pitBet',
      bet: Math.max(
        ...pitBets(ctx, s.gold)
          .filter((b) => !b.blocked)
          .map((b) => b.bet),
      ),
    });
  const team = (at: readonly number[]): { d: UnitDef; w: number }[] =>
    at.map((i) => {
      const def = defOf(ctx, setup.fighters[i] ?? '');
      return { d: def, w: worth(def) };
    });
  if (!draftDone(setup, d)) {
    const mine = team(d.you.fighters);
    const theirs = team(d.them.fighters);
    const adds = (to: typeof mine, i: number): number =>
      boardWorth(ctx, [...to, ...team([i])]) - boardWorth(ctx, to);
    const mean = team(setup.fighters.map((_, i) => i)).reduce((n, u) => n + u.w, 0) / setup.fighters.length;
    const options = [
      ...setup.fighters.map((_, index) => ({
        kind: 'fighter' as const,
        index,
        v: adds(mine, index) + TUNE.deny * adds(theirs, index),
      })),
      // An item is worth a share of the fighter that carries it.
      ...setup.items.map((id, index) => ({ kind: 'item' as const, index, v: 0.2 * mean * bestFit(ctx, id) })),
    ].filter((o) => pitPickBlocked(setup, d, 'you', o.kind, o.index) === null);
    const best = options.reduce((a, b) => (b.v > a.v ? b : a));
    return act(ctx, s, { type: 'pitPick', kind: best.kind, index: best.index });
  }
  const fighters = team(d.you.fighters);
  const items: number[][] = fighters.map(() => []);
  d.you.items.forEach((at, k) => {
    const id = setup.items[at] ?? '';
    const value = (i: number): number =>
      (items[i]?.length ?? 0) >= ctx.config.run.itemSlots
        ? -1
        : itemFit(ctx, id, roleOf(fighters[i]!.d)) * fighters[i]!.w * 0.9 ** items[i]!.length;
    items[fighters.reduce((b, _, i) => (value(i) > value(b) ? i : b), 0)]?.push(k);
  });
  // It does not see where they stand, but everyone lines up the same way.
  const foes = autoPlace(
    ctx,
    d.them.fighters.map((i) => setup.fighters[i] ?? ''),
    'enemy',
  );
  const cells = placeAgainst(
    ctx,
    fighters.map((f) => ({ def: f.d.id, items: [] })),
    foes.map((cell) => ({ cell })),
  );
  return act(ctx, s, { type: 'pitFight', cells, items });
}

/** One decision. Returns the next state. */
export function playerStep(ctx: GameCtx, s: RunState, log: BotLog): RunState {
  if (s.evolution) return botStep(ctx, s, log);
  const ph = s.phase;
  switch (ph.kind) {
    case 'map':
      return road(ctx, s);
    case 'prepare': {
      const ev = ph.fightEvent;
      if (ev?.kind === 'traveler' && ev.side === 'ask')
        return act(ctx, s, { type: 'travelerChoose', hire: s.gold >= ev.price });
      return act(ctx, field(ctx, recruit(ctx, s, log)), { type: 'startBattle' });
    }
    case 'event':
      return wayside(ctx, s, log);
    case 'inn':
      return inn(ctx, s, log);
    case 'spoils':
      return act(ctx, s, { type: 'pickItem', index: bestItem(ctx, s, ph.items) });
    case 'smithy':
      return act(
        ctx,
        s,
        ph.offers.length
          ? { type: 'smithyTrade', index: bestItem(ctx, s, ph.offers) }
          : { type: 'leaveNode' },
      );
    case 'treasure': {
      // The gold while a slot is still to be bought with it, the item after that.
      const price = nextSlotPrice(ctx, s);
      return price !== null && s.gold < price && s.gold + ph.gold >= price
        ? act(ctx, s, { type: 'takeTreasureGold' })
        : act(ctx, s, { type: 'pickItem', index: bestItem(ctx, s, ph.items) });
    }
    case 'minigame':
      return pit(ctx, s, log);
    default:
      return botStep(ctx, s, log);
  }
}
