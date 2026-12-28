import { describe, expect, it } from 'vitest';
import { simulate } from '../src/core/battle/simulate';
import type { BattleInput } from '../src/core/battle/types';
import {
  rollFightEvent,
  travelerEvent,
  travelerPool,
  FIGHT_EVENT_KINDS,
  type FightEvent,
} from '../src/core/run/fightEvents';
import { applyAction, newRun } from '../src/core/run/run';
import type { RunState } from '../src/core/run/types';
import { createGameCtx } from '../src/content';
import { ctx, eventsOf, setup, uidOf } from './helpers';

const gameCtx = createGameCtx();
const fight = (input: Omit<BattleInput, 'seed'>, seed = 1) => simulate({ seed, ...input }, ctx);

describe('fight events in battle (spec 0095)', () => {
  it('a storm strikes one unit every few seconds, on either side, for a share of its health', () => {
    const r = fight({
      player: [setup('t_dummy', 3, 6)],
      enemy: [setup('t_dummy', 3, 1)],
      weather: 'storm',
    });
    const tps = ctx.config.battle.ticksPerSecond;
    const every = ctx.config.fightEvents.storm.everySec * tps;
    const bolts = eventsOf(r, 'lightning').filter((e) => e.tick < ctx.config.battle.overtimeStartSec * tps);
    expect(bolts.map((b) => b.tick)).toEqual(bolts.map((_, i) => (i + 1) * every));
    const hits = eventsOf(r, 'damage').filter((d) => d.cause === 'weather');
    expect(hits[0]?.amount).toBe(Math.round((100000 * ctx.config.fightEvents.storm.hitPct) / 100));
    const struck = new Set(bolts.map((b) => b.uid));
    expect(struck.size).toBe(2);
  });

  it('a clear day has no bolts', () => {
    const r = fight({ player: [setup('t_dummy', 3, 6)], enemy: [setup('t_dummy', 3, 1)] });
    expect(eventsOf(r, 'lightning')).toHaveLength(0);
  });

  it('a gale slows every step', () => {
    const step = (weather?: 'wind') => {
      const r = fight({
        player: [setup('t_mover', 3, 7)],
        enemy: [setup('t_dummy', 3, 0)],
        ...(weather ? { weather } : {}),
      });
      const m = eventsOf(r, 'unitMoved')[0];
      if (!m) throw new Error('no move');
      return m.arriveTick - m.tick;
    };
    const slow = 1 - ctx.config.fightEvents.wind.movePct / 100;
    expect(step('wind')).toBe(Math.round(step() / slow));
  });

  it('rain softens ranged attacks only', () => {
    const first = (def: string, weather?: 'rain') => {
      const r = fight({
        player: [setup(def, 3, 5)],
        enemy: [setup('t_dummy', 3, 2)],
        ...(weather ? { weather } : {}),
      });
      return eventsOf(r, 'damage').find((d) => d.cause === 'attack')?.amount ?? 0;
    };
    const kept = 1 - ctx.config.fightEvents.rain.rangedPct / 100;
    // Raw damage is cut before armour and rounding, so allow a point either way.
    expect(Math.abs(first('t_archer', 'rain') - first('t_archer') * kept)).toBeLessThanOrEqual(1);
    // A melee striker next to its target hits as hard as ever.
    const melee = (weather?: 'rain') => {
      const r = fight({
        player: [setup('t_striker', 3, 4)],
        enemy: [setup('t_dummy', 3, 3)],
        ...(weather ? { weather } : {}),
      });
      return eventsOf(r, 'damage').find((d) => d.cause === 'attack')?.amount ?? 0;
    };
    expect(melee('rain')).toBe(melee());
  });

  it('a traveler spawns marked as one', () => {
    const r = fight({
      player: [setup('t_striker', 3, 6), setup('t_striker', 4, 6, { traveler: true })],
      enemy: [setup('t_dummy', 3, 1)],
    });
    const spawned = eventsOf(r, 'unitSpawned').filter((e) => e.team === 'player');
    expect(spawned.map((e) => e.traveler ?? false)).toEqual([false, true]);
    expect(uidOf(r, 't_striker')).toBeGreaterThan(0);
  });
});

