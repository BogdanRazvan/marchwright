/**
 * Places built on events (spec 0059 steps 3 and 4): quests, prisoners, encounters and bounties. A place
 * rolls its offer on arrival (kept in the event phase), and its choices are made from that roll, so a reload shows the same
 * place. The fights it offers are started by run.ts; this module rolls, words and settles the rest.
 */
import type { BattleUnitSetup } from '../battle/types';
import type { GameCtx } from '../context';
import type { ChoiceNeeds, EventChoice, EventDef, QuestDef, QuestReward } from '../defs';
import type { ItemId, NodeId, TraitId, UnitId, UnitUid } from '../ids';
import type { MapNode, MarkKind } from '../map/types';
import { addMods } from '../scalar';
import type { StatMods } from '../stats';
import { unitValue } from '../units';
import { localFloor } from './acts';
import { healthLoss } from './loss';
import { type Draft, fail } from './draft';
import { generateEnemies } from './enemies';
import { godBlocked, godChoices, godPrice, runGods } from './gods';
import { unlockedFactions, unlockedFoes } from './pool';
import { finishedLines, itemPool, openLines, playerUnitPool, rollUnitOffer } from './offers';
import {
  boardUnits,
  canJoin,
  checkEvolutions,
  freeBenchIndex,
  freeBoardCell,
  joinUnit,
  teamSize,
} from './roster';
import { mut, stream } from './stream';
import type { EventPhase, OwnedUnit, PlaceRoll, RunState, Slot } from './types';

type State = RunState | Draft;

const actOf = (ctx: GameCtx, s: State) => {
  const a = ctx.content.db.acts[s.act];
  if (!a) fail(`no act ${s.act}`);
  return a;
};

/** A run floor as its act's own floor. */
const actFloor = (ctx: GameCtx, s: State, runFloor: number): number =>
  localFloor(ctx, actOf(ctx, s).id, runFloor);

const unitName = (ctx: GameCtx, id: UnitId): string => ctx.content.db.units[id]?.name ?? id;
/** A trait's name after a count ("2 Frostborn"), so without its leading "The". */
const traitName = (ctx: GameCtx, id: TraitId): string =>
  (ctx.content.db.traits[id]?.name ?? id).replace(/^The /, '');

// ---------------------------------------------------------------- arrival

/** What a place event rolls when you arrive (spec 0059). Undefined for a plain event. */
export function rollPlace(ctx: GameCtx, s: Draft, ev: EventDef, node: MapNode): PlaceRoll | undefined {
  switch (ev.roll?.kind) {
    case 'quests':
      return { kind: 'quests', quests: rollQuests(ctx, s, node) };
    case 'prisoner':
      return rollPrisoner(ctx, s, node);
    case 'band':
      return rollBand(ctx, s, node);
    // Spec 0059 step 4: only one bounty at a time, so with one open the place has none.
    case 'contracts':
      return { kind: 'contract', target: s.bounty ? null : markedBy(s, node.id, 'bounty') };
    case 'hoard':
      return rollHoard(ctx, s, node);
    case 'forge':
      return rollForge(ctx, s);
    case 'gods':
      return { kind: 'gods', gods: [...runGods(ctx, s)], price: godPrice(ctx, s) };
    case 'crates':
      return {
        kind: 'crates',
        order: stream(s, 'events', (r) => r.shuffle((ev.crates ?? []).map((_, i) => i))),
      };
    default:
      return undefined;
  }
}

/**
 * The Cold Forge (spec 0109): one component you own and a combined item it makes, one combined item you
 * own and its parts. Inventory first, then what your units carry, in a seeded order.
 */
function rollForge(ctx: GameCtx, s: Draft): PlaceRoll {
  const owned = [...s.inventory, ...s.units.flatMap((u) => u.items)];
  const recipes = Object.values(ctx.content.db.recipes);
  // Finishing a piece takes a component to a combined item, never a whole tier 3 or 4 item (spec 0161).
  const tier = (id: ItemId): number => ctx.content.db.items[id]?.tier ?? 1;
  const pieces = recipes.filter((r) => tier(r.output) === 2);
  const comps = [...new Set(owned.filter((id) => pieces.some((r) => r.inputs.includes(id))))].sort();
  const combos = [...new Set(owned.filter((id) => recipes.some((r) => r.output === id)))].sort();
  return stream(s, 'events', (r) => {
    const from = comps.length ? r.pick(comps) : null;
    const makes = from
      ? pieces
          .filter((x) => x.inputs.includes(from))
          .map((x) => x.output)
          .sort()
      : [];
    const melt = combos.length ? r.pick(combos) : null;
    const parts = melt ? recipes.find((x) => x.output === melt)?.inputs : undefined;
    return {
      kind: 'forge' as const,
      finish: from && makes.length ? { from, into: r.pick(makes) } : null,
      melt: melt && parts ? { from: melt, into: [...parts] } : null,
    };
  });
}

/** What a hoard holds (spec 0060): its prize was rolled with the map, the amount or pick is rolled now. */
function rollHoard(ctx: GameCtx, s: Draft, node: MapNode): PlaceRoll {
  const h = ctx.config.places.hoard;
  if (node.lost) return { kind: 'hoard', lost: true };
  // An empty pool (content checks rule it out for items) pays the gold prize instead.
  if (node.prize === 'item') {
    const pool = itemPool(ctx, h.itemTier);
    if (pool.length)
      return { kind: 'hoard', items: stream(s, 'rewards', (r) => r.shuffle(pool).slice(0, h.itemChoices)) };
  }
  if (node.prize === 'unit') {
    const pool = playerUnitPool(ctx, { rarity: h.unitRarity, lines: openLines(ctx, s) });
    if (pool.length) return { kind: 'hoard', unit: stream(s, 'places', (r) => r.pick(pool)) };
  }
  return { kind: 'hoard', gold: hoardGold(ctx, s, node.floor) };
}

