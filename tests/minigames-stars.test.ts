/** Spec 0111: The Star Map. */
import { describe, expect, it } from 'vitest';
import { STARS_FALLBACK, rollStars, stars, starsGold, type StarsSetup } from '../src/core/minigames/stars';
import { createRng } from '../src/core/rng';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { RunState } from '../src/core/run/types';
import { botStep } from '../src/tools/bot';
import { ctx } from './helpers';
import { err, ok, phaseOf, play, setupFor } from './minigameHelpers';

const cfg = ctx.config.places.minigame.stars;

function checkLayout(su: StarsSetup): void {
  expect(su.stars).toHaveLength(cfg.count + cfg.decoys);
  expect(su.path).toHaveLength(cfg.count);
  expect(new Set(su.path).size).toBe(cfg.count);
  for (const p of su.stars) {
    expect(p.x).toBeGreaterThanOrEqual(0.05);
    expect(p.x).toBeLessThanOrEqual(0.95);
    expect(p.y).toBeGreaterThanOrEqual(0.05);
    expect(p.y).toBeLessThanOrEqual(0.95);
  }
  // No two stars overlap (a 34px star in a 320px sky is about 0.1 across).
  for (let i = 0; i < su.stars.length; i++)
    for (let j = i + 1; j < su.stars.length; j++) {
      const a = su.stars[i]!;
      const b = su.stars[j]!;
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.105);
    }
  // Every decoy sits near the sign's lines.
  const onSign = new Set(su.path);
  const lineDist = (p: { x: number; y: number }): number =>
    Math.min(
      ...su.path.slice(1).map((k, i) => {
        const a = su.stars[su.path[i]!]!;
        const b = su.stars[k]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
        return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
      }),
    );
  su.stars.forEach((p, i) => {
    if (!onSign.has(i)) expect(lineDist(p)).toBeLessThan(0.14);
  });
}

describe('the star map: layouts', () => {
  it('nine stars in the sign, nine decoys by its lines, quickly', () => {
    let slowest = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const t0 = performance.now();
      const su = rollStars(createRng(seed), cfg.count, cfg.decoys, cfg.showMs);
      slowest = Math.max(slowest, performance.now() - t0);
      checkLayout(su);
      expect(su.showMs).toBe(cfg.showMs);
    }
    expect(slowest).toBeLessThan(50);
  });

  it('the fallback layout keeps the rules', () => {
    checkLayout(STARS_FALLBACK);
    expect(stars.setupOk(STARS_FALLBACK as unknown as Record<string, unknown>, ctx)).toBe(true);
  });

  it('is the same layout from the same seed', () => {
    expect(rollStars(createRng(4), 9, 9, 2000)).toEqual(rollStars(createRng(4), 9, 9, 2000));
  });
});

describe('the star map: play', () => {
  it('pays a gold a line and the bonus for the whole sign, clamped', () => {
    expect(starsGold(cfg, 0)).toBe(0);
    expect(starsGold(cfg, 5)).toBe(5 * cfg.gold);
    expect(starsGold(cfg, cfg.count - 1)).toBe((cfg.count - 1) * cfg.gold + cfg.allGold);
    expect(stars.maxGold(ctx)).toBeLessThanOrEqual(ctx.config.places.minigame.maxGold);
    for (const [score, gold] of [
      [3, 3 * cfg.gold],
      [cfg.count - 1, stars.maxGold(ctx)],
      [99, stars.maxGold(ctx)],
      [-4, 0],
    ] as const) {
      const s = play('stars');
      const after = ok(s, { type: 'minigameFinish', score });
      expect(after.gold - s.gold, `score ${score}`).toBe(gold);
      expect(phaseOf(after).state.stage).toBe('done');
    }
  });

  it('leave is barred while playing, and a second finish is refused', () => {
    const s = play('stars');
    expect(err(s, { type: 'minigameChoose', choice: 'leave' })).toMatch(/Finish/);
    const done = ok(s, { type: 'minigameFinish', score: 2 });
    expect(err(done, { type: 'minigameFinish', score: 8 })).toBeTruthy();
  });

  it('a truncated save is refused, a whole one loads', () => {
    const s = play('stars');
    expect(loadSave(ctx, serializeSave(s, 0)).ok).toBe(true);
    const { path: _gone, ...rest } = setupFor(s, 'stars');
    const broken = { ...s, phase: { ...phaseOf(s), setup: rest } } as unknown as RunState;
    expect(loadSave(ctx, serializeSave(broken, 0)).ok).toBe(false);
  });

  it('the bot finishes the game', () => {
    let s = play('stars');
    s = botStep(ctx, s, { picks: [] });
    expect(phaseOf(s).state.stage).toBe('done');
  });
});
