import { simulate } from '../battle/simulate';
import { BOARD_W, COLUMN_ORDER, PLAYER_ROWS } from '../board';
import type { BattleInput, BattleResult, BattleUnitSetup } from '../battle/types';
import type { GameCtx } from '../context';
import type { ActDef, EventChoice, EventOutcome } from '../defs';
import type { NodeId } from '../ids';
import { availableNodes, generateMap, shiftMap, singleEntry } from '../map/generate';
import { actFloorOffset, localFloor } from './acts';
import type { MapNode, Toll } from '../map/types';
import { createRng, hashSeed, RNG_STREAMS, type Rng, type RngStream } from '../rng';
import { addMods } from '../scalar';
import { type DeepMutable, type Draft, draftOf, fail, RuleError } from './draft';
import { generateEnemies } from './enemies';
import { firstFreePlayerCell, rollTerrain, settleBoard } from './terrain';
import { equipItem, fuseInventory, unequipItem } from './items';
import { itemPool, playerUnitPool, rollItemOffer, rollShop, rollUnitOffer } from './offers';
import {
  acquire,
  boardUnits,
  buySlot,
  canAcquire,
  chooseEvolution,
  moveUnit,
  sellUnit,
  teamSize,
} from './roster';
import { placeable, terrainAt, type TerrainGrid } from '../terrain';
import {
  type ActionResult,
  type Phase,
  type PlayerAction,
  type BattleContext,
  type BattleReward,
  type HealthLoss,
  type RecruitOffer,
  RUN_STATE_VERSION,
  type RunState,
} from './types';

/**
 * Why an event choice can't be taken now, or null when it can: its gold, item or bench needs, and never
 * the last of your health (your call, 2026-12-02; health since spec 0059 step 1).
 */
export function eventChoiceBlocked(s: RunState, choice: EventChoice): string | null {
  const req = choice.requires;
  if (req?.gold !== undefined && s.gold < req.gold) return 'Not enough gold';
  if (req?.items !== undefined && s.inventory.length < req.items) return 'Not enough items';
  if (req?.benchUnits !== undefined && s.units.filter((u) => u.slot.kind === 'bench').length < req.benchUnits)
    return 'Not enough units on the bench';
  if (eventHealthCost(choice) >= s.health) return 'That would cost the last of your health';
  return null;
}

/** Health an event choice takes (0 when it takes none). */
export function eventHealthCost(choice: EventChoice): number {
  return choice.outcomes.reduce((n, o) => (o.kind === 'health' && o.amount < 0 ? n - o.amount : n), 0);
}

/**
 * What losing this fight costs (spec 0059 step 1): the floor's base plus `perStar` for each enemy star
 * still standing, times the elite multiplier, rounded up. A boss loss in 'endRun' mode takes it all.
 */
export function healthLoss(
  ctx: GameCtx,
  s: Pick<RunState, 'act' | 'health' | 'map'>,
  nodeId: NodeId,
  result: Pick<BattleResult, 'stats'>,
): HealthLoss {
  const node = s.map.nodes[nodeId];
  if (!node) fail('Unknown node');
  const loss = ctx.config.run.loss;
  const actId = ctx.content.db.acts[s.act]?.id ?? '';
  const floor = Math.max(1, localFloor(ctx, actId, node.floor));
  const table = loss.floorBase;
  const base = (table[floor - 1] ?? table[table.length - 1] ?? 0) + loss.actAdd * s.act;
  const stars = result.stats.reduce(
    (n, u) => (u.team === 'enemy' && u.survived ? n + (ctx.content.db.units[u.def]?.stars ?? 1) : n),
    0,
  );
  const mult = node.type === 'elite' ? loss.eliteMult : 1;
  const total =
    node.type === 'boss' && loss.boss === 'endRun'
      ? s.health
      : Math.ceil((base + loss.perStar * stars) * mult);
  return { base, stars, perStar: loss.perStar, mult, total };
}

export function currentAct(ctx: GameCtx, s: RunState): ActDef {
  const act = ctx.content.db.acts[s.act];
  if (!act) throw new Error(`no act ${s.act}`);
  return act;
}

/**
 * March on into `act`: its map (from the run's map stream, floors after the acts before it), an empty
 * path and the map screen. Warband, items, gold and health carry over.
 */