/** True when losing a fight at `id` would empty a hoard: it is on a risky detour whose hoard still stands (spec 0107). */
export function hoardAtStake(s: State, id: NodeId): boolean {
  const branch = s.map.nodes[id]?.branch;
  if (branch?.flavour !== 'risky') return false;
  return Object.values(s.map.nodes).some((n) => n.type === 'hoard' && n.branch?.id === branch.id && !n.lost);
}

/** A hoard's gold: a base plus a share for each act floor. */
export function hoardGold(ctx: GameCtx, s: State, runFloor: number): number {
  const h = ctx.config.places.hoard;
  return Math.round(h.gold + h.goldPerFloor * actFloor(ctx, s, runFloor));
}

function hoardChoices(ctx: GameCtx, s: State, r: Extract<PlaceRoll, { kind: 'hoard' }>): EventChoice[] {
  if (r.lost)
    return [
      {
        // The card's text (after the colon) says why it is empty (spec 0107).
        label: 'March on: you lost a fight on this detour, so the guards carried the hoard off',
        result: 'You leave the empty vault behind.',
        outcomes: [],
      },
    ];
  const take = 'You load up what the guards kept and march on.';
  if (r.items?.length)
    return r.items.map((id) => ({
      label: `Take the ${ctx.content.db.items[id]?.name ?? id}`,
      result: take,
      outcomes: [{ kind: 'item', item: id }],
      reward: { item: id },
    }));
  if (r.unit !== undefined) {
    const worth = (ctx.content.db.units[r.unit]?.cost ?? 1) * ctx.config.units.goldPerCost;
    if (canJoin(ctx, s, r.unit))
      return [
        {
          label: `Free ${unitName(ctx, r.unit)}: joins your warband`,
          result: `${unitName(ctx, r.unit)} steps out of the hoard's cage and falls in with you.`,
          outcomes: [{ kind: 'recruit', unit: r.unit }],
          reward: { unit: r.unit },
        },
      ];
    return [
      {
        // A full warband (spec 0060): no room to join, but the guards' purse is yours.
        label: `No room for ${unitName(ctx, r.unit)}: your warband is full, but you find ${worth} gold instead`,
        result: `There is no room for ${unitName(ctx, r.unit)} in your warband. You take the guards' purse and march on.`,
        outcomes: [{ kind: 'gold', amount: worth }],
        reward: { gold: worth },
      },
    ];
  }
  return [
    {
      label: `Take ${r.gold ?? 0} gold`,
      result: take,
      outcomes: [{ kind: 'gold', amount: r.gold ?? 0 }],
      reward: { gold: r.gold ?? 0 },
    },
  ];
}

/** The place `from` set its promise mark on (spec 0059), or null. */
export function markedBy(s: State, from: NodeId, kind: MarkKind): NodeId | null {
  const n = Object.values(s.map.nodes).find((x) => x.mark?.kind === kind && x.mark.from === from);
  return n?.id ?? null;
}

/** The place event for a kind of place (spec 0059), or undefined. */
export function placeEvent(ctx: GameCtx, kind: MapNode['type']): EventDef | undefined {
  return Object.values(ctx.content.db.events).find((e) => e.place === kind);
}

/** Quests for this act and floor, never offered before this run (refilled from the offered ones if short). */
function rollQuests(ctx: GameCtx, s: Draft, node: MapNode): string[] {
  if (s.away) return [];
  const act = actOf(ctx, s).id;
  const floor = actFloor(ctx, s, node.floor);
  const fits = Object.values(ctx.content.db.quests)
    .filter((q) => q.acts.includes(act) && q.minFloor <= floor)
    .map((q) => q.id)
    .sort();
  const n = ctx.config.places.quest.offers;
  const fresh = fits.filter((id) => !s.seenQuests.includes(id));
  const picked = stream(s, 'places', (r) => r.shuffle(fresh).slice(0, n));
  if (picked.length < n) {
    const rest = fits.filter((id) => !picked.includes(id));
    picked.push(...stream(s, 'places', (r) => r.shuffle(rest).slice(0, n - picked.length)));
  }
  for (const id of picked) if (!s.seenQuests.includes(id)) s.seenQuests.push(id);
  return picked;
}

/** The prisoner: one unit, its rarity rolled by the floor's recruit odds like any offer's. */
function rollPrisoner(ctx: GameCtx, s: Draft, node: MapNode): PlaceRoll {
  const factions = guardFactions(ctx, s);
  return stream(s, 'places', (r) => ({
    kind: 'prisoner' as const,
    unit: rollUnitOffer(ctx, node.floor, 1, r, openLines(ctx, s))[0]!,
    guards: r.pick(factions),
  }));
}

/** Factions in the act's enemy pool, the guards a prisoner may have. */
function guardFactions(ctx: GameCtx, s: State): TraitId[] {
  const set = new Set(
    unlockedFoes(ctx, actOf(ctx, s).enemyPool).map((id) => ctx.content.db.units[id]?.faction ?? ''),
  );
  set.delete('');
  return [...set].sort();
}

