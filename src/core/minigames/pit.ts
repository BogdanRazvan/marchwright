/**
 * The Fighting Pit (spec 0105): a table of fighters of the same stars and two neighbouring rarities, and items, both
 * rolled on entry. You and a computer opponent take turns drafting from it until each side holds half of
 * each, you place your side, and the two drafted teams fight. A bet of `pit.bets` (or 0 to watch) pays
 * `bet × payMult` on a win, nothing on a loss, and comes back on a draw; the fight itself pays a purse
 * (`purse.win` or `purse.loss`, a draw as a loss). Nothing else in the run changes.
 */
import { isPlayerCell } from '../board';
import type { BattleUnitSetup } from '../battle/types';
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import type { Cell, ItemId, NodeId, UnitId } from '../ids';
import type { MapNode } from '../map/types';
import { createRng, hashSeed, type Rng } from '../rng';
import { localFloor } from '../run/acts';
import { fail, type Draft } from '../run/draft';
import { autoPlace } from '../run/enemies';
import { itemPool, playerUnitPool } from '../run/offers';
import { unlockedFactions } from '../run/pool';
import { mut, stream } from '../run/stream';
import type { MinigamePhase, MinigameSetup, Phase, PitDraft, PitPicks, PitSide } from '../run/types';
import { fightOut, toBattle } from './common';
import { noWinner } from './wager';

type PitSetup = Extract<MinigameSetup, { game: 'pit' }>;
type PitPhase = MinigamePhase & { readonly setup: PitSetup };

/** The last row whose `from` is at or below the act floor (the first row when none is). */
function rowAt<T extends { readonly from: number }>(rows: readonly T[], floor: number): T {
  let out = rows[0];
  for (const r of rows) if (r.from <= floor) out = r;
  if (!out) throw new Error('pit: empty table');
  return out;
}

/** `n` entries drawn from `pool` without repeats until it runs dry, then again from a fresh shuffle. */
function draw<T>(r: Rng, pool: readonly T[], n: number): T[] {
  const out: T[] = [];
  while (out.length < n && pool.length) out.push(...r.shuffle(pool).slice(0, n - out.length));
  return out;
}

/** The pit's table for this node: fighter and item counts, the fighters, the items, who picks first. */
export function rollPit(ctx: GameCtx, s: Draft, act: ActDef, node: MapNode): PitSetup {
  const p = ctx.config.places.pit;
  const floor = localFloor(ctx, act.id, node.floor);
  const stars = rowAt(p.stars, floor).stars;
  const tier = rowAt(p.itemTier, floor).tier;
  const weights = rowAt(p.pairWeights, floor).weights;
  return stream(s, 'pit', (r) => {
    const nFighters = r.pick(p.fighters);
    const nItems = r.pick(p.items);
    // Two neighbouring rarities at most, so the two halves of the table stay close in power.
    // Early act floors lean to common and rare (`pairWeights`).
    const [lo, hi] = r.weighted(p.rarityPairs.map((pair, i) => [pair, weights[i] ?? 0] as const));
    // Unlocked units of unlocked factions only (spec 0032): both sides fight with them.
    const open = unlockedFactions(ctx);
    const base = playerUnitPool(ctx).filter((id) => {
      const u = ctx.content.db.units[id];
      if (!u || !open.has(u.faction)) return false;
      const rarity = u.rarity;
      // A line that stops below the table's stars would put a weaker fighter among equals.
      return rarity >= lo && rarity <= hi && reaches(ctx, id, stars);
    });
    // At most two of any fighter, so no side can draft three alike and star one up.
    const fighters = r
      .shuffle([...base, ...base])
      .slice(0, nFighters)
      .map((id) => evolve(ctx, r, id, stars));
    const items = draw(r, itemPool(ctx, tier), nItems);
    const first: PitSide = r.chance(0.5) ? 'you' : 'them';
    return { game: 'pit', fighters, items, first };
  });
}

/** Whether a base unit's line goes up to `stars`. */
function reaches(ctx: GameCtx, id: UnitId, stars: number): boolean {
  const u = ctx.content.db.units[id];
  return !!u && (u.stars >= stars || u.evolvesInto.some((to) => reaches(ctx, to, stars)));
}

/** A base unit evolved `stars - 1` times, along a path picked at random where it splits. */
function evolve(ctx: GameCtx, r: Rng, id: UnitId, stars: number): UnitId {
  let cur = id;
  for (let i = 1; i < stars; i++) {
    const next = ctx.content.db.units[cur]?.evolvesInto ?? [];
    if (!next.length) break;
    cur = r.pick(next);
  }
  return cur;
}

const empty = (): PitPicks => ({ fighters: [], items: [] });

