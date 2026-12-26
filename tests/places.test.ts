import { describe, expect, it } from 'vitest';
import type { NodeType } from '../src/core/defs';
import { bribePrice, choiceBlocked, duelSide, eventChoices, pickable, winGold } from '../src/core/run/places';
import { applyAction, healthLoss, newRun } from '../src/core/run/run';
import { boardUnits, teamSize } from '../src/core/run/roster';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { OwnedUnit, PlaceRoll, PlayerAction, RunState } from '../src/core/run/types';
import { botStep, playRun } from '../src/tools/bot';
import { ctx } from './helpers';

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

const unit = (uid: number, def: string, slot: OwnedUnit['slot']): OwnedUnit => ({
  uid,
  def,
  items: [],
  bonus: {},
  slot,
});
const board = (uid: number, def: string, x: number): OwnedUnit => unit(uid, def, { kind: 'board', x, y: 6 });
const bench = (uid: number, def: string, index: number): OwnedUnit =>
  unit(uid, def, { kind: 'bench', index });

/**
 * Act 1 of seed 11, standing on the map just before a node of `floor` turned into `type`, with `units`.
 * Returns the state and that node's id.
 */
function before(floor: number, type: NodeType, units: OwnedUnit[], extra: Partial<RunState> = {}) {
  const s0 = newRun(ctx, 11);
  const nodes = Object.values(s0.map.nodes);
  const target = nodes.find((n) => n.floor === floor && nodes.some((p) => p.next.includes(n.id)))!;
  const parent = nodes.find((p) => p.next.includes(target.id))!;
  const s: RunState = {
    ...s0,
    map: { ...s0.map, nodes: { ...s0.map.nodes, [target.id]: { ...target, type } } },
    phase: { kind: 'map' },
    path: [s0.map.start[0]!, parent.id],
    units,
    nextUid: Math.max(0, ...units.map((u) => u.uid)) + 1,
    recruitRow: null,
    ...extra,
  };
  // Never a toll in the way of these tests.
  const p = s.map.nodes[parent.id]!;
  const { tolls: _t, ...free } = p;
  return { s: { ...s, map: { ...s.map, nodes: { ...s.map.nodes, [parent.id]: free } } }, node: target.id };
}

/** Swap what the place rolled (to test a given quest, prisoner or band). */
function withRoll(s: RunState, rolled: PlaceRoll): RunState {
  if (s.phase.kind !== 'event') throw new Error('not at a place');
  return { ...s, phase: { ...s.phase, rolled } };
}

const choiceIndex = (s: RunState, test: (label: string) => boolean): number => {
  if (s.phase.kind !== 'event') throw new Error('not at a place');
  const i = eventChoices(ctx, s, s.phase).findIndex((c) => test(c.label));
  if (i < 0) throw new Error('no such choice');
  return i;
};

