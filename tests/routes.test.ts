import { describe, expect, it } from 'vitest';
import { generateMap } from '../src/core/map/generate';
import { createRng } from '../src/core/rng';
import type { NodeType } from '../src/core/defs';
import type { NodeId } from '../src/core/ids';
import type { MapNode } from '../src/core/map/types';
import { eventChoices } from '../src/core/run/places';
import { applyAction, newRun } from '../src/core/run/run';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { OwnedUnit, PlayerAction, RunState } from '../src/core/run/types';
import { botStep, playRun } from '../src/tools/bot';
import { ctx } from './helpers';

/** Spec 0059 step 4: bounty, siege, caravan and watchtower. */

function ok(s: RunState, a: PlayerAction): RunState {
  const r = applyAction(ctx, s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
}

function err(s: RunState, a: PlayerAction): string {
  const r = applyAction(ctx, s, a);
  if (r.ok) throw new Error(`${a.type} should have failed`);
  return r.error;
}

const huge = { pct: { maxHp: 20000, attackDamage: 20000 } };
const strong = (uid: number, x: number): OwnedUnit => ({
  uid,
  def: 't_striker',
  items: [],
  bonus: huge,
  slot: { kind: 'board', x, y: 6 },
});
const frail = (uid: number, x: number): OwnedUnit => ({
  uid,
  def: 't_frail',
  items: [],
  bonus: {},
  slot: { kind: 'board', x, y: 6 },
});

const nodesOf = (s: RunState): MapNode[] => Object.values(s.map.nodes);

/** Retype nodes (and set marks) on a run's map. */
function retype(s: RunState, changes: Record<NodeId, Partial<MapNode>>): RunState {
  const nodes = { ...s.map.nodes };
  for (const [id, ch] of Object.entries(changes)) nodes[id] = { ...nodes[id]!, ...ch };
  return { ...s, map: { ...s.map, nodes } };
}

/** Stand on the map just before `id` (its parent, toll free), on the map screen. */
function standBefore(s: RunState, id: NodeId): RunState {
  const parent = nodesOf(s).find((p) => p.next.includes(id))!;
  const { tolls: _t, ...free } = parent;
  return {
    ...s,
    map: { ...s.map, nodes: { ...s.map.nodes, [parent.id]: free } },
    path: [...s.path.filter((p) => s.map.nodes[p]!.floor < parent.floor), parent.id],
    phase: { kind: 'map' },
  };
}

/** A node on `floor` with a child two floors on: [the node, that descendant]. */
function pairFrom(s: RunState, floor: number, gap: number): [MapNode, MapNode] {
  for (const n of nodesOf(s).filter((x) => x.floor === floor)) {
    let ids = [n.id];
    for (let i = 0; i < gap; i++) ids = ids.flatMap((id) => s.map.nodes[id]!.next);
    const t = ids.map((id) => s.map.nodes[id]!).find((x) => x.type !== 'boss');
    if (t) return [n, t];
  }
  throw new Error('no pair');
}

function base(units: OwnedUnit[], extra: Partial<RunState> = {}): RunState {
  const s0 = newRun(ctx, 11);
  return {
    ...s0,
    units,
    nextUid: Math.max(0, ...units.map((u) => u.uid)) + 1,
    recruitRow: null,
    gold: 30,
    path: [s0.map.start[0]!],
    phase: { kind: 'map' },
    ...extra,
  };
}

/** Fight the prepare screen's battle to its end. */
const fight = (s: RunState): RunState =>
  ok(ok(s, { type: 'startBattle', seed: 1 }), { type: 'finishBattle' });

describe('map generation', () => {
  it('every bounty marks an elite 2 to 6 floors ahead and every caravan a shop 2 to 5 ahead', () => {
    let bounties = 0;
    let caravans = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const map = generateMap(ctx.content.db.acts[0]!, createRng(seed), ctx.config.places.hoard.prizeWeights);
      for (const n of Object.values(map.nodes)) {
        const kind = n.type === 'bounty' ? 'bounty' : n.type === 'caravan' ? 'caravan' : null;
        if (!kind) continue;
        const t = Object.values(map.nodes).filter((x) => x.mark?.kind === kind && x.mark.from === n.id);
        expect(t).toHaveLength(1);
        const gap = t[0]!.floor - n.floor;
        if (kind === 'bounty') {
          bounties++;
          expect(t[0]!.type).toBe('elite');
          expect(gap).toBeGreaterThanOrEqual(2);
          expect(gap).toBeLessThanOrEqual(6);
        } else {
          caravans++;
          expect(t[0]!.type).toBe('shop');
          expect(gap).toBeGreaterThanOrEqual(2);
          expect(gap).toBeLessThanOrEqual(5);
        }
      }
    }
    expect(bounties).toBeGreaterThan(0);
    expect(caravans).toBeGreaterThan(0);
  });

  it('sieges and watchtowers appear in their floor windows', () => {
    const seen = new Set<NodeType>();
    for (let seed = 1; seed <= 60; seed++) {
      const map = generateMap(ctx.content.db.acts[0]!, createRng(seed), ctx.config.places.hoard.prizeWeights);
      for (const n of Object.values(map.nodes)) {
        if (n.type === 'siege') expect(n.floor).toBeGreaterThanOrEqual(8);
        if (n.type === 'watchtower') expect(n.floor).toBeGreaterThanOrEqual(4);
        seen.add(n.type);
      }
    }
    expect([...seen]).toEqual(expect.arrayContaining(['siege', 'watchtower', 'bounty', 'caravan']));
  });
});

