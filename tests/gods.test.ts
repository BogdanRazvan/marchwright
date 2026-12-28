import { describe, expect, it } from 'vitest';
import type { BattleUnitSetup } from '../src/core/battle/types';
import { simulate } from '../src/core/battle/simulate';
import type { AbilityDef, ContentDb, GodRule, UnitDef } from '../src/core/defs';
import { drawGods, godIds, godRule, withGods } from '../src/core/gods';
import { diceAt, godPrice, godsFee, godsWatch } from '../src/core/run/gods';
import { eventChoices, pickBlocked } from '../src/core/run/places';
import { boardTraits, reachableTraits } from '../src/core/run/roster';
import { applyAction, newRun } from '../src/core/run/run';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { OwnedUnit, PlayerAction, RunState } from '../src/core/run/types';
import { plainSkill } from '../src/core/text';
import { config } from '../src/content/config';
import { battle, eventsOf, exactCtx, setup, testDb, testUnits, uidOf } from './helpers';

/** Spec 0173: the twelve god factions. */

const skill = (id: string, steps: AbilityDef['steps']): AbilityDef => ({
  id,
  name: id,
  description: 'Test.',
  steps,
});
const like = (id: string, from: string, stats: Partial<UnitDef['stats']>, ability?: string): UnitDef => {
  const base = testUnits[from]!;
  return { ...base, id, stats: { ...base.stats, ...stats }, ...(ability ? { ability } : {}) };
};
const foe = { kind: 'currentTarget' as const };
const mana = { maxMana: 30, startingMana: 30, attackDamage: 1, maxHp: 50000, range: 9 };
const db: ContentDb = {
  ...testDb,
  units: {
    ...testDb.units,
    g_stunner: like('g_stunner', 't_striker', mana, 'g_stun'),
    g_sleeper: like('g_sleeper', 't_striker', mana, 'g_sleep'),
    g_pusher: like('g_pusher', 't_striker', mana, 'g_push'),
    g_zapper: like('g_zapper', 't_striker', mana, 't_zap'),
    g_killer: like('g_killer', 't_striker', { attackDamage: 3000, maxHp: 50000 }),
    g_soft: like('g_soft', 't_striker', { attackDamage: 0, maxHp: 1000 }),
    g_wall: like('g_wall', 't_dummy', { maxHp: 1_000_000, attackDamage: 0 }),
  },
  abilities: {
    ...testDb.abilities,
    g_stun: skill('g_stun', [{ target: foe, effects: [{ type: 'stun', durationSec: 1 }] }]),
    g_sleep: skill('g_sleep', [{ target: foe, effects: [{ type: 'sleep', durationSec: 1 }] }]),
    g_push: skill('g_push', [{ target: foe, effects: [{ type: 'knockback', cells: 1 }] }]),
  },
};
const ctx = exactCtx(db);
const tps = ctx.config.battle.ticksPerSecond;
const fight = (player: BattleUnitSetup[], enemy: BattleUnitSetup[], dice?: number[]) =>
  dice ? simulate({ seed: 1, player, enemy, dice }, ctx) : battle(player, enemy, 1, ctx);
/** A god's rule with `n` chosen, to read its numbers from. */
const rule = <K extends GodRule['kind']>(id: string, kind: K, n = 1): Extract<GodRule, { kind: K }> => {
  const r = godRule(ctx.content, id, n);
  if (r?.kind !== kind) throw new Error(`${id} is not ${kind}`);
  return r as Extract<GodRule, { kind: K }>;
};
const statuses = (r: ReturnType<typeof fight>, uid: number, status: string) =>
  eventsOf(r, 'statusApplied').filter((e) => e.uid === uid && e.status === status);

describe('god factions as content', () => {
  it('has twelve, none with a line, each with tiers at 1, 2 and 3 chosen', () => {
    expect(godIds(ctx.content)).toHaveLength(12);
    for (const id of godIds(ctx.content)) {
      expect(ctx.content.db.traits[id]!.thresholds.map((t) => t.count)).toEqual([1, 2, 3]);
      expect(ctx.content.db.traits[id]!.thresholds.every((t) => t.god)).toBe(true);
      expect(Object.values(db.units).some((u) => u.faction === id || u.class === id)).toBe(false);
    }
  });

  it('draws two different gods from the seed, and every god turns up', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const two = drawGods(ctx, seed);
      expect(new Set(two).size).toBe(2);
      for (const g of two) seen.add(g);
    }
    expect(newRun(ctx, 5).gods).toEqual(drawGods(ctx, 5));
    expect(seen.size).toBe(12);
  });

  it('counts chosen units, two of one line included', () => {
    expect(withGods(ctx.content, [], ['maro', undefined, 'maro'])).toEqual([
      { trait: 'maro', count: 2, level: 1 },
    ]);
  });

  it('changes nothing in a fight without a chosen unit', () => {
    const team = [setup('g_zapper', 3, 5), setup('t_striker', 4, 5)];
    const r = fight(team, [setup('g_stunner', 3, 1), setup('t_striker', 4, 1)]);
    expect(eventsOf(r, 'god')).toEqual([]);
  });
});