describe('quests (AC-2.1)', () => {
  const team = (): OwnedUnit[] => [board(1, 'squire', 3), board(2, 'foot_archer', 4), bench(3, 'genin', 0)];

  it('offers 2 quests on arrival, and sends a unit away off the board and bench', () => {
    const { s: s0, node } = before(8, 'quest', team(), { gold: 30 });
    let s = ok(s0, { type: 'chooseNode', node });
    expect(s.phase.kind).toBe('event');
    if (s.phase.kind !== 'event' || s.phase.rolled?.kind !== 'quests') throw new Error('expected quests');
    expect(s.phase.rolled.quests).toHaveLength(2);
    expect(s.seenQuests).toEqual(expect.arrayContaining([...s.phase.rolled.quests]));
    s = withRoll(s, { kind: 'quests', quests: ['train_masters', 'carry_tribute'] });
    const train = choiceIndex(s, (l) => l.startsWith('Train'));
    expect(err(s, { type: 'eventChoose', index: train })).toBe('Pick a unit');
    s = ok(s, { type: 'eventChoose', index: train, uid: 3 });
    expect(s.gold).toBe(22);
    expect(s.units.map((u) => u.uid)).toEqual([1, 2]);
    expect(s.away?.unit.def).toBe('genin');
    expect(s.away?.quest).toBe('train_masters');
  });

  it('with a unit away, a second quest is refused, and quests scouted earlier are gone (review)', () => {
    const { s: s0, node } = before(8, 'quest', team(), { gold: 30 });
    let s = withRoll(ok(s0, { type: 'chooseNode', node }), {
      kind: 'quests',
      quests: ['train_masters', 'carry_tribute'],
    });
    const away = ok(s, { type: 'eventChoose', index: choiceIndex(s, (l) => l.startsWith('Train')), uid: 3 });
    // Forcing the offer back onto the same place: the second send is refused, the first unit kept.
    s = withRoll(away, { kind: 'quests', quests: ['train_masters', 'carry_tribute'] });
    if (s.phase.kind === 'event') s = { ...s, phase: { ...s.phase, chosen: null } };
    const i = choiceIndex(s, (l) => l.startsWith('Carry'));
    expect(err(s, { type: 'eventChoose', index: i, uid: 2 })).toBe('A unit is already away on a quest');
    // This place's quests were scouted before the unit left: arriving now offers none.
    const scouted: RunState = {
      ...away,
      // Its camp is far ahead, so it is still away when the place opens.
      away: {
        ...away.away!,
        due: null,
        camp: Object.values(away.map.nodes).find((n) => n.floor === 15)!.id,
      },
      phase: { kind: 'map' },
      path: s0.path,
      scouted: {
        [node]: { kind: 'offer', rolled: { kind: 'quests', quests: ['train_masters', 'carry_tribute'] } },
      },
    };
    const at = ok(scouted, { type: 'chooseNode', node });
    expect(at.phase.kind === 'event' && at.phase.rolled).toEqual({ kind: 'quests', quests: [] });
    expect(at.away?.unit.uid).toBe(3);
  });

  it('never sends your last board unit', () => {
    const { s: s0, node } = before(8, 'quest', [board(1, 'squire', 3)], { gold: 30 });
    let s = ok(s0, { type: 'chooseNode', node });
    s = withRoll(s, { kind: 'quests', quests: ['train_masters', 'carry_tribute'] });
    const i = choiceIndex(s, (l) => l.startsWith('Train'));
    expect(err(s, { type: 'eventChoose', index: i, uid: 1 })).toMatch(/^No unit/);
    const tribute = choiceIndex(s, (l) => l.startsWith('Carry'));
    expect(err(s, { type: 'eventChoose', index: tribute, uid: 1 })).toBe('No unit you can spare');
  });

  it('returns the unit at its camp with the reward: the evolution choice, nothing consumed', () => {
    const { s: s0, node } = before(8, 'quest', team(), { gold: 30 });
    let s = withRoll(ok(s0, { type: 'chooseNode', node }), {
      kind: 'quests',
      quests: ['train_masters', 'carry_tribute'],
    });
    s = ok(s, { type: 'eventChoose', index: 0, uid: 3 });
    s = ok(s, { type: 'leaveNode' });
    // The camp is two floors on: stand before it and march in.
    const camp = Object.values(s.map.nodes).find((n) => n.floor === 14)!;
    const parent = Object.values(s.map.nodes).find((p) => p.next.includes(camp.id))!;
    s = {
      ...s,
      away: { ...s.away!, camp: camp.id, due: null },
      path: [...s.path, parent.id],
      map: { ...s.map, nodes: { ...s.map.nodes, [parent.id]: { ...parent, tolls: {} } } },
    };
    s = ok(s, { type: 'chooseNode', node: camp.id });
    expect(s.away).toBeNull();
    expect(s.units.map((u) => u.uid)).toEqual([1, 2, 3]);
    expect(s.evolution).toEqual({ from: 'genin', uids: [3], options: ['chunin'] });
    s = ok(s, { type: 'chooseEvolution', index: 0 });
    expect(s.units.find((u) => u.uid === 3)?.def).toBe('chunin');
    expect(s.units).toHaveLength(3);
  });

  it('gives a quest’s stat reward for the next fights only, as the unit’s own blessing (spec 0108)', () => {
    const { s: s0, node } = before(8, 'quest', team(), { gold: 30 });
    let s = withRoll(ok(s0, { type: 'chooseNode', node }), {
      kind: 'quests',
      quests: ['train_masters', 'carry_tribute'],
    });
    s = ok(s, { type: 'eventChoose', index: 0, uid: 3 });
    s = ok(s, { type: 'leaveNode' });
    const camp = Object.values(s.map.nodes).find((n) => n.floor === 11)!;
    const parent = Object.values(s.map.nodes).find((p) => p.next.includes(camp.id))!;
    s = {
      ...s,
      away: { ...s.away!, quest: 'walk_barrows', camp: camp.id, due: null },
      path: [...s.path, parent.id],
      map: { ...s.map, nodes: { ...s.map.nodes, [parent.id]: { ...parent, tolls: {} } } },
    };
    s = ok(s, { type: 'chooseNode', node: camp.id });
    expect(s.units.find((u) => u.uid === 3)?.bonus).toEqual({});
    expect(s.blessings).toEqual([
      { stats: { pct: { attackDamage: 15 } }, fights: ctx.config.run.blessingFights, uid: 3 },
    ]);
  });

  it('returns it without reward at the rest floor when the camp was missed', () => {
    const { s: s0, node } = before(8, 'quest', team(), { gold: 30 });
    let s = withRoll(ok(s0, { type: 'chooseNode', node }), {
      kind: 'quests',
      quests: ['train_masters', 'carry_tribute'],
    });
    s = ok(s, { type: 'eventChoose', index: 0, uid: 3 });
    s = ok(s, { type: 'leaveNode' });
    const camp = Object.values(s.map.nodes).find((n) => n.floor === 11)!;
    s = { ...s, away: { ...s.away!, camp: camp.id, due: null } };
    // Somewhere on floor 13, not the camp: still away. Then the rest on floor 14: back, no reward.
    const f20 = Object.values(s.map.nodes).find((n) => n.floor === 13 && n.id !== s.away?.camp)!;
    const p20 = Object.values(s.map.nodes).find((p) => p.next.includes(f20.id))!;
    s = {
      ...s,
      path: [...s.path, p20.id],
      map: { ...s.map, nodes: { ...s.map.nodes, [p20.id]: { ...p20, tolls: {} } } },
    };
    s = ok(s, { type: 'chooseNode', node: f20.id });
    expect(s.away).not.toBeNull();
    s = { ...s, phase: { kind: 'map' } };
    const rest = s.map.nodes[f20.next[0]!]!;
    expect(rest.floor).toBe(14);
    s = ok(s, { type: 'chooseNode', node: rest.id });
    expect(s.away).toBeNull();
    expect(s.evolution).toBeNull();
    expect(s.units.find((u) => u.uid === 3)?.def).toBe('genin');
  });

  it('brings a unit back by the board size of the floor it stands on, not of the next one', () => {
    // Floor 6 fields 4 and floor 7 fields 5: a full board of 4 has no fifth place yet.
    const four = [0, 1, 2, 3].map((x) => board(x + 1, ['squire', 'foot_archer', 'genin', 'raider'][x]!, x));
    const { s: s0, node } = before(6, 'rest', four);
    // The whole march: one place a floor, so the map screen after it counts floor 7.
    const from = Object.values(s0.map.nodes);
    const path = [s0.path[1]!];
    while (path.length < 5) path.unshift(from.find((n) => n.next.includes(path[0]!))!.id);
    // The reward is a recruit: it must not take a fifth place either.
    const away = { unit: bench(9, 'berserker', 0), quest: 'carry_tribute', camp: node, from: 'x', due: null };
    const s = ok({ ...s0, path, away, nextUid: 10 }, { type: 'chooseNode', node });
    expect(s.away).toBeNull();
    expect(s.units.find((u) => u.uid === 9)?.slot.kind).toBe('bench');
    expect(boardUnits(s)).toHaveLength(4);
    expect(teamSize(ctx, s)).toBe(4);
  });

  it('offers only Leave while a unit is away (one quest at a time)', () => {
    const camp = Object.values(newRun(ctx, 11).map.nodes).find((n) => n.floor === 11)!.id;
    const away = { unit: bench(9, 'raider', 0), quest: 'raid_coast', camp, from: 'x', due: null };
    const { s: s0, node } = before(8, 'quest', team(), { away });
    const s = ok(s0, { type: 'chooseNode', node });
    if (s.phase.kind !== 'event') throw new Error('expected the quest place');
    expect(s.phase.rolled).toEqual({ kind: 'quests', quests: [] });
    expect(eventChoices(ctx, s, s.phase).map((c) => c.label)).toEqual(['Leave']);
  });

  it('keeps a unit away on a reload', () => {
    const { s: s0, node } = before(8, 'quest', team(), { gold: 30 });
    let s = withRoll(ok(s0, { type: 'chooseNode', node }), {
      kind: 'quests',
      quests: ['train_masters', 'carry_tribute'],
    });
    s = ok(s, { type: 'eventChoose', index: 0, uid: 3 });
    const back = loadSave(ctx, serializeSave(s, 1));
    expect(back.ok && back.run).toEqual(s);
  });
});

