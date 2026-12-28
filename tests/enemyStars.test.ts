import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generateEnemies } from '../src/core/run/enemies';
import { createGameCtx } from '../src/content';

/**
 * Enemy star caps (2026-12-01): early fights field no more 2★ or 3★ units than the act's caps allow,
 * elites one more 2★. Nothing hidden (2026-12-27): enemies are hard by units, stars and items.
 */
const ctx = createGameCtx();
const act1 = ctx.content.db.acts[0]!;
const units = ctx.content.db.units;
const stars = (id: string): number => units[id]?.stars ?? 1;
const node = (floor: number, type: 'battle' | 'elite') => ({
  id: `${floor}:3`,
  floor,
  col: 3,
  type,
  next: [],
});

describe('enemy star caps', () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14])('floor %i stays inside the caps', (floor) => {
    const evolved = act1.scaling.evolvedCap?.[floor - 1] ?? Infinity;
    const three = act1.scaling.threeStarCap?.[floor - 1] ?? Infinity;
    const bonus = act1.scaling.eliteEvolvedBonus ?? 0;
    for (const type of ['battle', 'elite'] as const)
      for (let seed = 1; seed <= 40; seed++) {
        const team = generateEnemies(ctx, act1, node(floor, type), createRng(seed));
        expect(team.filter((u) => stars(u.def) >= 2).length).toBeLessThanOrEqual(
          evolved + (type === 'elite' ? bonus : 0),
        );
        expect(team.filter((u) => stars(u.def) >= 3).length).toBeLessThanOrEqual(three);
      }
  });

  it("act 1 fields no 3★ unit, nor do its bosses' escorts", () => {
    expect(act1.scaling.threeStarCap).toEqual(Array(act1.map.floors).fill(0));
    for (const b of act1.bosses) expect(b.escort.filter((id) => stars(id) >= 3)).toEqual([]);
  });

  it('act 2 stays inside its 3★ cap, and its elites field more 3★ than its battles', () => {
    const act2 = ctx.content.db.acts[1]!;
    const bonus = act2.scaling.eliteThreeStarBonus ?? 0;
    expect(bonus).toBeGreaterThan(0);
    for (let local = 1; local < act2.map.floors; local++) {
      const cap = act2.scaling.threeStarCap?.[local - 1] ?? Infinity;
      expect(cap).toBeLessThan(Infinity);
      const most = (type: 'battle' | 'elite'): number =>
        Math.max(
          ...Array.from({ length: 40 }, (_, seed) => {
            const at = node(act2.map.floors + local, type);
            const team = generateEnemies(ctx, act2, at, createRng(seed + 1));
            return team.filter((u) => stars(u.def) >= 3).length;
          }),
        );
      expect(most('battle')).toBeLessThanOrEqual(cap);
      expect(most('elite')).toBeLessThanOrEqual(cap + bonus);
      expect(most('elite')).toBeGreaterThan(most('battle'));
    }
  });

  it('the first two floors field only 1★ units', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const team = generateEnemies(ctx, act1, node(2, 'battle'), createRng(seed));
      expect(team.every((u) => stars(u.def) === 1)).toBe(true);
    }
  });
});

describe('visible strength (2026-12-27)', () => {
  const acts = ctx.content.db.acts;
  const fights = acts.flatMap((act, a) =>
    act.scaling.battleBudget.flatMap((_, i) =>
      (i === act.map.floors - 1 ? (['boss'] as const) : (['battle', 'elite'] as const)).map((type) => ({
        act,
        local: i,
        type,
        node: { ...node(1, 'battle'), floor: a * act.map.floors + i + 1, type },
      })),
    ),
  );

  it('no enemy anywhere has a hidden bonus to its stats', () => {
    for (const f of fights)
      for (const u of generateEnemies(ctx, f.act, f.node, createRng(3)))
        expect(u.bonus, u.def).toBeUndefined();
  });

  it("deals the floor's items, never more than three or two the same on one unit", () => {
    for (const f of fights) {
      const team = generateEnemies(ctx, f.act, f.node, createRng(5));
      const sc = f.act.scaling;
      const own = f.type === 'boss' ? (f.act.bosses[0]?.items.length ?? 0) : 0;
      const due = (sc.enemyItems[f.local] ?? 0) + (f.type === 'elite' ? sc.eliteItems : 0) + own;
      expect(team.reduce((n, u) => n + u.items.length, 0)).toBe(
        Math.min(due, team.length * ctx.config.run.itemSlots),
      );
      for (const u of team) {
        expect(u.items.length).toBeLessThanOrEqual(ctx.config.run.itemSlots);
        expect(new Set(u.items).size).toBe(u.items.length);
      }
    }
  });

  it('act 3 brings tier 3 items in over several floors, the most valuable units first', () => {
    const act = acts[2]!;
    const table = act.scaling.itemTier;
    for (let i = 1; i < table.length; i++) expect(table[i]! - table[i - 1]!).toBeLessThanOrEqual(0.25);
    for (const [i, tier] of table.slice(0, 14).entries()) {
      const team = generateEnemies(ctx, act, node(31 + i, 'battle'), createRng(9));
      const tiers = team.flatMap((u) => u.items.map((id) => ctx.content.db.items[id]!.tier));
      const count = act.scaling.enemyItems[i]!;
      expect(tiers.filter((x) => x === 3).length, `floor ${31 + i}`).toBe(Math.round(count * (tier - 2)));
      expect(tiers.every((x) => x === 2 || x === 3)).toBe(true);
    }
  });

  it('gives a Vanguard items that keep it standing', () => {
    const act = acts[2]!;
    for (let seed = 1; seed <= 20; seed++)
      for (const u of generateEnemies(ctx, act, node(36, 'battle'), createRng(seed)))
        if (units[u.def]?.class === 'vanguard')
          for (const id of u.items) {
            const flat = ctx.content.db.items[id]?.stats.flat ?? {};
            expect(flat.armor || flat.maxHp || flat.magicResist || flat.dodgeChance, id).toBeTruthy();
          }
  });

  it('a lighter fight carries fewer items', () => {
    const count = (budgetMult: number): number =>
      generateEnemies(ctx, acts[2]!, node(36, 'battle'), createRng(1), undefined, { budgetMult }).reduce(
        (n, u) => n + u.items.length,
        0,
      );
    expect(count(0.5)).toBeLessThan(count(1));
  });
});
