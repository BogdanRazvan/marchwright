/**
 * Naive balance bot. It plays through the same applyAction() the UI uses.
 * Policy: duplicates first, then the priciest common; strongest units fielded with melee in front;
 * the first evolution option; extra board slots bought when gold allows and the bench has units;
 * items fused greedily onto the strongest units.
 */
import {
  applyAction,
  forRun,
  autoPlace,
  choices,
  benchUnits,
  boardUnits,
  recipeFor,
  bribePrice,
  duelSide,
  canAcquire,
  currentAct,
  eventChoiceBlocked,
  eventChoices,
  eventHealthCost,
  localFloor,
  pickable,
  ransomOf,
  teamPower,
  unitPower,
  givesUp,
  isSkillGame,
  isPlaceGame,
  rulesOf,
  type PhaseOf,
  type PrizeCard,
  scoreRange,
  createRng,
  hashSeed,
  tollBlocked,
  tollTo,
  type NodeType,
  nextSlotPrice,
  previewEquip,
  craftOptions,
  teamSize,
  teamTraits,
  autoPitPlacement,
  bestPick,
  draftDone,
  pitJoinBlocked,
  type GameCtx,
  type MinigameSetup,
  type MinigameState,
  type OwnedUnit,
  type PlayerAction,
  type RunState,
  type ItemId,
  type UnitId,
} from '../core';

export interface BotLog {
  readonly picks: UnitId[];
  /** Minigame places visited (spec 0059 step 6). */
  minigames?: number;
  /** Siege fights fought and won, by fight (spec 0104): the wall, the courtyard, the keep. */
  siegeFights?: { tries: number; wins: number }[];
}

function power(ctx: GameCtx, u: OwnedUnit): number {
  return unitPower(ctx, u);
}

function act(ctx: GameCtx, s: RunState, a: PlayerAction): RunState {
  const r = applyAction(ctx, s, a);
  if (!r.ok) throw new Error(`bot action ${a.type} failed: ${r.error}`);
  return r.state;
}

function tryAct(ctx: GameCtx, s: RunState, a: PlayerAction): RunState {
  const r = applyAction(ctx, s, a);
  return r.ok ? r.state : s;
}

/** Score a unit offer: duplicates first (more copies = better), then cost. */
function offerScore(ctx: GameCtx, s: RunState, id: UnitId): number {
  const copies = s.units.filter((u) => u.def === id).length;
  const cost = ctx.content.db.units[id]?.cost ?? 0;
  return copies * 100 + cost;
}

function bestOffer(ctx: GameCtx, s: RunState, ids: readonly UnitId[]): number | null {
  let best: number | null = null;
  let bestScore = -Infinity;
  ids.forEach((id, i) => {
    const sc = offerScore(ctx, s, id);
    if (sc > bestScore) {
      best = i;
      bestScore = sc;
    }
  });
  return best;
}

/** Sell the weakest bench unit that isn't a pair, to make room. */
function makeRoom(ctx: GameCtx, s: RunState): RunState {
  const bench = [...benchUnits(s)].sort((a, b) => power(ctx, a) - power(ctx, b));
  const victim = bench.find((u) => s.units.filter((x) => x.def === u.def).length < 2) ?? bench[0];
  return victim ? tryAct(ctx, s, { type: 'sellUnit', uid: victim.uid }) : s;
}

function acquireWithRoom(ctx: GameCtx, s: RunState, id: UnitId): RunState {
  return canAcquire(ctx, s, id) ? s : makeRoom(ctx, s);
}

/**
 * Board value as the bot sees it: unit power, plus each active faction tier worth about 6% of
 * the board per unit it needs (roughly what `npm run factions` measures).
 */