describe('bounty (AC-3.1)', () => {
  /** A bounty place on floor 8 and its marked elite two floors on. */
  function setup(units: OwnedUnit[]) {
    const s0 = base(units);
    const [b, t] = pairFrom(s0, 8, 2);
    let s = retype(s0, {
      [b.id]: { type: 'bounty' },
      [t.id]: { type: 'elite', mark: { kind: 'bounty', from: b.id } },
    });
    s = ok(standBefore(s, b.id), { type: 'chooseNode', node: b.id });
    return { s, target: t.id, place: b.id };
  }

  it('takes the contract on the marked elite; another bounty place then offers only Leave', () => {
    const { s: s1, target } = setup([strong(1, 3)]);
    const choices = eventChoices(ctx, s1, s1.phase as never);
    expect(choices.map((c) => c.label)[0]).toMatch(/^Take the contract/);
    const s = ok(s1, { type: 'eventChoose', index: 0 });
    expect(s.bounty).toEqual({ target });
    // A second bounty place while one is open: only Leave.
    const again = ok(retype(s, {}), { type: 'leaveNode' });
    const next = nodesOf(again).find((n) => again.map.nodes[again.path.at(-1)!]!.next.includes(n.id))!;
    const s2 = ok(retype(again, { [next.id]: { type: 'bounty' } }), { type: 'chooseNode', node: next.id });
    expect(eventChoices(ctx, s2, s2.phase as never).map((c) => c.label)).toEqual(['Leave']);
  });

  it('beating the target pays the bounty on top of the elite’s reward', () => {
    const { s: s1, target } = setup([strong(1, 3)]);
    let s = ok(ok(s1, { type: 'eventChoose', index: 0 }), { type: 'leaveNode' });
    s = ok(standBefore(s, target), { type: 'chooseNode', node: target });
    s = ok(s, { type: 'startBattle', seed: 1 });
    if (s.phase.kind !== 'battle') throw new Error('expected battle');
    expect(s.phase.won).toBe(true);
    const r = s.phase.reward;
    expect(r.bounty?.gold).toBe(ctx.config.places.bounty.gold);
    expect(ctx.content.db.items[r.bounty?.item ?? '']?.tier).toBe(ctx.config.places.bounty.itemTier);
    const gold = s.gold;
    const items = s.inventory.length;
    s = ok(s, { type: 'finishBattle' });
    expect(s.gold).toBe(gold + r.gold + ctx.config.places.bounty.gold);
    expect(s.inventory.length).toBe(items + (r.item ? 1 : 0) + 1);
    expect(s.bounty).toBeNull();
  });

  it('losing to the target forfeits gold, and the bounty never costs health beyond the fight', () => {
    const { s: s1, target } = setup([frail(1, 3)]);
    let s = ok(ok(s1, { type: 'eventChoose', index: 0 }), { type: 'leaveNode' });
    s = ok(standBefore(s, target), { type: 'chooseNode', node: target });
    s = ok(s, { type: 'startBattle', seed: 1 });
    if (s.phase.kind !== 'battle') throw new Error('expected battle');
    expect(s.phase.won).toBe(false);
    expect(s.phase.reward.bounty).toBeUndefined();
    const before = s;
    s = ok(s, { type: 'finishBattle' });
    const lossGold = before.phase.kind === 'battle' ? before.phase.reward.gold : 0;
    const loss = before.phase.kind === 'battle' ? (before.phase.loss?.total ?? 0) : 0;
    expect(s.gold).toBe(Math.max(0, before.gold + lossGold - ctx.config.places.bounty.forfeit));
    expect(s.health).toBe(before.health - loss);
    expect(s.bounty).toBeNull();
  });

  it('passing the target’s floor forfeits gold (all you have if less), never health', () => {
    const { s: s1, target } = setup([strong(1, 3)]);
    let s = ok(ok(s1, { type: 'eventChoose', index: 0 }), { type: 'leaveNode' });
    const t = s.map.nodes[target]!;
    const other = nodesOf(s).find((n) => n.floor === t.floor && n.id !== target)!;
    s = { ...standBefore(retype(s, { [other.id]: { type: 'treasure' } }), other.id), gold: 5 };
    const health = s.health;
    s = ok(s, { type: 'chooseNode', node: other.id });
    expect(s.bounty).toBeNull();
    expect(s.gold).toBe(0);
    expect(s.health).toBe(health);
  });
});

