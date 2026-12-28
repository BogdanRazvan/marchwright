import { describe, expect, it } from 'vitest';
import { buildContentIndex, ContentError } from '../src/core/content';
import {
  createRng,
  drawRunPool,
  reachableTraits,
  teamTraits,
  type GameCtx,
  type RunPool,
  type RunState,
} from '../src/core';
import { actFloorOffset } from '../src/core/run/acts';
import { generateEnemies } from '../src/core/run/enemies';
import { rollPit } from '../src/core/minigames/pit';
import type { Draft } from '../src/core/run/draft';
import { rollInn, rollUnitOffer } from '../src/core/run/offers';
import { eventChoices } from '../src/core/run/places';
import { applyAction, newRun } from '../src/core/run/run';
import { botStep } from '../src/tools/bot';
import { loadSave, OUTDATED, serializeSave } from '../src/core/run/save';
import { contentDb, createGameCtx } from '../src/content';
import { config } from '../src/content/config';

/** Spec 0032: the run pool, and bonuses that count lines. */
const ctx = createGameCtx();

describe('lines', () => {
  it('maps every unit to its line root, the 1 star unit', () => {
    expect(ctx.content.lineRoot.get('bearsark')).toBe('bearsark');
    expect(ctx.content.lineRoot.get('berserker')).toBe('bearsark');
    expect(ctx.content.lineRoot.get('ulfhednar')).toBe('bearsark');
  });

  it('counts a 1 star and its 2 star once toward a bonus (AC-5)', () => {
    const northmen = (team: string[]): number =>
      teamTraits(ctx.content, team).find((t) => t.trait === 'northmen')?.count ?? 0;
    expect(northmen(['bearsark', 'berserker'])).toBe(1);
    expect(northmen(['bearsark', 'berserker', 'harpooner'])).toBe(2);
    // The class counts lines too.
    const blades = teamTraits(ctx.content, ['bearsark', 'berserker']).find((t) => t.trait === 'blade');
    expect(blades?.count).toBe(1);
  });

  it('rejects a unit that two units evolve into', () => {
    const bad = {
      ...contentDb,
      units: {
        ...contentDb.units,
        harpooner: { ...contentDb.units.harpooner!, evolvesInto: ['berserker'] },
      },
    };
    try {
      buildContentIndex(bad, config);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ContentError);
      expect((e as ContentError).problems.join('\n')).toContain('evolves from both');
    }
  });
});

const SEEDS = Array.from({ length: 2000 }, (_, i) => i + 1);
const rarityCounts = (c: GameCtx, pool: RunPool): number[] => {
  const out = [0, 0, 0, 0];
  for (const id of pool.lines) out[(c.content.db.units[id]?.rarity ?? 1) - 1]!++;
  return out;
};
const minimumOf = (c: GameCtx, f: string): number =>
  Math.min(...(c.content.db.traits[f]?.thresholds.map((t) => t.count) ?? [1]));