function startAct(ctx: GameCtx, s: Draft, act: number): void {
  const a = ctx.content.db.acts[act];
  if (!a) fail('No act follows');
  const offset = actFloorOffset(ctx, act);
  const map = stream(s, 'map', (r) => generateMap(a, r));
  s.act = act;
  s.map = mut(shiftMap(map, offset));
  s.path = [];
  while (s.stats.healthLostByFloor.length < offset + a.map.floors + 1) s.stats.healthLostByFloor.push(0);
  s.phase = { kind: 'map' };
}

/** Use one persisted RNG stream inside the draft. */
function stream<T>(s: Draft, name: RngStream, fn: (rng: Rng) => T): T {
  const rng = createRng(s.rng[name]);
  const v = fn(rng);
  s.rng[name] = rng.state();
  return v;
}

export function newRun(ctx: GameCtx, seed: number, act = 0): RunState {
  const a = ctx.content.db.acts[act];
  if (!a) throw new Error(`no act ${act}`);
  const rng = Object.fromEntries(RNG_STREAMS.map((n) => [n, hashSeed(seed, 'stream', n)])) as Record<
    RngStream,
    number
  >;
  const mapRng = createRng(rng.map);
  const offset = actFloorOffset(ctx, act);
  const map = singleEntry(shiftMap(generateMap(a, mapRng), offset));
  rng.map = mapRng.state();
  const s: Draft = {
    version: RUN_STATE_VERSION,
    seed: seed >>> 0,
    act,
    rng,
    map: mut(map),
    path: [],
    health: ctx.config.run.health,
    gold: ctx.config.run.startingGold,
    nextUid: 1,
    units: [],
    inventory: [],
    seenEvents: [],
    boughtSlots: 0,
    musterSlots: 0,
    evolution: null,
    recruitRow: null,
    phase: { kind: 'map' },
    stats: {
      battlesWon: 0,
      battlesLost: 0,
      healthLostByFloor: Array.from({ length: offset + a.map.floors + 1 }, () => 0),
      unitsPicked: [],
      unitsEvolved: [],
      itemsBuilt: [],
    },
  };
  // No starting picks: the run opens on the board of its first fight (the act's single floor-1 battle,
  // see singleEntry), where the first units are recruited with the starting gold.
  const first = s.map.start[0];
  if (first !== undefined) {
    s.path.push(first);
    enterNode(ctx, s, first);
  }
  return s;
}

const mut = <T>(v: T): DeepMutable<T> => v as DeepMutable<T>;

const MANAGE_PHASES: ReadonlySet<Phase['kind']> = new Set([
  'map',
  'prepare',
  'shop',
  'event',
  'rest',
  'treasure',
]);

/** The single entry point for player decisions. Pure: returns a new state or an error. */
export function applyAction(ctx: GameCtx, state: RunState, action: PlayerAction): ActionResult {
  try {
    const s = draftOf(state);
    reduce(ctx, s, action);
    return { ok: true, state: s };
  } catch (e) {
    if (e instanceof RuleError) return { ok: false, error: e.message };
    throw e;
  }
}