function boardValue(ctx: GameCtx, units: readonly OwnedUnit[]): number {
  const raw = units.reduce((a, u) => a + power(ctx, u), 0);
  let pct = 0;
  for (const t of teamTraits(
    ctx.content,
    units.map((u) => u.def),
    ctx.warlord?.traits,
  )) {
    const def = ctx.content.db.traits[t.trait];
    const th = t.level >= 0 ? def?.thresholds[t.level] : undefined;
    if (def?.kind === 'faction' && th) pct += th.count * 6;
  }
  return raw * (1 + pct / 100);
}

/** Field the strongest units, then swap bench units in while that turns on faction bonuses. */
export function arrangeBoard(ctx: GameCtx, s: RunState): RunState {
  const max = teamSize(ctx, s);
  const ranked = [...s.units].sort((a, b) => power(ctx, b) - power(ctx, a) || a.uid - b.uid);
  // Distinct defs first so traits count; duplicates only if room remains.
  const chosen: OwnedUnit[] = [];
  const seen = new Set<string>();
  for (const u of ranked) {
    if (chosen.length >= max || seen.has(u.def)) continue;
    chosen.push(u);
    seen.add(u.def);
  }
  for (const u of ranked) if (chosen.length < max && !chosen.includes(u)) chosen.push(u);
  // Hill-climb: best single swap (or drop, for exact-count factions) until nothing improves.
  for (let pass = 0; pass < 12; pass++) {
    let best = boardValue(ctx, chosen);
    let move: (() => void) | null = null;
    for (let i = 0; i < chosen.length; i++) {
      for (const out of ranked) {
        if (chosen.includes(out)) continue;
        const trial = chosen.map((c, k) => (k === i ? out : c));
        const v = boardValue(ctx, trial);
        if (v > best + 1e-9) {
          best = v;
          move = () => (chosen[i] = out);
        }
      }
    }
    if (!move) break;
    move();
  }
  const cells = autoPlace(
    ctx,
    chosen.map((u) => u.def),
    'player',
    s.phase.kind === 'prepare' ? s.phase.terrain : undefined,
  );
  // Clear the board to the bench, then place.
  let st = s;
  let benchIdx = 0;
  const usedBench = (): Set<number> =>
    new Set(st.units.flatMap((u) => (u.slot.kind === 'bench' ? [u.slot.index] : [])));
  for (const u of s.units) {
    if (u.slot.kind !== 'board') continue;
    const used = usedBench();
    while (used.has(benchIdx)) benchIdx++;
    if (benchIdx >= ctx.config.run.benchSize) break;
    st = tryAct(ctx, st, { type: 'moveUnit', uid: u.uid, to: { kind: 'bench', index: benchIdx } });
  }
  chosen.forEach((u, i) => {
    const c = cells[i];
    if (c) st = tryAct(ctx, st, { type: 'moveUnit', uid: u.uid, to: { kind: 'board', x: c.x, y: c.y } });
  });
  return st;
}

/** The prize's unit card, when it would beat the weakest unit on the board. */
function prizeUnitAt(ctx: GameCtx, s: RunState, cards: readonly PrizeCard[]): number | undefined {
  const at = cards.findIndex((c) => c.kind === 'unit');
  const card = cards[at];
  if (!card) return undefined;
  const weakest = Math.min(...boardUnits(s).map((u) => power(ctx, u)));
  const fresh = power(ctx, {
    uid: -1,
    def: card.id,
    items: [],
    bonus: {},
    slot: { kind: 'bench', index: 0 },
  });
  return fresh > weakest ? at : undefined;
}

/** A relic in the inventory goes to the strongest tank with a free slot, else the strongest unit with one. */
function wearRelic(ctx: GameCtx, s: RunState): RunState {
  const db = ctx.content.db;
  const at = s.inventory.findIndex((id) => db.items[id]?.relic);
  const relic = s.inventory[at];
  if (relic === undefined) return s;
  const free = boardUnits(s)
    .filter((u) => previewEquip(ctx, s, relic, u.uid).kind === 'equip')
    .sort((a, b) => power(ctx, b) - power(ctx, a) || a.uid - b.uid);
  const u = free.find((x) => db.units[x.def]?.styles.includes('tank')) ?? free[0];
  return u ? act(ctx, s, { type: 'equipItem', inventoryIndex: at, uid: u.uid, fuseWith: null }) : s;
}