describe('rolling fight events (spec 0095)', () => {
  const run = newRun(gameCtx, 7);
  const act = gameCtx.content.db.acts[0];
  if (!act) throw new Error('no act');
  const nodes = Object.values(run.map.nodes);
  const battle = nodes.find((n) => n.type === 'battle' && n.floor > 1);
  const boss = nodes.find((n) => n.type === 'boss');
  if (!battle || !boss) throw new Error('no battle or boss');

  it('comes up on about the configured share of fights', () => {
    let n = 0;
    const tries = 4000;
    for (let i = 0; i < tries; i++) if (rollFightEvent(gameCtx, act, i, battle, battle.id, undefined)) n++;
    expect(n / tries).toBeGreaterThan(gameCtx.config.fightEvents.chance - 0.03);
    expect(n / tries).toBeLessThan(gameCtx.config.fightEvents.chance + 0.03);
  });

  it("never comes up on a run's opening fight", () => {
    const first = nodes.find((n) => n.floor === 1);
    if (!first) throw new Error('no first floor');
    expect(first.type).toBe('battle');
    for (let i = 0; i < 500; i++)
      expect(rollFightEvent(gameCtx, act, i, first, first.id, undefined)).toBeNull();
  });

  it('never repeats the last kind, and gives every other kind', () => {
    for (const last of FIGHT_EVENT_KINDS) {
      const seen = new Set<string>();
      for (let i = 0; i < 3000; i++) {
        const ev = rollFightEvent(gameCtx, act, i, battle, battle.id, last);
        if (ev) seen.add(ev.kind);
      }
      expect(seen.has(last)).toBe(false);
      expect(seen.size).toBe(FIGHT_EVENT_KINDS.length - 1);
    }
  });

  it('never comes up on the boss', () => {
    for (let i = 0; i < 500; i++)
      expect(rollFightEvent(gameCtx, act, i, boss, boss.id, undefined)).toBeNull();
  });
});

describe('the traveler in a run (spec 0095)', () => {
  /** The first fight of a run, with a traveler waiting and gold to spend. */
  const withTraveler = (gold: number): RunState => {
    const s = newRun(gameCtx, 11);
    if (s.phase.kind !== 'prepare') throw new Error('expected the first fight');
    const unit = gameCtx.content.db.acts[0]?.enemyPool[0];
    if (!unit) throw new Error('no pool');
    const ev: FightEvent = { kind: 'traveler', unit, price: 4, side: 'ask' };
    const recruit = s.recruitRow?.offers[0];
    if (!recruit) throw new Error('no recruit');
    const bought = applyAction(gameCtx, { ...s, gold: 50 }, { type: 'recruitBuy', index: 0 });
    if (!bought.ok) throw new Error(bought.error);
    const ph = bought.state.phase;
    if (ph.kind !== 'prepare') throw new Error('expected prepare');
    return { ...bought.state, gold, phase: { ...ph, fightEvent: ev } };
  };

  it('locks the fight until he is answered', () => {
    const r = applyAction(gameCtx, withTraveler(10), { type: 'startBattle' });
    expect(r.ok).toBe(false);
  });

  it('hired: you pay and he fights on your side, off your slots', () => {
    const s = withTraveler(10);
    const hired = applyAction(gameCtx, s, { type: 'travelerChoose', hire: true });
    if (!hired.ok) throw new Error(hired.error);
    expect(hired.state.gold).toBe(6);
    const r = applyAction(gameCtx, hired.state, { type: 'startBattle', seed: 3 });
    if (!r.ok) throw new Error(r.error);
    if (r.state.phase.kind !== 'battle') throw new Error('expected battle');
    const { player, enemy } = r.state.phase.input;
    expect(player.filter((u) => u.traveler)).toHaveLength(1);
    expect(enemy.some((u) => u.traveler)).toBe(false);
  });

  /** Hires him, fights until a seed gives `won`, and ends the fight. */
  const afterHire = (s: RunState, won: boolean): { before: RunState; after: RunState } => {
    const hired = applyAction(gameCtx, s, { type: 'travelerChoose', hire: true });
    if (!hired.ok) throw new Error(hired.error);
    const r = applyAction(gameCtx, hired.state, { type: 'startBattle', seed: 3 });
    if (!r.ok || r.state.phase.kind !== 'battle') throw new Error('expected battle');
    const before: RunState = { ...r.state, phase: { ...r.state.phase, won } };
    const end = applyAction(gameCtx, before, { type: 'finishBattle' });
    if (!end.ok) throw new Error(end.error);
    return { before, after: end.state };
  };
  const travelerOf = (s: RunState): string => {
    if (s.phase.kind !== 'prepare' || s.phase.fightEvent?.kind !== 'traveler') throw new Error('no traveler');
    return s.phase.fightEvent.unit;
  };
  /** Every bench slot taken by units that are neither his line nor able to evolve. */
  const fullBench = (s: RunState): RunState => {
    const def = Object.values(gameCtx.content.db.units).find((u) => u.pool === 'player' && u.stars === 3)!.id;
    const board = s.units.filter((u) => u.slot.kind === 'board');
    const bench = Array.from({ length: gameCtx.config.run.benchSize }, (_, index) => ({
      uid: 900 + index,
      def,
      items: [],
      bonus: {},
      slot: { kind: 'bench' as const, index },
    }));
    return { ...s, units: [...board, ...bench] };
  };

  it('hired and the fight won: he joins the bench for good', () => {
    const s = withTraveler(10);
    const { before, after } = afterHire(s, true);
    expect(after.units).toHaveLength(before.units.length + 1);
    expect(after.units.at(-1)).toMatchObject({ def: travelerOf(s), slot: { kind: 'bench' } });
  });

  it('hired and the fight lost, or no room on the bench: he leaves', () => {
    const lost = afterHire(withTraveler(10), false);
    expect(lost.after.units).toHaveLength(lost.before.units.length);
    const full = afterHire(fullBench(withTraveler(10)), true);
    expect(full.after.units).toHaveLength(full.before.units.length);
  });

  it('is never of a line you already finished', () => {
    const [first, ...rest] = travelerPool(gameCtx);
    const ev = travelerEvent(gameCtx, 0, new Set([first!]));
    expect(ev.kind === 'traveler' && ev.unit).toBe(rest[0]);
  });

  it('too little gold: he cannot be hired', () => {
    const r = applyAction(gameCtx, withTraveler(2), { type: 'travelerChoose', hire: true });
    expect(r.ok).toBe(false);
  });

  it('sent off: he joins the enemy, and a win pays his bounty on top', () => {
    const s = withTraveler(10);
    const off = applyAction(gameCtx, s, { type: 'travelerChoose', hire: false });
    if (!off.ok) throw new Error(off.error);
    expect(off.state.gold).toBe(10);
    // Try seeds until the fight is won, so the bounty can be checked.
    for (let seed = 1; seed < 40; seed++) {
      const r = applyAction(gameCtx, off.state, { type: 'startBattle', seed });
      if (!r.ok) throw new Error(r.error);
      const ph = r.state.phase;
      if (ph.kind !== 'battle') throw new Error('expected battle');
      expect(ph.input.enemy.filter((u) => u.traveler)).toHaveLength(1);
      if (ph.won) {
        expect(ph.reward.traveler).toBe(gameCtx.config.fightEvents.travelerBounty);
        return;
      }
      expect(ph.reward.traveler).toBeUndefined();
    }
  });
});

