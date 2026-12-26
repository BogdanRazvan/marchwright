import { describe, expect, it } from 'vitest';
import {
  type GameCtx,
  type RunState,
  atTrial,
  forRun,
  loadSave,
  maxTrial,
  newRun,
  serializeSave,
  simulate,
  teamSize,
  teamTraits,
  warlordOffers,
  warlordText,
  wouldMerge,
} from '../src/core';
import { createGameCtx } from '../src/content';
import { botStep, playRun } from '../src/tools/bot';

const ctx = createGameCtx();
const ids = ctx.config.warlords.map((w) => w.id);
const led = (id: string, trial = 0): GameCtx => forRun(ctx, { trial, warlord: id });

/** Bot steps up to the first fight of a run led by `id`. */
function firstFight(id: string | undefined, seed = 7) {
  let s: RunState = newRun(ctx, seed, 0, 0, id);
  for (let i = 0; i < 80 && s.phase.kind !== 'battle'; i++) s = botStep(forRun(ctx, s), s, { picks: [] });
  if (s.phase.kind !== 'battle') throw new Error('no battle');
  return { run: s, phase: s.phase };
}

describe('warlords (spec 0163)', () => {
  it('offers three by the seed alone, and every one turns up', () => {
    expect(warlordOffers(ctx, 7)).toEqual(warlordOffers(led('widow', 4), 7));
    const seen = new Set<string>();
    for (let seed = 0; seed < 60; seed++) {
      const offer = warlordOffers(ctx, seed);
      expect(new Set(offer).size).toBe(3);
      for (const id of offer) seen.add(id);
    }
    expect([...seen].sort()).toEqual([...ids].sort());
  });

  it('every text resolves, at every trial, and never reads as a zero', () => {
    for (const id of ids)
      for (let n = 0; n <= maxTrial(ctx); n++) {
        const { boon, price } = warlordText(ctx, id, n);
        for (const t of [boon, price]) {
          expect(t, id).not.toMatch(/[{}]|undefined|NaN/);
          expect(t, id).not.toMatch(/\b0\b/);
        }
      }
  });

  it('a run without one is the run it always was', () => {
    expect(forRun(ctx, null)).toBe(ctx);
    expect(newRun(ctx, 7).warlord).toBeUndefined();
    expect(firstFight(undefined).phase.input.warlord).toBeUndefined();
  });

  it('lies over the trial, and goes from one to another without a trace', () => {
    const both = led('drillmaster', 6).config;
    expect(both.units.firstMergeCount).toBe(2);
    expect(both.rest.heal).toBe(atTrial(ctx, 6).config.rest.heal);
    expect(forRun(led('drillmaster', 6), { warlord: 'champion' })).toBe(led('champion'));
    expect(forRun(led('drillmaster'), {})).toBe(ctx);
    expect(() => led('nobody')).toThrow();
  });

  it('the Champion and the Drillmaster hold one unit fewer', () => {
    const run = newRun(ctx, 7);
    for (const id of ['champion', 'drillmaster']) expect(teamSize(led(id), run)).toBe(teamSize(ctx, run) - 1);
  });

  it('the Drillmaster evolves a 1 star unit with 2 copies, a 2 star one with 3 as usual', () => {
    const base = Object.values(ctx.content.db.units).find(
      (u) => u.stars === 1 && u.evolvesInto.length === 1,
    )!;
    const next = base.evolvesInto[0]!;
    const holding = (def: string, n: number): RunState => ({
      ...newRun(ctx, 7),
      units: Array.from({ length: n }, (_, i) => ({
        uid: 100 + i,
        def,
        items: [],
        bonus: {},
        slot: { kind: 'bench' as const, index: i },
      })),
    });
    expect(wouldMerge(ctx, holding(base.id, 1), base.id)).toBe(false);
    expect(wouldMerge(led('drillmaster'), holding(base.id, 1), base.id)).toBe(true);
    expect(wouldMerge(led('drillmaster'), holding(next, 1), next)).toBe(false);
    expect(wouldMerge(led('drillmaster'), holding(next, 2), next)).toBe(true);
  });

  it('the Quartermaster starts with a Common item', () => {
    const items = newRun(ctx, 7, 0, 0, 'quartermaster').inventory;
    expect(items.map((i) => ctx.content.db.items[i]?.tier)).toEqual([1]);
  });

  it('the Relic Bearer starts with a Unique item', () => {
    const extra = newRun(ctx, 7, 0, 0, 'relic_bearer').inventory.filter(
      (i) => ctx.content.db.items[i]?.tier === 3,
    );
    expect(extra).toHaveLength(1);
  });

  it('the Herald counts factions higher and never costs a bonus', () => {
    const rule = led('herald').warlord!.traits!;
    const factions = Object.values(ctx.content.db.units).slice(0, 200);
    for (let i = 0; i + 4 < factions.length; i += 3) {
      const team = factions.slice(i, i + 4).map((u) => u.id);
      const plain = teamTraits(ctx.content, team);
      const heralded = teamTraits(ctx.content, team, rule);
      for (const t of heralded) {
        const was = plain.find((p) => p.trait === t.trait)!;
        if (ctx.content.db.traits[t.trait]?.kind === 'class') expect(t).toEqual(was);
        expect(t.count).toBeGreaterThanOrEqual(was.count);
        expect(t.level).toBeGreaterThanOrEqual(was.level);
      }
    }
  });

  it('the Widow’s warband gains from a fall; the enemy does not', () => {
    let gained = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const r = simulate(firstFight('widow', seed).phase.input, ctx);
      const team = new Map<number, string>();
      for (const e of r.events) {
        if (e.type === 'unitSpawned') team.set(e.uid, e.team);
        if (e.type === 'statusApplied' && e.status === 'vengeance') {
          gained++;
          expect(team.get(e.uid)).toBe('player');
        }
      }
    }
    expect(gained).toBeGreaterThan(0);
  });

  it('a fight replays the same from its input alone', () => {
    for (const id of ['widow', 'herald', 'champion']) {
      const { phase } = firstFight(id);
      expect(phase.input.warlord).toBe(id);
      expect(simulate(phase.input, ctx)).toEqual(simulate(phase.input, led(id)));
      expect(simulate(phase.input, ctx).winner === 'player').toBe(phase.won);
    }
  });

  it('saves load with their warlord; an unknown one is dropped', () => {
    const s = newRun(ctx, 7, 0, 3, 'surgeon');
    const r = loadSave(ctx, serializeSave(s, 1));
    expect(r.ok && r.run).toEqual(s);
    expect(loadSave(ctx, serializeSave({ ...s, warlord: 'nobody' }, 1)).ok).toBe(false);
  });

  it.each(ids)(
    'the bot finishes a run led by %s',
    (id) => {
      expect(playRun(ctx, newRun(ctx, 3, 0, 0, id)).final.phase.kind).toBe('ended');
    },
    30_000,
  );
});