function reduce(ctx: GameCtx, s: Draft, a: PlayerAction): void {
  const ph = s.phase;
  if (s.evolution && a.type !== 'chooseEvolution') fail('Choose an evolution first');
  switch (a.type) {
    case 'chooseEvolution':
      chooseEvolution(ctx, s, a.index);
      return;

    case 'buySlot':
      if (!MANAGE_PHASES.has(ph.kind)) fail('Cannot manage the warband right now');
      buySlot(ctx, s);
      return;

    case 'moveUnit':
    case 'sellUnit':
    case 'equipItem':
    case 'unequipItem':
    case 'fuseInventory':
      if (!MANAGE_PHASES.has(ph.kind)) fail('Cannot manage the warband right now');
      if (a.type === 'moveUnit') moveUnit(ctx, s, a.uid, a.to);
      else if (a.type === 'sellUnit') sellUnit(ctx, s, a.uid);
      else if (a.type === 'equipItem') equipItem(ctx, s, a.inventoryIndex, a.uid, a.fuseWith);
      else if (a.type === 'unequipItem') unequipItem(s, a.uid, a.itemIndex);
      else fuseInventory(ctx, s, a.a, a.b);
      return;

    case 'chooseNode': {
      if (ph.kind !== 'map') fail('Not on the map');
      if (!availableNodes(s.map, s.path).includes(a.node)) fail('That node is not reachable');
      payToll(s, a.node);
      s.path.push(a.node);
      enterNode(ctx, s, a.node);
      return;
    }

    case 'startBattle': {
      if (ph.kind !== 'prepare') fail('No battle to start');
      const board = boardUnits(s);
      if (board.length === 0) fail('Place at least one unit on the board');
      const used = new Set(
        board.flatMap((u) => (u.slot.kind === 'board' ? [u.slot.y * BOARD_W + u.slot.x] : [])),
      );
      const input: BattleInput = {
        seed: a.seed ?? hashSeed(s.seed, 'battle', ph.node, ph.attempt),
        player: board.map((u) => {
          const cell =
            u.slot.kind === 'board' ? { x: u.slot.x, y: u.slot.y } : firstFreePlayerCell(ph.terrain, used);
          const setup: BattleUnitSetup = { def: u.def, items: u.items, cell, bonus: u.bonus };
          return setup;
        }),
        enemy: ph.enemy,
        ...(ph.terrain ? { terrain: ph.terrain } : {}),
      };
      const result = simulate(input, ctx);
      const won = result.winner === 'player';
      s.phase = mut<Phase>({
        kind: 'battle',
        node: ph.node,
        input,
        won,
        attempt: ph.attempt,
        ...(ph.layout ? { layout: ph.layout } : {}),
        // The outcome is known now, so is the pay: shown when the fight ends (spec 0037).
        reward: battleReward(ctx, s, ph.node, won),
        loss: won ? null : healthLoss(ctx, s, ph.node, result),
        ...(ph.context ? { context: ph.context } : {}),
        ...(ph.chosen ? { chosen: true } : {}),
      });
      return;
    }

    case 'finishBattle': {
      if (ph.kind !== 'battle') fail('No battle to finish');
      finishBattle(ctx, s, ph.node, ph.won);
      return;
    }

    case 'recruitBuy': {
      const row = s.recruitRow;
      if (ph.kind !== 'prepare' || !row) fail('Nothing to recruit');
      const offer = row.offers[a.index];
      if (!offer || offer.sold) fail('Already recruited');
      if (s.gold < offer.cost) fail('Not enough gold');
      if (!canAcquire(ctx, s, offer.id)) fail('Bench is full: sell a unit first');
      const uid = s.nextUid;
      acquire(ctx, s, offer.id);
      fieldUnit(ctx, s, uid, ph.terrain);
      s.gold -= offer.cost;
      offer.sold = true;
      return;
    }

    case 'recruitReroll': {
      if (ph.kind !== 'prepare' || !s.recruitRow) fail('Nothing to recruit');
      const cost = ctx.config.economy.recruit.rerollCost;
      if (s.gold < cost) fail('Not enough gold');
      s.gold -= cost;
      const floor = s.map.nodes[ph.node]?.floor ?? 1;
      s.recruitRow = { offers: mut(rollRecruitOffers(ctx, s, floor)), locked: false };
      return;
    }

    case 'recruitLock': {
      if (ph.kind !== 'prepare' || !s.recruitRow) fail('Nothing to lock');
      s.recruitRow.locked = !s.recruitRow.locked;
      return;
    }

    case 'pickItem': {
      if (ph.kind !== 'treasure') fail('No item to pick');
      const id = ph.items[a.index];
      if (id === undefined) fail('No such item');
      s.inventory.push(id);
      s.phase = { kind: 'map' };
      return;
    }

    case 'shopBuy': {
      if (ph.kind !== 'shop') fail('Not in a shop');
      const offer = ph.offers[a.index];
      if (!offer || offer.sold) fail('Not for sale');
      if (s.gold < offer.price) fail('Not enough gold');
      if (offer.kind === 'unit') {
        if (!canAcquire(ctx, s, offer.id)) fail('Bench is full: sell a unit first');
        acquire(ctx, s, offer.id);
      } else s.inventory.push(offer.id);
      s.gold -= offer.price;
      offer.sold = true;
      return;
    }

    case 'shopReroll': {
      if (ph.kind !== 'shop') fail('Not in a shop');
      const cost = ctx.config.shop.rerollCost;
      if (s.gold < cost) fail('Not enough gold');
      s.gold -= cost;
      const floor = s.map.nodes[ph.node]?.floor ?? 1;
      ph.offers = stream(s, 'shop', (r) => rollShop(ctx, floor, r));
      ph.rerolls += 1;
      return;
    }

    case 'restChoose': {
      if (ph.kind !== 'rest') fail('Not resting');
      if (a.choice === 'heal') {
        if (s.health >= ctx.config.run.health) fail('Already at full health');
        s.health = Math.min(ctx.config.run.health, s.health + ctx.config.rest.heal);
      } else {
        const b = ctx.config.rest.boardBoostPct;
        for (const u of boardUnits(s))
          u.bonus = mut(addMods(u.bonus, { pct: { maxHp: b.maxHp, attackDamage: b.attackDamage } }));
      }
      s.phase = { kind: 'map' };
      return;
    }

    case 'eventChoose': {
      if (ph.kind !== 'event') fail('No event');
      if (ph.chosen !== null) fail('Already chosen');
      const ev = ctx.content.db.events[ph.event];
      const choice = ev?.choices[a.index];
      if (!choice) fail('No such choice');
      const why = eventChoiceBlocked(s, choice);
      if (why) fail(why);
      for (const o of choice.outcomes) applyOutcome(ctx, s, o);
      ph.chosen = a.index;
      if (s.health <= 0) s.phase = { kind: 'ended', outcome: 'defeat' };
      return;
    }

    case 'leaveNode': {
      if (ph.kind === 'actCleared') {
        startAct(ctx, s, ph.act + 1);
        return;
      }
      if (ph.kind === 'shop' || ph.kind === 'treasure') {
        s.phase = { kind: 'map' };
        return;
      }
      if (ph.kind === 'event') {
        // Walking away is allowed only when no choice can be taken (no gold, last of your health...).
        const ev = ctx.content.db.events[ph.event];
        if (ph.chosen === null && ev?.choices.some((c) => eventChoiceBlocked(s, c) === null))
          fail('Make a choice first');
        s.phase = { kind: 'map' };
        return;
      }
      return fail('Nothing to leave');
    }
  }
}

