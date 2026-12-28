import { placeable, terrainAt, type TerrainGrid } from '../terrain';
import type { TraitRule } from '../config/types';
import type { GameCtx } from '../context';
import { cannonSpot, COLUMN_ORDER, isPlayerCell, PLAYER_ROWS } from '../board';
import { withGods } from '../gods';
import type { Cell, ItemId, TraitId, UnitId, UnitUid } from '../ids';
import type { RunState } from './types';
import type { StatMods } from '../stats';
import { addMods, atLevel } from '../scalar';
import { type ActiveTrait, teamTraits, unitValue } from '../units';
import { type Draft, fail } from './draft';
import { itemPool } from './offers';
import { stream } from './stream';
import type { Slot } from './types';

/** Floor whose team size applies right now: the current node's floor, or the next floor on the map. */
export function activeFloor(state: RunState): number {
  const ph = state.phase;
  if ('node' in ph) {
    const n = state.map.nodes[ph.node];
    // A place inside an excursion site counts as its gate's floor: the march doesn't move there (spec 0071).
    const at = n?.site ? state.map.nodes[n.site.gate] : n;
    return at?.floor ?? 1;
  }
  // Run floors: act 2's map starts at floor 16 (spec 0014).
  const first = state.map.firstFloor ?? 1;
  return first + Math.min(state.map.floors - 1, floorsWalked(state));
}

/** Floors marched on this act's map: the places walked, a detour not counted (spec 0096). */
export function floorsWalked(state: Pick<RunState, 'map' | 'path'>): number {
  return state.path.filter((id) => state.map.nodes[id]?.type !== 'detour').length;
}

export function teamSizeAt(ctx: GameCtx, floor: number): number {
  const t = ctx.config.run.teamSize;
  return Math.min(t.max, t.start + Math.floor((floor - 1) / t.everyFloors));
}

/**
 * Units allowed on the board: the natural size for the floor, slots bought with gold, and inn slots. Pass `floor`
 * while a place is being entered: the phase is still the map's then, which counts the floor after it.
 */
export function teamSize(ctx: GameCtx, state: RunState | Draft, floor = activeFloor(state)): number {
  const natural = Math.max(1, teamSizeAt(ctx, floor) + ctx.config.run.boardSlots);
  return natural + state.boughtSlots + state.innSlots;
}

export const boardUnits = <S extends RunState | Draft>(s: S): S['units'] =>
  s.units.filter((u) => u.slot.kind === 'board');

export const benchUnits = <S extends RunState | Draft>(s: S): S['units'] =>
  s.units.filter((u) => u.slot.kind === 'bench');

export function boardTraits(ctx: GameCtx, state: RunState): ReturnType<typeof teamTraits> {
  const board = boardUnits(state);
  return withGods(
    ctx.content,
    teamTraits(
      ctx.content,
      board.map((u) => u.def),
      ctx.warlord?.traits,
    ),
    board.map((u) => u.god),
  );
}

/** The counts a trait has tiers at. */
const countsOf = (ctx: GameCtx, id: TraitId): number[] =>
  (ctx.content.db.traits[id]?.thresholds ?? []).map((th) => th.count);

/**
 * The most each trait can count in this run: every line of the run's pool, plus any unit you own from
 * outside it, on the board at once. A trait no line has is missing.
 */
export function reachableTraits(ctx: GameCtx, state: RunState): ReadonlyMap<TraitId, number> {
  const { db, lineRoot } = ctx.content;
  const root = (id: UnitId): UnitId => lineRoot.get(id) ?? id;
  const lines = new Set([...state.pool.lines, ...state.units.map((u) => u.def)].map(root));
  const all = Object.keys(db.units).filter((id) => lines.has(root(id)));
  const most = new Map(teamTraits(ctx.content, all, ctx.warlord?.traits).map((t) => [t.trait, t.count]));
  // Any 3★ unit can be chosen (spec 0173): each of the run's gods can reach its top count.
  for (const g of state.gods ?? []) most.set(g, Math.max(0, ...countsOf(ctx, g)));
  return most;
}

export function slotEquals(a: Slot, b: Slot): boolean {
  if (a.kind === 'board' && b.kind === 'board') return a.x === b.x && a.y === b.y;
  if (a.kind === 'bench' && b.kind === 'bench') return a.index === b.index;
  return false;
}

export function freeBenchIndex(ctx: GameCtx, s: RunState | Draft): number | null {
  const used = new Set(s.units.flatMap((u) => (u.slot.kind === 'bench' ? [u.slot.index] : [])));
  for (let i = 0; i < ctx.config.run.benchSize; i++) if (!used.has(i)) return i;
  return null;
}