describe('who the traveler is (spec 0095)', () => {
  it('comes from every faction, also ones the act never draws', () => {
    const db = gameCtx.content.db.units;
    const factions = new Set(travelerPool(gameCtx).map((u) => db[u]?.faction));
    const all = new Set(
      Object.values(db)
        .filter((u) => u.unlocked && u.pool === 'player')
        .map((u) => u.faction),
    );
    expect(factions).toEqual(all);
    const act = gameCtx.content.db.acts[0];
    const actFactions = new Set(act?.enemyPool.map((u) => db[u]?.faction));
    expect([...factions].some((f) => !actFactions.has(f))).toBe(true);
  });

  it('counts toward the synergies of the side he fights for', () => {
    const db = gameCtx.content.db.units;
    const pool = travelerPool(gameCtx);
    const first = pool[0];
    const faction = first ? db[first]?.faction : undefined;
    const mate = pool.find((u) => u !== first && db[u]?.faction === faction);
    if (!first || !faction || !mate) throw new Error('no two units of one faction');
    const traits = (withTraveler: boolean) => {
      const r = simulate(
        {
          seed: 1,
          player: [
            { def: mate, items: [], cell: { x: 3, y: 6 } },
            ...(withTraveler
              ? [{ def: first, items: [], cell: { x: 4, y: 6 }, traveler: true as const }]
              : []),
          ],
          enemy: [{ def: mate, items: [], cell: { x: 3, y: 1 } }],
        },
        gameCtx,
      );
      return eventsOf(r, 'traitsActive')
        .find((e) => e.team === 'player')
        ?.traits.find((t) => t.trait === faction)?.count;
    };
    expect(traits(true)).toBe((traits(false) ?? 0) + 1);
  });
});