/** The guards' pool: the act's enemies of their faction, or the whole pool when too few. */
export function guardPool(ctx: GameCtx, s: State, guards: TraitId): UnitId[] {
  const pool = unlockedFoes(ctx, actOf(ctx, s).enemyPool);
  const own = pool.filter((id) => ctx.content.db.units[id]?.faction === guards);
  return own.length >= 3 ? own : [...pool];
}

function rollBand(ctx: GameCtx, s: Draft, node: MapNode): PlaceRoll {
  const db = ctx.content.db;
  const act = actOf(ctx, s);
  return stream(s, 'places', (r) => {
    // Spec 0032: bands of the run's factions, and the trade bands; none of those, any band.
    const ids = Object.keys(db.bands).sort();
    // Never a band of a faction you have not unlocked.
    const open = unlockedFactions(ctx);
    const allowed = ids.filter((id) => {
      const f = db.bands[id]?.faction;
      return f === null || f === undefined || open.has(f);
    });
    const fits = allowed.filter((id) => {
      const f = db.bands[id]?.faction;
      return f === null || f === undefined || s.pool.factions.includes(f);
    });
    const band = db.bands[r.pick(fits.length ? fits : allowed.length ? allowed : ids)];
    if (!band) fail('No bands');
    const members: BattleUnitSetup[] = generateEnemies(ctx, act, node, r, undefined, { pool: band.members });
    let champion = 0;
    members.forEach((m, i) => {
      const v = (id: UnitId): number => {
        const d = db.units[id];
        return d ? unitValue(d) : 0;
      };
      if (v(m.def) > v((members[champion] as BattleUnitSetup).def)) champion = i;
    });
    const champ = members[champion];
    if (band.championItem && champ && champ.items.length < ctx.config.run.itemSlots) {
      const comps = itemPool(ctx, 1);
      if (comps.length) members[champion] = { ...champ, items: [...champ.items, r.pick(comps)] };
    }
    // What the band offers comes from the run pool when it can; its fighters stay its own.
    const list = band.deal === 'trade' && band.trades?.length ? band.trades : band.members;
    const root = (id: UnitId): UnitId => ctx.content.lineRoot.get(id) ?? id;
    const lines = openLines(ctx, s);
    const inPool = list.filter((id) => lines.includes(root(id)));
    const done = finishedLines(ctx, s);
    const unfinished = list.filter((id) => !done.has(root(id)));
    const offer = r.pick(inPool.length ? inPool : unfinished.length ? unfinished : list);
    const duel = r.pick(ctx.config.places.encounter.duelSizes);
    return { kind: 'band' as const, band: band.id, members, champion, offer, duel };
  });
}

// ---------------------------------------------------------------- choices

/** The bribe a band on `node` asks: a share of that floor's battle pay. */
export function bribePrice(ctx: GameCtx, node: MapNode): number {
  return Math.max(1, Math.round(winGold(ctx, node) * ctx.config.places.encounter.bribeMult));
}

/** The ransom for a prisoner of this unit's rarity. */
export function ransomOf(ctx: GameCtx, unit: UnitId): number {
  const r = ctx.content.db.units[unit]?.rarity ?? 1;
  const t = ctx.config.places.prisoner.ransom;
  return t[r - 1] ?? t[t.length - 1] ?? 0;
}

const LEAVE: EventChoice = { label: 'Leave', result: 'You march on.', outcomes: [{ kind: 'nothing' }] };

/** A won battle's gold on this node (spec 0037), before a place's multiplier. */
export function winGold(ctx: GameCtx, node: MapNode): number {
  const econ = ctx.config.economy;
  const rc = econ.recruit;
  const elite = node.type === 'elite';
  const bonus =
    Math.min(rc.winGold.max, rc.winGold.base + Math.floor((node.floor - 1) / rc.winGold.everyFloors)) +
    (elite ? rc.eliteBonus : 0);
  return (elite ? econ.eliteGold : econ.battleGold) + bonus;
}

/** The champion's prize for a won duel: its best item, or gold when it carries none (spec 0059). */
export function duelPrize(
  ctx: GameCtx,
  champion: BattleUnitSetup | undefined,
): { gold?: number; item?: ItemId } {
  const best = [...(champion?.items ?? [])].sort(
    (a, b) => (ctx.content.db.items[b]?.tier ?? 0) - (ctx.content.db.items[a]?.tier ?? 0),
  )[0];
  return best !== undefined ? { item: best } : { gold: ctx.config.places.encounter.duelGold };
}

