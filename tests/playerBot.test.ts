import { describe, expect, it } from 'vitest';
import {
  applyAction,
  boardUnits,
  cheb,
  forRun,
  newRun,
  type OwnedUnit,
  type Phase,
  type RunState,
} from '../src/core';
import { createGameCtx } from '../src/content';
import { botStep, playRun, type BotLog } from '../src/tools/bot';
import { field, isStuck, ITEM_GOLD, itemFit, MEAL, playerStep, roleOf } from '../src/tools/playerBot';

const ctx = createGameCtx();
const db = ctx.content.db;
const log = (): BotLog => ({ picks: [] });
const unit = (uid: number, def: string, on: 'board' | 'bench'): OwnedUnit => ({
  uid,
  def,
  items: [],
  bonus: {},
  slot:
    on === 'board'
      ? { kind: 'board', x: uid % 8, y: 4 + Math.floor(uid / 8) }
      : { kind: 'bench', index: uid },
});

/** The first battle of floor `floor`, with this warband, gold and recruit row. */
function preparing(patch: Partial<RunState>, row: readonly string[] = [], floor = 1): RunState {
  const s = newRun(ctx, 5);
  const node = Object.values(s.map.nodes).find((n) => n.floor === floor && n.type === 'battle');
  const start = applyAction(
    ctx,
    { ...s, phase: { kind: 'map' }, path: [] },
    {
      type: 'chooseNode',
      node: s.map.start[0] ?? '',
    },
  );
  if (!start.ok || start.state.phase.kind !== 'prepare' || !node) throw new Error('no battle');
  const offers = row.map((id) => ({ id, cost: db.units[id]?.cost ?? 1, sold: false }));
  return {
    ...start.state,
    phase: { ...start.state.phase, node: node.id },
    recruitRow: { offers, locked: false },
    pool: { ...s.pool, lines: [...new Set([...s.pool.lines, ...row])] },
    ...patch,
  };
}
const at = (phase: Phase, patch: Partial<RunState>): RunState => ({ ...newRun(ctx, 5), phase, ...patch });

const three = [unit(0, 'squire', 'board'), unit(1, 'foot_archer', 'board'), unit(2, 'raider', 'board')];