/**
 * Why the road to `to` can't be taken, or null when it can (spec 0059): a gold toll needs the gold, and a
 * health toll never takes the last of your health.
 */
export function tollBlocked(s: RunState, to: NodeId): string | null {
  const toll = tollTo(s, to);
  if (!toll) return null;
  if (toll.kind === 'gold' && s.gold < toll.amount) return `The toll is ${toll.amount} gold`;
  if (toll.kind === 'health' && toll.amount >= s.health) return 'The toll would cost the last of your health';
  return null;
}

/** The toll on the road from where you stand to `to`, if it has one. */
export function tollTo(s: Pick<RunState, 'map' | 'path'>, to: NodeId): Toll | null {
  const from = s.path[s.path.length - 1];
  return (from !== undefined ? s.map.nodes[from]?.tolls?.[to] : undefined) ?? null;
}

function payToll(s: Draft, to: NodeId): void {
  const why = tollBlocked(s, to);
  if (why) fail(why);
  const toll = tollTo(s, to);
  if (toll?.kind === 'gold') s.gold -= toll.amount;
  if (toll?.kind === 'health') s.health -= toll.amount;
}

/**
 * A fight a place starts with no prepare screen (spec 0059): a wager (no player board) or a single unit
 * (duel, brawl, gauntlet). Fights it on open ground now and moves to the battle phase, as `startBattle`
 * does; the reward and loss follow the context. Each place step calls it with its own line up.
 */
export function startPlaceBattle(
  ctx: GameCtx,
  s: Draft,
  node: NodeId,
  context: BattleContext,
  player: readonly BattleUnitSetup[],
  enemy: readonly BattleUnitSetup[],
  chosen = false,
): void {
  const input: BattleInput = {
    seed: hashSeed(s.seed, 'place', node, context),
    player: [...player],
    enemy: [...enemy],
  };
  const result = simulate(input, ctx);
  const won = result.winner === 'player';
  s.phase = mut<Phase>({
    kind: 'battle',
    node,
    input,
    won,
    attempt: 0,
    reward: battleReward(ctx, s, node, won),
    loss: won ? null : healthLoss(ctx, s, node, result),
    context,
    ...(chosen ? { chosen: true } : {}),
  });
}