/** The choices an event offers: its own, or for a place, the ones made from what it rolled. */
export function eventChoices(
  ctx: GameCtx,
  s: State,
  ph: Pick<EventPhase, 'event' | 'rolled' | 'node' | 'finished'>,
) {
  const def = ctx.content.db.events[ph.event];
  if (!def) return [];
  // A choice that recruits a line outside the run pool is not offered (spec 0032), nor one that promises
  // a unit of a faction or class at a cost the pool has none of. Lines finished on arrival count as outside;
  // not ones finished since, or the chosen card's index would shift when its own unit makes the 3★.
  const lines = s.pool.lines.filter((id) => !ph.finished?.includes(id));
  const outside = (c: EventChoice): boolean =>
    c.outcomes.some(
      (o) =>
        (o.kind === 'recruit' && !lines.includes(ctx.content.lineRoot.get(o.unit) ?? o.unit)) ||
        (o.kind === 'randomUnit' &&
          o.trait !== undefined &&
          playerUnitPool(ctx, { cost: o.cost, trait: o.trait, lines }).length === 0),
    );
  const ev: EventDef = def.choices.some(outside)
    ? { ...def, choices: def.choices.filter((c) => !outside(c)) }
    : def;
  if (!ev.roll || !ph.rolled) return ev.choices;
  const r = ph.rolled;
  if (r.kind === 'quests') return [...r.quests.map((id) => questChoice(ctx, id)), LEAVE];
  if (r.kind === 'prisoner') return prisonerChoices(ctx, r.unit, r.guards);
  if (r.kind === 'contract') return contractChoices(ctx, s, r.target);
  if (r.kind === 'hoard') return hoardChoices(ctx, s, r);
  if (r.kind === 'forge') return forgeChoices(ctx, ev, r);
  if (r.kind === 'crates') return crateChoices(ev, r);
  if (r.kind === 'gods') return godChoices(ctx, s, r);
  const node = s.map.nodes[ph.node];
  return bandChoices(
    ctx,
    s,
    r,
    node ? bribePrice(ctx, node) : 1,
    node ? Math.round(winGold(ctx, node) * ctx.config.places.encounter.fightMult) : 0,
    node
      ? healthLoss(ctx, s, ph.node, {
          stats: r.members.map((m) => ({ team: 'enemy' as const, survived: true, def: m.def })),
        }).total
      : 0,
  );
}

const itemName = (ctx: GameCtx, id: ItemId): string => ctx.content.db.items[id]?.name ?? id;

/**
 * The forge's cards (spec 0109): its own choices, with the first two made from the roll. A card with
 * nothing to work on stays, barred by `requires.items` beyond what you can own.
 */
function forgeChoices(ctx: GameCtx, ev: EventDef, r: Extract<PlaceRoll, { kind: 'forge' }>): EventChoice[] {
  const NONE = { items: 99 };
  const finish: EventChoice = r.finish
    ? {
        label: `Finish a piece (your ${itemName(ctx, r.finish.from)}): it becomes a ${itemName(ctx, r.finish.into)}`,
        result: 'You finish what the old smith started. It fits your hand as if it waited for you.',
        outcomes: [{ kind: 'replaceItem', take: r.finish.from, give: [r.finish.into] }],
        reward: { item: r.finish.into },
      }
    : {
        label: 'Finish a piece (a component): it becomes a combined item',
        result: '',
        requires: NONE,
        outcomes: [],
      };
  const melt: EventChoice = r.melt
    ? {
        label: `Melt it down (your ${itemName(ctx, r.melt.from)}): back into ${r.melt.into.map((i) => itemName(ctx, i)).join(' and ')}`,
        result: 'The metal runs back into its parts.',
        outcomes: [{ kind: 'replaceItem', take: r.melt.from, give: r.melt.into }],
      }
    : {
        label: 'Melt it down (a combined item): back into its two parts',
        result: '',
        requires: NONE,
        outcomes: [],
      };
  return [finish, melt, ...ev.choices];
}

/** Sealed crates (spec 0109): each card opens the crate the roll put there; a peeked one shows it. */
function crateChoices(ev: EventDef, r: Extract<PlaceRoll, { kind: 'crates' }>): EventChoice[] {
  const crates = ev.crates ?? [];
  const cards = r.order.flatMap((c, i): EventChoice[] => {
    const crate = crates[c];
    const look = crates[i];
    if (!crate || !look) return [];
    const colon = look.label.indexOf(': ');
    const head = colon < 0 ? look.label : look.label.slice(0, colon);
    const peeked = r.peeked === i;
    return [
      {
        label: peeked ? `${head}: you know it holds ${crate.holds}` : look.label,
        result: crate.result,
        outcomes: crate.outcomes,
        sealed: !peeked,
      },
    ];
  });
  // Peeking is offered once, before any crate is open.
  return r.peeked === undefined ? [...cards, ...ev.choices] : cards;
}

function contractChoices(ctx: GameCtx, s: State, target: NodeId | null): EventChoice[] {
  const b = ctx.config.places.bounty;
  const t = target !== null ? s.map.nodes[target] : undefined;
  if (!t) return [LEAVE];
  return [
    {
      label: `Take the contract: beat the elite on floor ${t.floor}, and earn a combined item and the gold`,
      reward: { gold: b.gold },
      risk: `Lose to it or pass it by: you pay ${b.forfeit} gold`,
      result: 'You put your name to the notice. The red rings on the map mark your quarry.',
      outcomes: [{ kind: 'markTarget' }],
    },
    LEAVE,
  ];
}

function questChoice(ctx: GameCtx, id: string): EventChoice {
  const q = ctx.content.db.quests[id];
  if (!q) fail(`unknown quest ${id}`);
  const needs = needsText(ctx, q.needs);
  return {
    label: `${q.name}${q.cost ? ` (${q.cost} gold)` : ''}: ${rewardsText(ctx, q.rewards)}${needs ? `. Needs ${needs}` : ''}`,
    result: `${q.text} Your unit sets out, and will meet you at the camp ahead (the green ! on the map).`,
    outcomes: [{ kind: 'sendAway', quest: id }],
    ...(q.needs ? { requires: q.needs } : {}),
    ...(q.cost ? { pay: q.cost } : {}),
    pick: q.rewards.some((x) => x.kind === 'evolve') ? 'evolvable' : 'notLast',
  };
}