describe('the run pool draw', () => {
  it('is the same for the same seed and differs between seeds (AC-1)', () => {
    expect(drawRunPool(ctx, 7)).toEqual(drawRunPool(ctx, 7));
    expect(newRun(ctx, 7).pool).toEqual(drawRunPool(ctx, 7));
    const distinct = new Set(SEEDS.slice(0, 50).map((s) => drawRunPool(ctx, s).factions.join()));
    expect(distinct.size).toBeGreaterThan(20);
  });

  it(
    'draws 5 factions, exactly 9/7/4/2 lines, each faction at its minimum, over 2000 seeds (AC-1, AC-2)',
    { timeout: 60_000 },
    () => {
      for (const seed of SEEDS) {
        const pool = drawRunPool(ctx, seed);
        expect(pool.factions.length).toBeGreaterThanOrEqual(5);
        expect(rarityCounts(ctx, pool)).toEqual([9, 7, 4, 2]);
        for (const id of pool.lines) {
          const u = ctx.content.db.units[id]!;
          expect(u.stars).toBe(1);
          expect(pool.factions).toContain(u.faction);
        }
        for (const f of pool.factions) {
          const have = pool.lines.filter((id) => ctx.content.db.units[id]?.faction === f).length;
          expect(have).toBeGreaterThanOrEqual(minimumOf(ctx, f));
        }
      }
    },
  );

  it(
    'gives every class 0 or at least 2 lines in at least 99% of 2000 seeds (AC-3)',
    { timeout: 60_000 },
    () => {
      let ok = 0;
      for (const seed of SEEDS) {
        const per = new Map<string, number>();
        for (const id of drawRunPool(ctx, seed).lines) {
          const c = ctx.content.db.units[id]?.class;
          if (c) per.set(c, (per.get(c) ?? 0) + 1);
        }
        if (![...per.values()].includes(1)) ok++;
      }
      expect(ok / SEEDS.length).toBeGreaterThanOrEqual(0.99);
    },
  );

  it('adds a faction when the chosen ones cannot fill a rarity (AC-2)', () => {
    const greedy: GameCtx = {
      ...ctx,
      config: {
        ...config,
        run: { ...config.run, pool: { ...config.run.pool, counts: { 5: [12, 6, 4, 2] } } },
      },
    };
    // Most 5 faction picks hold fewer than 12 commons (2 or 3 a faction): those runs take a sixth.
    let added = 0;
    for (const seed of SEEDS.slice(0, 100)) {
      const pool = drawRunPool(greedy, seed);
      if (pool.factions.length > 5) added++;
      expect(rarityCounts(greedy, pool)).toEqual([12, 6, 4, 2]);
    }
    expect(added).toBeGreaterThan(50);
  });

  it('plays 4 factions while 5 or fewer are unlocked (AC-1)', () => {
    const locked = new Set([
      'legion',
      'orcs',
      'coven',
      'sultanate',
      'dwarves',
      'circus',
      'moonbound',
      'cult',
      'mirror',
      'library',
      'hourglass',
      'dream',
      'chess',
      'bramble',
      'unlit',
    ]);
    const units = Object.fromEntries(
      Object.entries(contentDb.units).map(([k, u]) => [
        k,
        locked.has(u.faction) ? { ...u, unlocked: false } : u,
      ]),
    );
    const five: GameCtx = { content: buildContentIndex({ ...contentDb, units }, config), config };
    for (const seed of SEEDS.slice(0, 100)) {
      const pool = drawRunPool(five, seed);
      expect(pool.factions.length).toBeGreaterThanOrEqual(4);
      expect(pool.factions.some((f) => locked.has(f))).toBe(false);
      expect(rarityCounts(five, pool)).toEqual([6, 5, 3, 2]);
    }
  });
});

describe('the run pool in saves (AC-6)', () => {
  it('drops a version 23 save as outdated', () => {
    const file = JSON.parse(serializeSave(newRun(ctx, 3), 1)) as { run: Record<string, unknown> };
    file.run.version = 23;
    delete file.run.pool;
    expect(loadSave(ctx, JSON.stringify(file))).toEqual({ ok: false, reason: OUTDATED });
  });

  it('rejects a save whose pool names a unit the content lacks', () => {
    const file = JSON.parse(serializeSave(newRun(ctx, 3), 1)) as { run: { pool: { lines: string[] } } };
    file.run.pool.lines[0] = 'no_such_unit';
    const r = loadSave(ctx, JSON.stringify(file));
    expect(r.ok).toBe(false);
    expect(r.ok ? '' : r.reason).toContain('pool');
  });
});