/** How many copies of `def` make its evolution. */
export const copiesToEvolve = (ctx: GameCtx, def: UnitId): number =>
  ctx.content.db.units[def]?.stars === 1 ? ctx.config.units.firstMergeCount : ctx.config.units.mergeCount;

/** True if adding `def` would trigger an evolution (so no free slot is needed). */
export function wouldMerge(ctx: GameCtx, s: RunState | Draft, def: UnitId): boolean {
  const d = ctx.content.db.units[def];
  if (!d || d.evolvesInto.length === 0) return false;
  const n = s.units.filter((u) => u.def === def).length;
  return n + 1 >= copiesToEvolve(ctx, def);
}

export function canAcquire(ctx: GameCtx, s: RunState | Draft, def: UnitId): boolean {
  return freeBenchIndex(ctx, s) !== null || wouldMerge(ctx, s, def);
}

/** Add a unit, then check for evolutions. New units go to the bench. Throws if there is no room. */
export function acquire(ctx: GameCtx, s: Draft, def: UnitId): void {
  if (!ctx.content.db.units[def]) fail(`unknown unit ${def}`);
  const bench = freeBenchIndex(ctx, s);
  const merging = wouldMerge(ctx, s, def);
  if (bench === null && !merging) fail('Bench is full: sell a unit first');
  // With no bench space, the new copy waits on a virtual slot (-1) until its evolution resolves.
  s.units.push({
    uid: s.nextUid++,
    def,
    items: [],
    bonus: {},
    slot: bench !== null ? { kind: 'bench', index: bench } : { kind: 'bench', index: -1 },
  });
  s.stats.unitsPicked.push(def);
  checkEvolutions(ctx, s);
}

/**
 * Find identical units that can evolve. One option evolves at once; several options
 * become a pending choice (s.evolution) that blocks every other action until chosen.
 */
export function checkEvolutions(ctx: GameCtx, s: Draft): void {
  while (!s.evolution) {
    const groups = new Map<UnitId, Draft['units']>();
    for (const u of s.units) groups.set(u.def, [...(groups.get(u.def) ?? []), u]);
    let found = false;
    for (const [def, g] of groups) {
      const options = ctx.content.db.units[def]?.evolvesInto ?? [];
      const mergeCount = copiesToEvolve(ctx, def);
      if (g.length < mergeCount || options.length === 0) continue;
      const uids = g
        .slice()
        .sort((a, b) => a.uid - b.uid)
        .slice(0, mergeCount)
        .map((u) => u.uid);
      found = true;
      if (options.length === 1) evolve(ctx, s, uids, options[0] as UnitId);
      else s.evolution = { from: def, uids, options: [...options] };
      break;
    }
    if (!found) break;
  }
  if (!s.evolution) placeVirtual(ctx, s);
}

export function chooseEvolution(ctx: GameCtx, s: Draft, index: number): void {
  const ev = s.evolution;
  if (!ev) fail('Nothing to evolve');
  const into = ev.options[index];
  if (into === undefined) fail('No such evolution');
  s.evolution = null;
  evolve(ctx, s, ev.uids, into);
  checkEvolutions(ctx, s);
}

/** Combine the given units into one `into` unit. Items are kept (overflow to inventory), bonuses summed. */
function evolve(ctx: GameCtx, s: Draft, uids: readonly UnitUid[], into: UnitId): void {
  const parts = s.units.filter((u) => uids.includes(u.uid)).sort((a, b) => a.uid - b.uid);
  // Keep a board unit if any, so the evolved unit stays where the player put it.
  const keeper =
    parts.find((u) => u.slot.kind === 'board') ??
    parts.find((u) => u.slot.kind === 'bench' && u.slot.index >= 0) ??
    parts[0];
  if (!keeper) fail('Evolution parts missing');
  const items: ItemId[] = parts.flatMap((u) => u.items);
  let bonus = {};
  for (const u of parts) bonus = addMods(bonus, u.bonus);
  const removed = new Set<UnitUid>(parts.filter((u) => u !== keeper).map((u) => u.uid));
  s.units = s.units.filter((u) => !removed.has(u.uid));
  // A blessing on one of the copies goes on with the unit they became.
  if (s.blessings)
    s.blessings = s.blessings.map((b) =>
      b.uid !== undefined && removed.has(b.uid) ? { ...b, uid: keeper.uid } : b,
    );
  keeper.def = into;
  keeper.items = items.slice(0, ctx.config.run.itemSlots);
  keeper.bonus = bonus;
  s.inventory.push(...items.slice(ctx.config.run.itemSlots));
  s.stats.unitsEvolved.push(into);
  // A unit that reaches 3★ brings a trophy (spec 0161), up to a few an act.
  const t = ctx.config.economy.trophy;
  if (ctx.content.db.units[into]?.stars === t.stars && (s.trophies?.length ?? 0) < t.perAct) {
    const pool = itemPool(ctx, t.tier);
    if (pool.length) {
      const id = stream(s, 'rewards', (r) => r.pick(pool));
      s.inventory.push(id);
      s.trophies = [...(s.trophies ?? []), id];
    }
  }
}