function enterNode(ctx: GameCtx, s: Draft, id: NodeId): void {
  const node = s.map.nodes[id] as MapNode | undefined;
  if (!node) fail('Unknown node');
  const act = currentAct(ctx, s);
  switch (node.type) {
    case 'battle':
    case 'elite':
    case 'muster':
    case 'boss': {
      // Ground first (spec 0036): enemies are placed around it.
      const ground = rollTerrain(ctx, act, s.seed, node, id);
      const enemy = stream(s, 'enemies', (r) => generateEnemies(ctx, act, node, r, ground?.terrain));
      s.phase = mut<Phase>({
        kind: 'prepare',
        node: id,
        enemy,
        attempt: 0,
        ...(ground ?? {}),
        ...(node.type === 'muster' ? { context: 'muster' as const } : {}),
      });
      settleBoard(ctx, s, ground?.terrain);
      // The recruit row (spec 0037): a locked one comes back once, else a fresh one.
      if (s.recruitRow?.locked) s.recruitRow.locked = false;
      else s.recruitRow = { offers: mut(rollRecruitOffers(ctx, s, node.floor)), locked: false };
      return;
    }
    case 'shop':
      s.phase = {
        kind: 'shop',
        node: id,
        offers: stream(s, 'shop', (r) => rollShop(ctx, node.floor, r)),
        rerolls: 0,
      };
      return;
    case 'treasure':
      s.phase = {
        kind: 'treasure',
        node: id,
        items: stream(s, 'rewards', (r) => rollItemOffer(ctx, ctx.config.economy.componentChoices, r)),
      };
      return;
    case 'rest':
      s.phase = { kind: 'rest', node: id };
      return;
    case 'event': {
      const unseen = act.eventPool.filter((e) => !s.seenEvents.includes(e));
      const pool = unseen.length ? unseen : act.eventPool;
      const event = stream(s, 'events', (r) => r.pick(pool));
      s.seenEvents.push(event);
      s.phase = { kind: 'event', node: id, event, chosen: null };
      return;
    }
  }
}

/** What a battle pays (spec 0037): battle gold plus the old recruit points as gold on a win, loss gold on a loss. */
function battleReward(ctx: GameCtx, s: Draft, nodeId: NodeId, won: boolean): BattleReward {
  const node = s.map.nodes[nodeId];
  if (!node) fail('Unknown node');
  const econ = ctx.config.economy;
  const rc = econ.recruit;
  const elite = node.type === 'elite';
  if (!won) {
    const base = ctx.config.run.loss.goldOnLoss ? (elite ? econ.eliteGold : econ.battleGold) : 0;
    return { gold: base + rc.lossGold, item: null };
  }
  if (node.type === 'boss') return { gold: econ.bossGold, item: null };
  const bonus =
    Math.min(rc.winGold.max, rc.winGold.base + Math.floor((node.floor - 1) / rc.winGold.everyFloors)) +
    (elite ? rc.eliteBonus : 0);
  // An elite win also gives one component, picked for you.
  const item = elite ? (stream(s, 'rewards', (r) => rollItemOffer(ctx, 1, r))[0] ?? null) : null;
  return { gold: (elite ? econ.eliteGold : econ.battleGold) + bonus, item };
}

function finishBattle(ctx: GameCtx, s: Draft, nodeId: NodeId, won: boolean): void {
  const node = s.map.nodes[nodeId];
  if (!node) fail('Unknown node');
  const loss = ctx.config.run.loss;
  const prev = s.phase.kind === 'battle' ? s.phase : null;
  if (prev) {
    s.gold += prev.reward.gold;
    if (prev.reward.item) s.inventory.push(prev.reward.item);
  }

  // A muster battle gives its board slot win or lose (spec 0059).
  if (prev?.context === 'muster') s.musterSlots += 1;

  if (won) {
    s.stats.battlesWon += 1;
    if (node.type === 'boss') {
      // Another act follows: the act cleared screen, then its map (spec 0014). The last act wins the run.
      s.phase =
        s.act + 1 < ctx.content.db.acts.length
          ? { kind: 'actCleared', act: s.act }
          : { kind: 'ended', outcome: 'victory' };
      return;
    }
    s.phase = { kind: 'map' };
    return;
  }

  s.stats.battlesLost += 1;
  const cost = prev?.loss?.total ?? (node.type === 'boss' && loss.boss === 'endRun' ? s.health : 0);
  // A fight a place offered as a choice never takes you below 1 health (spec 0059).
  const lost = Math.min(prev?.chosen ? s.health - 1 : s.health, cost);
  s.health -= lost;
  s.stats.healthLostByFloor[node.floor] = (s.stats.healthLostByFloor[node.floor] ?? 0) + lost;
  if (s.health <= 0) {
    s.phase = { kind: 'ended', outcome: 'defeat' };
    return;
  }
  if (node.type === 'boss') {
    // 'retry' mode: refight the same boss with a fresh battle seed.
    s.phase = mut<Phase>({
      kind: 'prepare',
      node: nodeId,
      enemy: prev ? prev.input.enemy : [],
      attempt: (prev?.attempt ?? 0) + 1,
      // The same ground for the retry (no boss has a layout yet; ready for boss layouts).
      ...(prev?.layout ? { layout: prev.layout } : {}),
      ...(prev?.input.terrain ? { terrain: prev.input.terrain } : {}),
    });
    return;
  }
  s.phase = { kind: 'map' };
}