/** Equip every inventory item: fuse if possible, else strongest unit with a free slot. */
export function equipGreedy(ctx: GameCtx, s: RunState): RunState {
  let st = wearRelic(ctx, s);
  for (let guard = 0; guard < 32 && st.inventory.length > 0; guard++) {
    const item = st.inventory[0] as string;
    const board = st.units
      .filter((u) => u.slot.kind === 'board')
      .sort((a, b) => power(ctx, b) - power(ctx, a));
    const candidates = board.length ? board : [...st.units];
    let done = false;
    for (const u of candidates) {
      const p = previewEquip(ctx, st, item, u.uid);
      if (p.kind === 'fuse') {
        st = act(ctx, st, {
          type: 'equipItem',
          inventoryIndex: 0,
          uid: u.uid,
          fuseWith: p.options[0]?.heldIndex ?? 0,
        });
        done = true;
        break;
      }
    }
    if (!done)
      for (const u of candidates) {
        if (previewEquip(ctx, st, item, u.uid).kind === 'equip') {
          st = act(ctx, st, { type: 'equipItem', inventoryIndex: 0, uid: u.uid, fuseWith: null });
          done = true;
          break;
        }
      }
    if (!done) break;
  }
  // Spec 0102: three-part recipes are only made by crafting; make any the warband now holds.
  for (let guard = 0; guard < 8; guard++) {
    const opt = craftOptions(ctx, st).find((o) => o.parts.length > 2);
    if (!opt) break;
    st = act(ctx, st, { type: 'craftItem', parts: opt.parts });
  }
  return st;
}

/** The item that combines with one the warband holds (a random pick of the player's would too), else the first. */
function bestItem(ctx: GameCtx, s: RunState, ids: readonly ItemId[]): number {
  const held = [...s.inventory, ...boardUnits(s).flatMap((u) => u.items)];
  return Math.max(
    0,
    ids.findIndex((id) => held.some((h) => recipeFor(ctx.content, h, id) !== undefined)),
  );
}

/** Kinds the bot heads for first; every kind is listed (spec 0059), those not built yet never appear. */
const NODE_PREF: readonly NodeType[] = [
  'treasure',
  'inn',
  'battle',
  // After a battle, whose gold is worth more to the bot than what a smith sells (spec 0161).
  'smithy',
  'hoard',
  'event',
  'quest',
  'pit',
  'prisoner',
  'encounter',
  'minigame',
  'rest',
  'bounty',
  'siege',
  'elite',
  'boss',
  'excursion',
];
/** The bot pays a ransom or bribe only when this much gold is left after it, and a health toll only above `TOLL_HEALTH`. */
const GOLD_LEFT = 6;
const TOLL_HEALTH = 40;
/** A risky branch (spec 0060): taken at this much health or more (its prize is hidden, spec 0107). */
const RISKY_HEALTH = 50;
/** Under this much health the bot heals at rests, heads for them, and skips event choices that cost health. */
const LOW_HEALTH = 60;