function prisonerChoices(ctx: GameCtx, unit: UnitId, guards: TraitId): EventChoice[] {
  const p = ctx.config.places.prisoner;
  const name = unitName(ctx, unit);
  const ransom = ransomOf(ctx, unit);
  const room = { room: unit };
  return [
    {
      label: `Walk in as kin (${p.passNeed} ${traitName(ctx, guards)} on your board): free the ${name}`,
      result: `The guards wave their kin through. The ${name} joins you.`,
      requires: { factionOnBoard: { trait: guards, count: p.passNeed }, ...room },
      reward: { unit },
      outcomes: [{ kind: 'recruit', unit }],
    },
    {
      label: `Pay the ransom (${ransom} gold): free the ${name}`,
      result: `The guards count the coins twice. The ${name} joins you.`,
      requires: room,
      pay: ransom,
      reward: { unit },
      outcomes: [{ kind: 'recruit', unit }],
    },
    {
      label: `Fight the guards: win, and the ${name} joins you`,
      result: `The guards fall. The ${name} joins you.`,
      lostResult: 'The guards hold. The cage stays shut.',
      requires: room,
      reward: { unit },
      outcomes: [{ kind: 'fight', context: 'prisoner' }],
    },
    LEAVE,
  ];
}

/**
 * The band's side of its duel (spec 0087): its champion, then its strongest other members, as many as the
 * duel's size (never more than the band, never one on one: older saves without a size duel 2 against 2).
 * Indexes into `members`.
 */
export function duelSide(ctx: GameCtx, r: Extract<PlaceRoll, { kind: 'band' }>): number[] {
  const value = (i: number): number => {
    const d = ctx.content.db.units[r.members[i]?.def ?? ''];
    return d ? unitValue(d) : 0;
  };
  const size = Math.max(2, Math.min(r.duel ?? 2, r.members.length));
  const others = r.members
    .map((_, i) => i)
    .filter((i) => i !== r.champion)
    .sort((a, b) => value(b) - value(a) || a - b);
  return [r.champion, ...others].slice(0, size);
}

function bandChoices(
  ctx: GameCtx,
  s: State,
  r: Extract<PlaceRoll, { kind: 'band' }>,
  bribe: number,
  fightGold: number,
  fightLoss: number,
): EventChoice[] {
  const e = ctx.config.places.encounter;
  const band = ctx.content.db.bands[r.band];
  const champ = r.members[r.champion];
  const champName = champ ? unitName(ctx, champ.def) : 'their champion';
  const offer = unitName(ctx, r.offer);
  const side = duelSide(ctx, r);
  const n = side.length;
  // "the Ashen Marshal", not "the The Ashen Marshal".
  const seconds = side
    .slice(1)
    .map((i) => `the ${unitName(ctx, r.members[i]?.def ?? '').replace(/^The /, '')}`);
  const withThem = seconds.length
    ? `, with ${seconds.length > 1 ? `${seconds.slice(0, -1).join(', ')} and ${seconds[seconds.length - 1]}` : seconds[0]}`
    : '';
  const out: EventChoice[] = [
    {
      label: `Duel their champion, the ${champName}${withThem}: ${n} of yours against ${n}`,
      result: 'Your fighters win the duel and take the champion’s prize.',
      lostResult: 'Your fighters are beaten and come back wounded.',
      risk: `If you lose: your ${n} are wounded, ${-e.woundHpPct}% less health in their next battle`,
      pick: 'any',
      count: n,
      reward: duelPrize(ctx, champ),
      outcomes: [{ kind: 'fight', context: 'duel' }],
    },
    {
      label: `Pay them off (${bribe} gold)`,
      result: 'They take the gold and stand aside.',
      pay: bribe,
      outcomes: [{ kind: 'nothing' }],
    },
    {
      label: `Fight the band: ${e.fightMult}× a battle’s pay if you win`,
      result: 'The band scatters and leaves its purse behind.',
      lostResult: 'The band drives you off the road.',
      // A lost band fight costs health like a lost battle: at most, with the whole band left standing.
      ...(fightLoss > 0 ? { risk: `If you lose: up to ${fightLoss} health` } : {}),
      reward: { gold: fightGold },
      outcomes: [{ kind: 'fight', context: 'encounter' }],
    },
  ];
  if (band?.deal === 'join' && band.faction)
    out.push({
      label: `Ask one to join (${e.joinNeed} ${traitName(ctx, band.faction)} on your board): the ${offer} joins free`,
      result: `The ${offer} trades a look with the others, then falls in with you.`,
      requires: { factionOnBoard: { trait: band.faction, count: e.joinNeed }, room: r.offer },
      reward: { unit: r.offer },
      outcomes: [{ kind: 'recruit', unit: r.offer }],
    });
  if (band?.deal === 'trade')
    out.push({
      label: `Trade one of yours for their ${offer}`,
      result: `Hands are shaken. The ${offer} joins you, and yours goes with them.`,
      pick: 'notLast',
      reward: { unit: r.offer },
      outcomes: [{ kind: 'trade', unit: r.offer }],
    });
  return out;
}