/** Recruit offers: distinct 1 star units, rarity rolled by floor odds, priced in gold at their cost. */
function rollRecruitOffers(ctx: GameCtx, s: Draft, floor: number): RecruitOffer[] {
  const rc = ctx.config.economy.recruit;
  const ids = stream(s, 'rewards', (r) => rollUnitOffer(ctx, floor, rc.offerSize, r));
  return ids.map((id) => ({ id, cost: ctx.content.db.units[id]?.cost ?? 1, sold: false }));
}

function applyOutcome(ctx: GameCtx, s: Draft, o: EventOutcome): void {
  switch (o.kind) {
    case 'gold':
      s.gold = Math.max(0, s.gold + o.amount);
      return;
    case 'health':
      s.health = Math.max(0, Math.min(ctx.config.run.health, s.health + o.amount));
      return;
    case 'item':
      s.inventory.push(o.item);
      return;
    case 'randomItem': {
      const pool = itemPool(ctx, o.tier);
      if (pool.length) s.inventory.push(stream(s, 'events', (r) => r.pick(pool)));
      return;
    }
    case 'randomUnit': {
      const pool = playerUnitPool(ctx, { cost: o.cost });
      if (!pool.length) return;
      const id = stream(s, 'events', (r) => r.pick(pool));
      if (canAcquire(ctx, s, id)) acquire(ctx, s, id);
      else s.gold += o.cost * ctx.config.units.goldPerCost; // no room: paid out instead
      return;
    }
    case 'boardStats':
      for (const u of boardUnits(s)) u.bonus = mut(addMods(u.bonus, o.stats));
      return;
    case 'loseRandomBenchUnit': {
      const bench = s.units.filter((u) => u.slot.kind === 'bench');
      if (!bench.length) return;
      const victim = stream(s, 'events', (r) => r.pick(bench));
      s.inventory.push(...victim.items);
      s.units = s.units.filter((u) => u !== victim);
      return;
    }
    case 'loseRandomItem': {
      if (s.inventory.length) {
        const i = stream(s, 'events', (r) => r.int(0, s.inventory.length - 1));
        s.inventory.splice(i, 1);
        return;
      }
      const holders = s.units.filter((u) => u.items.length > 0);
      if (!holders.length) return;
      const u = stream(s, 'events', (r) => r.pick(holders));
      const i = stream(s, 'events', (r) => r.int(0, u.items.length - 1));
      u.items.splice(i, 1);
      return;
    }
    case 'nothing':
      return;
  }
}

/**
 * A recruit goes straight onto the board while it has room (melee in front, ranged behind, centre
 * out, never on river or rock); otherwise it stays on the bench. A unit that merged on arrival is gone.
 */
function fieldUnit(ctx: GameCtx, s: Draft, uid: number, terrain: TerrainGrid | undefined): void {
  const u = s.units.find((x) => x.uid === uid);
  if (!u || u.slot.kind !== 'bench' || u.slot.index < 0) return;
  if (boardUnits(s).length >= teamSize(ctx, s)) return;
  const taken = new Set(s.units.flatMap((x) => (x.slot.kind === 'board' ? [`${x.slot.x},${x.slot.y}`] : [])));
  const def = ctx.content.db.units[u.def];
  const rows = def && def.stats.range > 1 ? [...PLAYER_ROWS].reverse() : PLAYER_ROWS;
  for (const y of rows)
    for (const x of COLUMN_ORDER)
      if (!taken.has(`${x},${y}`) && placeable(terrainAt(terrain, x, y))) {
        u.slot = { kind: 'board', x, y };
        return;
      }
}

export { availableNodes };
