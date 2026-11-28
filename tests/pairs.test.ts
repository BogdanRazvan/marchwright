import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { fight } from '../src/tools/starPower';
import { createGameCtx } from '../src/content';

/**
 * Spec 0011: on floor 1 the enemy is often two 1★ units (a rare and a common) against your three
 * commons. A pair from one faction switches its 2 unit bonus on, which used to win most of those fights.
 */
const ctx = createGameCtx();
const commons = Object.values(ctx.content.db.units)
  .filter((u) => u.pool === 'player' && u.stars === 1 && u.cost === 1)
  .map((u) => u.id);

/** 60 fixed trios of distinct commons (the sample spec 0011 measured with). */
const trios: string[][] = (() => {
  const rng = createRng(11);
  const out: string[][] = [];
  while (out.length < 60) {
    const t = [0, 1, 2].map(() => commons[Math.floor(rng.next() * commons.length)] ?? '');
    if (new Set(t).size === 3) out.push(t);
  }
  return out;
})();

const pairWins = (pair: readonly string[]): number =>
  trios.reduce((s, t) => s + (1 - fight(ctx, t, pair, 2).wins), 0) / trios.length;

describe('floor 1 pairs', () => {
  it.each([
    ['monk', 'foot_archer'],
    ['robot_engineer', 'robot_bulwark'],
    ['mage_frostweaver', 'mage_spellguard'],
    ['samanera_monk', 'mage_spellguard'],
  ])('%s + %s beats three commons at most 60% of the time', (a, b) => {
    expect(pairWins([a, b])).toBeLessThanOrEqual(0.6);
  });
});