/** "2 Oathbound on the board, 5 units": what a choice needs, in words. Empty when nothing. */
export function needsText(ctx: GameCtx, n: ChoiceNeeds | undefined): string {
  if (!n) return '';
  const parts: string[] = [];
  if (n.factionOnBoard)
    parts.push(`${n.factionOnBoard.count} ${traitName(ctx, n.factionOnBoard.trait)} on the board`);
  if (n.classOnBoard)
    parts.push(
      `${n.classOnBoard.count === 1 ? 'a' : n.classOnBoard.count} ${traitName(ctx, n.classOnBoard.trait)} on the board`,
    );
  if (n.units !== undefined) parts.push(`${n.units} units`);
  if (n.starUnits) parts.push(`${n.starUnits.count} ${'★'.repeat(n.starUnits.stars)} units`);
  return parts.join(', ');
}

function rewardsText(ctx: GameCtx, rewards: readonly QuestReward[]): string {
  return questRewardLines(ctx, rewards).join(', ');
}

/** A quest's rewards, one phrase each ("a combined item", "6 gold"): the label and the card's ledger. */
export function questRewardLines(ctx: GameCtx, rewards: readonly QuestReward[]): string[] {
  return rewards
    .map((r) => {
      switch (r.kind) {
        case 'evolve':
          return 'the unit evolves one star';
        case 'item':
          return r.tier > 1 ? 'a combined item' : 'a component';
        case 'gold':
          return `${r.amount} gold`;
        case 'stats': {
          const pct = r.stats.pct ?? {};
          return Object.entries(pct)
            .map(
              ([k, v]) =>
                `+${v}% ${k === 'maxHp' ? 'health' : k === 'attackDamage' ? 'attack' : k} on the unit`,
            )
            .join(', ')
            .concat(` for its next ${ctx.config.run.blessingFights} fights`);
        }
        case 'recruit':
          return 'a 1★ unit of its faction';
        case 'randomUnit':
          return `a random ${r.cost} cost unit`;
      }
      return '';
    })
    .filter((t) => t !== '');
}

// ---------------------------------------------------------------- needs

const countOnBoard = (ctx: GameCtx, s: State, key: 'faction' | 'class', trait: TraitId): number =>
  boardUnits(s).filter((u) => ctx.content.db.units[u.def]?.[key] === trait).length;

/** Whether a choice's card stays off the table: it needs an item of a tier you own none of, loose or worn. */
export function choiceHidden(ctx: GameCtx, s: State, choice: EventChoice): boolean {
  const tier = choice.requires?.itemOfTier;
  if (tier === undefined) return false;
  const fits = (id: ItemId): boolean => ctx.content.db.items[id]?.tier === tier;
  return !s.inventory.some(fits) && !s.units.some((u) => u.items.some(fits));
}

/** Why a choice can't be taken now, or null: what it needs, the gold it spends, and never your last health. */
export function choiceBlocked(ctx: GameCtx, s: State, choice: EventChoice): string | null {
  const req = choice.requires;
  if (req?.gold !== undefined && s.gold < req.gold) return 'Not enough gold';
  if (choice.pay !== undefined && s.gold < choice.pay) return `Needs ${choice.pay} gold`;
  if (req?.items !== undefined && s.inventory.length < req.items) return 'Not enough items';
  if (choiceHidden(ctx, s, choice)) return 'You have no such item';
  if (req?.benchUnits !== undefined && s.units.filter((u) => u.slot.kind === 'bench').length < req.benchUnits)
    return 'Not enough units on the bench';
  if (
    req?.factionOnBoard &&
    countOnBoard(ctx, s, 'faction', req.factionOnBoard.trait) < req.factionOnBoard.count
  )
    return `Needs ${needsText(ctx, { factionOnBoard: req.factionOnBoard })}`;
  if (req?.classOnBoard && countOnBoard(ctx, s, 'class', req.classOnBoard.trait) < req.classOnBoard.count)
    return `Needs ${needsText(ctx, { classOnBoard: req.classOnBoard })}`;
  if (req?.units !== undefined && s.units.length < req.units) return `Needs ${req.units} units`;
  if (req?.starUnits) {
    const n = s.units.filter((u) => (ctx.content.db.units[u.def]?.stars ?? 1) >= (req.starUnits?.stars ?? 1));
    if (n.length < req.starUnits.count) return `Needs ${needsText(ctx, { starUnits: req.starUnits })}`;
  }
  // The forge's cards name an item owned on arrival: it may have been fused away since.
  for (const o of choice.outcomes)
    if (
      o.kind === 'replaceItem' &&
      !s.inventory.includes(o.take) &&
      !s.units.some((u) => u.items.includes(o.take))
    )
      return 'You no longer have that item';
  if (req?.room !== undefined && !canJoin(ctx, s, req.room)) return 'No room in your warband';
  if (worstHealthCost(choice) >= s.health) return 'That would cost the last of your health';
  if (choice.pick && pickable(ctx, s, choice).length === 0)
    return choice.pick === 'evolvable'
      ? 'No unit that can still evolve'
      : choice.pick === 'godless'
        ? 'No 3★ unit without a god'
        : 'No unit you can spare';
  if (choice.pick && pickable(ctx, s, choice).length < (choice.count ?? 1))
    return `Needs ${choice.count} units`;
  return null;
}

/** Health a choice takes (0 when it takes none). */
export function healthCost(choice: EventChoice): number {
  return choice.outcomes.reduce((n, o) => (o.kind === 'health' && o.amount < 0 ? n - o.amount : n), 0);
}

