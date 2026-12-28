import { describe, expect, it } from 'vitest';
import { applyAction, loadSave, newRun, serializeSave } from '../src/core';
import type { OwnedUnit, Phase, PlayerAction, RunState } from '../src/core';
import { ctx } from './helpers';

/** Specs 0161, 0172: the smithy, an elite's spoils and the 3★ trophy. */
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
const tier = (id: string) => ctx.content.db.items[id]!.tier;

describe('the smithy (spec 0172)', () => {
  it('asks for one of your items and shows three different ones a tier higher', () => {
    const s = smithy({ units: [unit(1, 'squire', ['giantslayer'])] });
    const { ask, offers } = phase(s, 'smithy');
    expect(ask).toEqual({ id: 'giantslayer', at: { kind: 'unit', uid: 1, index: 0 } });
    expect(new Set(offers).size).toBe(ctx.config.places.smithy.choices);
    expect(offers.map(tier)).toEqual([3, 3, 3]);
  });

  it('swaps it in place for the one picked, for no gold, and is done', () => {
    const at = smithy({ units: [unit(1, 'squire', ['giantslayer'])] });
    const s = ok(at, { type: 'smithyTrade', index: 1 });
    expect(s.units[0]!.items).toEqual([phase(at, 'smithy').offers[1]]);
    expect(s.inventory).toEqual([]);
    expect(s.gold).toBe(at.gold);
    expect(s.phase.kind).toBe('map');
    expect(no(s, { type: 'smithyTrade', index: 0 })).not.toBe('');
    const loose = smithy({ inventory: ['whetstone'] });
    expect(ok(loose, { type: 'smithyTrade', index: 0 }).inventory).toEqual([
      phase(loose, 'smithy').offers[0],
    ]);
  });

  it('asks at random, over loose and carried items', () => {
    const asked = new Set<string>();
    for (let k = 1; k <= 40; k++) {
      const { rng } = newRun(ctx, k);
      const s = smithy({
        rng,
        inventory: ['whetstone', 'cinder_standard'],
        units: [unit(1, 'squire', ['giantslayer', 'kingsfall'])],
      });
      asked.add(phase(s, 'smithy').ask!.id);
    }
    // Never the relic, nor the Legendary: nothing is better.
    expect([...asked].sort()).toEqual(['giantslayer', 'whetstone']);
  });

  it('asks for nothing when no item can be bettered, and lets you go', () => {
    const s = smithy({ inventory: ['cinder_standard', 'kingsfall'] });
    expect(phase(s, 'smithy')).toMatchObject({ ask: null, offers: [] });
    expect(no(s, { type: 'smithyTrade', index: 0 })).not.toBe('');
    expect(ok(s, { type: 'leaveNode' }).phase.kind).toBe('map');
  });

  it('can be refused: nothing is lost', () => {
    const s = smithy({ inventory: ['whetstone'] });
    expect(no(s, { type: 'smithyTrade', index: 3 })).not.toBe('');
    expect(ok(s, { type: 'leaveNode' }).inventory).toEqual(['whetstone']);
  });

  it('finds the item when it changed hands, and has no trade once it is gone', () => {
    const s = smithy({ units: [unit(1, 'squire', ['giantslayer'])] });
    const moved = ok(s, { type: 'unequipItem', uid: 1, itemIndex: 0 });
    expect(tier(ok(moved, { type: 'smithyTrade', index: 0 }).inventory[0]!)).toBe(3);
    expect(no({ ...moved, inventory: [] }, { type: 'smithyTrade', index: 0 })).toContain('no longer');
  });

  it('comes back the same from a save; a save from the old smithy goes on from the map', () => {
    const s = smithy({ inventory: ['giantslayer'] });
    const back = loadSave(ctx, serializeSave(s, 1));
    expect(back.ok && back.run).toEqual(s);
    const old = {
      ...s,
      phase: { kind: 'smithy', node: 'x', offers: [], reforges: 2 },
    } as unknown as RunState;
    const opened = loadSave(ctx, serializeSave(old, 1));
    expect(opened.ok && opened.run.phase).toEqual({ kind: 'map' });
    const bad = { ...s, phase: { ...s.phase, offers: ['nothing'] } } as RunState;
    expect(loadSave(ctx, serializeSave(bad, 1)).ok).toBe(false);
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
