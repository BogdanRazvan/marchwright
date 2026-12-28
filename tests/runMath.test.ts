import { describe, expect, it } from 'vitest';
import { dailyScore, previewStats, sellValue } from '../src/core';
import { battleBonus } from '../src/core/run/places';
import { travelerSetup } from '../src/core/run/fightEvents';
import { checkEvolutions } from '../src/core/run/roster';
import { newRun } from '../src/core/run/run';
import type { Draft } from '../src/core/run/draft';
import { forRun } from '../src/core/warlord';
import { formatMods } from '../src/ui/format';
import { createGameCtx } from '../src/content';

const ctx = createGameCtx();
const db = ctx.content.db;

describe('run arithmetic', () => {
  it('no unit sells for more than its copies cost, whoever leads', () => {
    for (const warlord of [undefined, ...ctx.config.warlords.map((w) => w.id)]) {
      const c = forRun(ctx, newRun(ctx, 1, 0, 0, warlord));
      const { firstMergeCount, mergeCount } = c.config.units;
      for (const u of Object.values(c.content.db.units)) {
        if (u.pool !== 'player') continue;
        const root = c.content.db.units[c.content.lineRoot.get(u.id) ?? u.id]!;
        const copies = u.stars === 1 ? 1 : u.stars === 2 ? firstMergeCount : firstMergeCount * mergeCount;
        expect(sellValue(c, u.id), `${warlord} ${u.id}`).toBeLessThanOrEqual(root.cost * copies);
      }
    }
  });

  it('a blessing on one copy goes on with the unit it merges into', () => {
    const s = structuredClone(newRun(ctx, 1)) as Draft;
    s.units = [0, 1, 2].map((i) => ({
      uid: i + 1,
      def: 'squire',
      items: [],
      bonus: {},
      slot: i === 0 ? { kind: 'board', x: 3, y: 4 } : { kind: 'bench', index: i },
    }));
    s.blessings = [{ uid: 2, stats: { pct: { attackSpeed: 45 } }, fights: 5 }];
    checkEvolutions(ctx, s);
    expect(s.units).toHaveLength(1);
    expect(battleBonus(ctx, s, s.units[0]!).pct?.attackSpeed).toBe(45);
  });

  it('a new act keeps the floors already marched in the daily score', () => {
    const s = newRun(ctx, 1);
    const later = { ...s, path: [], map: { ...s.map, firstFloor: 16 } };
    expect(dailyScore(ctx, later).floor).toBe(15);
  });

  it('a trial that toughens every enemy toughens one who joins them', () => {
    const c = forRun(ctx, newRun(ctx, 1, 0, 9));
    const all = c.config.run.enemyPct.all;
    expect(all).toBeGreaterThan(0);
    const foe = travelerSetup(c, db.acts[0]!, 5, 'squire', 'enemy', undefined, []);
    expect(foe?.bonus?.pct).toEqual({ maxHp: all, attackDamage: all });
    expect(travelerSetup(c, db.acts[0]!, 5, 'squire', 'player', undefined, [])?.bonus).toBeUndefined();
  });

  it("a unit's card counts what its passive gives it", () => {
    for (const u of Object.values(db.units)) {
      const dodge = u.passive?.stats?.flat?.dodgeChance;
      if (!dodge) continue;
      const shown = previewStats(ctx.content, ctx.config, u.id, [], {}, [])!.dodgeChance;
      expect(shown, u.id).toBeCloseTo(Math.min(0.75, (u.stats.dodgeChance ?? 0) + dodge));
    }
  });

  it('prints attack speed to the hundredth and shares with their sign', () => {
    expect(formatMods({ flat: { attackSpeed: 0.15 } })).toEqual(['+0.15 Attack speed']);
    expect(formatMods({ flat: { wallPct: 10 } })[0]).toMatch(/^\+10% /);
  });
});