/** One decision. Returns the next state. */
export function botStep(ctx: GameCtx, s: RunState, log: BotLog): RunState {
  if (s.evolution) return act(ctx, s, { type: 'chooseEvolution', index: 0 });
  const ph = s.phase;
  switch (ph.kind) {
    case 'map': {
      // Spec 0071: inside a site, straight on to the lord (no scouts), then back to the march. Every road
      // inside reaches the lord in the same number of steps, so the first (the lowest row) is as good as any.
      if (s.site) {
        const inside = choices(s);
        if (!inside.length) return act(ctx, s, { type: 'leaveSite' });
        return act(ctx, s, { type: 'chooseNode', node: inside[0] as string });
      }
      const all = choices(s);
      const gate = all.find((id) => s.map.nodes[id]?.type === 'excursion');
      if (gate !== undefined && s.health > ctx.config.run.health / 2)
        return act(ctx, s, { type: 'chooseNode', node: gate });
      // Tolls (spec 0059): pay health only while healthy.
      const affordable = (id: string): boolean => {
        const toll = tollTo(s, id);
        if (!toll) return true;
        if (tollBlocked(s, id)) return false;
        return s.health >= TOLL_HEALTH;
      };
      const opts = all.filter(affordable);
      const from = s.path[s.path.length - 1] ?? null;
      // At a fork, the road that gives up the fewest rests.
      const lost = (id: string): number => {
        const c = givesUp(s.map, from, id).counts;
        return c.rest ?? 0;
      };
      // Spec 0059 step 4: a scouted line stronger than its board, last.
      const board = teamPower(ctx, boardUnits(s));
      const tooStrong = (id: string): boolean => {
        const seen = s.scouted[id];
        return seen?.kind === 'enemy' && teamPower(ctx, seen.team) > board;
      };
      // Spec 0060, 0107: a risky branch with health to spare (the bot can't see the hoard's prize).
      const riskyWorth = (id: string): boolean =>
        s.map.nodes[id]?.branch?.flavour === 'risky' && s.health >= RISKY_HEALTH;
      const pref = (id: string): number => {
        const t = s.map.nodes[id]?.type ?? 'battle';
        if (riskyWorth(id)) return -1;
        if (tooStrong(id)) return NODE_PREF.length;
        // Spec 0096: a detour only while healthy (its rough road and a bad turn both cost health).
        if (t === 'detour') return s.health > ctx.config.detours.botMinHealth ? -1 : NODE_PREF.length + 1;
        return t === 'rest' && s.health < LOW_HEALTH ? -1 : NODE_PREF.indexOf(t);
      };
      const ranked = [...(opts.length ? opts : all)].sort(
        (a, b) => pref(a) - pref(b) || lost(a) - lost(b) || (a < b ? -1 : 1),
      );
      return act(ctx, s, { type: 'chooseNode', node: ranked[0] as string });
    }
    case 'prepare': {
      // A traveler (spec 0095): hire him when the gold is there, else he joins the enemy.
      const ev = s.phase.kind === 'prepare' ? s.phase.fightEvent : undefined;
      if (ev?.kind === 'traveler' && ev.side === 'ask')
        return act(ctx, s, { type: 'travelerChoose', hire: s.gold >= ev.price });
      // Recruit first (spec 0037): duplicates and higher tiers, while gold lasts; one reroll when
      // nothing on the row is worth it and gold is plentiful.
      let st = s;
      // Go wider first: a slot when the bench has someone to put in it (units and slots share gold).
      const price = nextSlotPrice(ctx, st);
      if (price !== null && st.gold >= price && benchUnits(st).length > 0)
        st = act(ctx, st, { type: 'buySlot' });
      let rerolled = false;
      for (let guard = 0; guard < 16; guard++) {
        const row = st.recruitRow;
        if (!row) break;
        const open = row.offers.map((o, i) => ({ o, i })).filter(({ o }) => !o.sold && o.cost <= st.gold);
        const i = bestOffer(
          ctx,
          st,
          open.map(({ o }) => o.id),
        );
        const pick = i === null ? undefined : open[i];
        if (pick) {
          const room = acquireWithRoom(ctx, st, pick.o.id);
          if (!canAcquire(ctx, room, pick.o.id)) break;
          log.picks.push(pick.o.id);
          st = act(ctx, room, { type: 'recruitBuy', index: pick.i });
          continue;
        }
        if (!rerolled && st.gold > ctx.config.economy.recruit.rerollCost + 4) {
          rerolled = true;
          st = act(ctx, st, { type: 'recruitReroll' });
          continue;
        }
        break;
      }
      st = arrangeBoard(ctx, equipGreedy(ctx, st));
      return act(ctx, st, { type: 'startBattle' });
    }
    case 'battle':
      if (ph.context === 'siege' && ph.siege) {
        // The fight just fought: the siege after it moved on one if it was won (spec 0104).
        const w = ph.won ? ph.siege.fight - 1 : ph.siege.fight;
        const fights = (log.siegeFights ??= []);
        const e = (fights[w] ??= { tries: 0, wins: 0 });
        e.tries++;
        if (ph.won) e.wins++;
      }
      return act(ctx, s, { type: 'finishBattle' });
    // The Fighting Pit (spec 0105): join the draft when it can bet, else walk on.
    case 'pit':
      return pitJoinBlocked(ctx, s.gold)
        ? act(ctx, s, { type: 'leaveNode' })
        : act(ctx, s, { type: 'pitMode', mode: 'join' });
    case 'event': {
      if (ph.chosen !== null) return act(ctx, s, { type: 'leaveNode' });
      if (ph.rolled && ph.rolled.kind !== 'forge' && ph.rolled.kind !== 'crates') return placeStep(ctx, s);
      const cards = eventChoices(ctx, s, ph);
      // The first choice that can be taken, but not one whose health cost would leave it low while
      // another is open.
      let fallback: RunState | null = null;
      for (let i = 0; i < cards.length; i++) {
        // A card made with one of your units (spec 0109): its strongest for a duel or a blessing, its
        // weakest when the unit is given up.
        const card = cards[i];
        const units = card?.pick ? pickable(ctx, s, card) : [];
        const gives = card?.outcomes.some(
          (o) => o.kind === 'sellPicked' || o.kind === 'losePicked' || o.kind === 'gamble',
        );
        const sorted = [...units].sort((a, b) => power(ctx, b) - power(ctx, a) || a.uid - b.uid);
        const uid = (gives ? sorted[sorted.length - 1] : sorted[0])?.uid;
        const r = applyAction(ctx, s, {
          type: 'eventChoose',
          index: i,
          ...(uid !== undefined ? { uid } : {}),
        });
        if (!r.ok) continue;
        const choice = cards[i];
        const cost = choice ? eventHealthCost(choice) : 0;
        if (!(cost > 0 && s.health - cost < LOW_HEALTH)) return r.state;
        fallback ??= r.state;
      }
      if (fallback) return fallback;
      // Nothing can be taken (no gold, the last of the health): walk away.
      return act(ctx, s, { type: 'leaveNode' });
    }
    case 'rest':
      return act(ctx, s, { type: 'restChoose', choice: s.health < LOW_HEALTH ? 'heal' : 'boost' });
    case 'inn': {
      // Spec 0099: the board slot first, then meals while hurt, then the offers, best first.
      if (!ph.slot.sold && s.gold >= ph.slot.price) return act(ctx, s, { type: 'innSlot' });
      if (s.health < LOW_HEALTH && s.gold >= ctx.config.places.inn.meal.price)
        return act(ctx, s, { type: 'innEat', meals: 1 });
      const offers = ph.offers
        .map((o, i) => ({ o, i }))
        .filter(({ o }) => !o.sold && o.price <= s.gold)
        .sort((a, b) => {
          const sa = a.o.kind === 'unit' ? offerScore(ctx, s, a.o.id) : 1;
          const sb = b.o.kind === 'unit' ? offerScore(ctx, s, b.o.id) : 1;
          return sb - sa || a.i - b.i;
        });
      const pick = offers[0];
      if (!pick) return act(ctx, equipGreedy(ctx, s), { type: 'leaveNode' });
      let st = s;
      if (pick.o.kind === 'unit') {
        st = acquireWithRoom(ctx, st, pick.o.id);
        if (!canAcquire(ctx, st, pick.o.id)) return act(ctx, st, { type: 'leaveNode' });
        log.picks.push(pick.o.id);
      }
      return act(ctx, st, { type: 'innBuy', index: pick.i });
    }
    case 'spoils':
      return equipGreedy(ctx, act(ctx, s, { type: 'pickItem', index: bestItem(ctx, s, ph.items) }));
    case 'smithy': {
      // Spec 0161: the dearest item it can pay for with some gold left for recruits, then on.
      const open = ph.offers
        .map((o, i) => ({ o, i }))
        .filter(({ o }) => !o.sold && s.gold - o.price >= GOLD_LEFT)
        .sort((a, b) => b.o.price - a.o.price || a.i - b.i);
      const top = open.filter(({ o }) => o.price === open[0]?.o.price);
      const pick =
        top[
          bestItem(
            ctx,
            s,
            top.map(({ o }) => o.id),
          )
        ];
      if (!pick) return act(ctx, equipGreedy(ctx, s), { type: 'leaveNode' });
      return act(ctx, s, { type: 'smithyBuy', index: pick.i });
    }
    case 'treasure':
      return equipGreedy(ctx, act(ctx, s, { type: 'pickItem', index: 0 }));
    case 'actCleared':
    case 'detour':
      return act(ctx, s, { type: 'leaveNode' });
    case 'minigame':
      // A visit counts once, on its intro (spec 0059 step 6: about 3 to 4 a run).
      if (ph.state.stage === 'intro') log.minigames = (log.minigames ?? 0) + 1;
      return minigameStep(ctx, s);
    case 'siege':
      // All or nothing (spec 0104): on to the next fight.
      return act(ctx, s, { type: 'siegeNext' });
    case 'siegePrize': {
      const unit = prizeUnitAt(ctx, s, ph.cards);
      const item = ph.cards.findIndex((c) => c.kind === 'item');
      return act(ctx, s, { type: 'siegePrize', index: unit ?? Math.max(0, item) });
    }
    case 'bossPrize': {
      // The unit by the siege's rule, else the relic (spec 0153), worn by the strongest tank with a free slot.
      const items = ctx.content.db.items;
      const relic = ph.cards.findIndex((c) => c.kind === 'item' && items[c.id]?.relic);
      return act(ctx, s, { type: 'bossPrize', index: prizeUnitAt(ctx, s, ph.cards) ?? Math.max(0, relic) });
    }
    case 'ended':
      return s;
  }
}