/** A unit still on the virtual slot goes to a free bench slot. */
function placeVirtual(ctx: GameCtx, s: Draft): void {
  for (const u of s.units) {
    if (u.slot.kind === 'bench' && u.slot.index < 0) {
      const i = freeBenchIndex(ctx, s);
      if (i === null) {
        // Its merge never came (a quest's evolution took one of the copies): with no room left it is paid
        // out, as failing here would block the evolution choice for good.
        s.units = s.units.filter((x) => x !== u);
        s.inventory.push(...u.items);
        s.gold += sellValue(ctx, u.def);
        continue;
      }
      u.slot = { kind: 'bench', index: i };
    }
  }
}

/** What a unit sells for: its cost, and never more than the copies it takes, or merging and selling would make gold. */
export function sellValue(ctx: GameCtx, def: UnitId): number {
  const d = ctx.content.db.units[def];
  if (!d) return 0;
  let copies = d.stars > 1 ? ctx.config.units.firstMergeCount : 1;
  for (let star = 3; star <= d.stars; star++) copies *= ctx.config.units.mergeCount;
  const root = ctx.content.db.units[ctx.content.lineRoot.get(def) ?? def];
  const value = Math.min(unitValue(d), unitValue(root ?? d) * copies);
  return Math.max(1, Math.round(value * ctx.config.units.goldPerCost * ctx.config.units.sellRefund));
}

/** Price of the next extra board slot, or null when no more can be bought. */
export function nextSlotPrice(ctx: GameCtx, s: RunState | Draft): number | null {
  return ctx.config.run.extraSlotPrices[s.boughtSlots] ?? null;
}

export function buySlot(ctx: GameCtx, s: Draft): void {
  const price = nextSlotPrice(ctx, s);
  if (price === null) fail('No more board slots to buy');
  if (s.gold < price) fail('Not enough gold');
  s.gold -= price;
  s.boughtSlots += 1;
}

export function sellUnit(ctx: GameCtx, s: Draft, uid: UnitUid): void {
  const u = s.units.find((x) => x.uid === uid);
  if (!u) fail('No such unit');
  if (s.units.length <= 1) fail('Cannot sell your last unit');
  s.gold += sellValue(ctx, u.def);
  s.inventory.push(...u.items);
  s.units = s.units.filter((x) => x.uid !== uid);
}

export { isPlayerCell };

export function moveUnit(ctx: GameCtx, s: Draft, uid: UnitUid, to: Slot): void {
  const u = s.units.find((x) => x.uid === uid);
  if (!u) fail('No such unit');
  if (to.kind === 'board' && !isPlayerCell(to.x, to.y)) fail('Not a player cell');
  // River and rock (spec 0036): only the ground of the battle being prepared counts.
  if (to.kind === 'board' && s.phase.kind === 'prepare' && !placeable(terrainAt(s.phase.terrain, to.x, to.y)))
    fail("You can't stand there");
  if (
    to.kind === 'bench' &&
    !(Number.isInteger(to.index) && to.index >= 0 && to.index < ctx.config.run.benchSize)
  )
    fail('Not a bench slot');
  if (slotEquals(u.slot, to)) return;
  const occupant = s.units.find((x) => slotEquals(x.slot, to));
  const boardCount = s.units.filter((x) => x.slot.kind === 'board').length;
  const max = teamSize(ctx, s);
  if (to.kind === 'board' && u.slot.kind === 'bench' && !occupant && boardCount >= max)
    fail(`Board is full (${max} units)`);
  // Onto the cannon (spec 0112): it takes the unit's old cell.
  const gun = to.kind === 'board' && !occupant ? cannonCell(ctx, s) : null;
  if (to.kind === 'board' && gun && gun.cell.x === to.x && gun.cell.y === to.y && u.slot.kind === 'board')
    s.cannon = { x: u.slot.x, y: u.slot.y };
  if (occupant) occupant.slot = u.slot;
  u.slot = to;
}

/** The dwarves' cannon on the player's board (spec 0112): its unit and its cell, or null without one. */
export function cannonCell(
  ctx: GameCtx,
  s: RunState | Draft,
): { readonly unit: UnitId; readonly cell: Cell } | null {
  const board = boardUnits(s).map((u) => u.def);
  const unit = cannonOf(ctx, board, ctx.warlord?.traits);
  if (!unit) return null;
  const taken = new Set(s.units.flatMap((u) => (u.slot.kind === 'board' ? [`${u.slot.x},${u.slot.y}`] : [])));
  const terrain = s.phase.kind === 'prepare' ? s.phase.terrain : undefined;
  const cell = cannonSpot(
    'player',
    s.cannon,
    (x, y) => taken.has(`${x},${y}`) || !placeable(terrainAt(terrain, x, y)),
  );
  return cell ? { unit, cell } : null;
}