describe('siege (AC-3.2)', () => {
  function arrive(units: OwnedUnit[], extra: Partial<RunState> = {}) {
    const s0 = base(units, extra);
    const n = nodesOf(s0).find((x) => x.floor === 12)!;
    return ok(standBefore(retype(s0, { [n.id]: { type: 'siege' } }), n.id), {
      type: 'chooseNode',
      node: n.id,
    });
  }

  it('rolls 3 waves on arrival, each budget larger, and opens the prepare screen', () => {
    const s = arrive([strong(1, 3)]);
    if (s.phase.kind !== 'prepare') throw new Error('expected prepare');
    expect(s.phase.context).toBe('siege');
    expect(s.phase.siege?.waves).toHaveLength(3);
    const value = (w: readonly { def: string }[]) =>
      w.reduce((n, u) => n + (ctx.content.db.units[u.def]?.cost ?? 0), 0);
    const [a, b, c] = s.phase.siege!.waves.map(value);
    expect(a!).toBeLessThanOrEqual(b!);
    expect(b!).toBeLessThanOrEqual(c!);
  });

  it('banks 5, 8, 12 and an item over 3 won waves on one placement, and pays it all on leaving', () => {
    let s = fight(arrive([strong(1, 3), strong(2, 4)]));
    expect(s.phase.kind).toBe('siege');
    if (s.phase.kind !== 'siege') return;
    expect(s.phase.wave).toBe(1);
    expect(s.phase.banked).toEqual({ gold: 5, item: false });
    // The board holds until the siege ends.
    expect(err(s, { type: 'moveUnit', uid: 1, to: { kind: 'bench', index: 0 } })).toMatch(/Cannot manage/);
    s = ok(ok(s, { type: 'siegeChoose', choice: 'next' }), { type: 'finishBattle' });
    s = ok(ok(s, { type: 'siegeChoose', choice: 'next' }), { type: 'finishBattle' });
    if (s.phase.kind !== 'siege') throw new Error('expected siege');
    expect(s.phase.wave).toBe(3);
    expect(s.phase.banked).toEqual({ gold: 25, item: true });
    expect(err(s, { type: 'siegeChoose', choice: 'next' })).toBe('The siege is over');
    const gold = s.gold;
    const items = s.inventory.length;
    s = ok(s, { type: 'siegeChoose', choice: 'leave' });
    expect(s.phase.kind).toBe('map');
    expect(s.gold).toBe(gold + 25);
    expect(s.inventory).toHaveLength(items + 1);
  });

  it('fights on the castle (spec 0097): no terrain, no fight event, and each wave input names its wave', () => {
    const s0 = arrive([strong(1, 3), strong(2, 4)]);
    if (s0.phase.kind !== 'prepare') throw new Error('expected prepare');
    expect(s0.phase.terrain).toBeUndefined();
    expect(s0.phase.fightEvent).toBeUndefined();
    expect(s0.phase.siege?.terrain).toBeUndefined();
    const waves: (number | undefined)[] = [];
    let s = ok(s0, { type: 'startBattle', seed: 1 });
    for (let i = 0; i < 3; i++) {
      if (s.phase.kind !== 'battle') throw new Error('expected battle');
      expect(s.phase.input.terrain).toBeUndefined();
      waves.push(s.phase.input.siegeWave);
      s = ok(s, { type: 'finishBattle' });
      if (i < 2) s = ok(s, { type: 'siegeChoose', choice: 'next' });
    }
    expect(waves).toEqual([1, 2, 3]);
  });

  it('a plain battle has no siege wave', () => {
    const s0 = base([strong(1, 3)]);
    const n = nodesOf(s0).find((x) => x.floor === 12)!;
    let s = ok(standBefore(retype(s0, { [n.id]: { type: 'battle' } }), n.id), {
      type: 'chooseNode',
      node: n.id,
    });
    if (s.phase.kind === 'prepare' && s.phase.fightEvent?.kind === 'traveler')
      s = ok(s, { type: 'travelerChoose', hire: false });
    s = ok(s, { type: 'startBattle', seed: 1 });
    if (s.phase.kind !== 'battle') throw new Error('expected battle');
    expect(s.phase.input.siegeWave).toBeUndefined();
  });

  it('heals the whole board between waves: every unit fights the next one at full health', () => {
    const s = ok(fight(arrive([strong(1, 3), strong(2, 4)])), { type: 'siegeChoose', choice: 'next' });
    if (s.phase.kind !== 'battle') throw new Error('expected battle');
    expect(s.phase.input.player).toHaveLength(2);
    expect(s.phase.input.player.every((p) => p.hpPct === undefined)).toBe(true);
    expect(s.phase.fielded).toEqual([1, 2]);
  });

  it('each wave is stronger than the last', () => {
    const b = ctx.config.places.siege.waveBudget;
    expect(b.every((m, i) => i === 0 || m > (b[i - 1] ?? 0))).toBe(true);
  });

  it('a lost wave pays the banked gold minus the last wave’s, no item, never below 1 health', () => {
    let s = fight(arrive([strong(1, 3)]));
    s = ok(ok(s, { type: 'siegeChoose', choice: 'next' }), { type: 'finishBattle' });
    if (s.phase.kind !== 'siege') throw new Error('expected siege');
    expect(s.phase.banked.gold).toBe(13);
    // Wave 3 against a board that can't win it, at 2 health.
    const weak = s.units.map((u) => ({ ...u, def: 't_frail', bonus: {} }));
    s = { ...s, units: weak, health: 2 };
    s = ok(ok(s, { type: 'siegeChoose', choice: 'next' }), { type: 'finishBattle' });
    if (s.phase.kind !== 'siege') throw new Error('expected siege');
    expect(s.phase.lost).toBe(true);
    expect(s.phase.banked).toEqual({ gold: 5, item: false });
    expect(s.health).toBe(1);
    const gold = s.gold;
    s = ok(s, { type: 'siegeChoose', choice: 'leave' });
    expect(s.gold).toBe(gold + 5);
  });

  it('a siege mid wave saves and loads', () => {
    const s = fight(arrive([strong(1, 3)]));
    const r = loadSave(ctx, serializeSave(s, 0));
    expect(r.ok).toBe(true);
  });
});