/**
 * A place (spec 0059 step 3). Quest: send the weakest bench unit (or the weakest board unit with no bench)
 * on a quest whose needs are met, evolve before item before the rest. Prisoner: pass, else pay with 6 gold
 * left, else fight when its board outweighs the guards, else leave. Encounter: join, else duel with its
 * strongest unit when it outweighs the champion, else bribe with 6 gold left, else fight.
 */
function placeStep(ctx: GameCtx, s: RunState): RunState {
  const ph = s.phase;
  if (ph.kind !== 'event' || !ph.rolled) return s;
  const choices = eventChoices(ctx, s, ph);
  const open = (i: number): boolean =>
    i >= 0 && !!choices[i] && eventChoiceBlocked(ctx, s, choices[i]) === null;
  const choose = (i: number, uid?: number): RunState =>
    act(ctx, s, { type: 'eventChoose', index: i, ...(uid !== undefined ? { uid } : {}) });
  const leave = choices.findIndex((c) => c.label === 'Leave');
  const r = ph.rolled;
  if (r.kind === 'quests') {
    const rank = (i: number): number => {
      const q = ctx.content.db.quests[r.quests[i] ?? ''];
      const k = q?.rewards[0]?.kind;
      return k === 'evolve' ? 0 : k === 'item' ? 1 : 2;
    };
    const order = r.quests
      .map((_, i) => i)
      .filter(open)
      .sort((a, b) => rank(a) - rank(b) || a - b);
    for (const i of order) {
      const c = choices[i];
      if (!c) continue;
      const units = pickable(ctx, s, c).sort((a, b) => power(ctx, a) - power(ctx, b) || a.uid - b.uid);
      const unit = units.find((u) => u.slot.kind === 'bench') ?? units[0];
      if (unit) return choose(i, unit.uid);
    }
    return choose(leave);
  }
  if (r.kind === 'prisoner') {
    const [pass, pay, fight] = [0, 1, 2];
    if (open(pass)) return choose(pass);
    if (open(pay) && s.gold - ransomOf(ctx, r.unit) >= GOLD_LEFT) return choose(pay);
    const a = currentAct(ctx, s);
    const floor = localFloor(ctx, a.id, s.map.nodes[ph.node]?.floor ?? 1);
    const guards = (a.scaling.battleBudget[floor - 1] ?? 0) * ctx.config.places.prisoner.guardMult;
    if (open(fight) && teamPower(ctx, boardUnits(s)) > guards) return choose(fight);
    return choose(leave);
  }
  // Spec 0059 step 4. Bounty: take it when the board outweighs the target's budget.
  if (r.kind === 'contract') {
    const target = r.target !== null ? s.map.nodes[r.target] : undefined;
    if (!target || !open(0)) return choose(leave);
    const a = currentAct(ctx, s);
    const floor = localFloor(ctx, a.id, target.floor);
    const budget = (a.scaling.battleBudget[floor - 1] ?? 0) * a.scaling.eliteBudgetMult;
    return teamPower(ctx, boardUnits(s)) > budget ? choose(0) : choose(leave);
  }
  // A hoard (spec 0060): take its prize (the first item of a pick).
  if (r.kind === 'hoard') return choose(0);
  if (r.kind !== 'band') return act(ctx, s, { type: 'leaveNode' });
  const [duel, bribe, fight] = [0, 1, 2];
  const join = choices.findIndex((c) => c.outcomes.some((o) => o.kind === 'recruit'));
  if (join >= 0 && open(join)) return choose(join);
  // The duel (spec 0087): its strongest units, as many as the band sends, when they outweigh the band's side.
  const size = choices[duel]?.count ?? 1;
  const best = [...s.units].sort((a, b) => power(ctx, b) - power(ctx, a) || a.uid - b.uid).slice(0, size);
  const theirs = duelSide(ctx, r).reduce((n, i) => {
    const m = r.members[i];
    return n + (m ? unitPower(ctx, m) : 0);
  }, 0);
  const ours = best.reduce((n, u) => n + power(ctx, u), 0);
  if (open(duel) && best.length === size && ours > theirs)
    return act(ctx, s, { type: 'eventChoose', index: duel, uids: best.map((u) => u.uid) });
  const at = s.map.nodes[ph.node];
  if (open(bribe) && at && s.gold >= bribePrice(ctx, at) + GOLD_LEFT) return choose(bribe);
  return choose(fight);
}