/** The cannon a team of these units brings (spec 0112), or null. */
export function cannonOf(ctx: GameCtx, defs: readonly UnitId[], rule?: TraitRule): UnitId | null {
  for (const t of teamTraits(ctx.content, defs, rule)) {
    const c = t.level >= 0 ? ctx.content.db.traits[t.trait]?.thresholds[t.level]?.cannon : undefined;
    if (c) return c.unit;
  }
  return null;
}

/** What that cannon gains from the team's best star of its faction (`starPct`), as in the fight. */
export function cannonBonus(ctx: GameCtx, traits: readonly ActiveTrait[], defs: readonly UnitId[]): StatMods {
  for (const t of traits) {
    const c = t.level >= 0 ? ctx.content.db.traits[t.trait]?.thresholds[t.level]?.cannon : undefined;
    if (!c) continue;
    const members = defs.map((id) => ctx.content.db.units[id]).filter((d) => d?.faction === t.trait);
    const pct = atLevel(c.starPct ?? 0, Math.max(1, ...members.map((d) => d?.stars ?? 1)));
    return { pct: { maxHp: pct, attackDamage: pct } };
  }
  return {};
}

export function moveCannon(ctx: GameCtx, s: Draft, to: Cell): void {
  const gun = cannonCell(ctx, s);
  if (!gun) fail('You have no cannon');
  if (!isPlayerCell(to.x, to.y)) fail('Not a player cell');
  if (s.phase.kind === 'prepare' && !placeable(terrainAt(s.phase.terrain, to.x, to.y)))
    fail("You can't stand there");
  const here = s.units.find((u) => u.slot.kind === 'board' && u.slot.x === to.x && u.slot.y === to.y);
  if (here) here.slot = { kind: 'board', x: gun.cell.x, y: gun.cell.y };
  s.cannon = { x: to.x, y: to.y };
}

/** A free board cell for `def` (melee in front, ranged behind, centre out, never on river or rock), or null. */
export function freeBoardCell(
  ctx: GameCtx,
  s: RunState | Draft,
  def: UnitId,
  terrain: TerrainGrid | undefined,
): Slot | null {
  const taken = new Set(s.units.flatMap((x) => (x.slot.kind === 'board' ? [`${x.slot.x},${x.slot.y}`] : [])));
  const d = ctx.content.db.units[def];
  const rows = d && d.stats.range > 1 ? [...PLAYER_ROWS].reverse() : PLAYER_ROWS;
  for (const y of rows)
    for (const x of COLUMN_ORDER)
      if (!taken.has(`${x},${y}`) && placeable(terrainAt(terrain, x, y))) return { kind: 'board', x, y };
  return null;
}

/**
 * A recruit goes straight onto the board while it has room; otherwise it stays on the bench. A unit
 * that merged on arrival is gone.
 */
export function fieldUnit(
  ctx: GameCtx,
  s: Draft,
  uid: number,
  terrain: TerrainGrid | undefined,
  floor?: number,
): void {
  const u = s.units.find((x) => x.uid === uid);
  if (!u || u.slot.kind !== 'bench' || u.slot.index < 0) return;
  if (boardUnits(s).length >= teamSize(ctx, s, floor)) return;
  const cell = freeBoardCell(ctx, s, u.def, terrain);
  if (cell) u.slot = cell;
}

/** Room for `def` to join (spec 0059): a bench slot, a merge, or a free board slot. */
export function canJoin(ctx: GameCtx, s: RunState | Draft, def: UnitId, floor?: number): boolean {
  return canAcquire(ctx, s, def) || boardUnits(s).length < teamSize(ctx, s, floor);
}

/** `def` joins the warband (spec 0059): onto the board if it has room, else the bench. */
export function joinUnit(ctx: GameCtx, s: Draft, def: UnitId, floor?: number): void {
  if (!ctx.content.db.units[def]) fail(`unknown unit ${def}`);
  if (canAcquire(ctx, s, def)) {
    const uid = s.nextUid;
    acquire(ctx, s, def);
    fieldUnit(ctx, s, uid, undefined, floor);
    return;
  }
  const cell = boardUnits(s).length < teamSize(ctx, s, floor) ? freeBoardCell(ctx, s, def, undefined) : null;
  if (!cell) fail('No room in your warband');
  s.units.push({ uid: s.nextUid++, def, items: [], bonus: {}, slot: cell });
  s.stats.unitsPicked.push(def);
  checkEvolutions(ctx, s);
}