describe('caravan (AC-3.3)', () => {
  function take(units: OwnedUnit[]) {
    const s0 = base(units);
    const [c, shop] = pairFrom(s0, 6, 2);
    let s = retype(s0, {
      [c.id]: { type: 'caravan' },
      [shop.id]: { type: 'shop', mark: { kind: 'caravan', from: c.id } },
    });
    s = ok(standBefore(s, c.id), { type: 'chooseNode', node: c.id });
    s = ok(ok(s, { type: 'eventChoose', index: 0 }), { type: 'leaveNode' });
    return { s, shop: shop.id };
  }

  it('the marked shop halves its prices (rounded up) and gives a combined item free', () => {
    const { s: s1, shop } = take([strong(1, 3)]);
    expect(s1.caravan).toEqual({ shop });
    // The same shop without the cart, for its full prices.
    const plain = ok(standBefore({ ...s1, caravan: null }, shop), { type: 'chooseNode', node: shop });
    const s = ok(standBefore(s1, shop), { type: 'chooseNode', node: shop });
    if (s.phase.kind !== 'shop' || plain.phase.kind !== 'shop') throw new Error('expected shop');
    expect(s.caravan).toBeNull();
    expect(s.phase.caravan).toBe(true);
    const full = plain.phase.offers.map((o) => o.price);
    expect(s.phase.offers.slice(0, full.length).map((o) => o.price)).toEqual(
      full.map((p) => Math.ceil(p * ctx.config.places.caravan.priceMult)),
    );
    const gift = s.phase.offers[full.length];
    expect(gift?.price).toBe(0);
    expect(gift?.kind).toBe('item');
    expect(ctx.content.db.items[gift?.id ?? '']?.tier).toBe(ctx.config.places.caravan.itemTier);
  });

  it('a lost board battle loses the cart', () => {
    const { s: s1 } = take([frail(1, 3)]);
    const here = s1.map.nodes[s1.path.at(-1)!]!;
    const next = here.next[0]!;
    let s = ok(retype(s1, { [next]: { type: 'battle' } }), { type: 'chooseNode', node: next });
    s = fight(s);
    expect(s.caravan).toBeNull();
  });

  it('passing the shop’s floor loses the cart', () => {
    const { s: s1, shop } = take([strong(1, 3)]);
    const t = s1.map.nodes[shop]!;
    const other = nodesOf(s1).find((n) => n.floor === t.floor && n.id !== shop)!;
    const s = ok(standBefore(retype(s1, { [other.id]: { type: 'treasure' } }), other.id), {
      type: 'chooseNode',
      node: other.id,
    });
    expect(s.caravan).toBeNull();
  });
});