/** A minigame (spec 0059 step 5). Wager: 5 on the near band; the two are even. */
function minigameStep(ctx: GameCtx, s: RunState): RunState {
  const ph = s.phase;
  if (ph.kind !== 'minigame') return s;
  const leave = (): RunState => act(ctx, s, { type: 'minigameChoose', choice: 'leave' });
  const st = ph.state;
  if (st.stage === 'done') return leave();
  const play = (extra: { side?: 0 | 1; bet?: number } = {}): RunState =>
    tryAct(ctx, s, { type: 'minigameChoose', choice: 'play', ...extra });
  const setup = ph.setup;
  if (isSkillGame(setup.game) || setup.game === 'bones') return panelStep(ctx, s);
  if (setup.game === 'pit') return pitStep(ctx, s, setup, st);
  // Spec 0111: each place game models its own play.
  if (isPlaceGame(setup.game)) {
    if (st.stage === 'intro') {
      const next = play();
      return next === s ? leave() : next;
    }
    const rng = createRng(hashSeed(s.seed, 'bot', ph.node, (st.moves ?? []).length));
    return act(ctx, s, rulesOf(setup.game).bot(ctx, ph as PhaseOf<typeof setup.game>, rng, s));
  }
  let next = s;
  if (setup.game === 'wager') {
    const bet = ctx.config.places.minigame.wager.bets[0] ?? 5;
    if (s.gold >= bet) next = play({ side: 0, bet });
  }
  return next === s ? leave() : next;
}

