import { describe, expect, it } from 'vitest';
import {
  STEP_FLOOR,
  TIE,
  duel,
  measureCtx,
  stepMargin,
  supportCast,
  upgradeLinks,
} from '../src/tools/starPower';

/**
 * Spec 0009: every evolution is a clear upgrade. With its health and attack damage raised by the floor
 * (+100%), the base still must not beat what it evolves into (a tie within `TIE` counts). Support casts
 * (summons, ally buffs) are skipped until their scaling is decided. The full numbers: `npm run stars`.
 */
const ctx = measureCtx();
const links = upgradeLinks(ctx);
/**
 * Known under the floor since battle variance (spec 0034, see docs/PLAN.md 2026-12-01): skipped until the
 * next balance pass retunes it. Remove the id here once it passes again.
 */
const KNOWN_UNDER = new Set(['longbowmen']);
const held = links.filter((l) => !supportCast(ctx, l.evolved) && !KNOWN_UNDER.has(l.evolved.id));
const known = links.filter((l) => !supportCast(ctx, l.evolved) && KNOWN_UNDER.has(l.evolved.id));
const waiting = links.filter((l) => supportCast(ctx, l.evolved));

describe('star steps', () => {
  it('cover every upgrade link', () => {
    const edges = Object.values(ctx.content.db.units).reduce((n, u) => n + u.evolvesInto.length, 0);
    expect(links.length).toBe(edges);
  });

  it.each(held.map((l) => [`${l.base.id} > ${l.evolved.id}`, l] as const))(
    '%s is worth at least the floor',
    (_, link) => {
      expect(stepMargin(ctx, link, STEP_FLOOR)).toBeGreaterThan(-TIE);
    },
  );

  it.skip.each(known.map((l) => [`${l.base.id} > ${l.evolved.id}`] as const))(
    '%s (known under the floor since spec 0034, waits on a balance pass)',
    () => {},
  );

  it.skip.each(waiting.map((l) => [`${l.base.id} > ${l.evolved.id}`] as const))(
    '%s (support cast, waits on a scaling decision)',
    () => {},
  );

  it('Crossbowmen clearly beat one Longbowmen', () => {
    const link = links.find((l) => l.evolved.id === 'crossbowmen');
    if (!link) throw new Error('no link into crossbowmen');
    expect(link.base.id).toBe('longbowmen');
    expect(duel(ctx, link, 1).margin).toBeGreaterThanOrEqual(0.6);
  });
});