describe('watchtower (AC-3.4)', () => {
  it('shows every reachable fight and offer in the next 4 floors, and arriving gives exactly that', () => {
    const s0 = base([strong(1, 3)]);
    const tower = nodesOf(s0).find((n) => n.floor === 5)!;
    let s = retype(s0, { [tower.id]: { type: 'watchtower' } });
    // A prisoner just past it, to see an offer too.
    const child = tower.next[0]!;
    s = retype(s, { [child]: { type: 'prisoner' } });
    s = ok(standBefore(s, tower.id), { type: 'chooseNode', node: tower.id });
    s = ok(s, { type: 'eventChoose', index: 0 });
    const seen = Object.keys(s.scouted);
    expect(seen.length).toBeGreaterThan(0);
    for (const id of seen) {
      const n = s.map.nodes[id]!;
      expect(n.floor - tower.floor).toBeGreaterThanOrEqual(1);
      expect(n.floor - tower.floor).toBeLessThanOrEqual(ctx.config.places.watchtower.floors);
    }
    const fights = nodesOf(s).filter(
      (n) =>
        ['battle', 'elite', 'muster'].includes(n.type) &&
        n.floor > tower.floor &&
        n.floor <= tower.floor + 4 &&
        seen.includes(n.id),
    );
    expect(fights.length).toBeGreaterThan(0);
    expect(s.scouted[child]?.kind).toBe('offer');
    s = ok(s, { type: 'leaveNode' });
    // The prisoner: its stored offer.
    const offer = s.scouted[child];
    const atPrisoner = ok(s, { type: 'chooseNode', node: child });
    if (atPrisoner.phase.kind !== 'event' || offer?.kind !== 'offer') throw new Error('expected place');
    expect(atPrisoner.phase.rolled).toEqual(offer.rolled);
    expect(atPrisoner.scouted[child]).toBeUndefined();
    // A seen fight: exactly its stored line.
    const f = fights[0]!;
    const team = s.scouted[f.id];
    const atFight = ok(standBefore(s, f.id), { type: 'chooseNode', node: f.id });
    if (atFight.phase.kind !== 'prepare' || team?.kind !== 'enemy') throw new Error('expected fight');
    expect(atFight.phase.enemy).toEqual(team.team);
    // Entries for its floor and those behind are dropped.
    for (const id of Object.keys(atFight.scouted))
      expect(atFight.map.nodes[id]!.floor).toBeGreaterThan(f.floor);
  });
});

describe('the bot (AC-3.5)', () => {
  it('plays runs through all four places', () => {
    const met = new Set<string>();
    for (let seed = 1; seed <= 40 && met.size < 4; seed++) {
      let s = newRun(ctx, seed);
      const log = { picks: [] };
      for (let i = 0; i < 5000 && s.phase.kind !== 'ended'; i++) {
        s = botStep(ctx, s, log);
        if (s.phase.kind === 'siege') met.add('siege');
        const here = s.map.nodes[s.path.at(-1) ?? '']?.type;
        if (here === 'bounty' || here === 'caravan' || here === 'watchtower') met.add(here);
      }
      expect(s.phase.kind).toBe('ended');
    }
    expect([...met].sort()).toEqual(['bounty', 'caravan', 'siege', 'watchtower']);
  }, 60_000);

  it('finishes whole runs', () => {
    for (const seed of [3, 7]) expect(playRun(ctx, newRun(ctx, seed)).final.phase.kind).toBe('ended');
  }, 60_000);
});