/** A fresh draft: nothing picked, the coin's winner to move. */
export function newDraft(setup: PitSetup): PitDraft {
  return { you: empty(), them: empty(), turn: setup.first };
}

/** How many of each kind a side drafts: half the table. */
export function pitHalf(setup: PitSetup): { fighters: number; items: number } {
  return { fighters: setup.fighters.length / 2, items: setup.items.length / 2 };
}

/** Whether every pick is made. */
export function draftDone(setup: PitSetup, d: PitDraft): boolean {
  const h = pitHalf(setup);
  return (['you', 'them'] as const).every(
    (k) => d[k].fighters.length === h.fighters && d[k].items.length === h.items,
  );
}

const taken = (d: PitDraft, kind: 'fighters' | 'items'): Set<number> =>
  new Set([...d.you[kind], ...d.them[kind]]);

/** Why `side` can't take this pick now, or null when it can. */
export function pickBlocked(
  setup: PitSetup,
  d: PitDraft,
  side: PitSide,
  kind: 'fighter' | 'item',
  index: number,
): string | null {
  const key = kind === 'fighter' ? 'fighters' : 'items';
  const h = pitHalf(setup);
  if (d.turn !== side) return 'Not your turn';
  if (index < 0 || index >= setup[key].length) return 'No such pick';
  if (taken(d, key).has(index)) return 'Already taken';
  if (d[side][key].length >= h[key])
    return kind === 'fighter'
      ? 'You have your fighters: take an item'
      : 'You have your items: take a fighter';
  return null;
}

/** The bets on offer to someone holding `gold`: 0 (watch) always, the rest when affordable. */
export function pitBets(ctx: GameCtx, gold: number): { bet: number; blocked: string | null }[] {
  return ctx.config.places.pit.bets.map((bet) => ({
    bet,
    blocked: bet > gold ? 'Not enough gold' : null,
  }));
}

/** Why you cannot join the draft: every bet stakes gold, so you need at least the smallest one. */
export function pitJoinBlocked(ctx: GameCtx, gold: number): string | null {
  const least = Math.min(...ctx.config.places.pit.bets);
  return gold < least ? `Needs ${least} gold to bet` : null;
}

/** Whether a pit fight can still be walked away from: nothing picked, and no gold staked. */
export function pitCanLeave(ph: MinigamePhase): boolean {
  const d = ph.state.draft;
  if (!d) return true;
  const picked = d.you.fighters.length + d.you.items.length + d.them.fighters.length + d.them.items.length;
  return picked === 0 && (ph.state.bet?.amount ?? 0) === 0;
}

const asPit = (ph: MinigamePhase): PitPhase => {
  if (ph.setup.game !== 'pit') fail('Not a pit');
  return ph as PitPhase;
};

/** Place the bet: only before the first pick; then the opponent moves if it won the coin. */
export function pitBet(ctx: GameCtx, s: Draft, ph: MinigamePhase, bet: number): void {
  const pit = asPit(ph);
  if (pit.state.bet) fail('The bet is placed');
  if (!ctx.config.places.pit.bets.includes(bet)) fail('Pick a bet');
  if (s.gold < bet) fail('Not enough gold');
  s.gold -= bet;
  const draft = pit.state.draft ?? newDraft(pit.setup);
  set(
    s,
    opponentMoves(ctx, s, {
      ...pit,
      state: { ...pit.state, stage: 'playing', bet: { side: 0, amount: bet }, draft },
    }),
  );
}

const set = (s: Draft, ph: PitPhase): void => {
  s.phase = mut<Phase>(ph);
};

/** Your pick, then the opponent's reply while picks remain. */
export function pitPick(
  ctx: GameCtx,
  s: Draft,
  ph: MinigamePhase,
  kind: 'fighter' | 'item',
  index: number,
): void {
  const pit = asPit(ph);
  const d = pit.state.draft;
  if (!pit.state.bet || !d) fail('Place your bet first');
  const why = pickBlocked(pit.setup, d, 'you', kind, index);
  if (why) fail(why);
  set(
    s,
    opponentMoves(ctx, s, { ...pit, state: { ...pit.state, draft: take(pit.setup, d, 'you', kind, index) } }),
  );
}

/**
 * A side's pick taken and the turn set. Picks go in snake order: one for the first side, then two each in
 * turn, so going first is worth no more than going second (2026-12-11).
 */
