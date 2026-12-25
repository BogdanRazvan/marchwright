import { describe, expect, it } from 'vitest';
import { applyAction, loadSave, newRun, reforgePrice, serializeSave } from '../src/core';
import type { ItemRef, OwnedUnit, Phase, PlayerAction, RunState } from '../src/core';
import { ctx } from './helpers';

/** Spec 0161: the smithy, an elite's spoils and the 3★ trophy. */
const cfg = ctx.config.places.smithy;
const unit = (uid: number, def: string, items: string[] = [], x = uid): OwnedUnit => ({
  uid,
  def,
  items,
  bonus: {},
  slot: { kind: 'board', x, y: 5 },
});

function ok(s: RunState, a: PlayerAction): RunState {
  const r = applyAction(ctx, s, a);
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
const no = (s: RunState, a: PlayerAction): string => {
  const r = applyAction(ctx, s, a);
  return r.ok ? '' : r.error;
};

/** Walk into a real smithy, whatever the first step of the map is. */
function smithy(over: Partial<RunState> = {}): RunState {
  const s = newRun(ctx, 11);
  const nodes = Object.values(s.map.nodes);
  const target = nodes.find((n) => n.floor === 5 && nodes.some((p) => p.next.includes(n.id)))!;
  const { tolls: _t, ...parent } = nodes.find((p) => p.next.includes(target.id))!;
  return ok(
    {
      ...s,
      map: {
        ...s.map,
        nodes: { ...s.map.nodes, [target.id]: { ...target, type: 'smithy' }, [parent.id]: parent },
      },
      path: [s.map.start[0]!, parent.id],
      phase: { kind: 'map' },
      recruitRow: null,
      gold: 60,
      units: [unit(1, 'squire')],
      inventory: [],
      ...over,
    },
    { type: 'chooseNode', node: target.id },
  );
}
const phase = <K extends Phase['kind']>(s: RunState, k: K): Extract<Phase, { kind: K }> => {
  if (s.phase.kind !== k) throw new Error(`in ${s.phase.kind}, not ${k}`);
  return s.phase as Extract<Phase, { kind: K }>;
};
const bench = (index: number): ItemRef => ({ kind: 'bench', index });
const tier = (id: string) => ctx.content.db.items[id]!.tier;

describe('the smithy', () => {
  it('sells what its act stocks, once each', () => {
    let s = smithy();
    const { offers } = phase(s, 'smithy');
    expect(offers.map((o) => tier(o.id))).toEqual([1, 1, 1, 2]);
    s = ok(s, { type: 'smithyBuy', index: 3 });
    expect(s.gold).toBe(60 - cfg.prices[1]!);
    expect(s.inventory).toEqual([offers[3]!.id]);
    expect(no(s, { type: 'smithyBuy', index: 3 })).not.toBe('');
    expect(no({ ...s, gold: 0 }, { type: 'smithyBuy', index: 0 })).not.toBe('');
    const later = phase(smithy({ act: 1 }), 'smithy').offers;
    expect(later.map((o) => tier(o.id))).toEqual([1, 1, 1, 2, 3]);
  });

  it('reforges into another item of the tier, in place, and only so often', () => {
    let s = smithy({ units: [unit(1, 'squire', ['giantslayer'])], inventory: ['whetstone', 'whetstone'] });
    s = ok(s, { type: 'smithyReforge', item: { kind: 'unit', uid: 1, index: 0 } });
    const got = s.units[0]!.items[0]!;
    expect(got).not.toBe('giantslayer');
    expect(tier(got)).toBe(2);
    expect(s.gold).toBe(60 - reforgePrice(ctx, 'giantslayer'));
    s = ok(s, { type: 'smithyReforge', item: bench(1) });
    expect(s.inventory[0]).toBe('whetstone');
    expect(s.inventory[1]).not.toBe('whetstone');
    expect(phase(s, 'smithy').reforges).toBe(cfg.reforges - 2);
    expect(no(s, { type: 'smithyReforge', item: bench(0) })).toContain('done');
  });

  it('takes an item apart into its parts, for free', () => {
    const s = ok(smithy({ inventory: ['briar_bastion'] }), { type: 'smithySplit', item: bench(0) });
    expect([...s.inventory].sort()).toEqual(['heartstone', 'iron_plate', 'thorn_gauntlet']);
    expect(s.gold).toBe(60);
    expect(no(s, { type: 'smithySplit', item: bench(s.inventory.indexOf('heartstone')) })).toContain(
      'no parts',
    );
  });

  it('leaves relics alone', () => {
    const s = smithy({ inventory: ['cinder_standard'] });
    expect(no(s, { type: 'smithyReforge', item: bench(0) })).toContain('relic');
    expect(no(s, { type: 'smithySplit', item: bench(0) })).toContain('relic');
  });

  it('refuses its work anywhere else, and items that are not there', () => {
    const s = smithy({ inventory: ['giantslayer'] });
    expect(no(s, { type: 'smithyReforge', item: bench(9) })).not.toBe('');
    expect(no(s, { type: 'smithySplit', item: { kind: 'unit', uid: 99, index: 0 } })).not.toBe('');
    const map = ok(s, { type: 'leaveNode' });
    expect(no(map, { type: 'smithyReforge', item: bench(0) })).not.toBe('');
    expect(no(map, { type: 'smithySplit', item: bench(0) })).not.toBe('');
  });

  it('comes back the same from a save', () => {
    const s = ok(smithy({ inventory: ['giantslayer'] }), { type: 'smithyReforge', item: bench(0) });
    const back = loadSave(ctx, serializeSave(s, 1));
    expect(back.ok && back.run).toEqual(s);
  });
});

describe('elite spoils', () => {
  const items = ['whetstone', 'hawk_lens', 'ward_charm'];
  const at = (): RunState => ({
    ...newRun(ctx, 3),
    inventory: [],
    phase: { kind: 'spoils', node: newRun(ctx, 3).map.start[0]!, items },
  });
  it('gives the one picked and goes back to the map', () => {
    const s = ok(at(), { type: 'pickItem', index: 1 });
    expect(s.inventory).toEqual(['hawk_lens']);
    expect(s.phase.kind).toBe('map');
    expect(no(at(), { type: 'pickItem', index: 3 })).not.toBe('');
  });
  it('comes back the same from a save, and a broken one is refused', () => {
    const back = loadSave(ctx, serializeSave(at(), 1));
    expect(back.ok && back.run).toEqual(at());
    const bad = { ...at(), phase: { ...at().phase, items: ['no_such_item'] } } as RunState;
    expect(loadSave(ctx, serializeSave(bad, 1)).ok).toBe(false);
  });
});

describe('winning an elite, for real', () => {
  /** A won elite of floor 5, still on the battle screen. */
  const won = (over: Partial<RunState> | ((id: string) => Partial<RunState>) = {}): RunState => {
    const s0 = newRun(ctx, 11);
    const nodes = Object.values(s0.map.nodes);
    const target = nodes.find((n) => n.floor === 5 && nodes.some((p) => p.next.includes(n.id)))!;
    const { tolls: _t, ...parent } = nodes.find((p) => p.next.includes(target.id))!;
    const map = {
      ...s0.map,
      nodes: { ...s0.map.nodes, [target.id]: { ...target, type: 'elite' as const }, [parent.id]: parent },
    };
    const giant = (uid: number, x: number): OwnedUnit => ({
      ...unit(uid, 'squire', [], x),
      bonus: { flat: { maxHp: 90000, attackDamage: 5000 } },
    });
    let s = ok(
      {
        ...s0,
        map,
        path: [s0.map.start[0]!, parent.id],
        phase: { kind: 'map' },
        recruitRow: null,
        units: [giant(1, 2), giant(2, 4)],
        inventory: [],
        ...(typeof over === 'function' ? over(target.id) : over),
      },
      { type: 'chooseNode', node: target.id },
    );
    s = ok(s, { type: 'startBattle' });
    expect(phase(s, 'battle').won).toBe(true);
    return s;
  };

  it('leaves three different components, and one item is taken', () => {
    let s = ok(won(), { type: 'finishBattle' });
    const { items } = phase(s, 'spoils');
    expect(new Set(items).size).toBe(ctx.config.economy.eliteItemChoices);
    expect(items.every((i) => tier(i) === 1)).toBe(true);
    const had = s.inventory.length;
    s = ok(s, { type: 'pickItem', index: 2 });
    expect(s.inventory).toHaveLength(had + 1);
    expect(s.inventory.at(-1)).toBe(items[2]);
    expect(s.phase.kind).toBe('map');
  });

  it('pays a bounty and a promised item on the same elite, on top of the spoils', () => {
    const s = won((at) => ({
      bounty: { target: at },
      omens: [{ kind: 'harder', on: 'elite', budgetMult: 1, gold: 0, itemTier: 3, at }],
    }));
    const { reward } = phase(s, 'battle');
    expect(tier(reward.item!)).toBe(3);
    expect(reward.bounty?.item).toBeTruthy();
    const after = ok(s, { type: 'finishBattle' });
    expect(after.inventory).toEqual([reward.item, reward.bounty!.item]);
    expect(phase(after, 'spoils').items).toHaveLength(3);
  });

  it('refuses a save whose waiting spoils are no items', () => {
    const s = won();
    const back = loadSave(ctx, serializeSave(s, 1));
    expect(back.ok && back.run).toEqual(s);
    const ph = phase(s, 'battle');
    const bad = { ...s, phase: { ...ph, reward: { ...ph.reward, spoils: ['nothing'] } } };
    expect(loadSave(ctx, serializeSave(bad, 1)).ok).toBe(false);
  });
});

describe('the 3★ trophy', () => {
  /** Two 2★ squires owned, a third offered at the inn as the last of three 1★ ones. */
  const evolveOnce = (over: Partial<RunState> = {}): RunState => {
    const two = ctx.content.db.units.squire!.evolvesInto[0]!;
    const s = smithy();
    let st: RunState = {
      ...s,
      inventory: [],
      units: [unit(1, two), unit(2, two), unit(3, 'squire'), unit(4, 'squire')],
      nextUid: 9,
      ...over,
      phase: {
        kind: 'inn',
        node: 'x',
        offers: [{ kind: 'unit', id: 'squire', price: 1, sold: false }],
        slot: { price: 7, sold: true },
      } as unknown as Phase,
    };
    st = ok(st, { type: 'innBuy', index: 0 });
    while (st.evolution) st = ok(st, { type: 'chooseEvolution', index: 0 });
    return st;
  };
  it('is one tier 2 item, and no more than the act allows', () => {
    const s = evolveOnce();
    expect(s.trophies).toHaveLength(1);
    expect(tier(s.trophies![0]!)).toBe(ctx.config.economy.trophy.tier);
    expect(s.inventory).toEqual(s.trophies);
    const full = Array<string>(ctx.config.economy.trophy.perAct).fill('giantslayer');
    expect(evolveOnce({ trophies: full }).trophies).toEqual(full);
    expect(evolveOnce({ trophies: full }).inventory).toEqual([]);
  });
});
