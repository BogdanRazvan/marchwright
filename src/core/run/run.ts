import { simulate } from '../battle/simulate';
import { fightTrial } from '../trial';
import { fightWarlord, forRun } from '../warlord';
import { BOARD_W } from '../board';
import type { BattleInput, BattleUnitSetup } from '../battle/types';
import type { TerrainGrid } from '../terrain';
import type { GameCtx } from '../context';
import type { ActDef, EventChoice, EventOutcome, Omen } from '../defs';
import type { WarlordId } from '../config/types';
import type { ItemId, NodeId, UnitId, UnitUid } from '../ids';
import { availableNodes, generateMap, shiftMap, singleEntry } from '../map/generate';
import { addSites } from '../map/sites';
import { addDetours } from '../map/detours';
import { choices, enterGate, isLord, leaveSite, lordItem, marchFloor, scoutSite, siteEvents } from './sites';
import { actFloorOffset } from './acts';
import { fightLossRange, healthLoss } from './loss';

export { fightLossRange, healthLoss };
import type { MapGraph, MapNode, Toll } from '../map/types';
import { drawGods } from '../gods';
import { createRng, hashSeed, RNG_STREAMS, type Rng, type RngStream } from '../rng';
import { addMods } from '../scalar';
import type { StatMods } from '../stats';
import { type Draft, draftOf, fail, RuleError } from './draft';
import { mut, stream } from './stream';
import {
  choiceBlocked,
  duelPrize,
  duelSide,
  eventChoices,
  forfeitBounty,
  guardPool,
  healthCost,
  healWounds,
  pickBlocked,
  placeEvent,
  promisesPassed,
  questReturn,
  rollPlace,
  sendAway,
  tradeUnit,
  winGold,
  battleBonus,
  bless,
  wearBlessings,
} from './places';
import {
  enterMinigame,
  enterPitMode,
  minigameChoose,
  minigameFinish,
  minigameStep,
  minigameMove,
  settleMinigame,
} from '../minigames';
import { pitBet, pitFight, pitPick } from '../minigames/pit';
import { chooseFor, fightDice, godsWatch, payGods, pickDice } from './gods';
import { enterSiege, rollSiegePrize, siegeAfter, siegeGoesOn, siegeInput, siegeRules } from './siege';
import { bossOf } from './boss';
import { autoPlace, generateEnemies } from './enemies';
import { rollBossPrize } from './prize';
import { firstFreePlayerCell, rollTerrain, settleBoard } from './terrain';
import { rollFightEvent, travelerSetup } from './fightEvents';
import { craftItem, equipItem, fuseInventory, unequipItem } from './items';
import {
  finishedLines,
  itemPool,
  openLines,
  playerUnitPool,
  rollInn,
  rollItemOffer,
  rollUnitOffer,
} from './offers';
import { drawRunPool } from './pool';
import { rollSmithy, smithyTrade } from './smithy';
import {
  acquire,
  boardUnits,
  buySlot,
  canAcquire,
  canJoin,
  chooseEvolution,
  fieldUnit,
  joinUnit,
  moveCannon,
  moveUnit,
  sellUnit,
  sellValue,
} from './roster';
import {
  type ActionResult,
  type Phase,
  type PlayerAction,
  type BattleContext,
  type BattleReward,
  type DetourResult,
  type EventResult,
  type HeldOmen,
  MINIGAME_CONTEXTS,
  type PlaceReturn,
  type PrizeCard,
  type RecruitOffer,
  RUN_STATE_VERSION,
  type RunState,
} from './types';

/**
 * Why an event choice can't be taken now, or null when it can: its needs (gold, items, bench, and a place's
 * board, units and room), the gold it spends, and never the last of your health (your call, 2026-12-02;
 * health since spec 0059 step 1).
 */
export function eventChoiceBlocked(ctx: GameCtx, s: RunState, choice: EventChoice): string | null {
  return choiceBlocked(ctx, s, choice);
}