/** The most health a choice can take: its cost, and a gamble's loss on top (it never takes your last either). */
function worstHealthCost(choice: EventChoice): number {
  const sum = (os: EventChoice['outcomes']): number =>
    os.reduce((n, o) => {
      if (o.kind === 'health' && o.amount < 0) return n - o.amount;
      return o.kind === 'gamble' ? n + Math.max(sum(o.win), sum(o.lose)) : n;
    }, 0);
  return sum(choice.outcomes);
}

/** Whether these outcomes may give a copy of the picked unit. */
const copies = (outcomes: EventChoice['outcomes']): boolean =>
  outcomes.some((o) => o.kind === 'copyPicked' || (o.kind === 'gamble' && copies(o.win)));

/** Why this unit can't be the one a choice is made with, or null. */
export function pickBlocked(ctx: GameCtx, s: State, choice: EventChoice, uid: UnitUid): string | null {
  const u = s.units.find((x) => x.uid === uid);
  if (!u) return 'No such unit';
  if (copies(choice.outcomes) && finishedLines(ctx, s).has(ctx.content.lineRoot.get(u.def) ?? u.def))
    return 'You have it at 3★ already';
  if (choice.pick === 'godless') return godBlocked(ctx, u);
  if (choice.pick === 'any' || !choice.pick) return null;
  if (u.slot.kind === 'board' && boardUnits(s).length <= 1) return 'Not your last unit on the board';
  if (s.units.length <= 1) return 'Not your last unit';
  if (choice.pick === 'evolvable' && !(ctx.content.db.units[u.def]?.evolvesInto.length ?? 0))
    return 'It can’t evolve any further';
  return null;
}

/** The units a choice can be made with. */
export function pickable(ctx: GameCtx, s: State, choice: EventChoice): OwnedUnit[] {
  return s.units.filter((u) => pickBlocked(ctx, s, choice, u.uid) === null);
}

// ---------------------------------------------------------------- outcomes

/** The picked unit goes away on the quest; the camp is the place its quest place marked. */
export function sendAway(s: Draft, quest: string, uid: UnitUid, from: NodeId): void {
  if (s.away) fail('A unit is already away on a quest');
  const u = s.units.find((x) => x.uid === uid);
  if (!u) fail('No such unit');
  const camp = Object.values(s.map.nodes).find((n) => n.mark?.kind === 'camp' && n.mark.from === from);
  s.units = s.units.filter((x) => x !== u);
  s.away = { unit: u, quest, camp: camp?.id ?? null, from, due: camp ? null : 'plain' };
}

/** The picked unit leaves with the band; their unit takes its slot. Its items go to the inventory. */
export function tradeUnit(ctx: GameCtx, s: Draft, uid: UnitUid, unit: UnitId): void {
  const u = s.units.find((x) => x.uid === uid);
  if (!u) fail('No such unit');
  s.inventory.push(...u.items);
  s.units = s.units.filter((x) => x !== u);
  s.units.push({ uid: s.nextUid++, def: unit, items: [], bonus: {}, slot: u.slot });
  s.stats.unitsPicked.push(unit);
  checkEvolutions(ctx, s);
}

/** A wound's health change in battle, on top of the unit's own bonus. */
export function withWound(ctx: GameCtx, u: OwnedUnit): OwnedUnit['bonus'] {
  if (u.wounded === undefined) return u.bonus;
  return addMods(u.bonus, { pct: { maxHp: ctx.config.places.encounter.woundHpPct } });
}

/**
 * A board blessing (spec 0108): stats for every unit on the board, for the next `run.blessingFights`
 * fights. It no longer goes into each unit's own bonus for good.
 */
export function bless(
  ctx: GameCtx,
  s: Draft,
  stats: StatMods,
  only: { readonly fights?: number; readonly uid?: UnitUid; readonly trait?: TraitId } = {},
): void {
  s.blessings = [
    ...(s.blessings ?? []),
    {
      stats,
      fights: only.fights ?? ctx.config.run.blessingFights,
      ...(only.uid !== undefined ? { uid: only.uid } : {}),
      ...(only.trait !== undefined ? { trait: only.trait } : {}),
    },
  ];
}

/** Whether a blessing reaches this unit: every board unit, or only its unit or trait (spec 0109). */
function blessed(
  ctx: GameCtx,
  b: { readonly uid?: UnitUid; readonly trait?: TraitId },
  u: OwnedUnit,
): boolean {
  if (b.uid !== undefined && b.uid !== u.uid) return false;
  if (b.trait === undefined) return true;
  const d = ctx.content.db.units[u.def];
  return d?.faction === b.trait || d?.class === b.trait;
}

/** The stats a unit fights with: its own bonus, a wound, and on the board the blessings still running. */
export function battleBonus(ctx: GameCtx, s: RunState, u: OwnedUnit): OwnedUnit['bonus'] {
  // The Champion's units are stronger (spec 0163).
  const pct = ctx.config.run.unitPct;
  const own = pct
    ? addMods(withWound(ctx, u), { pct: { maxHp: pct, attackDamage: pct } })
    : withWound(ctx, u);
  if (u.slot.kind !== 'board' || !s.blessings?.length) return own;
  return s.blessings.reduce((acc, b) => (blessed(ctx, b, u) ? addMods(acc, b.stats) : acc), own);
}

/** A fight was fought: each blessing has one fight fewer left, and the spent ones go. */
export function wearBlessings(s: Draft): void {
  if (!s.blessings) return;
  const left = s.blessings.map((b) => ({ ...b, fights: b.fights - 1 })).filter((b) => b.fights > 0);
  if (left.length) s.blessings = left;
  else delete s.blessings;
}