describe('unit gains draw from the run pool (AC-4)', () => {
  const root = (id: string): string => ctx.content.lineRoot.get(id) ?? id;

  it('offers and inns give only pool lines, over 300 seeds', () => {
    for (const seed of SEEDS.slice(0, 300)) {
      const { lines } = drawRunPool(ctx, seed);
      const rng = createRng(seed);
      const floor = 1 + (seed % 60);
      for (const id of rollUnitOffer(ctx, floor, 5, rng, lines)) expect(lines).toContain(id);
      for (const o of rollInn(ctx, floor, rng, lines)) if (o.kind === 'unit') expect(lines).toContain(o.id);
    }
  });

  it('never owns a line outside the pool across whole bot runs', { timeout: 120_000 }, () => {
    let checked = 0;
    for (const seed of SEEDS.slice(0, 40)) {
      let s: RunState = newRun(ctx, seed);
      const log = { picks: [] as string[] };
      const bands = new Set(
        Object.values(ctx.content.db.bands).flatMap((b) => [...b.members, ...(b.trades ?? [])].map(root)),
      );
      const hired = new Set<string>();
      for (let i = 0; i < 3000 && s.phase.kind !== 'ended'; i++) {
        s = botStep(ctx, s, log);
        const ev = s.phase.kind === 'battle' ? s.phase.fightEvent : undefined;
        if (ev?.kind === 'traveler' && ev.side === 'player') hired.add(root(ev.unit));
        for (const u of s.units) {
          const r = root(u.def);
          // Only a band's own offer (spec 0032) and a hired traveler (spec 0095) may come from outside it.
          if (!s.pool.lines.includes(r) && !hired.has(r)) expect(bands).toContain(r);
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });

  it('drops an event choice that recruits a line outside the pool', () => {
    const s = newRun(ctx, 1);
    const without = { ...s, pool: { ...s.pool, lines: s.pool.lines.filter((id) => id !== 'ballista') } };
    const withIt = {
      ...s,
      pool: { ...s.pool, lines: [...s.pool.lines.filter((id) => id !== 'ballista'), 'ballista'] },
    };
    const ph = { event: 'siege_camp', node: s.map.start[0]! };
    const recruits = (run: RunState): boolean =>
      eventChoices(ctx, run, ph).some((c) => c.outcomes.some((o) => o.kind === 'recruit'));
    expect(recruits(withIt)).toBe(true);
    expect(recruits(without)).toBe(false);
  });

  it('gives a unit of the faction or class a card promises, or does not deal the card', () => {
    const promised = Object.values(ctx.content.db.events).flatMap((ev) =>
      ev.choices.flatMap((c) =>
        c.outcomes.flatMap((o) => (o.kind === 'randomUnit' && o.trait ? [{ ev, c, o, trait: o.trait }] : [])),
      ),
    );
    expect(promised.length).toBeGreaterThan(0);
    for (const { ev, c, o, trait } of promised) {
      let dealt = 0;
      let dropped = 0;
      for (let seed = 1; seed <= 60; seed++) {
        const base = newRun(ctx, seed);
        const node = base.map.start[0]!;
        const fits = (id: string): boolean => {
          const u = ctx.content.db.units[id]!;
          return u.cost === o.cost && (u.faction === trait || u.class === trait);
        };
        // Three units of the trait on the board, so what the card needs is met.
        const own = Object.values(ctx.content.db.units).find((u) => u.faction === trait && u.stars === 1);
        const s: RunState = {
          ...base,
          gold: 50,
          units: own
            ? [0, 1, 2].map((x) => ({
                uid: 900 + x,
                def: own.id,
                items: [],
                bonus: {},
                slot: { kind: 'board' as const, x, y: 5 },
              }))
            : [],
          phase: { kind: 'event', node, event: ev.id, chosen: null },
        };
        const index = eventChoices(ctx, s, { event: ev.id, node }).indexOf(c);
        const can = s.pool.lines.some(fits);
        expect(index >= 0, `${ev.id}, seed ${seed}`).toBe(can);
        if (!can) {
          dropped++;
          continue;
        }
        dealt++;
        const r = applyAction(ctx, s, { type: 'eventChoose', index });
        if (!r.ok) throw new Error(`${ev.id}: ${r.error}`);
        const joined = r.state.units.filter((u) => u.uid < 900);
        expect(joined.length, ev.id).toBe(1);
        expect(fits(joined[0]!.def), `${ev.id} gave ${joined[0]!.def}`).toBe(true);
      }
      expect(dealt, ev.id).toBeGreaterThan(0);
      expect(dropped, ev.id).toBeGreaterThan(0);
    }
  });
});

describe('enemies come only from unlocked factions', () => {
  const locked = new Set(['legion', 'orcs']);
  const units = Object.fromEntries(
    Object.entries(contentDb.units).map(([k, u]) => [
      k,
      locked.has(u.faction) ? { ...u, unlocked: false } : u,
    ]),
  );
  const some: GameCtx = { content: buildContentIndex({ ...contentDb, units }, config), config };
  const act3 = some.content.db.acts[2]!;

  it('fields no unit of a locked faction in act 3, though its pools hold Legion and Orcs', () => {
    expect(act3.enemyPool.some((id) => locked.has(some.content.db.units[id]!.faction))).toBe(true);
    const floor = actFloorOffset(some, 2) + 10;
    for (const type of ['battle', 'elite', 'boss'] as const)
      for (let seed = 1; seed <= 40; seed++) {
        const node = { id: `${floor}:1`, floor, col: 1, type, next: [] };
        for (const u of generateEnemies(some, act3, node, createRng(seed)))
          if (u.def !== act3.bosses[0]!.unit)
            expect(locked.has(some.content.db.units[u.def]!.faction)).toBe(false);
      }
  });

  it('fills the Fighting Pit with unlocked factions only', () => {
    const floor = actFloorOffset(some, 0) + 10;
    const node = { id: `${floor}:1`, floor, col: 1, type: 'pit' as const, next: [] };
    let seen = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const s = structuredClone(newRun(some, seed)) as Draft;
      for (const id of rollPit(some, s, some.content.db.acts[0]!, node).fighters) {
        expect(locked.has(some.content.db.units[id]!.faction)).toBe(false);
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(100);
  });

  it('may fight factions outside the run pool', () => {
    const floor = actFloorOffset(ctx, 0) + 10;
    const node = { id: `${floor}:1`, floor, col: 1, type: 'battle' as const, next: [] };
    const seen = new Set<string>();
    for (let seed = 1; seed <= 40; seed++)
      for (const u of generateEnemies(ctx, ctx.content.db.acts[0]!, node, createRng(seed)))
        seen.add(ctx.content.db.units[u.def]!.faction);
    // Some run's pool leaves out a faction its enemies still come from.
    const outside = (seed: number): boolean =>
      [...seen].some((f) => !newRun(ctx, seed).pool.factions.includes(f));
    expect([1, 2, 3, 4, 5, 6, 7, 8].some(outside)).toBe(true);
  });
});

describe('the synergies a run can reach', () => {
  const hours = (c: GameCtx): string[] =>
    Object.values(c.content.db.units)
      .filter((u) => u.faction === 'hourglass' && u.pool === 'player' && u.stars === 1)
      .map((u) => u.id);
  const run = newRun(ctx, 1);
  const withPool = (lines: string[], units: RunState['units'] = []): RunState => ({
    ...run,
    units,
    pool: { factions: ['hourglass'], lines },
  });

  it('counts each line of the pool once, evolutions included', () => {
    const five = hours(ctx).slice(0, 5);
    expect(reachableTraits(ctx, withPool(five)).get('hourglass')).toBe(5);
    expect(reachableTraits(ctx, withPool(five)).has('northmen')).toBe(false);
  });

  it('counts an owned unit from outside the pool', () => {
    const owned = { ...run.units[0]!, def: 'berserker' };
    expect(reachableTraits(ctx, withPool(hours(ctx).slice(0, 5), [owned])).get('northmen')).toBe(1);
  });

  it("counts the warlord's extra", () => {
    const led: GameCtx = {
      ...ctx,
      warlord: { ...config.warlords[0]!, traits: { from: 1, plus: 1 } },
    };
    expect(reachableTraits(led, withPool(hours(ctx).slice(0, 5))).get('hourglass')).toBe(6);
  });
});