/** Health an event choice takes (0 when it takes none). */
export function eventHealthCost(choice: EventChoice): number {
  return healthCost(choice);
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
/** The rng an act's excursions roll on (spec 0071): from the run seed, so the map stream is untouched. */
export const siteRng = (seed: number, act: number): Rng => createRng(hashSeed(seed >>> 0, 'sites', act));
/** The rng an act's detours roll on (spec 0096): from the run seed, so the map stream is untouched. */
export const detourRng = (seed: number, act: number): Rng => createRng(hashSeed(seed >>> 0, 'detours', act));

/** The act's map: lanes from the map stream, then its sites and detours on their own rngs. */
function buildActMap(ctx: GameCtx, a: ActDef, act: number, seed: number, mapRng: Rng): MapGraph {
  const lanes = generateMap(a, mapRng, ctx.config.places.hoard.prizeWeights);
  return addDetours(a, addSites(a, lanes, siteRng(seed, act)), detourRng(seed, act), ctx.config.detours);
}

/** The gods' event (spec 0173), in no act's pool. */
const GODS_EVENT = 'gods_watching';

function startAct(ctx: GameCtx, s: Draft, act: number): void {
  const a = ctx.content.db.acts[act];
  if (!a) fail('No act follows');
  const offset = actFloorOffset(ctx, act);
  const map = stream(s, 'map', (r) => buildActMap(ctx, a, act, s.seed, r));
  s.act = act;
  s.map = mut(shiftMap(map, offset));
  s.path = [];
  s.site = null;
  s.takenGates = [];
  delete s.trophies;
  while (s.stats.healthLostByFloor.length < offset + a.map.floors + 1) s.stats.healthLostByFloor.push(0);
  s.phase = { kind: 'map' };
}

/** The Relic Bearer's item (spec 0163), on a roll of its own. Nobody else starts with one. */
function startingItems(ctx: GameCtx, seed: number): ItemId[] {
  const pool = ctx.config.run.startingItemTier > 0 ? itemPool(ctx, ctx.config.run.startingItemTier) : [];
  return pool.length ? [createRng(hashSeed(seed >>> 0, 'startingItem')).pick(pool)] : [];
}

export function newRun(game: GameCtx, seed: number, act = 0, trial = 0, warlord?: WarlordId): RunState {
  const ctx = forRun(game, { trial, ...(warlord !== undefined ? { warlord } : {}) });
  const a = ctx.content.db.acts[act];
  if (!a) throw new Error(`no act ${act}`);
  const rng = Object.fromEntries(RNG_STREAMS.map((n) => [n, hashSeed(seed, 'stream', n)])) as Record<
    RngStream,
    number
  >;
  const mapRng = createRng(rng.map);
  const offset = actFloorOffset(ctx, act);
  const map = singleEntry(shiftMap(buildActMap(ctx, a, act, seed, mapRng), offset));
  rng.map = mapRng.state();
  const s: Draft = {
    version: RUN_STATE_VERSION,
    seed: seed >>> 0,
    act,
    ...(trial > 0 ? { trial } : {}),
    ...(warlord !== undefined ? { warlord } : {}),
    rng,
    map: mut(map),
    path: [],
    health: ctx.config.run.startingHealth,
    gold: ctx.config.run.startingGold,
    nextUid: 1,
    units: [],
    inventory: startingItems(ctx, seed),
    seenEvents: [],
    seenQuests: [],
    away: null,
    bounty: null,
    seenMinigames: [],
    pool: mut(drawRunPool(ctx, seed)),
    gods: drawGods(ctx, seed),
    boughtSlots: 0,
    innSlots: 0,
    evolution: null,
    recruitRow: null,
    site: null,
    takenGates: [],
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

const MANAGE_PHASES: ReadonlySet<Phase['kind']> = new Set([
  'map',
  'prepare',
  'event',
  'rest',
  'inn',
  'treasure',
  'smithy',
]);

/** The single entry point for player decisions. Pure: returns a new state or an error. */
export function applyAction(ctx: GameCtx, state: RunState, action: PlayerAction): ActionResult {
  try {
    const s = draftOf(state);
    reduce(forRun(ctx, state), s, action);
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
    case 'moveCannon':
    case 'sellUnit':
    case 'equipItem':
    case 'unequipItem':
    case 'fuseInventory':
    case 'craftItem':
      if (!MANAGE_PHASES.has(ph.kind)) fail('Cannot manage the warband right now');
      if (a.type === 'moveUnit') moveUnit(ctx, s, a.uid, a.to);
      else if (a.type === 'moveCannon') moveCannon(ctx, s, a.to);
      else if (a.type === 'sellUnit') sellUnit(ctx, s, a.uid);
      else if (a.type === 'equipItem') equipItem(ctx, s, a.inventoryIndex, a.uid, a.fuseWith);
      else if (a.type === 'unequipItem') unequipItem(s, a.uid, a.itemIndex);
      else if (a.type === 'craftItem') craftItem(ctx, s, a.parts);
      else fuseInventory(ctx, s, a.a, a.b);
      return;

    case 'chooseNode': {
      if (ph.kind !== 'map') fail('Not on the map');
      if (!choices(s).includes(a.node)) fail('That node is not reachable');
      // Spec 0071: a gate opens its site without a place of its own; inside, steps go on the site's path.
      if (s.site) {
        s.site.path.push(a.node);
        enterNode(ctx, s, a.node);
        return;
      }
      if (s.map.nodes[a.node]?.type === 'excursion') {
        enterGate(s, a.node);
        return;
      }
      payToll(s, a.node);
      s.path.push(a.node);
      enterNode(ctx, s, a.node);
      return;
    }

    case 'scoutSite':
      scoutSite(ctx, s);
      return;

    case 'leaveSite':
      leaveSite(s);
      return;

    case 'startBattle': {
      if (ph.kind !== 'prepare') fail('No battle to start');
      const board = boardUnits(s);
      // Nobody to field and no gold to hire anyone: the fight can be given up, or the run would be stuck.
      const yields = mustYield(s);
      if (board.length === 0 && !yields) fail('Place at least one unit on the board');
      const used = new Set(
        board.flatMap((u) => (u.slot.kind === 'board' ? [u.slot.y * BOARD_W + u.slot.x] : [])),
      );
      const siege = ph.siege;
      const ev = ph.fightEvent;
      if (ev?.kind === 'traveler' && ev.side === 'ask') fail('Answer the traveler first');
      const gods = payGods(ctx, s, board);
      const player = board.map((u, i) => {
        const cell =
          u.slot.kind === 'board' ? { x: u.slot.x, y: u.slot.y } : firstFreePlayerCell(ph.terrain, used);
        const setup: BattleUnitSetup = {
          def: u.def,
          items: u.items,
          cell,
          bonus: battleBonus(ctx, s, u),
          ...gods[i],
        };
        return setup;
      });
      const enemy = [...ph.enemy];
      // The traveler (spec 0095) joins the side he took, on a free cell and off your board slots.
      if (ev?.kind === 'traveler' && ev.side !== 'ask') {
        const side = ev.side === 'player' ? player : enemy;
        const node = s.map.nodes[ph.node];
        const t = node
          ? travelerSetup(ctx, currentAct(ctx, s), node.floor, ev.unit, ev.side, ph.terrain, side)
          : null;
        if (t) side.push(t);
      }
      const input: BattleInput = {
        seed: a.seed ?? hashSeed(s.seed, 'battle', ph.node, ph.attempt),
        player,
        enemy,
        ...(ph.terrain ? { terrain: ph.terrain } : {}),
        ...(ev && ev.kind !== 'traveler' ? { weather: ev.kind } : {}),
        ...(s.cannon ? { cannon: s.cannon } : {}),
        ...fightDice(ctx, s, ph.node),
        ...fightTrial(ctx),
        ...fightWarlord(ctx),
        // A siege's first fight, the wall, fought from its prepare screen (spec 0104).
        ...(ph.context === 'siege' && ph.siege
          ? { siege: siegeRules(ctx, s, ph.node, ph.siege.fights[ph.siege.fight]?.stage ?? 'wall') }
          : {}),
      };
      const result = simulate(input, ctx);
      const won = !yields && result.winner === 'player';
      const paid = battleReward(ctx, s, ph.node, won, ph.context, input);
      // Beat the traveler you sent off and his purse is yours too.
      const bounty =
        won && ev?.kind === 'traveler' && ev.side === 'enemy' ? ctx.config.fightEvents.travelerBounty : 0;
      const purse = bounty > 0 ? { ...paid, gold: paid.gold + bounty, traveler: bounty } : paid;
      // The Moneylender's interest (spec 0163), on the gold you go in with.
      const { per, max } = ctx.config.run.interest;
      const interest = ph.context ? 0 : Math.min(max, Math.floor(s.gold / per));
      const reward = interest > 0 ? { ...purse, gold: purse.gold + interest, interest } : purse;
      const game = ph.minigame;
      s.phase = mut<Phase>({
        kind: 'battle',
        node: ph.node,
        input,
        won,
        attempt: ph.attempt,
        ...(ph.layout ? { layout: ph.layout } : {}),
        // The outcome is known now, so is the pay: shown when the fight ends (spec 0037).
        reward,
        loss:
          won || (ph.context && MINIGAME_CONTEXTS.has(ph.context))
            ? null
            : healthLoss(ctx, s, ph.node, result),
        ...(game
          ? {
              minigame: {
                ...game,
                state: {
                  stage: 'done' as const,
                  outcome: won ? ('won' as const) : ('lost' as const),
                  paid: reward,
                },
              },
            }
          : {}),
        ...(ph.context ? { context: ph.context } : {}),
        ...(ph.chosen ? { chosen: true } : {}),
        ...(ph.back ? { back: ph.back } : {}),
        fielded: board.map((u) => u.uid),
        ...(siege ? { siege: siegeAfter(siege, won) } : {}),
        ...(ev ? { fightEvent: ev } : {}),
      });
      // Given up: there is no fight to watch, so its loss is taken at once.
      if (yields) finishBattle(ctx, s, ph.node, false);
      return;
    }

    case 'travelerChoose': {
      if (ph.kind !== 'prepare' || ph.fightEvent?.kind !== 'traveler') fail('No traveler here');
      const ev = ph.fightEvent;
      if (ev.side !== 'ask') fail('The traveler has made up his mind');
      if (a.hire && s.gold < ev.price) fail(`Not enough gold (${ev.price} needed)`);
      if (a.hire) s.gold -= ev.price;
      s.phase = mut<Phase>({ ...ph, fightEvent: { ...ev, side: a.hire ? 'player' : 'enemy' } });
      return;
    }

    case 'siegeNext': {
      if (ph.kind !== 'siege') fail('No siege');
      const { kind: _k, ...siege } = ph;
      if (!siegeGoesOn(siege)) fail('The siege is over');
      const { input, fielded } = siegeInput(ctx, s, siege);
      const result = simulate(input, ctx);
      const won = result.winner === 'player';
      s.phase = mut<Phase>({
        kind: 'battle',
        node: siege.node,
        input,
        won,
        attempt: 0,
        reward: { gold: 0, item: null },
        loss: won ? null : healthLoss(ctx, s, siege.node, result),
        context: 'siege',
        chosen: true,
        fielded,
        siege: siegeAfter(siege, won),
      });
      return;
    }

    case 'siegePrize': {
      if (ph.kind !== 'siegePrize') fail('No siege prize');
      takePrize(ctx, s, ph.cards[a.index]);
      s.phase = { kind: 'map' };
      return;
    }

    case 'bossPrize': {
      if (ph.kind !== 'bossPrize') fail('No boss prize');
      takePrize(ctx, s, ph.cards[a.index]);
      s.phase = { kind: 'actCleared', act: s.act };
      return;
    }

    case 'minigameChoose': {
      if (ph.kind !== 'minigame') fail('No minigame');
      minigameChoose(ctx, s, ph, a);
      return;
    }
    case 'minigameFinish': {
      if (ph.kind !== 'minigame') fail('No minigame');
      minigameFinish(ctx, s, ph, a.score);
      return;
    }
    case 'minigameMove': {
      if (ph.kind !== 'minigame') fail('No minigame');
      minigameMove(ctx, s, ph, a.move, a.amount);
      return;
    }
    case 'minigameStep': {
      if (ph.kind !== 'minigame') fail('No minigame');
      minigameStep(ctx, s, ph, a.choice);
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
      if (ph.kind !== 'treasure' && ph.kind !== 'spoils') fail('No item to pick');
      const id = ph.items[a.index];
      if (id === undefined) fail('No such item');
      s.inventory.push(id);
      s.phase = { kind: 'map' };
      return;
    }
    case 'takeTreasureGold': {
      if (ph.kind !== 'treasure') fail('No chest here');
      s.gold += ph.gold;
      s.phase = { kind: 'map' };
      return;
    }

    // The Fighting Pit (spec 0105).
    case 'pitMode': {
      if (ph.kind !== 'pit') fail('Not at a pit');
      enterPitMode(ctx, s, currentAct(ctx, s), ph.node, a.mode);
      return;
    }
    case 'pitBet': {
      if (ph.kind !== 'minigame') fail('Not at a pit');
      pitBet(ctx, s, ph, a.bet);
      return;
    }
    case 'pitPick': {
      if (ph.kind !== 'minigame') fail('Not at a pit');
      pitPick(ctx, s, ph, a.kind, a.index);
      return;
    }
    case 'pitFight': {
      if (ph.kind !== 'minigame') fail('Not at a pit');
      pitFight(ctx, s, ph, a.cells, a.items);
      return;
    }

    // The inn (spec 0099): meals heal up to full health, any number of them; one offer; its one slot.
    case 'innEat': {
      if (ph.kind !== 'inn') fail('Not at an inn');
      const meal = ctx.config.places.inn.meal;
      const max = ctx.config.run.health;
      if (!Number.isInteger(a.meals) || a.meals < 1) fail('No meals');
      if (s.health >= max) fail('Already at full health');
      if (s.health + (a.meals - 1) * meal.heal >= max) fail('More meals than you need');
      const cost = a.meals * meal.price;
      if (s.gold < cost) fail('Not enough gold');
      s.gold -= cost;
      s.health = Math.min(max, s.health + a.meals * meal.heal);
      return;
    }

    case 'innBuy': {
      if (ph.kind !== 'inn') fail('Not at an inn');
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

    case 'innSlot': {
      if (ph.kind !== 'inn') fail('Not at an inn');
      if (ph.slot.sold) fail('Already bought');
      if (s.gold < ph.slot.price) fail('Not enough gold');
      s.gold -= ph.slot.price;
      s.innSlots += 1;
      ph.slot.sold = true;
      return;
    }

    case 'pickDice':
      if (ph.kind !== 'prepare') fail('Dice are picked before a fight');
      pickDice(ctx, s, ph.node, a.faces);
      return;

    case 'smithyTrade':
      smithyTrade(ctx, s, a.index);
      return;

    case 'restChoose': {
      if (ph.kind !== 'rest') fail('Not resting');
      if (a.choice === 'heal') {
        if (s.health >= ctx.config.run.health) fail('Already at full health');
        s.health = Math.min(ctx.config.run.health, s.health + ctx.config.rest.heal);
      } else {
        const b = ctx.config.rest.boardBoostPct;
        bless(ctx, s, { pct: { maxHp: b.maxHp, attackDamage: b.attackDamage } });
      }
      s.phase = { kind: 'map' };
      return;
    }

    case 'eventChoose': {
      if (ph.kind !== 'event') fail('No event');
      if (ph.chosen !== null) fail('Already chosen');
      const choice = eventChoices(ctx, s, ph)[a.index];
      if (!choice) fail('No such choice');
      const why = choiceBlocked(ctx, s, choice);
      if (why) fail(why);
      // The units it is made with: one, or several for a band's team duel (spec 0087).
      const picks = a.uids ? [...a.uids] : a.uid !== undefined ? [a.uid] : [];
      if (choice.pick) {
        const count = choice.count ?? 1;
        if (picks.length === 0) fail('Pick a unit');
        if (picks.length !== count || new Set(picks).size !== count) fail(`Pick ${count} different units`);
        for (const uid of picks) {
          const no = pickBlocked(ctx, s, choice, uid);
          if (no) fail(no);
        }
      }
      const before = snapshot(s);
      if (choice.pay !== undefined) s.gold -= choice.pay;
      ph.chosen = a.index;
      const first = picks[0];
      const back: PlaceReturn = {
        event: structuredClone(ph),
        choice: a.index,
        ...(first !== undefined ? { uid: first } : {}),
        ...(picks.length > 1 ? { uids: picks } : {}),
      };
      for (const o of choice.outcomes) applyOutcome(ctx, s, o, back);
      // What it came to, for the result (spec 0109); a fight shows its own spoils when it is back.
      if (s.phase.kind === 'event') s.phase.came = mut(changes(ctx, s, before, choice, first));
      // A peek (spec 0109) shows one sealed crate; the crates stay to choose from.
      if (s.phase.kind === 'event' && choice.outcomes.some((o) => o.kind === 'peek')) {
        s.phase.chosen = null;
        return;
      }
      if (s.health <= 0) s.phase = { kind: 'ended', outcome: 'defeat' };
      // A choice that gives nothing (an emptied hoard, spec 0107) has no result to show: back to the map.
      else if (choice.outcomes.length === 0 && choice.pay === undefined) s.phase = { kind: 'map' };
      // A hoard's card already shows its whole prize, so taking it needs no result dialog either.
      else if (ph.rolled?.kind === 'hoard' && s.phase.kind === 'event') s.phase = { kind: 'map' };
      return;
    }

    case 'leaveNode': {
      if (ph.kind === 'actCleared') {
        startAct(ctx, s, ph.act + 1);
        return;
      }
      if (
        ph.kind === 'pit' ||
        ph.kind === 'inn' ||
        ph.kind === 'smithy' ||
        ph.kind === 'treasure' ||
        ph.kind === 'detour'
      ) {
        s.phase = { kind: 'map' };
        return;
      }
      if (ph.kind === 'event') {
        // Walking away is allowed only when no choice can be taken (no gold, last of your health...),
        // or at an event that always lets you go.
        const free = ctx.content.db.events[ph.event]?.canLeave === true;
        if (
          ph.chosen === null &&
          !free &&
          eventChoices(ctx, s, ph).some((c) => choiceBlocked(ctx, s, c) === null)
        )
          fail('Make a choice first');
        s.phase = { kind: 'map' };
        return;
      }
      return fail('Nothing to leave');
    }
  }
}

/**
 * Nobody to field and nobody you can hire: rerolling away the starting gold, or losing your only unit on
 * the road, leaves no way to fill the board. The fight can then be given up as a loss.
 */
export function mustYield(s: RunState): boolean {
  if (s.phase.kind !== 'prepare' || s.units.length > 0) return false;
  return !(s.recruitRow?.offers ?? []).some((o) => !o.sold && o.cost <= s.gold);
}

/**
 * Why the road to `to` can't be taken, or null when it can (spec 0059): a toll never takes the last of
 * your health.
 */
export function tollBlocked(s: RunState, to: NodeId): string | null {
  const toll = tollTo(s, to);
  if (!toll) return null;
  if (toll.amount >= s.health) return 'The toll would cost the last of your health';
  return null;
}

/** The toll on the road from where you stand to `to`, if it has one. */
export function tollTo(s: Pick<RunState, 'map' | 'path'>, to: NodeId): Toll | null {
  const from = s.path[s.path.length - 1];
  const toll = from !== undefined ? s.map.nodes[from]?.tolls?.[to] : undefined;
  // A save from before gold tolls went may still hold one: that road is free now.
  return toll && (toll.kind as string) === 'health' ? toll : null;
}

function payToll(s: Draft, to: NodeId): void {
  const why = tollBlocked(s, to);
  if (why) fail(why);
  const toll = tollTo(s, to);
  if (toll) s.health -= toll.amount;
}

/**
 * A fight a place starts with no prepare screen (spec 0059): a wager (no player board) or a single unit
 * (a duel). Fights it on open ground now and moves to the battle phase, as `startBattle`
 * does; the reward and loss follow the context. Each place step calls it with its own line up.
 */
export function startPlaceBattle(
  ctx: GameCtx,
  s: Draft,
  node: NodeId,
  context: BattleContext,
  player: readonly BattleUnitSetup[],
  enemy: readonly BattleUnitSetup[],
  opts: { readonly chosen?: boolean; readonly back?: PlaceReturn; readonly fielded?: readonly number[] } = {},
): void {
  const input: BattleInput = {
    seed: hashSeed(s.seed, 'place', node, context),
    player: [...player],
    enemy: [...enemy],
    ...fightTrial(ctx),
    ...(opts.fielded ? fightWarlord(ctx) : {}),
  };
  const result = simulate(input, ctx);
  const won = result.winner === 'player';
  s.phase = mut<Phase>({
    kind: 'battle',
    node,
    input,
    won,
    attempt: 0,
    reward: battleReward(ctx, s, node, won, context, input),
    // A lost duel wounds the unit instead of costing health (spec 0059 step 3).
    loss: won || context === 'duel' ? null : healthLoss(ctx, s, node, result),
    context,
    ...(opts.chosen ? { chosen: true } : {}),
    ...(opts.back ? { back: opts.back } : {}),
    ...(opts.fielded ? { fielded: [...opts.fielded] } : {}),
  });
}

/** The card taken from a prize: an item to the inventory, a unit to the warband. */
function takePrize(ctx: GameCtx, s: Draft, card: PrizeCard | undefined): void {
  if (!card) fail('No such card');
  if (card.kind === 'item') s.inventory.push(card.id);
  else if (canJoin(ctx, s, card.id)) joinUnit(ctx, s, card.id);
  else fail('No room in your warband');
}

/** The act's boss team for this run (spec 0153): the boss its seed picked, with its skills, and the escort. */
function rollBossTeam(
  ctx: GameCtx,
  s: Draft,
  act: ActDef,
  node: MapNode,
  terrain: TerrainGrid | undefined,
): BattleUnitSetup[] {
  const boss = bossOf(ctx, s.seed, s.act);
  return stream(s, 'enemies', (r) => mut(generateEnemies(ctx, act, node, r, terrain, { boss })));
}

function enterNode(ctx: GameCtx, s: Draft, id: NodeId): void {
  const node = s.map.nodes[id] as MapNode | undefined;
  if (!node) fail('Unknown node');
  const act = currentAct(ctx, s);
  // Before the place opens (spec 0059 step 3): wounds close with time, and a unit away comes back.
  // Inside a site these clocks read the gate (spec 0071 AC-5), and no promise is passed there.
  const gate = s.site?.gate;
  healWounds(s, marchFloor(s, node.floor));
  questReturn(ctx, s, gate ?? id);
  // Spec 0059 step 4: a bounty or a cart whose place you passed is lost.
  if (!gate) promisesPassed(ctx, s, id);
  switch (node.type) {
    case 'minigame':
      enterMinigame(ctx, s, act, node);
      return;
    case 'siege':
      enterSiege(ctx, s, act, node);
      settleBoard(ctx, s, s.phase.kind === 'prepare' ? s.phase.terrain : undefined);
      if (s.recruitRow?.locked) keepRow(ctx, s, node.floor);
      else s.recruitRow = { offers: mut(rollRecruitOffers(ctx, s, node.floor)), locked: false };
      return;
    case 'battle':
    case 'elite':
    case 'boss': {
      // The ferry (spec 0109): the next battle place is passed by, its fight event never met.
      if (node.type === 'battle' && takeOmen(s, 'skip')) {
        s.phase = { kind: 'event', node: id, event: SAILED_PAST, chosen: null };
        return;
      }
      // Ground first (spec 0036): enemies are placed around it.
      const ground = rollTerrain(ctx, act, s.seed, node, id);
      // A traveler or the weather (spec 0095), never the kind met last.
      const fightEvent = rollFightEvent(ctx, act, s.seed, node, id, s.lastFightEvent, finishedLines(ctx, s));
      if (fightEvent) s.lastFightEvent = fightEvent.kind;
      const harder = node.type !== 'boss' ? heldOmen(s, 'harder', (o) => o.on === node.type && !o.at) : null;
      if (harder) markOmen(s, harder, id);
      const enemy =
        node.type === 'boss'
          ? rollBossTeam(ctx, s, act, node, ground?.terrain)
          : stream(s, 'enemies', (r) =>
              generateEnemies(
                ctx,
                act,
                node,
                r,
                ground?.terrain,
                harder ? { budgetMult: harder.budgetMult } : {},
              ),
            );
      omensOnEnemy(ctx, s, act, node, enemy, ground?.terrain);
      s.phase = mut<Phase>({
        kind: 'prepare',
        node: id,
        enemy,
        attempt: 0,
        ...(ground ?? {}),
        ...(fightEvent ? { fightEvent: mut(fightEvent) } : {}),
      });
      settleBoard(ctx, s, ground?.terrain);
      // The recruit row (spec 0037): a locked one comes back once, else a fresh one.
      if (s.recruitRow?.locked) keepRow(ctx, s, node.floor);
      else s.recruitRow = { offers: mut(rollRecruitOffers(ctx, s, node.floor)), locked: false };
      return;
    }
    case 'pit':
      s.phase = { kind: 'pit', node: id };
      return;
    case 'treasure': {
      // Spec 0106: the chest's rarity first, then its items of that rarity and its gold pile.
      const cfg = ctx.config.places.treasure;
      const { rarity, items } = stream(s, 'rewards', (r) => {
        const tier = r.weighted(
          cfg.rarityWeights.map((w, i) => [i + 1, w] as const).filter(([, w]) => w > 0),
        );
        return { rarity: tier, items: rollItemOffer(ctx, cfg.choices, r, tier) };
      });
      s.phase = mut<Phase>({ kind: 'treasure', node: id, rarity, items, gold: cfg.gold[rarity - 1] ?? 0 });
      return;
    }
    case 'rest':
      s.phase = { kind: 'rest', node: id };
      return;
    case 'inn':
      s.phase = mut<Phase>({
        kind: 'inn',
        node: id,
        offers: stream(s, 'offers', (r) => rollInn(ctx, node.floor, r, openLines(ctx, s))),
        slot: { price: ctx.config.places.inn.slotPrice, sold: false },
      });
      return;
    case 'smithy':
      s.phase = mut<Phase>({ kind: 'smithy', node: id, ...rollSmithy(ctx, s) });
      return;
    case 'detour':
      enterDetour(ctx, s, id);
      return;
    case 'event': {
      // The gods' own event (spec 0173) comes first when it is due; the pool keeps its turn.
      if (ctx.content.db.events[GODS_EVENT] && godsWatch(ctx, s, id)) {
        s.godsMet = s.act;
        const ev = ctx.content.db.events[GODS_EVENT];
        const rolled = rollPlace(ctx, s, ev, node);
        s.phase = mut<Phase>({
          kind: 'event',
          node: id,
          event: ev.id,
          chosen: null,
          ...(rolled ? { rolled } : {}),
        });
        return;
      }
      const all = node.site ? siteEvents(ctx, act.eventPool) : act.eventPool;
      const unseen = all.filter((e) => !s.seenEvents.includes(e));
      const pool = unseen.length ? unseen : all;
      const event = stream(s, 'events', (r) => r.pick(pool));
      s.seenEvents.push(event);
      // An event that rolls its cards on arrival (spec 0109): the forge, the crates.
      const def = ctx.content.db.events[event];
      const rolled = def?.roll ? rollPlace(ctx, s, def, node) : undefined;
      const finished = [...finishedLines(ctx, s)];
      s.phase = mut<Phase>({
        kind: 'event',
        node: id,
        event,
        chosen: null,
        ...(rolled ? { rolled } : {}),
        ...(finished.length ? { finished } : {}),
      });
      return;
    }
    case 'quest':
    case 'prisoner':
    case 'encounter':
    case 'bounty':
    case 'hoard': {
      // A place built on an event (spec 0059): it rolls its offer now.
      const ev = placeEvent(ctx, node.type);
      if (!ev) fail(`No event for ${node.type}`);
      const rolled = rollPlace(ctx, s, ev, node);
      s.phase = mut<Phase>({
        kind: 'event',
        node: id,
        event: ev.id,
        chosen: null,
        ...(rolled ? { rolled } : {}),
      });
      return;
    }
  }
}

/**
 * What a battle pays (spec 0037): battle gold plus the old recruit points as gold on a win, loss gold on a
 * loss. A place's fight pays by its context (spec 0059): a freed prisoner is the whole prize, a duel takes
 * the champion's best item (or gold), a band fight pays a battle's reward times `fightMult`.
 */
function battleReward(
  ctx: GameCtx,
  s: Draft,
  nodeId: NodeId,
  won: boolean,
  context?: BattleContext,
  input?: BattleInput,
): BattleReward {
  const node = s.map.nodes[nodeId];
  if (!node) fail('Unknown node');
  const econ = ctx.config.economy;
  const rc = econ.recruit;
  const elite = node.type === 'elite';
  // A siege wave banks its gold in the siege instead (spec 0059 step 4).
  if (context === 'siege') return { gold: 0, item: null };
  // An event's fight pays with its card's win outcomes, applied when it is back at the event (spec 0109).
  if (context === 'eventDuel' || context === 'eventFight') return { gold: 0, item: null };
  if (context === 'prisoner' || context === 'duel') {
    if (!won || context === 'prisoner') return { gold: 0, item: null };
    const prize = duelPrize(ctx, input?.enemy[0]);
    return { gold: prize.gold ?? 0, item: prize.item ?? null };
  }
  if (!won) {
    const base = ctx.config.run.loss.goldOnLoss ? (elite ? econ.eliteGold : econ.battleGold) : 0;
    // Spec 0098: a loss right after a loss on the march pays a little more.
    const streak = !context && (s.lossStreak ?? 0) > 0 ? rc.lossStreakGold : 0;
    return { gold: base + rc.lossGold + streak, item: null, ...(streak > 0 ? { lossStreak: streak } : {}) };
  }
  if (node.type === 'boss') return { gold: econ.bossGold[s.act] ?? 0, item: null };
  // An elite on the march leaves its spoils to pick one from (spec 0161), else one component picked for you;
  // a site's lord gives an item a tier better (spec 0071).
  const lord = isLord(s, nodeId) ? currentAct(ctx, s).map.sites : undefined;
  const choices = econ.eliteItemChoices;
  const spoils =
    elite && !lord && !context && choices > 1
      ? stream(s, 'rewards', (r) => rollItemOffer(ctx, choices, r, econ.eliteItemTier))
      : [];
  const pick = spoils.length ? { spoils } : {};
  const item = lord
    ? lordItem(ctx, s, lord.lordTierBonus)
    : elite && !spoils.length
      ? (stream(s, 'rewards', (r) => rollItemOffer(ctx, 1, r, econ.eliteItemTier))[0] ?? null)
      : null;
  // A harder fight an event promised (spec 0109) pays its extra on a win.
  const omen = !context ? heldOmen(s, 'harder', (o) => o.at === nodeId) : null;
  const extraItem =
    omen?.itemTier !== undefined
      ? (stream(s, 'rewards', (r) => r.pick(itemPool(ctx, omen.itemTier ?? 1))) ?? null)
      : null;
  const gold = winGold(ctx, node) + (omen?.gold ?? 0);
  // The promised item comes on top of whatever else this fight pays (spec 0161).
  const found = item ?? extraItem;
  const extras = { ...pick, ...(item && extraItem ? { promised: extraItem } : {}) };
  if (context === 'encounter')
    return { gold: Math.round(gold * ctx.config.places.encounter.fightMult), item: found };
  // The bounty's target beaten (spec 0059 step 4): its pay on top of the elite's own.
  if (s.bounty?.target === nodeId && !context) {
    const b = ctx.config.places.bounty;
    const pool = itemPool(ctx, b.itemTier);
    const extra = pool.length ? stream(s, 'rewards', (r) => r.pick(pool)) : null;
    return { gold, item: found, bounty: { gold: b.gold, item: extra }, ...extras };
  }
  return { gold, item: found ?? battleFind(ctx, s, node, context), ...extras };
}

/** What a won plain battle on the march leaves: an item every `battleItemEvery` wins, else nothing. */
function battleFind(
  ctx: GameCtx,
  s: Draft,
  node: MapNode,
  context: BattleContext | undefined,
): ItemId | null {
  const { battleItemEvery: every, battleItemTier: tier } = ctx.config.economy;
  if (context || node.type !== 'battle' || every <= 0 || (s.dryWins ?? 0) + 1 < every) return null;
  return stream(s, 'rewards', (r) => rollItemOffer(ctx, 1, r, tier))[0] ?? null;
}

/** The health a lost fight takes: its loss, or all of it at a boss that ends the run. */
function healthLostBy(
  ctx: GameCtx,
  s: Pick<RunState, 'health'>,
  ph: {
    readonly loss?: { readonly total: number } | null | undefined;
    readonly chosen?: boolean | undefined;
  } | null,
  type: string | undefined,
): number {
  const cost = ph?.loss?.total ?? (type === 'boss' && ctx.config.run.loss.boss === 'endRun' ? s.health : 0);
  // A fight a place offered as a choice never takes you below 1 health (spec 0059).
  return Math.min(ph?.chosen ? s.health - 1 : s.health, cost);
}

/** Whether the fight on screen, once finished, ends the run: lost, and it takes the last health. */
export function battleEndsRun(ctx: GameCtx, s: RunState): boolean {
  const ph = s.phase;
  if (ph.kind !== 'battle' || ph.won || ph.minigame) return false;
  return s.health - healthLostBy(ctx, s, ph, s.map.nodes[ph.node]?.type) <= 0;
}

function finishBattle(ctx: GameCtx, s: Draft, nodeId: NodeId, won: boolean): void {
  const node = s.map.nodes[nodeId];
  if (!node) fail('Unknown node');
  const prev = s.phase.kind === 'battle' ? s.phase : null;
  if (prev) {
    s.gold += prev.reward.gold;
    if (prev.reward.item) s.inventory.push(prev.reward.item);
    if (prev.reward.promised) s.inventory.push(prev.reward.promised);
    if (prev.reward.bounty) {
      s.gold += prev.reward.bounty.gold;
      if (prev.reward.bounty.item) s.inventory.push(prev.reward.bounty.item);
    }
  }
  // A minigame's fight (spec 0059 step 5): back to its panel; no health, no battle count.
  if (prev?.minigame) return settleMinigame(s, prev.minigame);
  // Every other fight wears the board blessings down by one (spec 0108).
  wearBlessings(s);
  // The march's own fights spend what events left waiting (spec 0109).
  if (!prev?.context) spendOmens(s, nodeId);
  // Spec 0107: losing any fight on a risky detour loses the hoard at its end.
  if (!won && node.branch?.flavour === 'risky') {
    const id = node.branch.id;
    for (const n of Object.values(s.map.nodes)) if (n.type === 'hoard' && n.branch?.id === id) n.lost = true;
  }
  // The loss streak (spec 0098) counts the march's own fights only: battle, elite and boss nodes.
  if (!prev?.context) {
    if (won && node.type === 'battle') {
      if (prev?.reward.item) delete s.dryWins;
      else s.dryWins = (s.dryWins ?? 0) + 1;
    }
    if (won) delete s.lossStreak;
    else s.lossStreak = (s.lossStreak ?? 0) + 1;
  }
  // The bounty's target fought (spec 0059 step 4): paid above when won, forfeit when lost.
  if (s.bounty?.target === nodeId && !prev?.context) {
    if (won) s.bounty = null;
    else forfeitBounty(ctx, s);
  }

  // The units that fought it: their wounds close (spec 0059 step 3).
  for (const u of s.units) if (prev?.fielded?.includes(u.uid)) delete u.wounded;
  const back = prev?.back;

  const siege = prev?.siege;
  if (won) {
    s.stats.battlesWon += 1;
    // A hired traveler stays for good after a win (spec 0095), if there is room for him.
    const ev = prev?.fightEvent;
    if (ev?.kind === 'traveler' && ev.side === 'player' && canAcquire(ctx, s, ev.unit))
      acquire(ctx, s, ev.unit);
    // The Surgeon (spec 0163).
    if (!prev?.context) s.health = Math.min(ctx.config.run.health, s.health + ctx.config.run.healOnWin);
    if (siege) {
      if (siegeGoesOn(siege)) {
        s.phase = mut<Phase>({ kind: 'siege', ...siege });
        return;
      }
      // All three fights won (spec 0104): the gold pile, then a pick of the prize.
      const at = s.map.nodes[siege.node];
      const gold = ctx.config.places.siege.prizeGold;
      s.gold += gold;
      const cards = at ? rollSiegePrize(ctx, s, at) : [];
      s.phase = cards.length
        ? mut<Phase>({ kind: 'siegePrize', node: siege.node, gold, cards })
        : { kind: 'map' };
      return;
    }
    if (back) return backToPlace(ctx, s, back, prev?.context, true, prev?.reward, 0);
    if (node.type === 'boss') {
      // The last act wins the run. Else the boss's prize (spec 0153), the act cleared screen, then the next
      // act's map (spec 0014).
      if (s.act + 1 >= ctx.content.db.acts.length) {
        s.phase = { kind: 'ended', outcome: 'victory' };
        return;
      }
      const cards = rollBossPrize(ctx, s, currentAct(ctx, s), node, prev?.input.enemy ?? []);
      s.phase = cards.length
        ? mut<Phase>({ kind: 'bossPrize', node: nodeId, gold: prev?.reward.gold ?? 0, cards })
        : { kind: 'actCleared', act: s.act };
      return;
    }
    const spoils = prev?.reward.spoils ?? [];
    s.phase = spoils.length ? mut<Phase>({ kind: 'spoils', node: nodeId, items: spoils }) : { kind: 'map' };
    return;
  }

  s.stats.battlesLost += 1;
  const lost = healthLostBy(ctx, s, prev, node.type);
  s.health -= lost;
  // Booked on the march's floor: inside a site, the gate's (spec 0071).
  const at = marchFloor(s, node.floor);
  s.stats.healthLostByFloor[at] = (s.stats.healthLostByFloor[at] ?? 0) + lost;
  if (s.health <= 0) {
    s.phase = { kind: 'ended', outcome: 'defeat' };
    return;
  }
  // A lost siege fight ends the siege (spec 0104): the loss is taken above, no gold.
  if (siege) {
    s.phase = { kind: 'map' };
    return;
  }
  if (back) return backToPlace(ctx, s, back, prev?.context, false, prev?.reward, lost);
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

/** After a place's fight (spec 0059): settle what it won or cost, then back to the place's result. */
function backToPlace(
  ctx: GameCtx,
  s: Draft,
  back: PlaceReturn,
  context: BattleContext | undefined,
  won: boolean,
  reward: BattleReward | undefined,
  health: number,
): void {
  const rolled = back.event.rolled;
  let gold = reward?.gold ?? 0;
  // The prisoner joins; if the warband filled up on the prepare screen, its worth is paid out instead.
  if (won && context === 'prisoner' && rolled?.kind === 'prisoner') {
    if (canJoin(ctx, s, rolled.unit)) joinUnit(ctx, s, rolled.unit);
    else {
      const worth = (ctx.content.db.units[rolled.unit]?.cost ?? 1) * ctx.config.units.goldPerCost;
      s.gold += worth;
      gold += worth;
    }
  }
  // A lost duel wounds every unit that fought it (spec 0087).
  if (!won && (context === 'duel' || context === 'eventDuel')) {
    const node = s.map.nodes[back.event.node];
    for (const uid of back.uids ?? (back.uid !== undefined ? [back.uid] : [])) {
      const u = s.units.find((x) => x.uid === uid);
      if (u && node) u.wounded = marchFloor(s, node.floor) + ctx.config.places.encounter.woundFloors;
    }
  }
  // An event's fight won (spec 0109): its card's win outcomes are the pay.
  let item = reward?.item ?? null;
  if (won && (context === 'eventDuel' || context === 'eventFight')) {
    const choice = eventChoices(ctx, s, back.event)[back.choice];
    const fight = choice?.outcomes.find((o) => o.kind === 'challenge');
    const goldBefore = s.gold;
    const items = s.inventory.length;
    for (const o of fight?.kind === 'challenge' ? fight.win : []) applyOutcome(ctx, s, o, back);
    gold += s.gold - goldBefore;
    item = s.inventory[items] ?? item;
  }
  s.phase = mut<Phase>({
    ...back.event,
    chosen: back.choice,
    fought: won ? 'won' : 'lost',
    spoils: { gold, item, health },
  });
}

/** A locked row comes back once; a line you brought to 3★ since then gives its card to another unit. */
function keepRow(ctx: GameCtx, s: Draft, floor: number): void {
  const row = s.recruitRow;
  if (!row) return;
  row.locked = false;
  swapFinished(ctx, s, floor);
}

/** Cards on the row whose line you brought to 3★ since it was rolled go to other units. */
function swapFinished(ctx: GameCtx, s: Draft, floor: number): void {
  const row = s.recruitRow;
  if (!row) return;
  const done = finishedLines(ctx, s);
  const stale = row.offers.filter((o) => !o.sold && done.has(o.id));
  if (!stale.length) return;
  const lines = openLines(ctx, s).filter((id) => !row.offers.some((o) => o.id === id));
  const fresh = stream(s, 'rewards', (r) => rollUnitOffer(ctx, floor, stale.length, r, lines));
  stale.forEach((o, i) => {
    const id = fresh[i];
    if (id === undefined) return;
    // A shop tax stays on the card.
    o.cost += (ctx.content.db.units[id]?.cost ?? 0) - (ctx.content.db.units[o.id]?.cost ?? 0);
    o.id = id;
  });
}

/** Recruit offers: distinct 1 star units, rarity rolled by floor odds, priced in gold at their cost. */
function rollRecruitOffers(ctx: GameCtx, s: Draft, floor: number): RecruitOffer[] {
  const rc = ctx.config.economy.recruit;
  const ids = stream(s, 'rewards', (r) => rollUnitOffer(ctx, floor, rc.offerSize, r, openLines(ctx, s)));
  // A shop tax an event left (spec 0109) adds to each price for a few recruit rows.
  const tax = heldOmen(s, 'shopTax');
  if (tax) {
    const left = tax.visits - 1;
    s.omens = (s.omens ?? []).flatMap((o) =>
      o === tax ? (left > 0 ? [{ ...tax, visits: left }] : []) : [o],
    );
    if (!s.omens.length) delete s.omens;
  }
  return ids.map((id) => ({
    id,
    cost: (ctx.content.db.units[id]?.cost ?? 1) + (tax?.gold ?? 0),
    sold: false,
  }));
}

/**
 * A detour (spec 0096): its event, rolled from the run seed and the place, applies at once. Health lost
 * here never takes you below 1; what changed is kept for the dialog.
 */
function enterDetour(ctx: GameCtx, s: Draft, id: NodeId): void {
  const all = Object.keys(ctx.content.db.detours).sort();
  if (!all.length) {
    s.phase = { kind: 'map' };
    return;
  }
  const detour = all[createRng(hashSeed(s.seed, 'detour', id)).int(0, all.length - 1)] as string;
  const def = ctx.content.db.detours[detour];
  const before = { gold: s.gold, health: s.health, items: allItems(s) };
  // Units come from what the outcomes did, not a before and after diff: a recruit that completes a
  // merge removes copies the player already had, and those are not losses.
  const picked = s.stats.unitsPicked.length;
  const evolvedFrom = s.stats.unitsEvolved.length;
  const lostUnits: UnitId[] = [];
  let stats: DetourResult['stats'];
  for (const o of def?.outcomes ?? []) {
    const had = o.kind === 'loseRandomBenchUnit' ? s.units.map((u) => [u.uid, u.def] as const) : [];
    applyOutcome(ctx, s, o);
    for (const [uid, d] of had) if (!s.units.some((u) => u.uid === uid)) lostUnits.push(d);
    if (o.kind === 'boardStats' && boardUnits(s).length > 0) stats = addMods(stats ?? {}, o.stats);
  }
  s.health = Math.max(1, s.health);
  const after = allItems(s);
  const evolved = s.stats.unitsEvolved.slice(evolvedFrom);
  const result: DetourResult = {
    gold: s.gold - before.gold,
    health: s.health - before.health,
    items: minus(after, before.items),
    lostItems: minus(before.items, after),
    units: s.stats.unitsPicked.slice(picked),
    lostUnits,
    ...(evolved.length ? { evolved } : {}),
    ...(stats ? { stats } : {}),
  };
  s.phase = mut<Phase>({ kind: 'detour', node: id, detour, result });
}

interface Snapshot {
  readonly gold: number;
  readonly health: number;
  readonly items: ItemId[];
  readonly picked: number;
  readonly evolved: number;
  readonly blessings: number;
  readonly omens: number;
  readonly units: readonly { readonly uid: UnitUid; readonly def: UnitId }[];
}

function snapshot(s: Draft): Snapshot {
  return {
    gold: s.gold,
    health: s.health,
    items: allItems(s),
    picked: s.stats.unitsPicked.length,
    evolved: s.stats.unitsEvolved.length,
    blessings: s.blessings?.length ?? 0,
    omens: s.omens?.length ?? 0,
    units: s.units.map((u) => ({ uid: u.uid, def: u.def })),
  };
}

/** What an event choice changed since `before` (spec 0109). */
function changes(ctx: GameCtx, s: Draft, before: Snapshot, choice: EventChoice, uid?: UnitUid): EventResult {
  const after = allItems(s);
  const gave = choice.outcomes.some((o) => o.kind === 'sellPicked' || o.kind === 'losePicked');
  const lost = gave ? before.units.filter((u) => u.uid === uid && !s.units.some((x) => x.uid === u.uid)) : [];
  const evolved = s.stats.unitsEvolved.slice(before.evolved);
  const fresh = (s.blessings ?? []).slice(before.blessings);
  const board = fresh.filter((b) => b.uid === undefined && b.trait === undefined);
  const named = fresh.filter((b) => b.uid !== undefined || b.trait !== undefined);
  const omens = (s.omens ?? []).slice(before.omens);
  const stats = board.reduce<StatMods | undefined>((acc, b) => addMods(acc ?? {}, b.stats), undefined);
  return {
    gold: s.gold - before.gold,
    health: s.health - before.health,
    items: minus(after, before.items),
    lostItems: minus(before.items, after),
    units: s.stats.unitsPicked.slice(before.picked),
    lostUnits: lost.map((u) => u.def),
    ...(evolved.length ? { evolved } : {}),
    ...(stats && boardUnits(s).length ? { stats } : {}),
    ...(named.length
      ? {
          blessed: named.map((b) => ({
            who: b.trait ?? s.units.find((u) => u.uid === b.uid)?.def ?? '',
            stats: b.stats,
            fights: b.fights,
          })),
        }
      : {}),
    ...(omens.length ? { omens: omens.map(({ at: _a, ...o }) => o) } : {}),
  };
}

/** Every item the run holds: the inventory and what the units carry. */
const allItems = (s: Draft): ItemId[] => [...s.inventory, ...s.units.flatMap((u) => u.items)];

/** `a` without one copy of each item in `b`. */
function minus(a: readonly ItemId[], b: readonly ItemId[]): ItemId[] {
  const left = [...b];
  return a.filter((x) => {
    const i = left.indexOf(x);
    if (i < 0) return true;
    left.splice(i, 1);
    return false;
  });
}

/** The place a choice was made at: only outcomes made at a place need it (a detour's never do). */
function need(back: PlaceReturn | undefined): PlaceReturn {
  if (!back) fail('Not at a place');
  return back;
}

function applyOutcome(ctx: GameCtx, s: Draft, o: EventOutcome, back?: PlaceReturn): void {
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
      // The run pool only (spec 0032). Never another faction or class than the card says: `eventChoices`
      // drops a choice whose trait the pool lacks at this cost.
      const pool = playerUnitPool(ctx, {
        cost: o.cost,
        lines: openLines(ctx, s),
        ...(o.trait ? { trait: o.trait } : {}),
      });
      if (!pool.length) {
        s.gold += o.cost * ctx.config.units.goldPerCost;
        return;
      }
      const id = stream(s, 'events', (r) => r.pick(pool));
      if (canAcquire(ctx, s, id)) acquire(ctx, s, id);
      else s.gold += o.cost * ctx.config.units.goldPerCost; // no room: paid out instead
      return;
    }
    case 'boardStats':
      bless(ctx, s, o.stats);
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
      // Where the items it may take sit in a list.
      const fits = (items: readonly ItemId[]): number[] =>
        items.flatMap((id, i) =>
          o.tier === undefined || ctx.content.db.items[id]?.tier === o.tier ? [i] : [],
        );
      const loose = fits(s.inventory);
      if (loose.length) {
        s.inventory.splice(
          stream(s, 'events', (r) => r.pick(loose)),
          1,
        );
        return;
      }
      const holders = s.units.filter((u) => fits(u.items).length > 0);
      if (!holders.length) return;
      const u = stream(s, 'events', (r) => r.pick(holders));
      u.items.splice(
        stream(s, 'events', (r) => r.pick(fits(u.items))),
        1,
      );
      return;
    }
    case 'nothing':
      return;
    case 'recruit':
      joinUnit(ctx, s, o.unit);
      return;
    case 'sendAway': {
      const at = need(back);
      if (at.uid === undefined) fail('Pick a unit');
      sendAway(s, o.quest, at.uid, at.event.node);
      return;
    }
    case 'trade': {
      const at = need(back);
      if (at.uid === undefined) fail('Pick a unit');
      tradeUnit(ctx, s, at.uid, o.unit);
      return;
    }
    case 'fight':
      placeFight(ctx, s, o.context, need(back));
      return;
    case 'markTarget': {
      const r = need(back).event.rolled;
      if (r?.kind !== 'contract' || r.target === null) fail('No contract here');
      s.bounty = { target: r.target };
      return;
    }
    // Spec 0109.
    case 'bless':
      bless(ctx, s, o.stats, {
        ...(o.fights !== undefined ? { fights: o.fights } : {}),
        ...(o.picked ? { uid: pickedUid(back) } : {}),
        ...(o.trait !== undefined ? { trait: o.trait } : {}),
      });
      return;
    case 'omen':
      s.omens = [...(s.omens ?? []), mut(o.omen)];
      return;
    case 'gamble': {
      const won = stream(s, 'events', (r) => r.next()) < o.chance;
      for (const x of won ? o.win : o.lose) applyOutcome(ctx, s, x, back);
      if (s.phase.kind === 'event') s.phase.fought = won ? 'won' : 'lost';
      return;
    }
    case 'challenge':
      eventChallenge(ctx, s, o, need(back));
      return;
    case 'blessGod':
      chooseFor(ctx, s, pickedUid(back), o.god);
      return;
    case 'sellPicked':
    case 'losePicked': {
      const uid = pickedUid(back);
      const u = s.units.find((x) => x.uid === uid);
      if (!u) fail('No such unit');
      s.inventory.push(...u.items);
      s.units = s.units.filter((x) => x !== u);
      if (o.kind === 'sellPicked') s.gold += sellValue(ctx, u.def) + o.bonus;
      return;
    }
    case 'copyPicked': {
      const u = s.units.find((x) => x.uid === pickedUid(back));
      if (!u) fail('No such unit');
      if (canJoin(ctx, s, u.def)) joinUnit(ctx, s, u.def);
      else s.gold += (ctx.content.db.units[u.def]?.cost ?? 1) * ctx.config.units.goldPerCost;
      return;
    }
    case 'replaceItem': {
      const i = s.inventory.indexOf(o.take);
      if (i >= 0) s.inventory.splice(i, 1);
      else {
        const u = s.units.find((x) => x.items.includes(o.take));
        if (!u) fail('You no longer have that item');
        u.items.splice(u.items.indexOf(o.take), 1);
      }
      s.inventory.push(...o.give);
      return;
    }
    case 'peek': {
      const ph = s.phase;
      if (ph.kind !== 'event' || ph.rolled?.kind !== 'crates') fail('Nothing to peek at');
      const i = stream(s, 'events', (r) =>
        r.int(0, ph.rolled && 'order' in ph.rolled ? ph.rolled.order.length - 1 : 0),
      );
      ph.rolled = { ...ph.rolled, peeked: i };
      return;
    }
  }
}

/** The event that stands in for a battle the ferry passed by (spec 0109). */
const SAILED_PAST = 'sailed_past';

const pickedUid = (back: PlaceReturn | undefined): UnitUid => {
  const uid = need(back).uid;
  if (uid === undefined) fail('Pick a unit');
  return uid;
};

/** The first held omen of a kind (that passes `test`), or null. */
function heldOmen<K extends Omen['kind']>(
  s: Pick<Draft, 'omens'>,
  kind: K,
  test: (o: Extract<HeldOmen, { kind: K }>) => boolean = () => true,
): Extract<HeldOmen, { kind: K }> | null {
  for (const o of s.omens ?? [])
    if (o.kind === kind && test(o as Extract<HeldOmen, { kind: K }>))
      return o as Extract<HeldOmen, { kind: K }>;
  return null;
}

/** Takes one held omen of a kind; true when there was one. */
function takeOmen(s: Draft, kind: Omen['kind']): boolean {
  const o = heldOmen(s, kind);
  if (!o) return false;
  dropOmen(s, o);
  return true;
}

function dropOmen(s: Draft, o: HeldOmen): void {
  const i = (s.omens ?? []).indexOf(o);
  if (i >= 0) s.omens?.splice(i, 1);
  if (!s.omens?.length) delete s.omens;
}

function markOmen(s: Draft, o: HeldOmen, at: NodeId): void {
  const i = (s.omens ?? []).indexOf(o);
  if (i >= 0 && s.omens) s.omens[i] = { ...o, at };
}

/** What omens do to a march fight's enemy as it is rolled: a foe who joins, a weakened boss. */
function omensOnEnemy(
  ctx: GameCtx,
  s: Draft,
  act: ActDef,
  node: MapNode,
  enemy: BattleUnitSetup[],
  terrain: TerrainGrid | undefined,
): void {
  if (node.type !== 'boss') {
    const foe = heldOmen(s, 'foeJoins');
    if (foe) {
      dropOmen(s, foe);
      const t = travelerSetup(ctx, act, node.floor, foe.unit, 'enemy', terrain, enemy);
      if (t) {
        const { traveler: _t, ...plain } = t;
        enemy.push(plain);
      }
    }
    return;
  }
  // Every curse laid on this act's boss, not only the first.
  let pct = 0;
  for (let weak = heldOmen(s, 'bossHp'); weak; weak = heldOmen(s, 'bossHp')) {
    pct += weak.pct;
    dropOmen(s, weak);
  }
  if (!pct) return;
  for (let i = 0; i < enemy.length; i++) {
    const e = enemy[i];
    if (e) enemy[i] = { ...e, bonus: addMods(e.bonus ?? {}, { pct: { maxHp: -pct } }) };
  }
}

/** After a march fight (spec 0109): tithes pay or bleed, and a harder fight's omen is spent. */
function spendOmens(s: Draft, nodeId: NodeId): void {
  if (!s.omens) return;
  const left: HeldOmen[] = [];
  for (const o of s.omens) {
    if (o.kind === 'harder' && o.at === nodeId) continue;
    if (o.kind === 'tithe') {
      s.gold = Math.max(0, s.gold + (o.gold ?? 0));
      s.health = Math.max(1, s.health + (o.health ?? 0));
      if (o.fights > 1) left.push({ ...o, fights: o.fights - 1 });
      continue;
    }
    left.push(o);
  }
  if (left.length) s.omens = left;
  else delete s.omens;
}

/**
 * An event's fight (spec 0109). With a foe, the picked unit duels it on open ground at the floor's enemy
 * scaling; else the prepare screen opens against the act's units at `budgetMult` times a battle's budget.
 */
function eventChallenge(
  ctx: GameCtx,
  s: Draft,
  o: Extract<EventOutcome, { kind: 'challenge' }>,
  back: PlaceReturn,
): void {
  const nodeId = back.event.node;
  const node = s.map.nodes[nodeId];
  if (!node) fail('Unknown node');
  const act = currentAct(ctx, s);
  if (o.foe !== undefined) {
    const u = s.units.find((x) => x.uid === back.uid);
    if (!u) fail('Pick a unit');
    const [mine] = autoPlace(ctx, [u.def], 'player');
    const foe = travelerSetup(ctx, act, node.floor, o.foe, 'enemy', undefined, []);
    if (!mine || !foe) fail('No ground to duel on');
    const { traveler: _t, ...enemy } = foe;
    const player: BattleUnitSetup = {
      def: u.def,
      items: u.items,
      cell: mine,
      bonus: battleBonus(ctx, s, u),
      ...payGods(ctx, s, [u])[0],
    };
    startPlaceBattle(ctx, s, nodeId, 'eventDuel', [player], [enemy], {
      chosen: true,
      back,
      fielded: [u.uid],
    });
    return;
  }
  const enemy = stream(s, 'enemies', (r) =>
    generateEnemies(ctx, act, node, r, undefined, { budgetMult: o.budgetMult ?? 1 }),
  );
  s.phase = mut<Phase>({
    kind: 'prepare',
    node: nodeId,
    enemy,
    attempt: 0,
    context: 'eventFight',
    chosen: true,
    back,
  });
  swapFinished(ctx, s, node.floor);
}

/**
 * A fight a place offers (spec 0059 step 3), always a chosen one: the guards or the band on the prepare
 * screen, or a duel straight to battle (your picked unit against their champion, on open ground).
 */
function placeFight(
  ctx: GameCtx,
  s: Draft,
  context: 'prisoner' | 'encounter' | 'duel',
  back: PlaceReturn,
): void {
  const nodeId = back.event.node;
  const node = s.map.nodes[nodeId];
  const rolled = back.event.rolled;
  if (!node || !rolled) fail('Nothing to fight');
  if (context === 'duel') {
    // Your picked units against the champion and the band's strongest, as many a side (spec 0087).
    const uids = back.uids ?? (back.uid !== undefined ? [back.uid] : []);
    const ours = uids.flatMap((uid) => s.units.filter((x) => x.uid === uid));
    const foes =
      rolled.kind === 'band'
        ? duelSide(ctx, rolled).flatMap((i) => {
            const m = rolled.members[i];
            return m ? [m] : [];
          })
        : [];
    if (ours.length === 0 || ours.length !== uids.length || foes.length === 0) fail('Nobody to duel');
    const myCells = autoPlace(
      ctx,
      ours.map((u) => u.def),
      'player',
    );
    const theirCells = autoPlace(
      ctx,
      foes.map((m) => m.def),
      'enemy',
    );
    const gods = payGods(ctx, s, ours);
    const player: BattleUnitSetup[] = ours.map((u, i) => ({
      def: u.def,
      items: u.items,
      cell: myCells[i] ?? fail('No ground to duel on'),
      bonus: battleBonus(ctx, s, u),
      ...gods[i],
    }));
    const enemy = foes.map((m, i) => ({ ...m, cell: theirCells[i] ?? fail('No ground to duel on') }));
    startPlaceBattle(ctx, s, nodeId, 'duel', player, enemy, {
      chosen: true,
      back,
      fielded: ours.map((u) => u.uid),
    });
    return;
  }
  const act = currentAct(ctx, s);
  const enemy =
    context === 'prisoner' && rolled.kind === 'prisoner'
      ? stream(s, 'enemies', (r) =>
          generateEnemies(ctx, act, node, r, undefined, {
            pool: guardPool(ctx, s, rolled.guards),
            budgetMult: ctx.config.places.prisoner.guardMult,
          }),
        )
      : rolled.kind === 'band'
        ? rolled.members
        : fail('Nothing to fight');
  s.phase = mut<Phase>({ kind: 'prepare', node: nodeId, enemy, attempt: 0, context, chosen: true, back });
  swapFinished(ctx, s, node.floor);
}

export { availableNodes };