describe('quest realism (AC-2.2)', () => {
  it('asks act 1 for nothing a fresh warband cannot have', () => {
    for (const q of Object.values(ctx.content.db.quests)) {
      if (!q.acts.includes('act1')) continue;
      const n = q.needs ?? {};
      expect(n.starUnits?.stars ?? 0, q.id).toBeLessThan(3);
      expect(n.factionOnBoard?.count ?? 0, q.id).toBeLessThanOrEqual(3);
      expect(n.classOnBoard?.count ?? 0, q.id).toBeLessThanOrEqual(3);
      if (n.starUnits) {
        expect(n.starUnits.stars, q.id).toBeLessThanOrEqual(2);
        expect(n.starUnits.count, q.id).toBeLessThanOrEqual(1);
        expect(q.minFloor, q.id).toBeGreaterThanOrEqual(8);
      }
    }
  });
});

describe('prisoners (AC-2.3)', () => {
  it('rolls the prisoner by the floor rarity odds', () => {
    const { s, node } = before(5, 'prisoner', [board(1, 'squire', 3)]);
    const n = 300;
    const seen = [0, 0, 0, 0];
    for (let i = 0; i < n; i++) {
      // A late floor, where every rarity is open: it used to cage a Legendary every time.
      const at: RunState = {
        ...s,
        act: 1,
        rng: { ...s.rng, places: i * 7919 + 1 },
        map: { ...s.map, nodes: { ...s.map.nodes, [node]: { ...s.map.nodes[node]!, floor: 32 } } },
      };
      const p = ok(at, { type: 'chooseNode', node }).phase;
      if (p.kind !== 'event' || p.rolled?.kind !== 'prisoner') throw new Error('no prisoner');
      seen[ctx.content.db.units[p.rolled.unit]!.rarity - 1]!++;
    }
    const odds = ctx.config.economy.rarityOdds[31]!;
    const total = odds.reduce((a, b) => a + b, 0);
    odds.forEach((w, r) => expect(Math.abs(seen[r]! / n - w / total)).toBeLessThan(0.12));
  });

  const prisoner = (units: OwnedUnit[], extra: Partial<RunState> = {}) => {
    const { s, node } = before(5, 'prisoner', units, extra);
    return withRoll(ok(s, { type: 'chooseNode', node }), {
      kind: 'prisoner',
      unit: 'ofuda_scribe',
      guards: 'templars',
    });
  };

  it('frees the prisoner by a faction pass, free', () => {
    let s = prisoner([board(1, 'squire', 3), board(2, 'foot_archer', 4)], { gold: 0 });
    s = ok(s, { type: 'eventChoose', index: 0 });
    expect(s.units.some((u) => u.def === 'ofuda_scribe')).toBe(true);
  });

  it('frees the prisoner for its ransom by rarity', () => {
    let s = prisoner([board(1, 'genin', 3)], { gold: 20 });
    expect(err(s, { type: 'eventChoose', index: 0 })).toMatch(/Needs 2 Oathbound/);
    s = ok(s, { type: 'eventChoose', index: 1 });
    expect(s.gold).toBe(20 - ctx.config.places.prisoner.ransom[2]!);
    expect(s.units.some((u) => u.def === 'ofuda_scribe')).toBe(true);
  });

  it('frees the prisoner after a won fight, with no other reward', () => {
    let s = prisoner([board(1, 'ashen_marshal', 3)], { gold: 0 });
    s = ok(s, { type: 'eventChoose', index: 2 });
    if (s.phase.kind !== 'prepare') throw new Error('expected the prepare screen');
    expect(s.phase.context).toBe('prisoner');
    expect(s.phase.chosen).toBe(true);
    s = { ...s, phase: { ...s.phase, enemy: [{ def: 'squire', items: [], cell: { x: 3, y: 1 } }] } };
    s = ok(s, { type: 'startBattle' });
    if (s.phase.kind !== 'battle') throw new Error('expected a battle');
    expect(s.phase.won).toBe(true);
    expect(s.phase.reward).toEqual({ gold: 0, item: null });
    s = ok(s, { type: 'finishBattle' });
    expect(s.phase).toMatchObject({ kind: 'event', chosen: 2, fought: 'won' });
    expect(s.units.some((u) => u.def === 'ofuda_scribe')).toBe(true);
    expect(s.gold).toBe(0);
  });

  it('leaves at least 1 health and the prisoner caged after a lost fight', () => {
    let s = prisoner([board(1, 'squire', 3)], { gold: 0, health: 2 });
    s = ok(s, { type: 'eventChoose', index: 2 });
    if (s.phase.kind !== 'prepare') throw new Error('expected the prepare screen');
    s = { ...s, phase: { ...s.phase, enemy: [{ def: 'ashen_marshal', items: [], cell: { x: 3, y: 1 } }] } };
    s = ok(s, { type: 'startBattle' });
    s = ok(s, { type: 'finishBattle' });
    expect(s.health).toBe(1);
    expect(s.phase).toMatchObject({ kind: 'event', fought: 'lost' });
    expect(s.units.some((u) => u.def === 'ofuda_scribe')).toBe(false);
    s = ok(s, { type: 'leaveNode' });
    expect(s.phase.kind).toBe('map');
  });

  it('disables every freeing choice with no room in the warband', () => {
    const full = [
      ...[0, 1, 2, 3].map((x) => board(x + 1, 'squire', x + 1)),
      ...Array.from({ length: 8 }, (_, i) => bench(10 + i, i % 2 ? 'raider' : 'genin', i)),
    ];
    const s = prisoner(full, { gold: 30 });
    const tries = [0, 1, 2, 3].map((index) => applyAction(ctx, s, { type: 'eventChoose', index }));
    expect(tries.slice(0, 3).map((r) => (r.ok ? 'ok' : r.error))).toEqual([
      'No room in your warband',
      'No room in your warband',
      'No room in your warband',
    ]);
    expect(tries[3]?.ok).toBe(true);
  });
});