describe('the player bot', () => {
  it('buys a board slot as soon as it can pay, but not on the first floor (rule 1)', () => {
    expect(playerStep(ctx, preparing({ units: three, gold: 6, nextUid: 9 }, [], 2), log()).boughtSlots).toBe(
      1,
    );
    expect(playerStep(ctx, preparing({ units: three, gold: 6, nextUid: 9 }), log()).boughtSlots).toBe(0);
  });

  it('buys the copy that evolves a unit, and locks the row for one it cannot pay for (rule 3)', () => {
    const pair = [...three, unit(3, 'squire', 'bench')];
    const rich = playerStep(ctx, preparing({ units: pair, gold: 1, nextUid: 9 }, ['squire']), log());
    expect(rich.units.some((u) => db.units[u.def]?.stars === 2)).toBe(true);
    const poor = playerStep(
      ctx,
      preparing({ units: pair.slice(0, 4), gold: 0, nextUid: 9 }, ['squire']),
      log(),
    );
    expect(poor.recruitRow?.locked).toBe(true);
  });

  it('stands its ranged units where an enemy is already in reach (rule 5)', () => {
    const run = forRun(ctx, newRun(ctx, 1));
    let ranged = 0;
    let ready = 0;
    for (const seed of [1, 2, 3])
      playRun(
        ctx,
        newRun(ctx, seed),
        undefined,
        (_, after) => {
          if (after.phase.kind !== 'battle' || after.phase.context) return;
          const { player, enemy } = after.phase.input;
          for (const u of player) {
            const d = run.content.db.units[u.def];
            if (!d || d.stats.range <= 1 || d.targeting === 'allies') continue;
            ranged++;
            if (enemy.some((e) => cheb(u.cell, e.cell) <= d.stats.range)) ready++;
          }
        },
        playerStep,
      );
    expect(ranged).toBeGreaterThan(20);
    expect(ready / ranged).toBeGreaterThan(0.95);
  }, 60_000);

  it('buys items only with more than 15 gold (rule 6)', () => {
    const inn = (gold: number): RunState =>
      at(
        {
          kind: 'inn',
          node: 'x',
          offers: [{ kind: 'item', id: 'whetstone', price: 4, sold: false }],
          slot: { price: 9, sold: true },
        },
        { gold, units: three },
      );
    expect(playerStep(ctx, inn(ITEM_GOLD), log()).inventory).toEqual([]);
    expect(playerStep(ctx, inn(ITEM_GOLD + 1), log()).inventory).toEqual(['whetstone']);
  });

  it('eats at an inn only when nearly dead and rich (rule 7)', () => {
    const eats = (health: number, gold: number): boolean => {
      const s = at(
        { kind: 'inn', node: 'x', offers: [], slot: { price: 7, sold: true } },
        { health, gold, units: three },
      );
      return playerStep(ctx, s, log()).health > health;
    };
    expect(eats(MEAL.health, MEAL.gold)).toBe(true);
    expect(eats(MEAL.health + 1, MEAL.gold)).toBe(false);
    expect(eats(MEAL.health, MEAL.gold - 1)).toBe(false);
  });

  it('gives up on a 2★ common whose copies stopped turning up (rule 7)', () => {
    const early = preparing({ units: three });
    const two = db.units['squire']?.evolvesInto[0] ?? '';
    const pool = { ...early.pool, lines: [...new Set([...early.pool.lines, 'squire'])] };
    expect(isStuck(ctx, { ...early, pool }, [two], two)).toBe(false);
    // The third act: commons are 5 in 100.
    const node = { ...Object.values(early.map.nodes)[0]!, id: 'late', floor: 35 };
    const late: RunState = {
      ...early,
      pool,
      map: { ...early.map, nodes: { ...early.map.nodes, late: node } },
      phase: { kind: 'rest', node: 'late' },
    };
    expect(isStuck(ctx, late, [two], two)).toBe(true);
  });

  it('gives mana to a caster, defence to a Vanguard and damage to a Marksman or Blade (rule 8)', () => {
    const mystic = Object.values(db.units).find((u) => u.class === 'mystic' && u.stars === 1 && u.unlocked);
    const units = [
      unit(0, 'squire', 'board'),
      unit(1, 'foot_archer', 'board'),
      unit(2, mystic?.id ?? '', 'board'),
    ];
    // One of each, given out one at a time so that none combine.
    for (const [item, role] of [
      ['mana_vial', 'caster'],
      ['iron_plate', 'tank'],
      ['whetstone', 'damage'],
    ] as const) {
      const s = field(ctx, preparing({ units, inventory: [item], nextUid: 9 }));
      const holder = boardUnits(s).find((u) => u.items.includes(item));
      const d = db.units[holder?.def ?? ''];
      expect(d && roleOf(d)).toBe(role);
      expect(itemFit(ctx, item, role)).toBeGreaterThan(0.9);
    }
  });

  it('drafts a pit to its fight, and wins more of them than the plain bot', () => {
    const won = (step: typeof botStep): number => {
      let n = 0;
      for (let seed = 1; seed <= 150; seed++) {
        const run = newRun(ctx, seed);
        const node = Object.values(run.map.nodes).find((x) => x.floor === 8)?.id ?? '';
        let s: RunState = { ...run, gold: 12, phase: { kind: 'pit', node } };
        for (let i = 0; i < 60 && s.phase.kind !== 'battle'; i++) s = step(ctx, s, log());
        expect(s.phase.kind).toBe('battle');
        if (s.phase.kind === 'battle' && s.phase.won) n++;
      }
      return n;
    };
    expect(won(playerStep)).toBeGreaterThan(won(botStep));
  }, 60_000);

  it('plays the same run the same way, under every warlord', () => {
    const end = (seed: number, led?: string): string =>
      JSON.stringify(playRun(ctx, newRun(ctx, seed, 0, 0, led), undefined, undefined, playerStep).final);
    expect(end(7)).toBe(end(7));
    for (const w of ctx.config.warlords) expect(end(3, w.id)).toContain('"kind":"ended"');
  }, 120_000);
});