function take(
  setup: PitSetup,
  d: PitDraft,
  side: PitSide,
  kind: 'fighter' | 'item',
  index: number,
): PitDraft {
  const key = kind === 'fighter' ? 'fighters' : 'items';
  const picks = { ...d[side], [key]: [...d[side][key], index] };
  const next: PitDraft = { ...d, [side]: picks };
  const other: PitSide = side === 'you' ? 'them' : 'you';
  const second: PitSide = setup.first === 'you' ? 'them' : 'you';
  const due = Math.floor((picksMade(next) + 1) / 2) % 2 === 0 ? setup.first : second;
  const rest: PitSide = due === side ? other : side;
  return { ...next, turn: hasPick(setup, next, due) ? due : rest };
}

function hasPick(setup: PitSetup, d: PitDraft, side: PitSide): boolean {
  const h = pitHalf(setup);
  return d[side].fighters.length < h.fighters || d[side].items.length < h.items;
}

/** While it is the opponent's turn and the draft is open, it picks. */
function opponentMoves(ctx: GameCtx, s: Draft, ph: PitPhase): PitPhase {
  let cur = ph;
  for (;;) {
    const d = cur.state.draft;
    if (!d || d.turn !== 'them' || draftDone(cur.setup, d)) return cur;
    const n = picksMade(d);
    const pick = opponentPick(ctx, cur.setup, d, createRng(hashSeed(s.seed, 'pit', cur.node, n)));
    cur = { ...cur, state: { ...cur.state, draft: take(cur.setup, d, 'them', pick.kind, pick.index) } };
  }
}

const picksMade = (d: PitDraft): number =>
  d.you.fighters.length + d.you.items.length + d.them.fighters.length + d.them.items.length;

/** A unit's worth to a side: its cost, plus 0.8 for each of the side's fighters of its faction, 0.5 a class. */
function fighterWorth(ctx: GameCtx, id: UnitId, side: readonly UnitId[]): number {
  const u = ctx.content.db.units[id];
  if (!u) return 0;
  let w = u.cost;
  for (const o of side) {
    const v = ctx.content.db.units[o];
    if (!v) continue;
    if (v.faction === u.faction) w += 0.8;
    if (u.class !== undefined && v.class === u.class) w += 0.5;
  }
  return w;
}

/** An item's worth to a side: twice its tier. Items never combine in the pit, so what it holds adds nothing. */
function itemWorth(ctx: GameCtx, id: ItemId): number {
  return (ctx.content.db.items[id]?.tier ?? 1) * 2;
}

/**
 * The opponent's pick: the best worth to itself plus `counterWeight` × its worth to you (what the pick
 * denies you), each score shaken by ± `noise`. Deterministic for the pick's seed.
 */
export function opponentPick(
  ctx: GameCtx,
  setup: PitSetup,
  d: PitDraft,
  r: Rng,
): { kind: 'fighter' | 'item'; index: number } {
  const { ai } = ctx.config.places.pit;
  return bestPick(ctx, setup, d, 'them', setup.first === 'them' ? ai.first : ai.second, r);
}

/**
 * The best pick for `side` by its worth to that side plus `counterWeight` × its worth to the other, each
 * score shaken by ± `noise` (the bot of `npm run pit` drafts with no noise and no counter).
 */
export function bestPick(
  ctx: GameCtx,
  setup: PitSetup,
  d: PitDraft,
  me: PitSide,
  ai: { readonly counterWeight: number; readonly noise: number },
  r: Rng,
): { kind: 'fighter' | 'item'; index: number } {
  const { counterWeight, noise } = ai;
  const other: PitSide = me === 'you' ? 'them' : 'you';
  const units = (side: PitPicks): UnitId[] => side.fighters.map((i) => setup.fighters[i] as UnitId);
  const opts: { kind: 'fighter' | 'item'; index: number; score: number }[] = [];
  const shake = (): number => 1 + noise * (2 * r.next() - 1);
  setup.fighters.forEach((id, index) => {
    if (pickBlocked(setup, d, me, 'fighter', index)) return;
    const score =
      fighterWorth(ctx, id, units(d[me])) + counterWeight * fighterWorth(ctx, id, units(d[other]));
    opts.push({ kind: 'fighter', index, score: score * shake() });
  });
  setup.items.forEach((id, index) => {
    if (pickBlocked(setup, d, me, 'item', index)) return;
    const score = itemWorth(ctx, id) * (1 + counterWeight);
    opts.push({ kind: 'item', index, score: score * shake() });
  });
  const best = opts.reduce<(typeof opts)[number] | undefined>(
    (a, o) => (!a || o.score > a.score ? o : a),
    undefined,
  );
  if (!best) fail('No pick left');
  return { kind: best.kind, index: best.index };
}