describe('each god in a fight', () => {
  const item = Object.values(db.items).find((i) => i.tier === 1 && i.stats.flat?.maxHp)!;

  it('Aurex: the best items count twice, as many as his tier says', () => {
    const hp = (god: boolean, others: number) => {
      const mine = [
        setup('t_dummy', 0, 5, { items: [item.id, item.id], ...(god ? { god: 'aurex' } : {}) }),
        ...Array.from({ length: others }, (_, i) => setup('t_dummy', i + 1, 5, { god: 'aurex' })),
      ];
      return eventsOf(fight(mine, [setup('t_frail', 0, 4)]), 'unitSpawned').find((e) => e.team === 'player')!
        .maxHp;
    };
    const plain = hp(false, 0);
    const each = item.stats.flat!.maxHp!;
    expect(hp(true, 0)).toBe(plain + each);
    expect(hp(true, 1)).toBe(plain + 2 * each);
  });

  it('Caelis: the nearest ally answers a cast with its own skill, weaker, and never starts a chain', () => {
    const r = fight(
      [setup('g_zapper', 3, 4, { god: 'caelis' }), setup('g_zapper', 4, 4, { god: 'caelis' })],
      [setup('g_wall', 3, 3)],
    );
    const casts = eventsOf(r, 'abilityCast');
    const own = casts.filter((c) => !c.echo).length;
    expect(own).toBeGreaterThan(0);
    expect(casts.filter((c) => c.echo)).toHaveLength(own);
    const hits = eventsOf(r, 'damage')
      .filter((d) => d.cause === 'ability')
      .map((d) => d.amount);
    expect(new Set(hits)).toEqual(new Set([220, (220 * rule('caelis', 'choir', 2).powerPct) / 100]));
  });

  it.each([
    ['g_stunner', 'stun'],
    ['g_sleeper', 'asleep'],
  ])('Dorrun: the first two from %s land on the sender', (who, status) => {
    const r = fight([setup('g_wall', 3, 4, { god: 'dorrun' })], [setup(who, 3, 3)]);
    const mine = statuses(r, uidOf(r, 'g_wall'), status);
    const theirs = statuses(r, uidOf(r, who, 'enemy'), status);
    expect(theirs).toHaveLength(2);
    expect(mine[0]!.tick).toBeGreaterThan(theirs[1]!.tick);
  });

  it('Dorrun: a push moves the pusher', () => {
    const r = fight([setup('g_wall', 3, 4, { god: 'dorrun' })], [setup('g_pusher', 3, 3)]);
    const forced = eventsOf(r, 'unitMoved').filter((m) => m.forced);
    expect(forced[0]!.uid).toBe(uidOf(r, 'g_pusher', 'enemy'));
  });

  it('Dorrun: what he sends back lasts longer', () => {
    const r = fight([setup('g_wall', 3, 4, { god: 'dorrun' })], [setup('g_stunner', 3, 3)]);
    const back = statuses(r, uidOf(r, 'g_stunner', 'enemy'), 'stun')[0]!;
    expect(back.untilTick! - back.tick).toBe(rule('dorrun', 'mountain').longer * tps);
  });

  it('Vessa: the nearest chosen picks up a fallen ally’s item', () => {
    const r = fight(
      [
        setup('t_frail', 3, 4, { items: [item.id] }),
        setup('t_striker', 3, 5, { god: 'vessa' }),
        setup('t_striker', 6, 7),
      ],
      [setup('g_wall', 6, 3), setup('g_killer', 3, 3)],
    );
    const heir = eventsOf(r, 'unitSpawned').find((e) => e.def === 't_striker')!;
    const at = eventsOf(r, 'god').find((e) => e.god === 'vessa')!;
    expect(at.uid).toBe(heir.uid);
    const after = r.statLog.filter((s) => s.uid === heir.uid && s.tick === at.tick).at(-1)!;
    expect(Math.round(after.stats.maxHp)).toBe(heir.maxHp + item.stats.flat!.maxHp!);
  });

  it('Ulmar: a caster loses a share of its health with each cast', () => {
    const r = fight([setup('g_wall', 3, 4, { god: 'ulmar' })], [setup('g_zapper', 3, 3)]);
    const bolts = eventsOf(r, 'damage').filter((d) => d.cause === 'trait');
    const casts = eventsOf(r, 'abilityCast').filter((c) => c.uid === uidOf(r, 'g_zapper', 'enemy'));
    expect(bolts[0]!.amount).toBe((50000 * rule('ulmar', 'judge').hpPct) / 100);
    expect(bolts).toHaveLength(casts.length);
  });

  it('Hesh: neighbours gain less mana, none with three chosen, and carry a mark', () => {
    const casts = (n: number) => {
      const mine = [3, 2, 4].slice(0, n).map((x) => setup('g_wall', x, 4, { god: 'hesh' }));
      const r = fight([...mine, ...(n ? [] : [setup('g_wall', 3, 4)])], [setup('g_zapper', 3, 3)]);
      if (n) expect(statuses(r, uidOf(r, 'g_zapper', 'enemy'), 'hushed').length).toBeGreaterThan(0);
      return eventsOf(r, 'abilityCast').length;
    };
    expect(casts(1)).toBeLessThan(casts(0));
    // Only the cast it started the fight with the mana for.
    expect(casts(3)).toBe(1);
  });

  it('Sable: early damage is owed, then comes due in full', () => {
    const r = fight([setup('g_wall', 3, 4, { god: 'sable' })], [setup('g_killer', 3, 3)]);
    const mine = eventsOf(r, 'damage').filter((d) => d.target === uidOf(r, 'g_wall'));
    const shut = rule('sable', 'debt').windowSec * tps;
    const kept = mine.filter((d) => d.held === 'kept');
    const landed = mine.filter((d) => d.held === 'landed');
    expect(kept.every((d) => d.tick < shut && d.amount === 0)).toBe(true);
    expect(mine.filter((d) => d.tick < shut).every((d) => d.held === 'kept')).toBe(true);
    expect(landed).toHaveLength(rule('sable', 'debt').overSec);
    const sum = (xs: typeof mine, k: 'amount' | 'absorbed') => xs.reduce((n, d) => n + d[k], 0);
    expect(Math.abs(sum(landed, 'amount') - sum(kept, 'absorbed'))).toBeLessThanOrEqual(8);
  });

  it('Ilven: only the chosen acts at first', () => {
    const r = fight(
      [setup('t_mover', 0, 7, { god: 'ilven' }), setup('t_mover', 6, 7)],
      [setup('t_mover', 3, 0)],
    );
    const moves = eventsOf(r, 'unitMoved');
    const mine = uidOf(r, 't_mover');
    expect(moves.find((m) => m.uid === mine)!.tick).toBeLessThan(0.5 * tps);
    expect(moves.find((m) => m.uid !== mine)!.tick).toBeGreaterThanOrEqual(rule('ilven', 'dawn').sec * tps);
  });

  it('Tamsin: the killing blow hits its dealer, once', () => {
    const r = fight([setup('g_soft', 3, 4, { god: 'tamsin' })], [setup('g_killer', 3, 3)]);
    const back = eventsOf(r, 'damage').filter((d) => d.cause === 'reflect');
    const last = eventsOf(r, 'damage').at(-1)!;
    expect(back.map((d) => [d.target, d.amount])).toEqual([[uidOf(r, 'g_killer', 'enemy'), last.amount]]);
    expect(eventsOf(r, 'unitDied').map((d) => d.uid)).toEqual([uidOf(r, 'g_soft')]);
  });

  it('Pip: the faces given are the ones that count', () => {
    const face = (id: string) => ctx.config.gods.dice.findIndex((d) => d.id === id);
    const run = (id: string) =>
      fight([setup('g_soft', 3, 4, { god: 'pip' })], [setup('g_killer', 3, 3)], [face(id)]);
    const hide = run('thick_hide');
    expect(eventsOf(hide, 'shield')[0]!.amount).toBe(350);
    const news = run('bad_news');
    expect(statuses(news, uidOf(news, 'g_killer', 'enemy'), 'stun')[0]!.tick).toBe(0);
    const cup = fight([setup('t_caster', 3, 4, { god: 'pip' })], [setup('g_wall', 3, 3)], [face('full_cup')]);
    expect(eventsOf(cup, 'abilityCast')[0]!.tick).toBeLessThan(tps);
  });

  it('Pip: Thirteen finishes an enemy left under its mark', () => {
    const i = ctx.config.gods.dice.findIndex((d) => d.executePct);
    const r = fight([setup('t_striker', 3, 4, { god: 'pip' })], [setup('g_soft', 3, 3)], [i]);
    const left = eventsOf(r, 'damage').filter((d) => d.target === uidOf(r, 'g_soft', 'enemy'));
    expect(left.at(-1)!.hp).toBeGreaterThan(0);
    expect(left.at(-1)!.hp).toBeLessThan(130);
    expect(r.winner).toBe('player');
  });

  it('Maro: the back row is dragged toward the chosen on his clock', () => {
    const r = fight(
      [setup('g_wall', 3, 4, { god: 'maro' })],
      [setup('g_wall', 3, 3), setup('t_archer', 3, 0, { items: [] })],
    );
    const pulls = eventsOf(r, 'unitMoved').filter((m) => m.forced);
    expect(pulls[0]!.uid).toBe(uidOf(r, 't_archer', 'enemy'));
    expect(pulls[0]!.tick).toBe(rule('maro', 'tide').everySec * tps);
  });

  it('Umbriel: a weaker shade stands behind the enemy line and never keeps the fight going', () => {
    const r = fight([setup('g_soft', 3, 5, { god: 'umbriel' })], [setup('g_killer', 3, 3)]);
    const shade = eventsOf(r, 'unitSpawned').find((e) => e.shade)!;
    expect(shade.team).toBe('player');
    expect(shade.cell.y).toBe(0);
    expect(shade.maxHp).toBe(10 * rule('umbriel', 'shade').sharePct);
    expect(r.winner).toBe('enemy');
  });

  it('the text of every tier says its numbers', () => {
    for (const id of godIds(ctx.content))
      for (const th of ctx.content.db.traits[id]!.thresholds)
        expect(plainSkill(th.description), id).not.toMatch(/\d(?!\w*[.}])/);
  });
});