/**
 * The Fighting Pit (spec 0105): bet `PIT_BET` when it has the gold, else watch; draft greedily (no noise,
 * no counter); place and hand out items automatically.
 */
const PIT_BET = 6;
function pitStep(
  ctx: GameCtx,
  s: RunState,
  setup: Extract<MinigameSetup, { game: 'pit' }>,
  st: MinigameState,
): RunState {
  const d = st.draft;
  if (!st.bet || !d)
    return act(ctx, s, {
      type: 'pitBet',
      bet: s.gold >= PIT_BET ? PIT_BET : Math.min(...ctx.config.places.pit.bets),
    });
  if (!draftDone(setup, d)) {
    const pick = bestPick(ctx, setup, d, 'you', { counterWeight: 0, noise: 0 }, createRng(0));
    return act(ctx, s, { type: 'pitPick', kind: pick.kind, index: pick.index });
  }
  return act(ctx, s, { type: 'pitFight', ...autoPitPlacement(ctx, setup, d) });
}

/** Bones (spec 0110): the bot stops on this pot, or as soon as 2 bones show. */
const BONES_STOP = 6;
/** Catapult: the bot's chance to land one of its stones. */
const CATAPULT_EYE = 0.7;
/** Memory: the bot finds this share of the pairs, give or take `SKILL_SPREAD` of it. */
const SKILL_AT = 0.7;
const SKILL_SPREAD = 0.15;

