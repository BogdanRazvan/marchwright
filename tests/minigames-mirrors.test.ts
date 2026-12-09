/** Spec 0111: The Beacon Mirrors. */
import { describe, expect, it } from 'vitest';
import {
  MIRRORS_FALLBACK,
  fewestTurns,
  litNow,
  MIRRORS_TIME_UP,
  mirrors,
  rollMirrors,
  solutions,
  traceBeam,
  type MirrorsSetup,
} from '../src/core/minigames/mirrors';
import { createRng } from '../src/core/rng';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { RunState } from '../src/core/run/types';
import { botStep } from '../src/tools/bot';
import { ctx } from './helpers';
import { err, ok, phaseOf, play, setupFor, withSetup } from './minigameHelpers';

const cfg = ctx.config.places.minigame.mirrors;

/** The fewest flips the layout needs, from its starting mirrors. */
const need = (su: MirrorsSetup): number =>
  fewestTurns(
    solutions(su),
    su.mirrors.map((m) => m.dir),
  ).turns;

function checkLayout(su: MirrorsSetup): void {
  expect(su.size).toBe(cfg.size);
  expect(su.towers).toHaveLength(cfg.towers);
  expect(su.mirrors).toHaveLength(cfg.mirrors);
  expect(su.walls.length).toBeGreaterThanOrEqual(1);
  const cells = [su.beacon.cell, ...su.towers, ...su.walls, ...su.mirrors.map((m) => m.cell)];
  expect(new Set(cells).size).toBe(cells.length);
  const n = need(su);
  expect(n).toBeGreaterThanOrEqual(cfg.minTurns);
  expect(n).toBeLessThanOrEqual(cfg.maxTurns);
  expect(su.turns).toBe(n + cfg.spare);
  expect(
    traceBeam(
      su,
      su.mirrors.map((m) => m.dir),
    ).lit.length,
  ).toBeLessThan(cfg.towers);
}

describe('the beacon mirrors: layouts', () => {
  it('every layout can light all towers and needs at least the fewest turns, quickly', () => {
    let slowest = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const t0 = performance.now();
      const su = rollMirrors(createRng(seed), cfg);
      slowest = Math.max(slowest, performance.now() - t0);
      checkLayout(su);
    }
    expect(slowest).toBeLessThan(50);
  });

  it('the fallback layout keeps the rules', () => {
    checkLayout(MIRRORS_FALLBACK);
    expect(mirrors.setupOk(MIRRORS_FALLBACK as unknown as Record<string, unknown>, ctx)).toBe(true);
  });

  it('a mirror turns the beam: / sends right into up, \\ sends right into down', () => {
    const su: MirrorsSetup = {
      game: 'mirrors',
      size: 3,
      beacon: { cell: 3, dir: 1 },
      towers: [1, 7],
      walls: [],
      mirrors: [{ cell: 4, dir: 0 }],
      turns: 1,
    };
    expect(traceBeam(su, [0]).cells).toEqual([3, 4, 1]);
    expect(traceBeam(su, [1]).cells).toEqual([3, 4, 7]);
    // A wall stops it.
    expect(traceBeam({ ...su, walls: [7] }, [1]).cells).toEqual([3, 4]);
  });

  it('is the same layout from the same seed', () => {
    expect(rollMirrors(createRng(9), cfg)).toEqual(rollMirrors(createRng(9), cfg));
  });
});