// ------------------------------------------------------------------ the run

const three = Object.values(db.units).filter((u) => u.pool === 'player' && u.stars === 3);
const own = (uid: number, def: string, x: number, god?: string): OwnedUnit => ({
  uid,
  def,
  items: [],
  bonus: {},
  slot: { kind: 'board', x, y: 6 },
  ...(god ? { god } : {}),
});
const squad = (...gods: (string | undefined)[]): OwnedUnit[] =>
  gods.map((g, i) => own(i + 1, three[i]!.id, i, g));
const ok = (s: RunState, a: PlayerAction): RunState => {
  const r = applyAction(ctx, s, a);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};
/** On an act's map, one step before an event. */
function beforeEvent(act: number, over: Partial<RunState>): { s: RunState; node: string } {
  const s = { ...newRun(ctx, 7, act), gold: 100, ...over };
  const node = Object.values(s.map.nodes).find((n) => n.type === 'event')!.id;
  return { s: { ...s, phase: { kind: 'map' }, path: [], map: { ...s.map, start: [node] } }, node };
}
/** Stood before a fight, with these units. */
function prepare(over: Partial<RunState>): RunState {
  const s = newRun(ctx, 7, 1);
  const node = Object.values(s.map.nodes).find((n) => n.type === 'battle')!.id;
  const enemy = [{ def: 't_frail', items: [], cell: { x: 0, y: 0 } }];
  return { ...s, gold: 100, ...over, phase: { kind: 'prepare', node, enemy, attempt: 0 } };
}