/**
 * A panel minigame (spec 0110), each modelled with a seeded roll: the catapult lands a stone or not, memory scores around 70% of the pairs (when it has the fee), bones
 * rolls until a pot of 6 or 2 bones.
 */
function panelStep(ctx: GameCtx, s: RunState): RunState {
  const ph = s.phase;
  if (ph.kind !== 'minigame') return s;
  const st = ph.state;
  if (st.stage === 'intro') {
    const next = tryAct(ctx, s, { type: 'minigameChoose', choice: 'play' });
    return next === s ? act(ctx, s, { type: 'minigameChoose', choice: 'leave' }) : next;
  }
  const rng = createRng(hashSeed(s.seed, 'bot', ph.node, st.rolled ?? 0));
  const setup = ph.setup;
  const cfg = ctx.config.places.minigame;
  if (setup.game === 'bones') {
    const stop = (st.pot ?? 0) >= BONES_STOP || (st.bones ?? 0) >= cfg.bones.bust - 1;
    return act(ctx, s, { type: 'minigameStep', choice: stop && (st.rolled ?? 0) > 0 ? 'stop' : 'roll' });
  }
  if (!isSkillGame(setup.game)) return s;
  const { min, max } = scoreRange(ctx, setup.game);
  const score =
    setup.game === 'catapult'
      ? rng.chance(CATAPULT_EYE)
        ? 1
        : 0
      : Math.round(min + (SKILL_AT + (rng.next() * 2 - 1) * SKILL_SPREAD) * (max - min));
  return act(ctx, s, { type: 'minigameFinish', score });
}

/** `onStep` sees the run before and after each step; `step` is who plays (`playerStep` for the player bot). */
export function playRun(
  game: GameCtx,
  start: RunState,
  maxSteps = 5000,
  onStep?: (before: RunState, after: RunState) => void,
  step: typeof botStep = botStep,
): { final: RunState; log: BotLog } {
  const ctx = forRun(game, start);
  const log: BotLog = { picks: [] };
  let s = start;
  for (let i = 0; i < maxSteps && s.phase.kind !== 'ended'; i++) {
    const before = s;
    s = step(ctx, s, log);
    onStep?.(before, s);
  }
  if (s.phase.kind !== 'ended') throw new Error('bot run did not finish');
  return { final: s, log };
}