/** A side's items handed to its fighters, strongest first, round the table, at most `cap` each. */
export function autoItems(ctx: GameCtx, fighters: readonly UnitId[], items: readonly ItemId[]): number[][] {
  const cap = ctx.config.run.itemSlots;
  const order = fighters
    .map((id, i) => ({ i, cost: ctx.content.db.units[id]?.cost ?? 0 }))
    .sort((a, b) => b.cost - a.cost || a.i - b.i)
    .map((x) => x.i);
  const out: number[][] = fighters.map(() => []);
  items.forEach((_, k) => {
    const holder = order.find((i) => (out[i]?.length ?? cap) < cap);
    if (holder !== undefined) out[holder]?.push(k);
  });
  return out;
}

/** Why your placement can't fight, or null when it can. */
export function placementBlocked(
  ctx: GameCtx,
  setup: PitSetup,
  d: PitDraft,
  cells: readonly Cell[],
  items: readonly (readonly number[])[],
): string | null {
  if (!draftDone(setup, d)) return 'Finish the draft first';
  if (cells.length !== d.you.fighters.length) return 'Place every fighter';
  const seen = new Set<string>();
  for (const c of cells) {
    if (!isPlayerCell(c.x, c.y)) return 'Place fighters on your half';
    const k = `${c.x},${c.y}`;
    if (seen.has(k)) return 'Two fighters on one cell';
    seen.add(k);
  }
  if (items.length > d.you.fighters.length) return 'Items on a fighter you do not have';
  const used = new Set<number>();
  for (const held of items) {
    if (held.length > ctx.config.run.itemSlots) return `At most ${ctx.config.run.itemSlots} items a fighter`;
    for (const k of held) {
      if (k < 0 || k >= d.you.items.length) return 'No such item';
      if (used.has(k)) return 'An item given twice';
      used.add(k);
    }
  }
  return null;
}

function sideSetups(
  ctx: GameCtx,
  setup: PitSetup,
  picks: PitPicks,
  cells: readonly Cell[],
  items: readonly (readonly number[])[],
): BattleUnitSetup[] {
  return picks.fighters.map((fi, i) => {
    const def = setup.fighters[fi] as UnitId;
    const held = (items[i] ?? []).map((k) => setup.items[picks.items[k] ?? -1] as ItemId).filter(Boolean);
    // Items stay as drafted: no combining in the pit.
    return { def, items: held, cell: cells[i] as Cell };
  });
}

/** Fight the two drafted teams on open ground and settle the bet through the battle's reward. */
export function pitFight(
  ctx: GameCtx,
  s: Draft,
  ph: MinigamePhase,
  cells: readonly Cell[],
  items: readonly (readonly number[])[],
): void {
  const pit = asPit(ph);
  const d = pit.state.draft;
  if (!d || !pit.state.bet) fail('Place your bet first');
  const why = placementBlocked(ctx, pit.setup, d, cells, items);
  if (why) fail(why);
  const mine = sideSetups(ctx, pit.setup, d.you, cells, items);
  const theirDefs = d.them.fighters.map((i) => pit.setup.fighters[i] as UnitId);
  const theirItems = d.them.items.map((i) => pit.setup.items[i] as ItemId);
  const theirs = sideSetups(
    ctx,
    pit.setup,
    d.them,
    autoPlace(ctx, theirDefs, 'enemy'),
    autoItems(ctx, theirDefs, theirItems),
  );
  const { input, result } = fightOut(ctx, s, ph.node, 'pit', mine, theirs);
  const bet = pit.state.bet.amount;
  const draw = noWinner(result.stats);
  const won = !draw && result.winner === 'player';
  const { payMult, purse } = ctx.config.places.pit;
  const gold = (draw ? bet : won ? bet * payMult : 0) + (won ? purse.win : purse.loss);
  toBattle(
    s,
    ph.node,
    'pit',
    input,
    won,
    { gold, item: null },
    {
      ...ph,
      state: {
        ...ph.state,
        stage: 'done',
        outcome: draw ? 'refund' : won ? 'won' : 'lost',
        paid: { gold, item: null },
      },
    },
    [],
  );
}

/** Your drafted fighters auto placed and your items auto handed out: what a bot fights with. */
export function autoPitPlacement(
  ctx: GameCtx,
  setup: PitSetup,
  d: PitDraft,
): { cells: Cell[]; items: number[][] } {
  const defs = d.you.fighters.map((i) => setup.fighters[i] as UnitId);
  const items = d.you.items.map((i) => setup.items[i] as ItemId);
  return { cells: autoPlace(ctx, defs, 'player'), items: autoItems(ctx, defs, items) };
}

/** The pit's draft phase, fresh from its roll. */
export function pitPhase(node: NodeId, setup: PitSetup): MinigamePhase {
  return { kind: 'minigame', node, game: 'pit', setup, state: { stage: 'intro', draft: newDraft(setup) } };
}