describe('encounters (AC-2.4)', () => {
  const meet = (band: string, units: OwnedUnit[], extra: Partial<RunState> = {}, champ = 'squire') => {
    const { s, node } = before(6, 'encounter', units, extra);
    return withRoll(ok(s, { type: 'chooseNode', node }), {
      kind: 'band',
      band,
      members: [
        { def: champ, items: ['whetstone'], cell: { x: 3, y: 2 } },
        { def: 'raider', items: [], cell: { x: 4, y: 2 } },
      ],
      champion: 0,
      offer: band === 'sellsword_company' ? 'harpooner' : 'raider',
    });
  };
  const labels = (s: RunState): string[] =>
    s.phase.kind === 'event' ? eventChoices(ctx, s, s.phase).map((c) => c.label) : [];

  it('each band choice names its reward: the champion’s item, the fight’s gold, the unit that joins', () => {
    const s = meet('northmen_raiders', [board(1, 'squire', 3)]);
    if (s.phase.kind !== 'event') throw new Error('expected the band');
    const [duel, bribe, fight, join] = eventChoices(ctx, s, s.phase);
    expect(duel?.reward).toEqual({ item: 'whetstone' });
    expect(bribe?.reward).toBeUndefined();
    const node = s.map.nodes[s.phase.node]!;
    expect(fight?.reward).toEqual({
      gold: Math.round(winGold(ctx, node) * ctx.config.places.encounter.fightMult),
    });
    expect(join?.reward).toEqual({ unit: 'raider' });
    expect(labels(meet('sellsword_company', [board(1, 'squire', 3)]))).toHaveLength(4);
  });

  it('the fight names what a loss costs: the health of a lost battle with the whole band standing', () => {
    const s = meet('northmen_raiders', [board(1, 'squire', 3)]);
    if (s.phase.kind !== 'event') throw new Error('expected the band');
    const fight = eventChoices(ctx, s, s.phase)[2];
    const worst = healthLoss(ctx, s, s.phase.node, {
      stats: [
        { team: 'enemy', survived: true, def: 'squire' },
        { team: 'enemy', survived: true, def: 'raider' },
      ],
    }).total;
    expect(worst).toBeGreaterThan(0);
    expect(fight?.risk).toBe(`If you lose: up to ${worst} health`);
  });

  it('always offers duel, bribe and fight; join only for join bands; trade only for trade bands', () => {
    const join = labels(meet('northmen_raiders', [board(1, 'squire', 3)]));
    expect(join).toHaveLength(4);
    expect(join[0]).toMatch(/^Duel/);
    expect(join[1]).toMatch(/^Pay them off/);
    expect(join[2]).toMatch(/^Fight the band/);
    expect(join[3]).toMatch(/^Ask one to join/);
    const trade = labels(meet('sellsword_company', [board(1, 'squire', 3)]));
    expect(trade[3]).toMatch(/^Trade/);
    expect(trade.some((l) => l.startsWith('Ask one'))).toBe(false);
    // No Leave: bribing is the way past.
    expect([...join, ...trade].includes('Leave')).toBe(false);
  });

  it('lets one join only with two of your board in its faction', () => {
    let s = meet('northmen_raiders', [board(1, 'squire', 3)]);
    expect(err(s, { type: 'eventChoose', index: 3 })).toMatch(/Needs 2 Frostborn/);
    s = meet('northmen_raiders', [board(1, 'raider', 3), board(2, 'bearsark', 4)]);
    s = ok(s, { type: 'eventChoose', index: 3 });
    expect(s.units.filter((u) => u.def === 'raider')).toHaveLength(2);
  });

  it('trades one of yours for their unit', () => {
    let s = meet('sellsword_company', [board(1, 'squire', 3), bench(2, 'genin', 0)]);
    expect(err(s, { type: 'eventChoose', index: 3, uid: 1 })).toBe('Not your last unit on the board');
    s = ok(s, { type: 'eventChoose', index: 3, uid: 2 });
    expect(s.units.map((u) => u.def)).toEqual(['squire', 'harpooner']);
    expect(s.units[1]?.slot).toEqual({ kind: 'bench', index: 0 });
  });

  it('a bribe costs a share (bribeMult) of the floor’s battle pay, less than a won fight pays', () => {
    let s = meet('templar_penitents', [board(1, 'squire', 3)], { gold: 10 });
    if (s.phase.kind !== 'event') throw new Error('expected the band');
    const node = s.map.nodes[s.phase.node]!;
    const pay = winGold(ctx, node);
    expect(bribePrice(ctx, node)).toBe(Math.round(pay * ctx.config.places.encounter.bribeMult));
    expect(bribePrice(ctx, node)).toBeLessThan(pay);
    s = ok(s, { type: 'eventChoose', index: 1 });
    expect(s.gold).toBe(10 - bribePrice(ctx, node));
  });

  it('a won duel takes the champion’s best item; a lost one wounds the unit, which heals after a battle', () => {
    // No size on the roll (an older save): 2 against 2, never one on one.
    let won = meet('northmen_raiders', [board(1, 'ashen_marshal', 3), board(2, 'ashen_marshal', 4)]);
    won = ok(won, { type: 'eventChoose', index: 0, uids: [1, 2] });
    if (won.phase.kind !== 'battle') throw new Error('expected the duel');
    expect(won.phase.input.player).toHaveLength(2);
    expect(won.phase.input.enemy).toHaveLength(2);
    expect(won.phase.won).toBe(true);
    expect(won.phase.reward).toEqual({ gold: 0, item: 'whetstone' });
    won = ok(won, { type: 'finishBattle' });
    expect(won.inventory).toEqual(['whetstone']);
    // The result shows what the fight paid (spec 0090).
    expect(won.phase).toMatchObject({
      kind: 'event',
      fought: 'won',
      spoils: { gold: 0, item: 'whetstone', health: 0 },
    });

    let s = meet(
      'northmen_raiders',
      [board(1, 'squire', 3), board(2, 'squire', 4)],
      { health: 50 },
      'ashen_marshal',
    );
    s = ok(s, { type: 'eventChoose', index: 0, uids: [1, 2] });
    if (s.phase.kind !== 'battle') throw new Error('expected the duel');
    expect(s.phase.won).toBe(false);
    expect(s.phase.loss).toBeNull();
    s = ok(s, { type: 'finishBattle' });
    expect(s.health).toBe(50);
    expect(s.units[0]?.wounded).toBe(6 + ctx.config.places.encounter.woundFloors);
    expect(s.phase).toMatchObject({ kind: 'event', fought: 'lost' });
    // The band fight: the wound shows in battle, and closes after it.
    s = { ...s, phase: { ...s.phase, chosen: null } as RunState['phase'] };
    s = ok(s, { type: 'eventChoose', index: 2 });
    s = ok(s, { type: 'startBattle' });
    if (s.phase.kind !== 'battle') throw new Error('expected the band fight');
    expect(s.phase.input.player[0]?.bonus?.pct?.maxHp).toBe(ctx.config.places.encounter.woundHpPct);
    s = ok(s, { type: 'finishBattle' });
    expect(s.units[0]?.wounded).toBeUndefined();
  });

  it('a wound closes after 3 floors without a battle', () => {
    const hurt: OwnedUnit = { ...board(1, 'squire', 3), wounded: 9 };
    const { s, node } = before(9, 'rest', [hurt]);
    expect(ok(s, { type: 'chooseNode', node }).units[0]?.wounded).toBeUndefined();
    const { s: s8, node: n8 } = before(8, 'rest', [hurt]);
    expect(ok(s8, { type: 'chooseNode', node: n8 }).units[0]?.wounded).toBe(9);
  });

  describe('team duels (spec 0087)', () => {
    const team = (duel: number, units: OwnedUnit[]): RunState => {
      const { s, node } = before(6, 'encounter', units);
      return withRoll(ok(s, { type: 'chooseNode', node }), {
        kind: 'band',
        band: 'northmen_raiders',
        members: [
          { def: 'squire', items: ['whetstone'], cell: { x: 3, y: 2 } },
          { def: 'raider', items: [], cell: { x: 4, y: 2 } },
          { def: 'ashen_marshal', items: [], cell: { x: 5, y: 2 } },
          { def: 'genin', items: [], cell: { x: 6, y: 2 } },
        ],
        champion: 0,
        offer: 'raider',
        duel,
      });
    };
    const three = [board(1, 'squire', 2), board(2, 'raider', 3), board(3, 'genin', 4)];
    const duelOf = (s: RunState) => {
      if (s.phase.kind !== 'event') throw new Error('expected the band');
      return eventChoices(ctx, s, s.phase)[0]!;
    };

    it('says what a lost duel costs, from the config', () => {
      const hp = -ctx.config.places.encounter.woundHpPct;
      expect(duelOf(team(2, three)).risk).toBe(
        `If you lose: your 2 are wounded, ${hp}% less health in their next battle`,
      );
      // A size of 1 (never rolled) still duels 2 against 2.
      expect(duelOf(team(1, three)).risk).toBe(
        `If you lose: your 2 are wounded, ${hp}% less health in their next battle`,
      );
    });

    it('every band rolls a duel size from the config', () => {
      const { s, node } = before(6, 'encounter', three);
      const met = ok(s, { type: 'chooseNode', node });
      if (met.phase.kind !== 'event' || met.phase.rolled?.kind !== 'band') throw new Error('expected a band');
      expect(ctx.config.places.encounter.duelSizes).toContain(met.phase.rolled.duel);
    });

    it('sends the champion and the band’s strongest other members', () => {
      const s = team(2, three);
      if (s.phase.kind !== 'event' || s.phase.rolled?.kind !== 'band') throw new Error('expected a band');
      expect(duelSide(ctx, s.phase.rolled)).toEqual([0, 2]);
      const c = duelOf(s);
      expect(c.count).toBe(2);
      expect(c.label).toBe('Duel their champion, the Squire, with the Ashen Marshal: 2 of yours against 2');
      // Older saves without a size duel 2 against 2: never one on one.
      const { duel: _d, ...old } = s.phase.rolled;
      expect(duelSide(ctx, old)).toEqual([0, 2]);
    });

    it('needs as many of your units as the duel’s size, all different', () => {
      expect(choiceBlocked(ctx, team(3, three.slice(0, 2)), duelOf(team(3, three.slice(0, 2))))).toBe(
        'Needs 3 units',
      );
      const s = team(3, three);
      expect(err(s, { type: 'eventChoose', index: 0, uid: 1 })).toBe('Pick 3 different units');
      expect(err(s, { type: 'eventChoose', index: 0, uids: [1, 1, 2] })).toBe('Pick 3 different units');
      const fought = ok(s, { type: 'eventChoose', index: 0, uids: [1, 2, 3] });
      if (fought.phase.kind !== 'battle') throw new Error('expected the duel');
      expect(fought.phase.input.player.map((u) => u.def)).toEqual(['squire', 'raider', 'genin']);
      expect(fought.phase.input.enemy.map((u) => u.def)).toEqual(['squire', 'ashen_marshal', 'raider']);
    });

    it('a lost team duel wounds every unit that fought it, and costs no health', () => {
      let s = ok(team(2, three), { type: 'eventChoose', index: 0, uids: [1, 3] });
      if (s.phase.kind !== 'battle') throw new Error('expected the duel');
      s = { ...s, health: 50, phase: { ...s.phase, won: false, loss: null } };
      s = ok(s, { type: 'finishBattle' });
      expect(s.health).toBe(50);
      const w = 6 + ctx.config.places.encounter.woundFloors;
      expect(s.units.map((u) => u.wounded)).toEqual([w, undefined, w]);
    });
  });

  it('a duel can be fought by any unit, even the last', () => {
    const s = meet('northmen_raiders', [board(1, 'squire', 3)]);
    if (s.phase.kind !== 'event') throw new Error('expected the band');
    const duel = eventChoices(ctx, s, s.phase)[0]!;
    expect(pickable(ctx, s, duel).map((u) => u.uid)).toEqual([1]);
  });
});