describe('the beacon mirrors: play', () => {
  const fixed = (s: RunState): RunState => withSetup(s, MIRRORS_FALLBACK);

  it('turns are counted and capped, and the lit towers pay on lighting', () => {
    let s = fixed(play('mirrors'));
    const gold0 = s.gold;
    const sols = solutions(MIRRORS_FALLBACK);
    const { best } = fewestTurns(
      sols,
      MIRRORS_FALLBACK.mirrors.map((m) => m.dir),
    );
    const flips = MIRRORS_FALLBACK.mirrors
      .map((m, i) => i)
      .filter((i) => ((best >> i) & 1) !== MIRRORS_FALLBACK.mirrors[i]!.dir);
    expect(flips.length).toBe(MIRRORS_FALLBACK.turns - 1);
    expect(err(s, { type: 'minigameMove', move: -1 })).toMatch(/every tower/);
    for (const i of flips) s = ok(s, { type: 'minigameMove', move: i });
    expect(litNow(MIRRORS_FALLBACK, phaseOf(s).state.moves ?? [])).toBe(3);
    expect(phaseOf(s).state.stage).toBe('playing');
    s = ok(s, { type: 'minigameMove', move: -1 });
    expect(phaseOf(s).state.stage).toBe('done');
    expect(s.gold - gold0).toBe(cfg.towers * cfg.gold);
    expect(s.gold - gold0).toBeLessThanOrEqual(mirrors.maxGold(ctx));
    expect(mirrors.maxGold(ctx)).toBeLessThanOrEqual(ctx.config.places.minigame.maxGold);
  });

  it('turns run out, then only lighting is left; a bad mirror is refused', () => {
    let s = fixed(play('mirrors'));
    expect(err(s, { type: 'minigameMove', move: 99 })).toMatch(/mirror/);
    expect(err(s, { type: 'minigameMove', move: 0.5 })).toMatch(/mirror/);
    for (let i = 0; i < MIRRORS_FALLBACK.turns; i++) s = ok(s, { type: 'minigameMove', move: 0 });
    expect(phaseOf(s).state.stage).toBe('playing');
    expect(err(s, { type: 'minigameMove', move: 1 })).toMatch(/No turns/);
    const lit = litNow(MIRRORS_FALLBACK, phaseOf(s).state.moves ?? []);
    const done = ok(s, { type: 'minigameMove', move: -1 });
    expect(phaseOf(done).state).toMatchObject({ stage: 'done', score: lit });
    expect(done.gold - s.gold).toBe(lit * cfg.gold);
    expect(err(done, { type: 'minigameMove', move: -1 })).toBeTruthy();
  });

  it('when the clock runs out the towers lit then pay, before every tower is lit', () => {
    const s = fixed(play('mirrors'));
    const lit = litNow(MIRRORS_FALLBACK, []);
    expect(lit).toBeLessThan(MIRRORS_FALLBACK.towers.length);
    const done = ok(s, { type: 'minigameMove', move: MIRRORS_TIME_UP });
    expect(phaseOf(done).state).toMatchObject({ stage: 'done', score: lit });
    expect(done.gold - s.gold).toBe(lit * cfg.gold);
    expect(ctx.config.places.minigame.mirrors.seconds).toBe(30);
  });

  it('leave is barred while playing', () => {
    const s = play('mirrors');
    expect(err(s, { type: 'minigameChoose', choice: 'leave' })).toMatch(/Finish/);
  });

  it('a truncated save is refused, a whole one loads', () => {
    const s = play('mirrors');
    expect(loadSave(ctx, serializeSave(s, 0)).ok).toBe(true);
    const { mirrors: _gone, ...rest } = setupFor(s, 'mirrors');
    const broken = { ...s, phase: { ...phaseOf(s), setup: rest } } as unknown as RunState;
    expect(loadSave(ctx, serializeSave(broken, 0)).ok).toBe(false);
  });

  it('the bot finishes the game, and usually lights every tower', () => {
    let full = 0;
    for (let seed = 1; seed <= 20; seed++) {
      let s = play('mirrors', { seed });
      for (let i = 0; i < 30 && s.phase.kind === 'minigame' && phaseOf(s).state.stage === 'playing'; i++)
        s = botStep(ctx, s, { picks: [] });
      expect(phaseOf(s).state.stage).toBe('done');
      if ((phaseOf(s).state.score ?? 0) === cfg.towers) full++;
    }
    expect(full).toBeGreaterThan(5);
  });
});
