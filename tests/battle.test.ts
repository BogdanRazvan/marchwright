import { describe, expect, it } from 'vitest';
import type { BattleResult } from '../src/core/battle/types';
import { BOARD_H } from '../src/core/board';
import { createRng } from '../src/core/rng';
import { autoPlace, generateEnemies } from '../src/core/run/enemies';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

const act = ctx.content.db.acts[0]!;

function randomTeam(seed: number, floor: number, team: 'player' | 'enemy') {
  const enemy = generateEnemies(
    ctx,
    act,
    { id: `${floor}:0`, floor, col: 0, type: seed % 3 === 0 ? 'elite' : 'battle', next: [] },
    createRng(seed),
  );
  if (team === 'enemy') return enemy;
  // Mirror into the player half.
  return enemy.map((u) => ({ ...u, cell: { x: u.cell.x, y: 5 - u.cell.y } }));
}

describe('battle simulation', () => {
  it('is deterministic: same input gives an identical event stream', () => {
    const p = randomTeam(11, 9, 'player');
    const e = randomTeam(12, 9, 'enemy');
    const a = battle(p, e, 99);
    const b = battle(p, e, 99);
    expect(JSON.stringify(a.events)).toBe(JSON.stringify(b.events));
    const c = battle(p, e, 100);
    expect(c.events.length).toBeGreaterThan(0);
  });

  it('always terminates before the hard cap', () => {
    const cap = ctx.config.battle.hardCapSec * ctx.config.battle.ticksPerSecond;
    for (let s = 1; s <= 150; s++) {
      const floor = 1 + (s % 14);
      const r = battle(randomTeam(s * 7, floor, 'player'), randomTeam(s * 13, floor, 'enemy'), s);
      expect(r.ticks).toBeLessThan(cap);
      expect(eventsOf(r, 'battleEnded')).toHaveLength(1);
    }
  });

  it('ends harmless stalemates through overtime', () => {
    const r = battle([setup('t_dummy', 0, 5)], [setup('t_dummy', 5, 0)]);
    expect(eventsOf(r, 'overtimeStarted')).toHaveLength(1);
    expect(r.ticks).toBeLessThan(ctx.config.battle.hardCapSec * ctx.config.battle.ticksPerSecond);
  });

  it('counts a simultaneous wipe as a player loss', () => {
    const r = battle([setup('t_frail', 0, 5)], [setup('t_frail', 5, 0)]);
    const deaths = eventsOf(r, 'unitDied');
    expect(deaths).toHaveLength(2);
    expect(deaths[0]?.tick).toBe(deaths[1]?.tick);
    expect(r.winner).toBe('enemy');
  });

  it('reduces physical damage by armor: damage / tempo * 100 / (100 + armor)', () => {
    const r = battle(
      [setup('t_striker', 2, 3)],
      [setup('t_dummy', 2, 2, { bonus: { flat: { armor: 100 } } })],
    );
    const hit = eventsOf(r, 'damage').find(
      (d) => d.cause === 'attack' && d.target === uidOf(r, 't_dummy', 'enemy'),
    );
    // Basic attacks hit for attackDamage / attackTempo (fewer, heavier blows).
    expect(hit?.amount).toBe(Math.round((50 / ctx.config.battle.attackTempo) * 0.5));
  });

  it('attack tempo slows basic attacks without changing damage per second', () => {
    const r = battle([setup('t_striker', 2, 3)], [setup('t_dummy', 2, 2)]);
    const me = uidOf(r, 't_striker');
    const swings = eventsOf(r, 'attack').filter((a) => a.uid === me);
    const gap = (swings[1]?.tick ?? 0) - (swings[0]?.tick ?? 0);
    const b = ctx.config.battle;
    const def = ctx.content.db.units['t_striker'];
    expect(gap).toBe(Math.round(b.ticksPerSecond / ((def?.stats.attackSpeed ?? 1) * b.attackTempo)));
    const hit = eventsOf(r, 'attack')[0];
    expect((hit?.hitTick ?? 0) - (hit?.tick ?? 0)).toBe(Math.round(b.meleeWindupSec * b.ticksPerSecond));
  });

  it('ability damage ignores armor', () => {
    const r = battle(
      [setup('t_zapper', 2, 3)],
      [setup('t_dummy', 2, 2, { bonus: { flat: { armor: 200 } } })],
    );
    const hit = eventsOf(r, 'damage').find((d) => d.cause === 'ability');
    expect(hit?.amount).toBe(220);
  });

  it('gains mana by attacking and casts at full mana, then resets', () => {
    const r = battle([setup('t_zapper', 2, 3)], [setup('t_dummy', 2, 2)]);
    const me = uidOf(r, 't_zapper');
    const cast = eventsOf(r, 'abilityCast').find((c) => c.uid === me);
    expect(cast).toBeDefined();
    const manaAfter = eventsOf(r, 'mana').find((m) => m.uid === me && m.tick === cast!.tick);
    expect(manaAfter?.mana).toBe(0);
  });

  it('paths toward enemies and never stacks two units in one cell', () => {
    const r = battle(
      [setup('t_striker', 0, 5), setup('t_striker', 1, 5), setup('t_archer', 5, 5)],
      [setup('t_striker', 5, 0), setup('t_striker', 4, 0), setup('t_striker', 3, 0)],
      5,
    );
    expect(eventsOf(r, 'unitMoved').length).toBeGreaterThan(0);
    const pos = new Map<number, string>();
    const alive = new Set<number>();
    for (const e of r.events) {
      if (e.type === 'unitSpawned') {
        pos.set(e.uid, `${e.cell.x},${e.cell.y}`);
        alive.add(e.uid);
      } else if (e.type === 'unitMoved') pos.set(e.uid, `${e.to.x},${e.to.y}`);
      else if (e.type === 'unitDied') alive.delete(e.uid);
      else continue;
      const cells = [...alive].map((u) => pos.get(u));
      expect(new Set(cells).size).toBe(cells.length);
    }
  });

  describe('target choice', () => {
    /** Targets of a unit's basic attacks, in order. */
    const attackTargets = (r: ReturnType<typeof battle>, uid: number): number[] =>
      eventsOf(r, 'attack')
        .filter((a) => a.uid === uid)
        .map((a) => a.target);

    it('picks at random among enemies in reach, and sticks with the pick', () => {
      const firsts = new Set<number>();
      for (let seed = 1; seed <= 20; seed++) {
        const r = battle(
          [setup('t_striker', 3, 5)],
          [setup('t_dummy', 2, 4), setup('t_dummy', 3, 4), setup('t_dummy', 4, 4)],
          seed,
        );
        const targets = attackTargets(r, uidOf(r, 't_striker'));
        expect(targets.length).toBeGreaterThan(3);
        // The dummies never die, leave or hide: one target for the whole fight.
        expect(new Set(targets).size, `seed ${seed}`).toBe(1);
        firsts.add(targets[0]!);
      }
      expect(firsts.size).toBeGreaterThan(1);
    });

    it('only picks a melee target that is adjacent', () => {
      for (let seed = 1; seed <= 10; seed++) {
        const r = battle([setup('t_striker', 3, 5)], [setup('t_dummy', 3, 4), setup('t_dummy', 3, 1)], seed);
        const near = eventsOf(r, 'unitSpawned').find((e) => e.team === 'enemy' && e.cell.y === 4)!.uid;
        expect(attackTargets(r, uidOf(r, 't_striker'))[0], `seed ${seed}`).toBe(near);
      }
    });

    it('lets a ranged unit pick any enemy within its range, never one beyond it', () => {
      const firsts = new Set<number>();
      for (let seed = 1; seed <= 20; seed++) {
        const r = battle(
          [setup('t_archer', 3, 7)],
          [setup('t_dummy', 3, 3), setup('t_dummy', 5, 3), setup('t_dummy', 0, 0)],
          seed,
        );
        const far = eventsOf(r, 'unitSpawned').find((e) => e.team === 'enemy' && e.cell.y === 0)!.uid;
        const first = attackTargets(r, uidOf(r, 't_archer'))[0]!;
        expect(first, `seed ${seed}`).not.toBe(far);
        firsts.add(first);
      }
      expect(firsts.size).toBe(2);
    });

    it('picks again once its target dies', () => {
      const r = battle([setup('t_striker', 3, 5)], [setup('t_frail', 2, 4), setup('t_frail', 4, 4)], 3);
      const me = uidOf(r, 't_striker');
      const targets = attackTargets(r, me);
      const first = targets[0]!;
      const died = eventsOf(r, 'unitDied').find((d) => d.uid === first)!;
      const next = eventsOf(r, 'attack').find((a) => a.uid === me && a.target !== first)!;
      expect(next).toBeDefined();
      expect(next.tick).toBeGreaterThanOrEqual(died.tick);
    });

    it('replays the same choices for the same seed', () => {
      const lineup = (): Parameters<typeof battle> => [
        [setup('t_striker', 3, 5), setup('t_archer', 3, 7)],
        [setup('t_striker', 2, 3), setup('t_striker', 4, 3), setup('t_dummy', 3, 3)],
        9,
      ];
      expect(JSON.stringify(battle(...lineup()))).toBe(JSON.stringify(battle(...lineup())));
    });
  });

  it('keeps its target while it stays alive and in range', () => {
    const r = battle([setup('t_striker', 2, 3)], [setup('t_dummy', 2, 2), setup('t_dummy', 3, 2)]);
    const me = uidOf(r, 't_striker');
    const targets = new Set(
      eventsOf(r, 'attack')
        .filter((a) => a.uid === me)
        .map((a) => a.target),
    );
    expect(targets.size).toBe(1);
  });

  it('stuns (Crusader) and taunts (Squire)', () => {
    const stun = battle([setup('templar_crusader', 2, 3)], [setup('t_striker', 2, 2)]);
    expect(eventsOf(stun, 'statusApplied').some((s) => s.status === 'stun')).toBe(true);
    const taunt = battle(
      [setup('templar_squire', 2, 3)],
      [setup('t_striker', 2, 2), setup('t_striker', 3, 2)],
    );
    expect(
      eventsOf(taunt, 'statusApplied').filter((s) => s.status === 'taunt').length,
    ).toBeGreaterThanOrEqual(1);
  });

  it('a unit never casts or moves while its swing is in flight, nor during its recovery', () => {
    const r = battle(
      [setup('t_zapper', 2, 4), setup('mage_apprentice', 3, 5), setup('ninja_initiate', 4, 4)],
      [setup('t_striker', 2, 3), setup('t_caster', 3, 3), setup('t_archer', 4, 1)],
    );
    for (const a of eventsOf(r, 'attack')) {
      const b = ctx.config.battle;
      const committed = a.ranged ? Math.round(b.rangedWindupSec * b.ticksPerSecond) : a.hitTick - a.tick;
      const freeAt = a.tick + committed + Math.round(b.attackRecoverSec * b.ticksPerSecond);
      const midSwing = (e: { tick: number; uid: number }): boolean =>
        e.uid === a.uid && e.tick > a.tick && e.tick < freeAt;
      expect(eventsOf(r, 'abilityCast').some(midSwing)).toBe(false);
      expect(eventsOf(r, 'unitMoved').some(midSwing)).toBe(false);
    }
  });

  it('a dash is a charge: its strike lands on arrival, not on the cast', () => {
    const dashing = Object.values(ctx.content.db.units).find((u) => u.ability === 'shadow_step');
    if (!dashing) throw new Error('no dashing unit');
    const charge = battle(
      [setup(dashing.id, 0, 7, { bonus: { flat: { startingMana: 1000 } } })],
      [setup('t_dummy', 7, 0)],
    );
    const me = uidOf(charge, dashing.id);
    const cast = eventsOf(charge, 'abilityCast').find((c) => c.uid === me);
    const strike = eventsOf(charge, 'damage').find((d) => d.source === me && d.cause === 'ability');
    expect(cast).toBeDefined();
    expect(strike).toBeDefined();
    // Seven cells away: the blow lands only after the sprint, not on the cast tick.
    expect((strike?.tick ?? 0) - (cast?.tick ?? 0)).toBeGreaterThan(10);
  });

  it('auto-places melee in front and ranged behind', () => {
    const cells = autoPlace(ctx, ['ranger_scout', 'templar_squire'], 'enemy');
    // Ranged on the back rows, melee on the front line (rows 3 and 4 touch in the middle).
    expect(cells[0]?.y).toBe(0);
    expect(cells[1]?.y).toBe(BOARD_H / 2 - 1);
    const p = autoPlace(ctx, ['ranger_scout', 'templar_squire'], 'player');
    expect(p[0]?.y).toBe(BOARD_H - 1);
    expect(p[1]?.y).toBe(BOARD_H / 2);
  });

  it('evolved units are substantially stronger than their commons', () => {
    const wins = (def: string): number => {
      let w = 0;
      for (let seed = 1; seed <= 20; seed++) {
        const r: BattleResult = battle(
          [setup(def, 2, 3)],
          [setup('ninja_initiate', 2, 2), setup('ninja_initiate', 3, 2)],
          seed,
        );
        if (r.winner === 'player') w++;
      }
      return w;
    };
    expect(wins('silent_shadow_initiate')).toBeGreaterThan(wins('ninja_initiate'));
    expect(wins('silent_shadow_initiate')).toBeGreaterThanOrEqual(15);
  });
});