describe('the gods in a run', () => {
  it('their event comes at the first event of act 2 with a 3★ unit, never in act 1 or without one', () => {
    const go = (act: number, units: OwnedUnit[]) => {
      const { s, node } = beforeEvent(act, { units });
      const ph = ok(s, { type: 'chooseNode', node }).phase;
      return ph.kind === 'event' ? ph.event : ph.kind;
    };
    expect(go(1, squad(undefined))).toBe('gods_watching');
    expect(go(0, squad(undefined))).not.toBe('gods_watching');
    expect(go(1, squad('maro'))).not.toBe('gods_watching');
    expect(go(1, [own(1, 'squire', 0)])).not.toBe('gods_watching');
  });

  it('waits until you have the gold for it', () => {
    const { s } = beforeEvent(1, { units: squad(undefined) });
    const price = godPrice(ctx, s);
    expect(godsWatch(ctx, { ...s, gold: price }, 'n1')).toBe(true);
    expect(godsWatch(ctx, { ...s, gold: price - 1 }, 'n1')).toBe(false);
  });

  it('comes back only sometimes in the same act', () => {
    const { s } = beforeEvent(1, { units: squad(undefined), godsMet: 1 });
    const back = Array.from({ length: 400 }, (_, i) => godsWatch(ctx, s, `n${i}`)).filter(Boolean).length;
    expect(back / 400).toBeGreaterThan(config.gods.returnChance - 0.08);
    expect(back / 400).toBeLessThan(config.gods.returnChance + 0.08);
  });

  it('marks the picked unit for gold, and the next one costs more', () => {
    const { s, node } = beforeEvent(1, { units: [...squad(undefined, undefined), own(9, 'squire', 5)] });
    const at = ok(s, { type: 'chooseNode', node });
    if (at.phase.kind !== 'event') throw new Error('no event');
    const cards = eventChoices(ctx, at, at.phase);
    expect(cards.map((c) => c.pay)).toEqual([15, 15]);
    expect(pickBlocked(ctx, at, cards[0]!, 9)).toBe('Only a 3★ unit');
    const done = ok(at, { type: 'eventChoose', index: 1, uid: 2 });
    expect(done.units.find((u) => u.uid === 2)!.god).toBe(s.gods![1]);
    expect(done.gold).toBe(85);
    expect(godPrice(ctx, done)).toBe(25);
    expect(pickBlocked(ctx, done, cards[0]!, 2)).toMatch(/^Already chosen/);
    // Walking away is always open.
    expect(applyAction(ctx, at, { type: 'leaveNode' }).ok).toBe(true);
  });

  it('counts on the board, and can reach its top tier', () => {
    const s = { ...newRun(ctx, 7), gods: ['maro', 'pip'], units: squad('maro', 'maro') };
    expect(boardTraits(ctx, s).find((t) => t.trait === 'maro')).toEqual({
      trait: 'maro',
      count: 2,
      level: 1,
    });
    expect(reachableTraits(ctx, s).get('pip')).toBe(3);
  });

  it('Aurex takes his gold when the fight starts; without it he sits it out', () => {
    const s = prepare({ units: squad('aurex', 'aurex') });
    expect(godsFee(ctx, s.units)).toBe(6);
    const rich = ok(s, { type: 'startBattle' });
    expect(rich.gold).toBe(94);
    const poor = ok({ ...s, gold: 4 }, { type: 'startBattle' });
    expect(poor.gold).toBe(1);
    if (poor.phase.kind !== 'battle') throw new Error('no battle');
    expect(poor.phase.input.player.map((u) => u.god)).toEqual(['aurex', undefined]);
  });

  it('Pip’s dice are the ones shown, and yours to pick with three chosen', () => {
    const one = prepare({ units: squad('pip') });
    const node = one.phase.kind === 'prepare' ? one.phase.node : '';
    const shown = diceAt(ctx, one, node)!;
    expect(shown.faces).toHaveLength(1);
    const f = ok(one, { type: 'startBattle' }).phase;
    expect(f.kind === 'battle' && f.input.dice).toEqual(shown.faces);
    expect(applyAction(ctx, one, { type: 'pickDice', faces: [2] }).ok).toBe(false);
    const all = prepare({ units: squad('pip', 'pip', 'pip') });
    expect(applyAction(ctx, all, { type: 'pickDice', faces: [2, 2] }).ok).toBe(false);
    const picked = ok(ok(all, { type: 'pickDice', faces: [4, 1] }), { type: 'startBattle' }).phase;
    expect(picked.kind === 'battle' && picked.input.dice).toEqual([4, 1]);
  });

  it('a save keeps the marks; one from before the gods draws its two', () => {
    const s = { ...newRun(ctx, 11), units: squad('maro') };
    const back = loadSave(ctx, serializeSave(s, 1));
    expect(back.ok && back.run).toEqual(JSON.parse(JSON.stringify(s)));
    const { gods: _g, ...old } = s;
    const up = loadSave(ctx, serializeSave(old, 1));
    expect(up.ok && up.run.gods).toEqual(drawGods(ctx, 11));
    const bad = loadSave(ctx, serializeSave({ ...s, units: squad('templars') }, 1));
    expect(bad.ok).toBe(false);
  });
});