describe('the bot plays every place (AC-2.5)', () => {
  it('settles a quest, a prisoner and an encounter and marches on', () => {
    for (const type of ['quest', 'prisoner', 'encounter'] as const) {
      const team = [board(1, 'squire', 3), board(2, 'foot_archer', 4), bench(3, 'genin', 0)];
      const { s: s0, node } = before(8, type, team, { gold: 12 });
      let s = ok(s0, { type: 'chooseNode', node });
      const log = { picks: [] };
      for (let i = 0; i < 40 && s.phase.kind !== 'map'; i++) s = botStep(ctx, s, log);
      expect(s.phase.kind, type).toBe('map');
    }
  });

  // Four whole bot runs: about 1.3 s alone, past the 5 s default when the full suite runs in parallel.
  it('finishes whole runs', { timeout: 30_000 }, () => {
    for (let seed = 1; seed <= 4; seed++)
      expect(playRun(ctx, newRun(ctx, seed)).final.phase.kind).toBe('ended');
  });
});

describe('a won prisoner fight with the warband filled meanwhile', () => {
  it('pays the prisoner out in gold instead', () => {
    const { s: s0, node } = before(5, 'prisoner', [board(1, 'ashen_marshal', 3)], { gold: 0 });
    let s = withRoll(ok(s0, { type: 'chooseNode', node }), {
      kind: 'prisoner',
      unit: 'ofuda_scribe',
      guards: 'templars',
    });
    s = ok(s, { type: 'eventChoose', index: 2 });
    if (s.phase.kind !== 'prepare') throw new Error('expected the prepare screen');
    const filler = [
      ...[0, 1, 2].map((x) => board(10 + x, 'squire', x)),
      ...Array.from({ length: 8 }, (_, i) => bench(20 + i, i % 2 ? 'raider' : 'genin', i)),
    ];
    s = {
      ...s,
      units: [...s.units, ...filler],
      phase: { ...s.phase, enemy: [{ def: 'squire', items: [], cell: { x: 3, y: 1 } }] },
    };
    s = ok(ok(s, { type: 'startBattle' }), { type: 'finishBattle' });
    expect(s.units.some((u) => u.def === 'ofuda_scribe')).toBe(false);
    expect(s.gold).toBe(ctx.content.db.units.ofuda_scribe!.cost);
  });
});