/** Wounds close after `woundFloors` floors. */
export function healWounds(s: Draft, runFloor: number): void {
  for (const u of s.units) if (u.wounded !== undefined && runFloor >= u.wounded) delete u.wounded;
}

// ---------------------------------------------------------------- quest return

/** The act floor of the act's last rest (21): a unit whose camp was passed comes back there. */
function restFloor(ctx: GameCtx, s: State): number {
  const fixed = Object.entries(actOf(ctx, s).map.fixedFloors)
    .filter(([, k]) => k === 'rest')
    .map(([f]) => Number(f));
  return fixed.length ? Math.max(...fixed) : actOf(ctx, s).map.floors - 1;
}

/**
 * Before a place opens (spec 0059 step 3): a unit away on a quest comes back at its camp with the reward,
 * or at the act's rest floor without it when the camp was passed. With no room on the board or bench it
 * waits for the next place with room. Returns true when it came back.
 */
export function questReturn(ctx: GameCtx, s: Draft, id: NodeId): boolean {
  const a = s.away;
  const node = s.map.nodes[id];
  if (!a || !node) return false;
  if (a.due === null) {
    if (id === a.camp) a.due = 'reward';
    else if (a.camp === null || !s.map.nodes[a.camp] || actFloor(ctx, s, node.floor) >= restFloor(ctx, s))
      a.due = 'plain';
  }
  if (a.due === null) return false;
  const boardRoom = boardUnits(s).length < teamSize(ctx, s, node.floor);
  const cell = boardRoom ? freeBoardCell(ctx, s, a.unit.def, undefined) : null;
  const bench = freeBenchIndex(ctx, s);
  const slot: Slot | null = cell ?? (bench !== null ? { kind: 'bench', index: bench } : null);
  if (!slot) return false;
  const unit = mut<OwnedUnit>({ ...a.unit, slot });
  const at = s.units.findIndex((u) => u.uid > unit.uid);
  s.units.splice(at < 0 ? s.units.length : at, 0, unit);
  const reward = a.due === 'reward';
  const quest = ctx.content.db.quests[a.quest];
  s.away = null;
  let evolving = false;
  if (reward && quest) evolving = questRewards(ctx, s, unit, quest, node.floor);
  if (!evolving) checkEvolutions(ctx, s);
  return true;
}

/** A quest's rewards on its returned unit. True when it opened the evolution choice. */
function questRewards(
  ctx: GameCtx,
  s: Draft,
  u: Draft['units'][number],
  q: QuestDef,
  runFloor: number,
): boolean {
  let evolving = false;
  for (const r of q.rewards) {
    switch (r.kind) {
      case 'evolve': {
        const options = ctx.content.db.units[u.def]?.evolvesInto ?? [];
        if (options.length) {
          s.evolution = { from: u.def, uids: [u.uid], options: [...options] };
          evolving = true;
        }
        break;
      }
      case 'item': {
        const pool = itemPool(ctx, r.tier);
        if (pool.length) s.inventory.push(stream(s, 'rewards', (g) => g.pick(pool)));
        break;
      }
      case 'gold':
        s.gold += r.amount;
        break;
      // Every stat gain lasts the next few fights (spec 0108): the unit's own blessing.
      case 'stats':
        bless(ctx, s, r.stats, { uid: u.uid });
        break;
      case 'recruit':
      case 'randomUnit': {
        const faction = ctx.content.db.units[u.def]?.faction;
        const odds = ctx.config.economy.rarityOdds[runFloor - 1] ?? [];
        const pool =
          r.kind === 'randomUnit'
            ? playerUnitPool(ctx, { cost: r.cost, lines: openLines(ctx, s) })
            : playerUnitPool(ctx, { lines: openLines(ctx, s) }).filter((id) => {
                const d = ctx.content.db.units[id];
                return d !== undefined && d.faction === faction && (odds[d.rarity - 1] ?? 0) > 0;
              });
        // No such line left to finish: its worth in gold instead.
        if (!pool.length) {
          const worth = r.kind === 'randomUnit' ? r.cost : (ctx.content.db.units[u.def]?.cost ?? 1);
          s.gold += worth * ctx.config.units.goldPerCost;
          break;
        }
        const id = stream(s, 'places', (g) => g.pick(pool));
        if (canJoin(ctx, s, id, runFloor)) joinUnit(ctx, s, id, runFloor);
        else s.gold += (ctx.content.db.units[id]?.cost ?? 1) * ctx.config.units.goldPerCost;
        break;
      }
    }
  }
  return evolving;
}

// ---------------------------------------------------------------- bounty (spec 0059 step 4)

/** An open bounty is lost: its forfeit in gold (or all you have if less), never health. Returns what it took. */
export function forfeitBounty(ctx: GameCtx, s: Draft): number {
  const paid = Math.min(s.gold, ctx.config.places.bounty.forfeit);
  s.gold -= paid;
  s.bounty = null;
  return paid;
}

/**
 * Before a place opens: an open bounty whose target's floor you reach elsewhere is forfeit.
 */
export function promisesPassed(ctx: GameCtx, s: Draft, id: NodeId): void {
  const node = s.map.nodes[id];
  if (!node) return;
  const passed = (target: NodeId): boolean => {
    const t = s.map.nodes[target];
    return target !== id && (!t || node.floor >= t.floor);
  };
  if (s.bounty && passed(s.bounty.target)) forfeitBounty(ctx, s);
}
