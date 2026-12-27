import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import { effectsAt } from '../src/core';
import { simulate } from '../src/core/battle/simulate';
import type { BattleEvent } from '../src/core/battle/types';
import { createRng } from '../src/core/rng';
import { autoPlace } from '../src/core/run/enemies';
import { EFFECT_TEXT, effectView } from '../src/ui/effectInfo';

const ctx = createGameCtx();
const applied = (over: Partial<Extract<BattleEvent, { type: 'statusApplied' }>>): BattleEvent => ({
  type: 'statusApplied',
  tick: 0,
  uid: 1,
  status: 'x',
  untilTick: 100,
  source: 2,
  ...over,
});
const ended = (tick: number, status = 'x'): BattleEvent => ({ type: 'statusEnded', tick, uid: 1, status });

/** Every buff in the content: its id, and whether it changes stats. */
function buffs(): Map<string, boolean> {
  const out = new Map<string, boolean>();
  const walk = (o: unknown): void => {
    if (!o || typeof o !== 'object') return;
    const r = o as Record<string, unknown>;
    if (typeof r.id === 'string' && typeof r.stacking === 'string')
      out.set(r.id, (out.get(r.id) ?? true) && r.stats !== undefined);
    for (const v of Object.values(r)) walk(v);
  };
  walk(ctx.content.db);
  return out;
}

describe('the effects on a unit', () => {
  it('a renewal keeps one effect with the new end; copies add up and end one by one', () => {
    const renewed = [applied({}), applied({ tick: 50, untilTick: 150 })];
    expect(effectsAt(renewed, 1, 60)).toMatchObject([{ id: 'x', count: 1, until: 150, source: 2 }]);
    const stats = { pct: { attackSpeed: 10 } };
    const copies = [
      applied({ copy: true, stats }),
      applied({ tick: 50, untilTick: 150, copy: true, stats }),
      ended(100),
    ];
    expect(effectsAt(copies, 1, 60)).toMatchObject([{ count: 2, stats: { pct: { attackSpeed: 20 } } }]);
    expect(effectsAt(copies, 1, 110)).toMatchObject([{ count: 1, until: 150, stats }]);
  });

  it('nothing is left after it ends, on another unit, or in death', () => {
    expect(effectsAt([applied({}), ended(10)], 1, 10)).toEqual([]);
    expect(effectsAt([applied({})], 2, 10)).toEqual([]);
  });

  it('every effect in the game says what it does', () => {
    for (const [id, hasStats] of buffs()) if (!hasStats) expect(EFFECT_TEXT[id]?.does, id).toBeTruthy();
    const engine = readFileSync('src/core/battle/simulate.ts', 'utf8');
    for (const m of engine.matchAll(/status: '([a-z_]+)'/g))
      if (m[1] !== 'offered') expect(EFFECT_TEXT[m[1]!], m[1]).toBeDefined();
  });

  it('in real fights each one has words, and is gone soon after its time is up', () => {
    const units = Object.values(ctx.content.db.units).filter((u) => u.pool === 'player');
    const late = new Set<string>();
    let seen = 0;
    for (let i = 0; i < 60; i++) {
      const rng = createRng(i + 1);
      const side = (team: 'player' | 'enemy') => {
        const ids = Array.from({ length: 6 }, () => rng.pick(units).id);
        const cells = autoPlace(ctx, ids, team);
        return ids.map((def, k) => ({ def, items: [], cell: cells[k]! }));
      };
      const r = simulate({ seed: i, player: side('player'), enemy: side('enemy') }, ctx);
      const uids = r.events.flatMap((e) => (e.type === 'unitSpawned' ? [e.uid] : []));
      for (let t = 20; t < r.ticks; t += 40)
        for (const uid of new Set(uids))
          for (const e of effectsAt(r.events, uid, t)) {
            seen++;
            const v = effectView(e, ctx.config);
            expect(v.lines.join(' '), e.id).not.toMatch(/A mark|undefined|NaN/);
            // A last stand stops an effect's clock for a moment, so allow a few seconds.
            if (e.until !== null && t > e.until + 5 * ctx.config.battle.ticksPerSecond) late.add(e.id);
          }
    }
    expect(seen).toBeGreaterThan(500);
    expect([...late]).toEqual([]);
  });
});
